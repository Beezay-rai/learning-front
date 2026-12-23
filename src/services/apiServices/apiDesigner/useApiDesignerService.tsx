/**
 * useApiDesignerService
 *
 * API definitions built in the API designer (WSO2-style APIs with per-resource
 * mediation flows). Kept in localStorage like workflows until a backend
 * exists; the paging shape matches the orchestrator so it can move there.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { OrchestratorPaginatedResponse } from "../orchestrator/types";
import type {
  ApiDefinition,
  ApiDefinitionRequest,
  ApiResource,
} from "@/app/(protected)/api-designer/mediators/types";

const LS_KEY = "flowx_api_definitions";

function loadAll(): ApiDefinition[] {
  try {
    if (typeof window === "undefined") return [];
    return JSON.parse(localStorage.getItem(LS_KEY) ?? "[]") as ApiDefinition[];
  } catch {
    return [];
  }
}

function saveAll(items: ApiDefinition[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(items));
}

const delay = (ms = 150) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const normalizeContext = (context: string) => "/" + context.trim().replace(/^\/+|\/+$/g, "");

function assertUniqueContext(all: ApiDefinition[], def: { id?: string; context: string; version: string }) {
  const clash = all.find(
    (d) => d.id !== def.id && d.context === def.context && d.version === def.version,
  );
  if (clash) throw new Error(`"${clash.name}" already uses ${def.context} v${def.version}`);
}

const getApiDefinitions = async (params?: {
  page?: number;
  pageSize?: number;
  search?: string;
}): Promise<OrchestratorPaginatedResponse<ApiDefinition>> => {
  await delay();
  let items = loadAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (params?.search) {
    const q = params.search.toLowerCase();
    items = items.filter((d) => d.name.toLowerCase().includes(q) || d.context.toLowerCase().includes(q));
  }
  const total = items.length;
  if (params?.page && params?.pageSize) {
    const start = (params.page - 1) * params.pageSize;
    items = items.slice(start, start + params.pageSize);
  }
  return { items, total };
};

const getApiDefinitionById = async (id: string): Promise<ApiDefinition> => {
  await delay();
  const found = loadAll().find((d) => d.id === id);
  if (!found) throw new Error(`API ${id} not found`);
  return found;
};

const createApiDefinition = async (
  payload: ApiDefinitionRequest & { resources: ApiResource[] },
): Promise<ApiDefinition> => {
  await delay();
  const all = loadAll();
  const now = new Date().toISOString();
  const def: ApiDefinition = {
    ...payload,
    context: normalizeContext(payload.context),
    id: `api-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
  };
  assertUniqueContext(all, def);
  saveAll([...all, def]);
  return def;
};

/** Update details and/or resources; omitted fields are kept. */
const updateApiDefinition = async ({
  id,
  payload,
}: {
  id: string;
  payload: Partial<ApiDefinitionRequest> & { resources?: ApiResource[] };
}): Promise<ApiDefinition> => {
  await delay(80);
  const all = loadAll();
  const index = all.findIndex((d) => d.id === id);
  if (index === -1) throw new Error(`API ${id} not found`);
  const updated: ApiDefinition = {
    ...all[index],
    ...payload,
    context: normalizeContext(payload.context ?? all[index].context),
    updatedAt: new Date().toISOString(),
  };
  assertUniqueContext(all, updated);
  all[index] = updated;
  saveAll(all);
  return updated;
};

const deleteApiDefinition = async (id: string) => {
  await delay();
  saveAll(loadAll().filter((d) => d.id !== id));
};

const KEYS = {
  all: ["apiDefinitions"] as const,
  list: (params?: object) => ["apiDefinitions", "list", params] as const,
  byId: (id: string) => ["apiDefinitions", id] as const,
};

export default function useApiDesignerService() {
  const queryClient = useQueryClient();

  const useGetApiDefinitions = (params?: { page?: number; pageSize?: number; search?: string }) =>
    useQuery({ queryKey: KEYS.list(params), queryFn: () => getApiDefinitions(params) });

  const useGetApiDefinitionById = (id: string) =>
    useQuery({ queryKey: KEYS.byId(id), queryFn: () => getApiDefinitionById(id), enabled: !!id });

  const useCreateApiDefinition = () =>
    useMutation({
      mutationFn: createApiDefinition,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: KEYS.all }),
    });

  const useUpdateApiDefinition = () =>
    useMutation({
      mutationFn: updateApiDefinition,
      onSuccess: (updated) => {
        queryClient.setQueryData(KEYS.byId(updated.id), updated);
        queryClient.invalidateQueries({ queryKey: ["apiDefinitions", "list"] });
      },
    });

  const useDeleteApiDefinition = () =>
    useMutation({
      mutationFn: deleteApiDefinition,
      onSuccess: () => queryClient.invalidateQueries({ queryKey: KEYS.all }),
    });

  return {
    useGetApiDefinitions,
    useGetApiDefinitionById,
    useCreateApiDefinition,
    useUpdateApiDefinition,
    useDeleteApiDefinition,
  };
}
