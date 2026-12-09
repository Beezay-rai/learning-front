import { Network, ShieldCheck, Activity } from "lucide-react";

export const features = [
  {
    icon: Network,
    title: "One builder, any protocol",
    description:
      "Define a REST resource, or import a WSDL and expose a SOAP operation — from the same route builder, behind the same host.",
  },
  {
    icon: ShieldCheck,
    title: "Auth assigned per route",
    description:
      "API key, OAuth2, JWT, or mutual TLS. Pick a strategy per route, change it later, and the gateway enforces it immediately — no redeploy.",
  },
  {
    icon: Activity,
    title: "Every call, accounted for",
    description:
      "Request logs, latency, and auth failures stream in real time, scoped down to the individual route.",
  },
];

export const steps = [
  {
    number: "01",
    title: "Define the route",
    description: "Set the path, method, and the upstream service it points to.",
  },
  {
    number: "02",
    title: "Choose the protocol",
    description: "A REST resource, or a SOAP operation pulled straight from a WSDL.",
  },
  {
    number: "03",
    title: "Attach an auth strategy",
    description: "API key, OAuth2, JWT, or mTLS — scoped to that route alone.",
  },
  {
    number: "04",
    title: "Publish",
    description: "The gateway enforces it live. No redeploy, no downtime.",
  },
];

export const sampleRoutes = [
  {
    method: "POST",
    path: "/v1/payments/charge",
    protocol: "REST",
    auth: "OAuth2 · scope: payments:write",
  },
  {
    method: "POST",
    path: "/v1/legacy/CustomerLookup",
    protocol: "SOAP 1.1",
    auth: "mTLS + API key",
  },
];
