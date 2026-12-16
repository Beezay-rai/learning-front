"use client";

import { useCallback, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { coreApi } from "@/lib/apis";
import { coreAPIRoutes } from "@/services/apiServices/core/coreApiRoutes";
import type { ApiDataResponse } from "@/common/types/api";
import type { RestApiBuilderModel } from "@/services/apiServices/core/interface/restApiBuilderModel";
import type { WorkflowDocument, WorkflowResourceRef } from "../schemas/workflowDocument";
import {
  runWorkflow,
  StatesError,
  type ExecutionEvent,
  type ExecutionResult,
  type ExecutionStatus,
} from "./executor";

export type NodeRunStatus = "running" | "succeeded" | "failed" | "caught" | "waiting";

/** Per-state status derived from an event history (live run or replay). */
export function statusByState(events: ExecutionEvent[]): Record<string, NodeRunStatus> {
  const status: Record<string, NodeRunStatus> = {};
  for (const event of events) {
    if (!event.state) {
      if (event.type === "ExecutionFailed" || event.type === "ExecutionAborted") {
        for (const [name, value] of Object.entries(status)) {
          if (value === "running" || value === "waiting") status[name] = "failed";
        }
      }
      continue;
    }
    switch (event.type) {
      case "StateEntered":
        status[event.state] = "running";
        break;
      case "WaitStarted":
        status[event.state] = "waiting";
        break;
      case "StateExited":
        if (status[event.state] !== "caught") status[event.state] = "succeeded";
        break;
      case "TaskCaught":
        status[event.state] = "caught";
        break;
    }
  }
  return status;
}

const RING: Record<NodeRunStatus, string> = {
  running: "#3b82f6",
  waiting: "#eab308",
  succeeded: "#16a34a",
  failed: "#ef4444",
  caught: "#f97316",
};

/** Wrapper style for a canvas node in a given run status. */
export const runStatusStyle = (status?: NodeRunStatus): CSSProperties | undefined =>
  status
    ? {
        borderRadius: 12,
        boxShadow: `0 0 0 3px ${RING[status]}, 0 0 18px ${RING[status]}55`,
        transition: "box-shadow 0.2s ease",
      }
    : undefined;

export const RUN_STATUS_COLOR = RING;

interface PendingWait {
  state: string;
  eventName: string;
  resolve: (payload: unknown) => void;
}

/** Loads a saved RestBuilder API with its params/headers (cached like the edit page). */
export function useResolveRestResource() {
  const queryClient = useQueryClient();
  return useCallback(
    async (ref: Pick<WorkflowResourceRef, "id"> & { name?: string }) => {
      const response = await queryClient.fetchQuery({
        queryKey: ["core", "restApiBuilder", ref.id],
        queryFn: async () =>
          (
            await coreApi.get<ApiDataResponse<RestApiBuilderModel>>(
              `${coreAPIRoutes.builder.restApi}/${ref.id}`,
            )
          ).data,
        staleTime: 30_000,
      });
      if (!response?.data) throw new Error(`RestBuilder API ${ref.name || ref.id} was not found`);
      return response.data;
    },
    [queryClient],
  );
}

export function useWorkflowRunner() {
  const [status, setStatus] = useState<ExecutionStatus | "IDLE">("IDLE");
  const [events, setEvents] = useState<ExecutionEvent[]>([]);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [pendingWait, setPendingWait] = useState<PendingWait | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const resolveResource = useResolveRestResource();

  const run = useCallback(
    async (doc: WorkflowDocument, input: unknown) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setEvents([]);
      setResult(null);
      setPendingWait(null);
      setStatus("RUNNING");

      const outcome = await runWorkflow(doc, input, {
        signal: controller.signal,
        resolveResource,
        onEvent: (event) => setEvents((prev) => [...prev, event]),
        waitForEvent: (state, eventName) =>
          new Promise((resolve, reject) => {
            setPendingWait({
              state,
              eventName,
              resolve: (payload) => {
                setPendingWait(null);
                resolve(payload);
              },
            });
            controller.signal.addEventListener("abort", () => reject(new StatesError("States.Aborted", "Execution was stopped")), {
              once: true,
            });
          }),
      });

      setPendingWait(null);
      setResult(outcome);
      setStatus(outcome.status);
      return outcome;
    },
    [resolveResource],
  );

  const stop = useCallback(() => controllerRef.current?.abort(), []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setStatus("IDLE");
    setEvents([]);
    setResult(null);
    setPendingWait(null);
  }, []);

  return { status, events, result, pendingWait, run, stop, reset };
}
