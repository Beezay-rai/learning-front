import { NextResponse } from "next/server";
import { isIP } from "node:net";
import { lookup } from "node:dns/promises";

/**
 * Server-side proxy used by the REST and SOAP builders.
 *
 * Guards:
 *  1. Caller must send a valid OIDC access token (verified against the IdP userinfo endpoint).
 *  2. Only http/https targets; loopback, private, link-local and cloud-metadata addresses are refused
 *     unless PROXY_ALLOW_PRIVATE_NETWORKS=true (useful for local development).
 *  3. Optional allow-list: PROXY_ALLOWED_HOSTS=api.example.com,*.internal.example.com
 */

const AUTHORITY =
  process.env.NEXT_PUBLIC_IDENTITY_SERVER_URL_DEV ?? "https://idsrv.runasp.net";
const ALLOW_PRIVATE = process.env.PROXY_ALLOW_PRIVATE_NETWORKS === "true";
const ALLOWED_HOSTS = (process.env.PROXY_ALLOWED_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

const TOKEN_CACHE_TTL_MS = 60_000;
const tokenCache = new Map<string, number>(); // token -> valid-until timestamp
let userinfoEndpoint: string | null = null;

async function getUserinfoEndpoint(): Promise<string> {
  if (userinfoEndpoint) return userinfoEndpoint;
  const res = await fetch(
    `${AUTHORITY.replace(/\/$/, "")}/.well-known/openid-configuration`,
  );
  if (!res.ok) throw new Error("Unable to load OIDC discovery document");
  const doc = (await res.json()) as { userinfo_endpoint?: string };
  if (!doc.userinfo_endpoint) throw new Error("No userinfo_endpoint");
  userinfoEndpoint = doc.userinfo_endpoint;
  return userinfoEndpoint;
}

async function isAuthorized(req: Request): Promise<boolean> {
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return false;
  const token = match[1];

  const cachedUntil = tokenCache.get(token);
  if (cachedUntil && cachedUntil > Date.now()) return true;

  try {
    const res = await fetch(await getUserinfoEndpoint(), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return false;
    if (tokenCache.size > 1000) tokenCache.clear();
    tokenCache.set(token, Date.now() + TOKEN_CACHE_TTL_MS);
    return true;
  } catch {
    return false;
  }
}

function isPrivateAddress(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateAddress(v6.slice(7));
  return (
    v6 === "::" ||
    v6 === "::1" ||
    v6.startsWith("fc") ||
    v6.startsWith("fd") ||
    v6.startsWith("fe80")
  );
}

function hostAllowed(host: string): boolean {
  if (ALLOWED_HOSTS.length === 0) return true;
  return ALLOWED_HOSTS.some((pattern) =>
    pattern.startsWith("*.")
      ? host.endsWith(pattern.slice(1))
      : host === pattern,
  );
}

/** Returns an error message if the target URL must not be proxied. */
async function validateTarget(rawUrl: unknown): Promise<string | null> {
  if (typeof rawUrl !== "string") return "Missing target url";
  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return "Invalid target url";
  }
  if (target.protocol !== "http:" && target.protocol !== "https:") {
    return "Only http and https targets are allowed";
  }
  const host = target.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!hostAllowed(host)) return "Target host is not in the allow-list";

  if (!ALLOW_PRIVATE) {
    try {
      const addresses = isIP(host)
        ? [{ address: host }]
        : await lookup(host, { all: true });
      if (addresses.some((a) => isPrivateAddress(a.address))) {
        return "Target resolves to a private or internal address";
      }
    } catch {
      return "Unable to resolve target host";
    }
  }
  return null;
}

const forbidden = (message: string, status = 403) =>
  NextResponse.json({ message }, { status });

export async function POST(req: Request) {
  if (!(await isAuthorized(req))) return forbidden("Unauthorized", 401);

  const { url, headers = {}, body, method } = await req.json();
  const targetError = await validateTarget(url);
  if (targetError) return forbidden(targetError, 400);

  let requestBody = body;
  let requestHeaders = headers as Record<string, string>;

  if (body?.type === "multipart") {
    const formData = new FormData();

    for (const field of body.fields) {
      if (field.file) {
        const bytes = Uint8Array.from(atob(field.file.base64), (char) =>
          char.charCodeAt(0),
        );
        formData.append(
          field.name,
          new Blob([bytes], {
            type: field.file.type || "application/octet-stream",
          }),
          field.file.name,
        );
      } else {
        formData.append(field.name, field.value);
      }
    }

    requestBody = formData;
    requestHeaders = Object.fromEntries(
      Object.entries(requestHeaders).filter(
        ([key]) => key.toLowerCase() !== "content-type",
      ),
    );
  }

  const res = await fetch(url, {
    method,
    headers: requestHeaders,
    body: requestBody,
    redirect: "manual",
  });

  return new NextResponse(await res.text(), { status: res.status });
}

/** Used by the SOAP builder to load a WSDL document: GET /api/proxy?url=... */
export async function GET(req: Request) {
  if (!(await isAuthorized(req))) return forbidden("Unauthorized", 401);

  const url = new URL(req.url).searchParams.get("url");
  const targetError = await validateTarget(url);
  if (targetError) return forbidden(targetError, 400);

  const res = await fetch(url!, { redirect: "manual" });
  return new NextResponse(await res.text(), { status: res.status });
}
