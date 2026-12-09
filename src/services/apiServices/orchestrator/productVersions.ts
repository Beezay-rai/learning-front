import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { orchestratorApi } from "@/lib/apis";
import { ProductVersion, ApiDataResponse } from "./types";
import { orchestratorApiRoutes } from "./orchestratorApiRoutes";
import { ORCHESTRATOR_QUERY_KEYS } from "./queryKeys";

const getProductVersions = async (productId: number) =>
  (
    await orchestratorApi.get<ApiDataResponse<ProductVersion[]>>(
      orchestratorApiRoutes.versions(productId),
    )
  ).data;

const addProductVersion = async ({
  productId,
  payload,
}: {
  productId: number;
  payload: Omit<ProductVersion, "id" | "productId">;
}) =>
  (
    await orchestratorApi.post<ApiDataResponse<ProductVersion>>(
      orchestratorApiRoutes.versions(productId),
      payload,
    )
  ).data;

const updateProductVersion = async ({
  productId,
  id,
  payload,
}: {
  productId: number;
  id: number;
  payload: Omit<ProductVersion, "id" | "productId">;
}) =>
  (
    await orchestratorApi.put<ApiDataResponse<ProductVersion>>(
      orchestratorApiRoutes.versionById(productId, id),
      payload,
    )
  ).data;

const deleteProductVersion = async ({
  productId,
  id,
}: {
  productId: number;
  id: number;
}) =>
  (
    await orchestratorApi.delete<ApiDataResponse<null>>(
      orchestratorApiRoutes.versionById(productId, id),
    )
  ).data;

export const useGetApiProductVersions = (productId: number) =>
  useQuery({
    queryKey: ORCHESTRATOR_QUERY_KEYS.versions(productId),
    queryFn: () => getProductVersions(productId),
    enabled: !!productId,
  });

export const useAddApiProductVersion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addProductVersion,
    onSuccess: (_, vars) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.versions(vars.productId),
      }),
  });
};

export const useUpdateApiProductVersion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProductVersion,
    onSuccess: (_, vars) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.versions(vars.productId),
      }),
  });
};

export const useDeleteApiProductVersion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProductVersion,
    onSuccess: (_, vars) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.versions(vars.productId),
      }),
  });
};
