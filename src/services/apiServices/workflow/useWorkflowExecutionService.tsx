/**
 * useWorkflowExecutionService
 *
 * Execution history for workflows, kept in localStorage next to the workflow
 * definitions (see useWorkflowService). Each record stores the document and
 * canvas that ran, so a run can be replayed later even if the workflow changed.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Edge, Node } from "@xyflow/react";
import type { OrchestratorPaginatedResponse } from "../orchestrator/types";
import type {
  ExecutionError,
  ExecutionEvent,
  ExecutionResult,
} from "@/app/(protected)/workflow/lib/executor";
import type { WorkflowDocument } from "@/app/(protected)/workflow/schemas/workflowDocument";

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  workflowName: string;
  status: ExecutionResult["status"];
  input: unknown;
  output?: unknown;
  error?: ExecutionError;
  events: ExecutionEvent[];
  startedAt: string;
  stoppedAt: string;
  document: WorkflowDocument;
  canvasSnapshot: { nodes: Node[]; edges: Edge[] };
  /** canvas node id → state name, to colour the replay canvas */
  stateNames: Record<string, string>;
}

export type WorkflowExecutionRequest = Omit<WorkflowExecution, "id">;

const LS_KEY = "flowx_workflow_executions";
/** Keep localStorage small: newest runs per workflow, capped history size. */
const MAX_PER_WORKFLOW = 25;
const MAX_EVENTS = 500;

function loadAll(): WorkflowExecution[] {
  try {
    if (typeof window === "undefined") return [];
    return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]") as WorkflowExecution[];
  } catch {
    return [];
  }
}

function saveAll(items: WorkflowExecution[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(items));
  } catch {
    /* storage full or unavailable */
  }
}

const delay = (ms = 150) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const getExecutions = async (params: {
  workflowId: string;
  page?: number;
  pageSize?: number;
}): Promise<OrchestratorPaginatedResponse<WorkflowExecution>> => {
  await delay();
  let items = loadAll()
    .filter((e) => e.workflowId === params.workflowId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const total = items.length;
  if (params.page && params.pageSize) {
    const start = (params.page - 1) * params.pageSize;
    items = items.slice(start, start + params.pageSize);
  }
  return { items, total };
};

const getExecutionById = async (id: string): Promise<WorkflowExecution> => {
  await delay();
  const found = loadAll().find((e) => e.id === id);
  if (!found) throw new Error(`Execution ${id} not found`);
  return found;
};

const createExecution = async (payload: WorkflowExecutionRequest) => {
  const record: WorkflowExecution = {
    ...payload,
    events: payload.events.slice(-MAX_EVENTS),
    id: `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  };
  const others = loadAll();
  const sameWorkflow = others
    .filter((e) => e.workflowId === payload.workflowId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, MAX_PER_WORKFLOW - 1)
    .map((e) => e.id);
  saveAll([
    record,
    ...others.filter((e) => e.workflowId !== payload.workflowId || sameWorkflow.includes(e.id)),
  ]);
  return record;
};

const deleteExecution = async (id: string) => {
  await delay();
  saveAll(loadAll().filter((e) => e.id !== id));
};

const KEYS = {
  all: ["workflowExecutions"] as const,
  list: (params: object) => ["workflowExecutions", "list", params] as const,
  byId: (id: string) => ["workflowExecutions", id] as const,
};

export default function useWorkflowExecutionService() {
  const queryClient = useQueryClient();

  const useGetExecutions = (params: { workflowId: string; page?: number; pageSize?: number }) =>
    useQuery({
      queryKey: KEYS.list(params),
      queryFn: () => getExecutions(params),
      enabled: !!params.workflowId,
    });

  const useGetExecutionById = (id: string) =>
    useQuery({
      queryKey: KEYS.byId(id),
      queryFn: () => getExecutionById(id),
      enabled: !!id,
    });

  const useCreateExecution = () =>
    useMutation({
      mutationFn: createExecution,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: KEYS.all }),
    });

  const useDeleteExecution = () =>
    useMutation({
      mutationFn: deleteExecution,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: KEYS.all }),
    });

  return { useGetExecutions, useGetExecutionById, useCreateExecution, useDeleteExecution };
}
