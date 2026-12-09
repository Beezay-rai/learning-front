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
  AddRoleRequest,
  GetAllRoleFilterModel,
  RoleModel,
  UpdateRoleRequest,
} from "./interface/RoleModel";
import { IDSRV_QUERY_KEYS } from "./queryKeys";

const getAllRoles = async (
  filter: GetAllRoleFilterModel = new PaginationRequest(),
) =>
  (
    await idsrvApi.get<IdsrvApiDataResponse<PaginatedResponse<RoleModel>>>(
      idsrvApiRoutes.roles,
      {
        axios_config: {
          params: filter,
        },
      },
    )
  ).data;

const getRoleById = async (id: number) =>
  (
    await idsrvApi.get<IdsrvApiDataResponse<RoleModel>>(
      `${idsrvApiRoutes.roles}/${id}`,
    )
  ).data;

const addRole = async (payload: AddRoleRequest) =>
  (
    await idsrvApi.post<IdsrvApiDataResponse<RoleModel>>(
      idsrvApiRoutes.roles,
      payload,
    )
  ).data;

const updateRole = async ({
  id,
  payload,
}: {
  id: number;
  payload: UpdateRoleRequest;
}) =>
  (
    await idsrvApi.put<IdsrvApiDataResponse<RoleModel>>(
      `${idsrvApiRoutes.roles}/${id}`,
      payload,
    )
  ).data;

const deleteRole = async (id: number) =>
  (
    await idsrvApi.delete<IdsrvApiResponse>(
      `${idsrvApiRoutes.roles}/${id}`,
    )
  ).data;

// --- Role Hooks ---
export const useGetRoles = (
  filter?: GetAllRoleFilterModel,
  options?: Omit<
    UseQueryOptions<
      IdsrvApiDataResponse<PaginatedResponse<RoleModel>>,
      Error
    >,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: [...IDSRV_QUERY_KEYS.roles, filter],
    queryFn: () => getAllRoles(filter),
    ...options,
  });

export const useGetRoleById = (
  id: number,
  options?: Omit<
    UseQueryOptions<IdsrvApiDataResponse<RoleModel>, Error>,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: IDSRV_QUERY_KEYS.roleById(id),
    queryFn: () => getRoleById(id),
    ...options,
  });

export const useAddRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addRole,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.roles }),
  });
};

export const useUpdateRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateRole,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.roles });
      queryClient.invalidateQueries({
        queryKey: IDSRV_QUERY_KEYS.roleById(variables.id),
      });
    },
  });
};

export const useDeleteRole = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteRole,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.roles });
      queryClient.invalidateQueries({
        queryKey: IDSRV_QUERY_KEYS.roleById(id),
      });
    },
  });
};
