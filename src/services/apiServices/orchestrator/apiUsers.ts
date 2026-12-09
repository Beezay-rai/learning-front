import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { orchestratorApi } from "@/lib/apis";
import {
  ApiUserModel,
  ApiUserRequest,
  ApiUserKeyModel,
  ApiUserKeyRequest,
} from "../core/interface/apiUserModel";
import { PaginationRequest } from "@/common/types/api";
import { OrchestratorPaginatedResponse, ApiDataResponse } from "./types";
import { orchestratorApiRoutes } from "./orchestratorApiRoutes";
import { ORCHESTRATOR_QUERY_KEYS } from "./queryKeys";

const getApiUsers = async (
  pagination: PaginationRequest = new PaginationRequest(),
) =>
  (
    await orchestratorApi.get<
      ApiDataResponse<OrchestratorPaginatedResponse<ApiUserModel>>
    >(orchestratorApiRoutes.api_users, {
      axios_config: { params: pagination },
    })
  ).data;

const getApiUserById = async (id: number) =>
  (
    await orchestratorApi.get<ApiDataResponse<ApiUserModel>>(
      `${orchestratorApiRoutes.api_users}/${id}`,
    )
  ).data;

const addApiUser = async (payload: ApiUserRequest) =>
  (
    await orchestratorApi.post<ApiDataResponse<ApiUserModel>>(
      orchestratorApiRoutes.api_users,
      payload,
    )
  ).data;

const updateApiUser = async ({
  id,
  payload,
}: {
  id: number;
  payload: ApiUserRequest;
}) =>
  (
    await orchestratorApi.put<ApiDataResponse<ApiUserModel>>(
      `${orchestratorApiRoutes.api_users}/${id}`,
      payload,
    )
  ).data;

const deleteApiUser = async (id: number) =>
  (
    await orchestratorApi.delete<ApiDataResponse<null>>(
      `${orchestratorApiRoutes.api_users}/${id}`,
    )
  ).data;

const getApiUserKeys = async (
  api_user_id: number,
  pagination: PaginationRequest = new PaginationRequest(),
) =>
  (
    await orchestratorApi.get<
      ApiDataResponse<OrchestratorPaginatedResponse<ApiUserKeyModel>>
    >(orchestratorApiRoutes.apiUserKeys(api_user_id), {
      axios_config: { params: pagination },
    })
  ).data;

const generateApiUserKey = async ({
  api_user_id,
  payload,
}: {
  api_user_id: number;
  payload: ApiUserKeyRequest;
}) =>
  (
    await orchestratorApi.post<ApiDataResponse<ApiUserKeyModel>>(
      orchestratorApiRoutes.generateApiUserKey(api_user_id),
      payload,
    )
  ).data;

export const useGetApiUsers = (
  pagination?: PaginationRequest,
  options?: Omit<
    UseQueryOptions<ApiDataResponse<OrchestratorPaginatedResponse<ApiUserModel>>, Error>,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: [...ORCHESTRATOR_QUERY_KEYS.apiUsers, pagination],
    queryFn: () => getApiUsers(pagination),
    ...options,
  });

export const useGetApiUserById = (
  id: number,
  options?: Omit<
    UseQueryOptions<ApiDataResponse<ApiUserModel>, Error>,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: ORCHESTRATOR_QUERY_KEYS.apiUserById(id),
    queryFn: () => getApiUserById(id),
    enabled: !!id,
    ...options,
  });

export const useAddApiUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addApiUser,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.apiUsers,
      }),
  });
};

export const useUpdateApiUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateApiUser,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.apiUsers,
      });
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.apiUserById(variables.id),
      });
    },
  });
};

export const useDeleteApiUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteApiUser,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.apiUsers,
      });
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.apiUserById(id),
      });
    },
  });
};

export const useGetApiUserKeys = (
  api_user_id: number,
  pagination?: PaginationRequest,
  options?: Omit<
    UseQueryOptions<
      ApiDataResponse<OrchestratorPaginatedResponse<ApiUserKeyModel>>,
      Error
    >,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: [...ORCHESTRATOR_QUERY_KEYS.apiUserKeys(api_user_id), pagination],
    queryFn: () => getApiUserKeys(api_user_id, pagination),
    enabled: !!api_user_id,
    ...options,
  });

export const useGenerateApiUserKey = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: generateApiUserKey,
    onSuccess: (_, variables) =>
      queryClient.invalidateQueries({
        queryKey: ORCHESTRATOR_QUERY_KEYS.apiUserKeys(variables.api_user_id),
      }),
  });
};
