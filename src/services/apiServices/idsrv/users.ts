import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { idsrvApi } from "@/lib/apis";
import { idsrvApiRoutes } from "./idsrvApiRoutes";
import { PaginatedResponse, PaginationRequest } from "../common/PaginationModel";
import {
  AddUserRequest,
  UpdateUserRequest,
  UserModel,
} from "./interface/UserModel";
import { IdsrvApiDataResponse, IdsrvApiResponse } from "./interface/IdsrvApiResponse";
import { IDSRV_QUERY_KEYS } from "./queryKeys";

const getAllUsers = async (
  pagination: PaginationRequest = new PaginationRequest(),
) =>
  (
    await idsrvApi.get<IdsrvApiDataResponse<PaginatedResponse<UserModel>>>(
      idsrvApiRoutes.users,
      {
        axios_config: {
          params: pagination,
        },
      },
    )
  ).data;

const getUserById = async (id: number) =>
  (
    await idsrvApi.get<IdsrvApiDataResponse<UserModel>>(
      `${idsrvApiRoutes.users}/${id}`,
    )
  ).data;

const addUser = async (payload: AddUserRequest) =>
  (
    await idsrvApi.post<IdsrvApiDataResponse<UserModel>>(
      idsrvApiRoutes.users,
      payload,
    )
  ).data;

const updateUser = async ({
  id,
  payload,
}: {
  id: number;
  payload: UpdateUserRequest;
}) =>
  (
    await idsrvApi.put<IdsrvApiDataResponse<UserModel>>(
      `${idsrvApiRoutes.users}/${id}`,
      payload,
    )
  ).data;

const deleteUser = async (id: number) =>
  (
    await idsrvApi.delete<IdsrvApiResponse>(
      `${idsrvApiRoutes.users}/${id}`,
    )
  ).data;

// --- User Hooks ---
export const useGetUsers = (
  pagination?: PaginationRequest,
  options?: Omit<
    UseQueryOptions<
      IdsrvApiDataResponse<PaginatedResponse<UserModel>>,
      Error
    >,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: [...IDSRV_QUERY_KEYS.users, pagination],
    queryFn: () => getAllUsers(pagination),
    ...options,
  });

export const useGetUserById = (
  id: number,
  options?: Omit<
    UseQueryOptions<IdsrvApiDataResponse<UserModel>, Error>,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: IDSRV_QUERY_KEYS.userById(id),
    queryFn: () => getUserById(id),
    ...options,
  });

export const useAddUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addUser,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.users }),
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUser,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.users }); // list
      queryClient.invalidateQueries({
        queryKey: IDSRV_QUERY_KEYS.userById(variables.id),
      });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteUser,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.users }); // list
      queryClient.invalidateQueries({
        queryKey: IDSRV_QUERY_KEYS.userById(id),
      });
    },
  });
};
