import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { orchestratorApi } from "@/lib/apis";
import {
  OrchestratorPaginatedResponse,
  ApiDataResponse,
  ProductInfo,
  ProductInfoRequest,
  RevokeProductInfoKeyRequest,
} from "./types";
import { orchestratorApiRoutes } from "./orchestratorApiRoutes";
import { ORCHESTRATOR_QUERY_KEYS } from "./queryKeys";

const getProductInfoList = async (productId: number) =>
  (
    await orchestratorApi.get<
      ApiDataResponse<OrchestratorPaginatedResponse<ProductInfo>>
    >(orchestratorApiRoutes.productInfo(productId))
  ).data;

const getProductInfoById = async (productId: number, infoId: number) =>
  (
    await orchestratorApi.get<ApiDataResponse<ProductInfo>>(
      orchestratorApiRoutes.productInfoById(productId, infoId),
    )
  ).data;

const addProductInfo = async ({
  productId,
  payload,
}: {
  productId: number;
  payload: ProductInfoRequest;
}) =>
  (
    await orchestratorApi.post<
      ApiDataResponse<OrchestratorPaginatedResponse<ProductInfo>>
    >(orchestratorApiRoutes.productInfo(productId), payload)
  ).data;

const updateProductInfo = async ({
  productId,
  infoId,
  payload,
}: {
  productId: number;
  infoId: number;
  payload: ProductInfoRequest;
}) =>
  (
    await orchestratorApi.put<ApiDataResponse<ProductInfo>>(
      orchestratorApiRoutes.productInfoById(productId, infoId),
      payload,
    )
  ).data;

const deleteProductInfo = async ({
  productId,
  infoId,
}: {
  productId: number;
  infoId: number;
}) =>
  (
    await orchestratorApi.delete<ApiDataResponse<null>>(
      orchestratorApiRoutes.productInfoById(productId, infoId),
    )
  ).data;

const revokeProductInfoKey = async ({
  productId,
  infoId,
  payload,
}: {
  productId: number;
  infoId: number;
  payload?: RevokeProductInfoKeyRequest;
}) =>
  (
    await orchestratorApi.post<ApiDataResponse<ProductInfo>>(
      orchestratorApiRoutes.revokeProductInfoKey(productId, infoId),
      payload ?? {},
    )
  ).data;

export const useGetProductInfoList = (productId: number) =>
  useQuery({
    queryKey: ORCHESTRATOR_QUERY_KEYS.productInfo(productId),
    queryFn: () => getProductInfoList(productId),
    enabled: !!productId,
  });

export const useGetProductInfoById = (
  productId: number,
  infoId: number,
  options?: Omit<
    UseQueryOptions<ApiDataResponse<ProductInfo>, Error>,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: ORCHESTRATOR_QUERY_KEYS.productInfoById(productId, infoId),
    queryFn: () => getProductInfoById(productId, infoId),
    enabled: !!productId && !!infoId,
    ...options,
  });

export const useAddProductInfo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addProductInfo,
    onSuccess: (_, vars) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.productInfo(vars.productId),
      }),
  });
};

export const useUpdateProductInfo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProductInfo,
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.productInfo(vars.productId),
      });
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.productInfoById(vars.productId, vars.infoId),
      });
    },
  });
};

export const useDeleteProductInfo = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProductInfo,
    onSuccess: (_, vars) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.productInfo(vars.productId),
      }),
  });
};

export const useRevokeProductInfoKey = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: revokeProductInfoKey,
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.productInfo(vars.productId),
      });
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.productInfoById(vars.productId, vars.infoId),
      });
    },
  });
};
