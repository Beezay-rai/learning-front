/**
 * In-browser workflow executor.
 *
 * Walks a `WorkflowDocument` (the same JSON the builder previews and saves)
 * from `startAt`, in the spirit of AWS Step Functions: Task states call saved
 * RestBuilder APIs through `/api/proxy`, data flows through InputPath /
 * ResultPath / OutputPath, Tasks retry and Catch, and every step is reported
 * as an execution-history event.
 */

import type { RestApiBuilderModel } from "@/services/apiServices/core/interface/restApiBuilderModel";
import {
  evaluateCondition,
  getPath,
  parseCondition,
  renderJsonTemplate,
  setPath,
} from "@/lib/invoke/dataPath";
import { InvokeError, invokeRestBuilder } from "@/lib/invoke/proxyInvoke";
import type {
  WorkflowDocument,
  WorkflowResourceRef,
  WorkflowStateJson,
} from "../schemas/workflowDocument";

/* ───────────────────────────── types ───────────────────────────── */

export type ExecutionStatus = "RUNNING" | "SUCCEEDED" | "FAILED" | "ABORTED";

export type ExecutionEventType =
  | "ExecutionStarted"
  | "StateEntered"
  | "StateExited"
  | "TaskScheduled"
  | "TaskSucceeded"
  | "TaskFailed"
  | "TaskRetry"
  | "TaskCaught"
  | "WaitStarted"
  | "MapIterationStarted"
  | "ExecutionSucceeded"
  | "ExecutionFailed"
  | "ExecutionAborted";

export interface ExecutionError {
  error: string;
  cause: string;
}

export interface ExecutionEvent {
  id: number;
  type: ExecutionEventType;
  timestamp: string;
  state?: string;
  input?: unknown;
  output?: unknown;
  error?: ExecutionError;
  /** Task request / response, retry attempt, wait info, … */
  detail?: Record<string, unknown>;
}

export interface ExecutionResult {
  status: Exclude<ExecutionStatus, "RUNNING">;
  output?: unknown;
  error?: ExecutionError;
  events: ExecutionEvent[];
  startedAt: string;
  stoppedAt: string;
}

export interface RunOptions {
  signal?: AbortSignal;
  onEvent?: (event: ExecutionEvent) => void;
  /** Load the full definition of a Task resource (url, params, headers, body). */
  resolveResource: (ref: WorkflowResourceRef) => Promise<RestApiBuilderModel>;
  /** Resolve when the user resumes a `Wait` state of type "event". */
  waitForEvent?: (state: string, eventName: string) => Promise<unknown>;
  /** Guard against loops. Default 500 state transitions. */
  maxSteps?: number;
}

export class StatesError extends Error {
  constructor(
    public readonly error: string,
    public readonly cause: string,
  ) {
    super(`${error}: ${cause}`);
    this.name = "StatesError";
  }
}

/* ──────────────────────────── helpers ──────────────────────────── */

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new StatesError("States.Aborted", "Execution was stopped"));
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, Math.max(0, ms));
    const onAbort = () => {
      clearTimeout(timer);
      reject(new StatesError("States.Aborted", "Execution was stopped"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });

/** ISO 8601 duration such as PT1H2M3.5S or P1D → milliseconds. */
export function parseIsoDuration(text: string): number {
  const match =
    /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(
      text.trim(),
    );
  if (!match || text.trim() === "P" || text.trim() === "PT") {
    throw new StatesError("States.Runtime", `Invalid ISO 8601 duration "${text}"`);
  }
  const [, d, h, m, s] = match.map((v) => Number(v ?? 0));
  return ((d * 24 + h) * 60 * 60 + m * 60 + s) * 1000;
}

const toStatesError = (err: unknown): StatesError => {
  if (err instanceof StatesError) return err;
  if (err instanceof InvokeError) return new StatesError(err.errorType, err.message);
  if (err instanceof DOMException && err.name === "AbortError") {
    return new StatesError("States.Timeout", "The task timed out");
  }
  return new StatesError(
    "States.TaskFailed",
    err instanceof Error ? err.message : String(err),
  );
};

/** Write `result` into `input` at `resultPath` (`$` replaces the input). */
const applyResultPath = (input: unknown, result: unknown, resultPath = "$") =>
  setPath(input, resultPath, result);

const select = (data: unknown, path: string | undefined) =>
  !path || path === "$" ? data : getPath(data, path);

/* ──────────────────────────── executor ─────────────────────────── */

export async function runWorkflow(
  doc: WorkflowDocument,
  input: unknown,
  options: RunOptions,
): Promise<ExecutionResult> {
  const { signal, onEvent, resolveResource, waitForEvent, maxSteps = 500 } = options;
  const events: ExecutionEvent[] = [];
  const startedAt = new Date().toISOString();
  const resources = new Map<number, Promise<RestApiBuilderModel>>();
  let steps = 0;

  const emit = (event: Omit<ExecutionEvent, "id" | "timestamp">) => {
    const full: ExecutionEvent = {
      ...event,
      id: events.length + 1,
      timestamp: new Date().toISOString(),
    };
    events.push(full);
    onEvent?.(full);
  };

  const loadResource = (ref: WorkflowResourceRef) => {
    if (!resources.has(ref.id)) resources.set(ref.id, resolveResource(ref));
    return resources.get(ref.id)!;
  };

  const getState = (name: string): WorkflowStateJson => {
    const state = doc.states[name];
    if (!state) throw new StatesError("States.Runtime", `State "${name}" does not exist`);
    return state;
  };

  const singleNext = (name: string, state: WorkflowStateJson): string | undefined => {
    if (Array.isArray(state.next)) {
      if (state.next.length > 1) {
        throw new StatesError(
          "States.Runtime",
          `"${name}" has ${state.next.length} outgoing arrows; use a Choice or Parallel state to branch`,
        );
      }
      return state.next[0];
    }
    return state.next;
  };

  /* ── Task ── */
  const runTask = async (
    name: string,
    state: WorkflowStateJson,
    stateInput: unknown,
  ): Promise<{ output: unknown; next?: string }> => {
    if (!state.resource) {
      throw new StatesError(
        "States.Runtime",
        `Task "${name}" has no RestBuilder API selected`,
      );
    }
    const definition = await loadResource(state.resource);
    const effectiveInput = select(stateInput, state.inputPath);
    const attempts = 1 + (state.retry?.maxAttempts ?? 0);
    const timeoutMs = (state.timeoutSeconds ?? 30) * 1000;

    let lastError: StatesError | undefined;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      if (signal?.aborted) throw new StatesError("States.Aborted", "Execution was stopped");
      const controller = new AbortController();
      const onAbort = () => controller.abort();
      signal?.addEventListener("abort", onAbort, { once: true });
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      emit({
        type: "TaskScheduled",
        state: name,
        input: effectiveInput,
        detail: { resource: state.resource, attempt },
      });
      try {
        const invocation = await invokeRestBuilder(
          definition,
          effectiveInput,
          state.parameters,
          controller.signal,
        );
        emit({
          type: "TaskSucceeded",
          state: name,
          output: invocation.output,
          detail: {
            request: invocation.request,
            status: invocation.response.status,
            durationMs: invocation.response.durationMs,
            attempt,
          },
        });
        const merged = applyResultPath(stateInput, invocation.output, state.resultPath);
        return { output: select(merged, state.outputPath), next: singleNext(name, state) };
      } catch (err) {
        if (signal?.aborted) throw new StatesError("States.Aborted", "Execution was stopped");
        lastError = toStatesError(err);
        emit({
          type: "TaskFailed",
          state: name,
          error: { error: lastError.error, cause: lastError.cause },
          detail: {
            attempt,
            ...(err instanceof InvokeError && err.result
              ? { status: err.result.status, body: err.result.body }
              : {}),
          },
        });
        if (attempt < attempts) {
          const backoff = (state.retry?.backoffMs ?? 1000) * 2 ** (attempt - 1);
          emit({ type: "TaskRetry", state: name, detail: { attempt: attempt + 1, backoffMs: backoff } });
          await sleep(backoff, signal);
        }
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
      }
    }

    const handler = state.catch?.find(
      (c) => c.errorEquals.includes("States.ALL") || c.errorEquals.includes(lastError!.error),
    );
    if (handler) {
      const errorOutput = { error: lastError!.error, cause: lastError!.cause };
      emit({ type: "TaskCaught", state: name, error: errorOutput, detail: { next: handler.next } });
      return { output: setPath(stateInput, "$.error", errorOutput), next: handler.next };
    }
    throw lastError!;
  };

  /* ── walk from a state until a terminal state ── */
  const runFrom = async (startAt: string, startInput: unknown): Promise<unknown> => {
    let current: string | undefined = startAt;
    let data = startInput;

    while (current) {
      if (signal?.aborted) throw new StatesError("States.Aborted", "Execution was stopped");
      if (++steps > maxSteps) {
        throw new StatesError(
          "States.Runtime",
          `Stopped after ${maxSteps} state transitions; check the workflow for a loop`,
        );
      }

      const name: string = current;
      const state = getState(name);
      emit({ type: "StateEntered", state: name, input: data });

      let output: unknown = data;
      let next: string | undefined;

      switch (state.type) {
        case "Start":
          next = singleNext(name, state);
          break;

        case "End":
        case "Succeed":
          next = undefined;
          break;

        case "Pass": {
          let result: unknown = data;
          if (state.result !== undefined && state.result !== "") {
            const template =
              typeof state.result === "string" ? state.result : JSON.stringify(state.result);
            result = renderJsonTemplate(template, data);
          }
          output = applyResultPath(data, result, state.resultPath);
          next = singleNext(name, state);
          break;
        }

        case "Task": {
          const res = await runTask(name, state, data);
          output = res.output;
          next = res.next;
          break;
        }

        case "Choice": {
          const choices = state.choices ?? [];
          const isDefault = (c: { condition: string }) => parseCondition(c.condition) === "default";
          const match =
            choices.find((c) => !isDefault(c) && evaluateCondition(c.condition, data)) ??
            choices.find(isDefault);
          if (!match) {
            throw new StatesError(
              "States.NoChoiceMatched",
              `No condition in "${name}" matched and there is no default branch`,
            );
          }
          next = match.next;
          break;
        }

        case "Parallel": {
          const branches = state.branches ?? [];
          output = await Promise.all(branches.map((branch) => runFrom(branch, data)));
          next = singleNext(name, state);
          break;
        }

        case "Map": {
          const items = getPath(data, state.itemsPath ?? "$");
          if (!Array.isArray(items)) {
            throw new StatesError(
              "States.Runtime",
              `Map "${name}": ${state.itemsPath ?? "$"} is not an array`,
            );
          }
          if (!state.iterator?.startAt) {
            throw new StatesError("States.Runtime", `Map "${name}" has no item processor start state`);
          }
          const variable = state.itemVariable || "item";
          const results = await Promise.all(
            items.map((item, index) => {
              emit({ type: "MapIterationStarted", state: name, input: item, detail: { index } });
              return runFrom(state.iterator!.startAt, { [variable]: item, index });
            }),
          );
          output = applyResultPath(data, results, state.resultPath);
          next = singleNext(name, state);
          break;
        }

        case "Wait": {
          const config = state.config ?? {};
          const waitType = String(config.waitType ?? "duration");
          if (waitType === "event") {
            const eventName = String(config.eventName ?? "");
            if (!waitForEvent) {
              throw new StatesError("States.Runtime", `Wait "${name}" needs an event but none can be sent`);
            }
            emit({ type: "WaitStarted", state: name, detail: { eventName } });
            const payload = await waitForEvent(name, eventName);
            if (payload !== undefined) output = setPath(data, "$.event", payload);
          } else {
            const ms =
              waitType === "timestamp"
                ? new Date(String(config.timestamp)).getTime() - Date.now()
                : parseIsoDuration(String(config.duration ?? "PT0S"));
            emit({ type: "WaitStarted", state: name, detail: { waitType, ms: Math.max(0, ms) } });
            await sleep(ms, signal);
          }
          next = singleNext(name, state);
          break;
        }

        case "Fail": {
          const config = state.config ?? {};
          throw new StatesError(String(config.error ?? "States.Fail"), String(config.cause ?? ""));
        }

        default:
          throw new StatesError("States.Runtime", `Unsupported state type "${state.type}"`);
      }

      emit({ type: "StateExited", state: name, output });
      data = output;
      current = next;
    }

    return data;
  };

  emit({ type: "ExecutionStarted", input });
  try {
    if (!doc.startAt) throw new StatesError("States.Runtime", "The workflow has no start state");
    const output = await runFrom(doc.startAt, input);
    emit({ type: "ExecutionSucceeded", output });
    return { status: "SUCCEEDED", output, events, startedAt, stoppedAt: new Date().toISOString() };
  } catch (err) {
    const error = toStatesError(err);
    const aborted = error.error === "States.Aborted";
    emit({
      type: aborted ? "ExecutionAborted" : "ExecutionFailed",
      error: { error: error.error, cause: error.cause },
    });
    return {
      status: aborted ? "ABORTED" : "FAILED",
      error: { error: error.error, cause: error.cause },
      events,
      startedAt,
      stoppedAt: new Date().toISOString(),
    };
  }
}
