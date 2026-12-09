import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { idsrvApi } from "@/lib/apis";
import { idsrvApiRoutes } from "./idsrvApiRoutes";
import { PaginatedResponse, PaginationRequest } from "../common/PaginationModel";
import { IdsrvApiDataResponse, IdsrvApiResponse } from "./interface/IdsrvApiResponse";
import {
  AddApiScopeRequest,
  ApiScopeModel,
  UpdateApiScopeRequest,
} from "./interface/IdentityConfigModel";
import { IDSRV_QUERY_KEYS } from "./queryKeys";

const getAllApiScopes = async (
  pagination: PaginationRequest = new PaginationRequest(),
) =>
  (
    await idsrvApi.get<
      IdsrvApiDataResponse<PaginatedResponse<ApiScopeModel>>
    >(idsrvApiRoutes.apiScopes, {
      axios_config: {
        params: pagination,
      },
    })
  ).data;

const getApiScopeById = async (id: number) =>
  (
    await idsrvApi.get<IdsrvApiDataResponse<ApiScopeModel>>(
      `${idsrvApiRoutes.apiScopes}/${id}`,
    )
  ).data;

const addApiScope = async (payload: AddApiScopeRequest) =>
  (
    await idsrvApi.post<IdsrvApiDataResponse<ApiScopeModel>>(
      idsrvApiRoutes.apiScopes,
      payload,
    )
  ).data;

const updateApiScope = async ({
  id,
  payload,
}: {
  id: number;
  payload: UpdateApiScopeRequest;
}) =>
  (
    await idsrvApi.put<IdsrvApiDataResponse<ApiScopeModel>>(
      `${idsrvApiRoutes.apiScopes}/${id}`,
      payload,
    )
  ).data;

const deleteApiScope = async (id: number) =>
  (
    await idsrvApi.delete<IdsrvApiResponse>(
      `${idsrvApiRoutes.apiScopes}/${id}`,
    )
  ).data;

export const useGetApiScopes = (
  pagination?: PaginationRequest,
  options?: Omit<
    UseQueryOptions<
      IdsrvApiDataResponse<PaginatedResponse<ApiScopeModel>>,
      Error
    >,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: [...IDSRV_QUERY_KEYS.apiScopes, pagination],
    queryFn: () => getAllApiScopes(pagination),
    ...options,
  });

export const useGetApiScopeById = (
  id: number,
  options?: Omit<
    UseQueryOptions<IdsrvApiDataResponse<ApiScopeModel>, Error>,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: IDSRV_QUERY_KEYS.apiScopeById(id),
    queryFn: () => getApiScopeById(id),
    ...options,
  });

export const useAddApiScope = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addApiScope,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.apiScopes }),
  });
};

export const useUpdateApiScope = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateApiScope,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.apiScopes });
      queryClient.invalidateQueries({
        queryKey: IDSRV_QUERY_KEYS.apiScopeById(variables.id),
      });
    },
  });
};

export const useDeleteApiScope = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteApiScope,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.apiScopes });
      queryClient.invalidateQueries({
        queryKey: IDSRV_QUERY_KEYS.apiScopeById(id),
      });
    },
  });
};
