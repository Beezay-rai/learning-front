import { getAccessToken } from "@/lib/auth/authService";
import type { RestApiBuilderModel } from "@/services/apiServices/core/interface/restApiBuilderModel";
import { getPath, renderTemplate } from "./dataPath";

/** Body forms accepted by the server-side proxy (`src/app/api/proxy/route.ts`). */
export type ProxyBody =
  | string
  | {
      type: "multipart";
      fields: Array<{
        name: string;
        value: string;
        file?: { name: string; type: string; base64: string };
      }>;
    };

export interface ProxyRequest {
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: ProxyBody;
  signal?: AbortSignal;
}

export interface ProxyResult {
  status: number;
  statusText: string;
  body: string;
  headers: Record<string, string>;
  durationMs: number;
  sizeBytes: number;
}

/** Send one request through `/api/proxy` with the user's access token. */
export async function invokeViaProxy({
  url,
  method,
  headers = {},
  body,
  signal,
}: ProxyRequest): Promise<ProxyResult> {
  const start = performance.now();
  const token = await getAccessToken();
  const res = await fetch("/api/proxy", {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ url, method, headers, body }),
  });
  const text = await res.text();
  return {
    status: res.status,
    statusText: res.statusText,
    body: text,
    headers: Object.fromEntries(res.headers.entries()),
    durationMs: Math.round(performance.now() - start),
    sizeBytes: new Blob([text]).size,
  };
}

/** Parse a response body as JSON when possible, otherwise return the raw text. */
export function parseBody(text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export class InvokeError extends Error {
  constructor(
    public readonly errorType: string,
    message: string,
    public readonly result?: ProxyResult,
  ) {
    super(message);
    this.name = "InvokeError";
  }
}

export interface RestInvocation {
  request: { url: string; method: string; headers: Record<string, string>; body?: string };
  response: ProxyResult;
  output: unknown;
}

/**
 * Call a saved RestBuilder API. `{{$.path}}` placeholders in the url, params,
 * headers and body are filled from `input`. `parameters` (from a workflow Task
 * or a Call mediator) override params/headers by key; the special keys
 * `$body`, `$url` and `$method` override those parts of the request.
 * Non-2xx responses throw `InvokeError` with type `States.HttpError.<status>`.
 */
export async function invokeRestBuilder(
  def: RestApiBuilderModel,
  input: unknown,
  parameters: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<RestInvocation> {
  const fill = (s: string) => renderTemplate(s, input);

  const url = new URL(fill(parameters.$url ?? def.url));
  const headers: Record<string, string> = {};
  for (const p of def.params ?? []) if (p.key) url.searchParams.set(p.key, fill(p.value ?? ""));
  for (const h of def.headers ?? []) if (h.key) headers[h.key] = fill(h.value ?? "");

  for (const [key, value] of Object.entries(parameters)) {
    if (key.startsWith("$")) continue;
    if (key.startsWith("header.")) headers[key.slice(7)] = fill(value);
    else url.searchParams.set(key.replace(/^query\./, ""), fill(value));
  }

  const method = (parameters.$method ?? def.method ?? "GET").toUpperCase();
  let body: string | undefined;
  const bodyTemplate = parameters.$body ?? def.body;
  if (bodyTemplate) body = fill(bodyTemplate);
  else if (!["GET", "HEAD", "DELETE"].includes(method) && input !== undefined) {
    body = JSON.stringify(input);
  }
  if (body && !Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
    headers["Content-Type"] = "application/json";
  }

  const request = { url: url.toString(), method, headers, body };
  const response = await invokeViaProxy({ ...request, signal });
  if (response.status < 200 || response.status >= 300) {
    throw new InvokeError(
      `States.HttpError.${response.status}`,
      `${method} ${request.url} returned ${response.status}`,
      response,
    );
  }
  return { request, response, output: parseBody(response.body) };
}

/** Pick a value from invocation output by a `$.path`, used for result selectors. */
export const selectOutput = (output: unknown, path?: string) =>
  path ? getPath(output, path) : output;
