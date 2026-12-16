/**
 * In-browser mediation runtime for the API designer's "Try it" console.
 *
 * Runs a compiled resource (`ApiResourceDocument`) against a test request:
 * the in-sequence mediators run in order over a message context; any error
 * switches to the fault sequence (with `$.vars.error` set), like WSO2.
 */

import type { RestApiBuilderModel } from "@/services/apiServices/core/interface/restApiBuilderModel";
import {
  evaluateCondition,
  getPath,
  renderJsonTemplate,
  renderTemplate,
  setPath,
} from "@/lib/invoke/dataPath";
import { InvokeError, invokeRestBuilder } from "@/lib/invoke/proxyInvoke";
import type { ExecutionResult } from "../../workflow/lib/executor";
import type {
  ApiDocument,
  ApiResourceDocument,
  MediatorConfigMap,
  MediatorStep,
} from "../mediators/types";

export interface MessageContext {
  request: { method: string; path: string };
  pathParams: Record<string, string>;
  query: Record<string, string>;
  headers: Record<string, string>;
  body: unknown;
  vars: Record<string, unknown>;
  response: { headers: Record<string, string> };
}

export interface TestRequest {
  method: string;
  /** Full path including the API context and an optional query string */
  path: string;
  headers: Record<string, string>;
  body: unknown;
}

export interface MediationResponse {
  status: number;
  headers: Record<string, string>;
  body: unknown;
}

export type TraceStatus = "ok" | "error";

export interface TraceEntry {
  id: number;
  nodeId?: string;
  name: string;
  kind: MediatorStep["kind"] | "Request" | "Response";
  sequence: "in" | "fault";
  status: TraceStatus;
  durationMs: number;
  message?: string;
  detail?: Record<string, unknown>;
}

export interface MediationResult {
  response: MediationResponse;
  trace: TraceEntry[];
  faulted: boolean;
  context: MessageContext;
}

export interface MediationDeps {
  resolveResource: (id: number) => Promise<RestApiBuilderModel>;
  runWorkflow: (workflowId: string, input: unknown) => Promise<ExecutionResult>;
  signal?: AbortSignal;
  onTrace?: (entry: TraceEntry) => void;
}

export class MediationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 500,
  ) {
    super(message);
    this.name = "MediationError";
  }
}

/* ───────────────────────── resource matching ───────────────────────── */

const trimSlashes = (s: string) => s.replace(/^\/+|\/+$/g, "");

/** Match a template such as `/{id}/items` against a path; returns path params. */
export function matchTemplate(template: string, path: string): Record<string, string> | null {
  const t = trimSlashes(template).split("/").filter(Boolean);
  const p = trimSlashes(path).split("/").filter(Boolean);
  const wildcard = t[t.length - 1] === "*";
  if (wildcard) t.pop();
  if (wildcard ? p.length < t.length : p.length !== t.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < t.length; i++) {
    const m = /^\{(\w+)\}$/.exec(t[i]);
    if (m) params[m[1]] = decodeURIComponent(p[i]);
    else if (t[i] !== p[i]) return null;
  }
  return params;
}

export function matchResource(
  doc: ApiDocument,
  method: string,
  fullPath: string,
): { resource: ApiResourceDocument; pathParams: Record<string, string>; query: Record<string, string> } | null {
  const [pathPart, queryPart = ""] = fullPath.split("?");
  const context = "/" + trimSlashes(doc.context);
  const normalized = "/" + trimSlashes(pathPart);
  if (context !== "/" && normalized !== context && !normalized.startsWith(`${context}/`)) return null;
  const rest = context === "/" ? normalized : normalized.slice(context.length) || "/";
  const query = Object.fromEntries(new URLSearchParams(queryPart));
  for (const resource of doc.resources) {
    if (resource.method !== method.toUpperCase()) continue;
    const pathParams = matchTemplate(resource.uriTemplate, rest);
    if (pathParams) return { resource, pathParams, query };
  }
  return null;
}

/* ────────────────────────────── runtime ────────────────────────────── */

const TYPE_OF = (value: unknown) =>
  Array.isArray(value) ? "array" : value === null ? "null" : typeof value;

class Responded {
  constructor(public readonly response: MediationResponse) {}
}

export async function runMediation(
  resource: ApiResourceDocument,
  request: TestRequest,
  match: { pathParams: Record<string, string>; query: Record<string, string> },
  deps: MediationDeps,
): Promise<MediationResult> {
  const trace: TraceEntry[] = [];
  /** errors already written to the trace by the step that raised them */
  const recorded = new WeakSet<object>();
  const ctx: MessageContext = {
    request: { method: request.method.toUpperCase(), path: request.path.split("?")[0] },
    pathParams: match.pathParams,
    query: match.query,
    headers: Object.fromEntries(Object.entries(request.headers).map(([k, v]) => [k.toLowerCase(), v])),
    body: request.body,
    vars: {},
    response: { headers: {} },
  };

  const record = (entry: Omit<TraceEntry, "id">) => {
    const full = { ...entry, id: trace.length + 1 };
    trace.push(full);
    deps.onTrace?.(full);
  };

  const finalBody = (body: unknown): MediationResponse => {
    const headers = { ...ctx.response.headers };
    if (body !== null && typeof body === "object" && !Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
      headers["Content-Type"] = "application/json";
    }
    return { status: 200, headers, body };
  };

  const runStep = async (step: MediatorStep, sequence: "in" | "fault"): Promise<void> => {
    if (deps.signal?.aborted) throw new MediationError("Aborted", "The test request was stopped", 499);
    const started = performance.now();
    const done = (message?: string, detail?: Record<string, unknown>) =>
      record({
        nodeId: step.id,
        name: step.name,
        kind: step.kind,
        sequence,
        status: "ok",
        durationMs: Math.round(performance.now() - started),
        message,
        detail,
      });

    try {
      switch (step.kind) {
        case "Log": {
          const c = step.config as MediatorConfigMap["Log"];
          done(`[${c.level}] ${renderTemplate(c.message, ctx)}`);
          return;
        }
        case "Property": {
          const c = step.config as MediatorConfigMap["Property"];
          if (c.action === "remove") delete ctx.vars[c.name];
          else ctx.vars[c.name] = renderJsonTemplate(c.value, ctx);
          done(`${c.action} $.vars.${c.name}`, { value: ctx.vars[c.name] });
          return;
        }
        case "Validate": {
          const c = step.config as MediatorConfigMap["Validate"];
          const problems: string[] = [];
          for (const rule of c.rules) {
            if (!rule.key) continue;
            const value = getPath(ctx, rule.key);
            if (value === undefined || value === null) problems.push(`${rule.key} is required`);
            else if (rule.value !== "any" && TYPE_OF(value) !== rule.value) {
              problems.push(`${rule.key} must be ${rule.value} (got ${TYPE_OF(value)})`);
            }
          }
          if (problems.length) throw new MediationError("ValidationError", problems.join("; "), 400);
          done(`${c.rules.length} rule(s) passed`);
          return;
        }
        case "PayloadFactory": {
          const c = step.config as MediatorConfigMap["PayloadFactory"];
          ctx.body = renderJsonTemplate(c.template, ctx);
          if (c.contentType) ctx.response.headers["Content-Type"] = c.contentType;
          done("Body replaced", { body: ctx.body });
          return;
        }
        case "Header": {
          const c = step.config as MediatorConfigMap["Header"];
          if (c.action === "remove") delete ctx.response.headers[c.name];
          else ctx.response.headers[c.name] = renderTemplate(c.value, ctx);
          done(`${c.action} ${c.name}`);
          return;
        }
        case "Filter": {
          const c = step.config as MediatorConfigMap["Filter"];
          const passed = evaluateCondition(c.condition, ctx);
          done(`${c.condition} → ${passed ? "then" : "else"}`);
          await runList((passed ? step.then : step.else) ?? [], sequence);
          return;
        }
        case "Call": {
          const c = step.config as MediatorConfigMap["Call"];
          if (!c.resourceId) throw new MediationError("ConfigError", "No RestBuilder API selected", 500);
          const def = await deps.resolveResource(c.resourceId);
          const parameters = Object.fromEntries(
            c.parameters.filter((p) => p.key.trim()).map((p) => [p.key.trim(), renderTemplate(p.value, ctx)]),
          );
          const input = getPath(ctx, c.inputPath || "$.body");
          const invocation = await invokeRestBuilder(def, input, parameters, deps.signal);
          Object.assign(ctx, setPath(ctx, c.resultPath || "$.body", invocation.output));
          done(`${invocation.request.method} ${invocation.request.url} → ${invocation.response.status}`, {
            request: invocation.request,
            status: invocation.response.status,
            durationMs: invocation.response.durationMs,
          });
          return;
        }
        case "CallWorkflow": {
          const c = step.config as MediatorConfigMap["CallWorkflow"];
          if (!c.workflowId) throw new MediationError("ConfigError", "No workflow selected", 500);
          const result = await deps.runWorkflow(c.workflowId, getPath(ctx, c.inputPath || "$.body"));
          if (result.status !== "SUCCEEDED") {
            throw new MediationError(
              result.error?.error ?? "WorkflowFailed",
              result.error?.cause || `Workflow ${c.workflow || c.workflowId} ${result.status.toLowerCase()}`,
              502,
            );
          }
          Object.assign(ctx, setPath(ctx, c.resultPath || "$.body", result.output));
          done(`Workflow ${c.workflow || c.workflowId} succeeded`, { events: result.events.length });
          return;
        }
        case "Respond": {
          const c = step.config as MediatorConfigMap["Respond"];
          for (const h of c.headers) if (h.key.trim()) ctx.response.headers[h.key.trim()] = renderTemplate(h.value, ctx);
          const body = c.body?.trim() ? renderJsonTemplate(c.body, ctx) : ctx.body;
          const response = { ...finalBody(body), status: Number(c.status) || 200 };
          done(`${response.status}`);
          throw new Responded(response);
        }
        case "Fault": {
          const c = step.config as MediatorConfigMap["Fault"];
          const body = { error: c.error, message: renderTemplate(c.message, ctx) };
          const response = { ...finalBody(body), status: Number(c.status) || 500 };
          done(`${response.status} ${c.error}`);
          throw new Responded(response);
        }
      }
    } catch (err) {
      if (err instanceof Responded) throw err;
      const error =
        err instanceof MediationError
          ? err
          : err instanceof InvokeError
            ? new MediationError(err.errorType, err.message, 502)
            : new MediationError(
                err instanceof DOMException && err.name === "AbortError" ? "Aborted" : "MediationError",
                err instanceof Error ? err.message : String(err),
              );
      if (!recorded.has(error)) {
        recorded.add(error);
        record({
          nodeId: step.id,
          name: step.name,
          kind: step.kind,
          sequence,
          status: "error",
          durationMs: Math.round(performance.now() - started),
          message: `${error.code}: ${error.message}`,
        });
      }
      throw error;
    }
  };

  const runList = async (steps: MediatorStep[], sequence: "in" | "fault") => {
    for (const step of steps) await runStep(step, sequence);
  };

  record({ name: `${ctx.request.method} ${request.path}`, kind: "Request", sequence: "in", status: "ok", durationMs: 0, detail: { pathParams: ctx.pathParams, query: ctx.query } });

  let response: MediationResponse;
  let faulted = false;
  try {
    await runList(resource.inSequence, "in");
    response = finalBody(ctx.body);
    record({ name: "No Respond mediator: returned the current body", kind: "Response", sequence: "in", status: "ok", durationMs: 0 });
  } catch (err) {
    if (err instanceof Responded) {
      response = err.response;
    } else {
      faulted = true;
      const error = err as MediationError;
      ctx.vars.error = { error: error.code, cause: error.message, status: error.status };
      try {
        await runList(resource.faultSequence, "fault");
        response = { ...finalBody({ error: error.code, cause: error.message }), status: error.status };
      } catch (faultErr) {
        if (faultErr instanceof Responded) response = faultErr.response;
        else {
          const inner = faultErr as MediationError;
          response = { ...finalBody({ error: inner.code, cause: inner.message }), status: 500 };
        }
      }
    }
  }

  return { response, trace, faulted, context: ctx };
}
