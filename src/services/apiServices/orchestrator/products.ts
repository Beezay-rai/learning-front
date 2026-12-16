import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { orchestratorApi } from "@/lib/apis";
import { PaginationRequest } from "@/common/types/api";
import {
  Product,
  OrchestratorPaginatedResponse,
  ApiDataResponse,
} from "./types";
import { orchestratorApiRoutes } from "./orchestratorApiRoutes";
import { ORCHESTRATOR_QUERY_KEYS } from "./queryKeys";

const getProducts = async (pagination?: PaginationRequest) =>
  (
    await orchestratorApi.get<ApiDataResponse<OrchestratorPaginatedResponse<Product>>>(
      orchestratorApiRoutes.products,
      {
        axios_config: { params: pagination },
      },
    )
  ).data;

const getProductById = async (id: number) =>
  (
    await orchestratorApi.get<ApiDataResponse<Product>>(
      orchestratorApiRoutes.productById(id),
    )
  ).data;

const addProduct = async (payload: Pick<Product, "name" | "description">) =>
  (
    await orchestratorApi.post<ApiDataResponse<Product>>(
      orchestratorApiRoutes.products,
      payload,
    )
  ).data;

const updateProduct = async ({
  id,
  payload,
}: {
  id: number;
  payload: Pick<Product, "name" | "description">;
}) =>
  (
    await orchestratorApi.put<ApiDataResponse<Product>>(
      orchestratorApiRoutes.productById(id),
      payload,
    )
  ).data;

const deleteProduct = async (id: number) =>
  (
    await orchestratorApi.delete<ApiDataResponse<null>>(
      orchestratorApiRoutes.productById(id),
    )
  ).data;

export const useGetApiProducts = (
  pagination?: PaginationRequest,
  options?: Omit<
    UseQueryOptions<ApiDataResponse<OrchestratorPaginatedResponse<Product>>, Error>,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: [...ORCHESTRATOR_QUERY_KEYS.products, pagination],
    queryFn: () => getProducts(pagination),
    ...options,
  });

export const useGetApiProductById = (id: number) =>
  useQuery({
    queryKey: ORCHESTRATOR_QUERY_KEYS.productById(id),
    queryFn: () => getProductById(id),
  });

export const useAddApiProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addProduct,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ORCHESTRATOR_QUERY_KEYS.products }),
  });
};

export const useUpdateApiProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProduct,
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ORCHESTRATOR_QUERY_KEYS.products });
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.productById(vars.id),
      });
    },
  });
};

export const useDeleteApiProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ORCHESTRATOR_QUERY_KEYS.products });
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.productById(id),
      });
    },
  });
};
