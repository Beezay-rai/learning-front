import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { orchestratorApi } from "@/lib/apis";
import {
  ApiDataResponse,
  ProductApiEndpoint,
  ProductApiSpec,

} from "./types";
import { orchestratorApiRoutes } from "./orchestratorApiRoutes";
import { ORCHESTRATOR_QUERY_KEYS } from "./queryKeys";

const getProductApiEndpoints = async (productId: number, versionId: number) =>
  (
    await orchestratorApi.get<ApiDataResponse<ProductApiEndpoint[]>>(
      orchestratorApiRoutes.endpoints(productId, versionId),
    )
  ).data;

const addProductApiEndpoint = async ({
  productId,
  versionId,
  payload,
}: {
  productId: number;
  versionId: number;
  payload: Omit<
    ProductApiEndpoint,
    "id" | "productVersionId" | "isDeprecated"
  >;
}) =>
  (
    await orchestratorApi.post<ApiDataResponse<ProductApiEndpoint>>(
      orchestratorApiRoutes.endpoints(productId, versionId),
      payload,
    )
  ).data;

const updateProductApiEndpoint = async ({
  productId,
  versionId,
  id,
  payload,
}: {
  productId: number;
  versionId: number;
  id: number;
  payload: Omit<
    ProductApiEndpoint,
    "id" | "productVersionId" | "isDeprecated"
  >;
}) =>
  (
    await orchestratorApi.put<ApiDataResponse<ProductApiEndpoint>>(
      orchestratorApiRoutes.endpointById(productId, versionId, id),
      payload,
    )
  ).data;

const deleteProductApiEndpoint = async ({
  productId,
  versionId,
  id,
}: {
  productId: number;
  versionId: number;
  id: number;
}) =>
  (
    await orchestratorApi.delete<ApiDataResponse<null>>(
      orchestratorApiRoutes.endpointById(productId, versionId, id),
    )
  ).data;

const getProductApiEndpointById = async (
  productId: number,
  versionId: number,
  endpointId: number,
) =>
  (
    await orchestratorApi.get<ApiDataResponse<ProductApiEndpoint>>(
      orchestratorApiRoutes.endpointById(productId, versionId, endpointId),
    )
  ).data;

const getProductApiSpec = async (productId: number, versionId: number) =>
  (
    await orchestratorApi.get<ApiDataResponse<ProductApiSpec>>(
      orchestratorApiRoutes.apiSpec(productId, versionId),
    )
  ).data;

const updateProductApiSpec = async ({
  productId,
  versionId,
  payload,
}: {
  productId: number;
  versionId: number;
  payload: ProductApiSpec;
}) =>
  (
    await orchestratorApi.put<ApiDataResponse<ProductApiSpec>>(
      orchestratorApiRoutes.apiSpec(productId, versionId),
      payload,
    )
  ).data;

export const useGetProductApiEndpoints = (productId: number, versionId: number) =>
  useQuery({
    queryKey: ORCHESTRATOR_QUERY_KEYS.endpoints(productId, versionId),
    queryFn: () => getProductApiEndpoints(productId, versionId),
    enabled: !!productId && !!versionId,
  });

export const useAddProductApiEndpoint = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addProductApiEndpoint,
    onSuccess: (_, vars) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.endpoints(vars.productId, vars.versionId),
      }),
  });
};

export const useUpdateProductApiEndpoint = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProductApiEndpoint,
    onSuccess: (_, vars) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.endpoints(vars.productId, vars.versionId),
      }),
  });
};

export const useDeleteProductApiEndpoint = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProductApiEndpoint,
    onSuccess: (_, vars) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.endpoints(vars.productId, vars.versionId),
      }),
  });
};

export const useGetProductApiEndpointById = (
  productId: number,
  versionId: number,
  endpointId: number,
) =>
  useQuery({
    queryKey: ORCHESTRATOR_QUERY_KEYS.endpointById(productId, versionId, endpointId),
    queryFn: () =>
      getProductApiEndpointById(productId, versionId, endpointId),
    enabled: !!productId && !!versionId && !!endpointId,
  });

export const useGetProductApiSpec = (productId: number, versionId: number) =>
  useQuery({
    queryKey: ORCHESTRATOR_QUERY_KEYS.apiSpec(productId, versionId),
    queryFn: () => getProductApiSpec(productId, versionId),
    enabled: !!productId && !!versionId,
  });

export const useUpdateProductApiSpec = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProductApiSpec,
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.apiSpec(vars.productId, vars.versionId),
      });
    },
  });
};
