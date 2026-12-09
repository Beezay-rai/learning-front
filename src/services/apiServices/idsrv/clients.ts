import {
  useQuery,
  useMutation,
  useQueryClient,
  UseQueryOptions,
} from "@tanstack/react-query";
import { idsrvApi } from "@/lib/apis";
import { idsrvApiRoutes } from "./idsrvApiRoutes";
import { PaginatedResponse, PaginationRequest, ApiDataResponse, ApiResponse } from "@/common/types/api";
import {
  AddIdentityClientRequest,
  IdentityClientModel,
  UpdateIdentityClientRequest,
} from "./interface/IdentityConfigModel";
import { IDSRV_QUERY_KEYS } from "./queryKeys";

const getAllClients = async (
  pagination: PaginationRequest = new PaginationRequest(),
) =>
  (
    await idsrvApi.get<
      ApiDataResponse<PaginatedResponse<IdentityClientModel>>
    >(idsrvApiRoutes.clients, {
      axios_config: {
        params: pagination,
      },
    })
  ).data;

const getClientById = async (id: number) =>
  (
    await idsrvApi.get<ApiDataResponse<IdentityClientModel>>(
      `${idsrvApiRoutes.clients}/${id}`,
    )
  ).data;

const addClient = async (payload: AddIdentityClientRequest) =>
  (
    await idsrvApi.post<ApiDataResponse<IdentityClientModel>>(
      idsrvApiRoutes.clients,
      payload,
    )
  ).data;

const updateClient = async ({
  id,
  payload,
}: {
  id: number;
  payload: UpdateIdentityClientRequest;
}) =>
  (
    await idsrvApi.put<ApiDataResponse<IdentityClientModel>>(
      `${idsrvApiRoutes.clients}/${id}`,
      payload,
    )
  ).data;

const deleteClient = async (id: number) =>
  (
    await idsrvApi.delete<ApiResponse>(
      `${idsrvApiRoutes.clients}/${id}`,
    )
  ).data;

export const useGetClients = (
  pagination?: PaginationRequest,
  options?: Omit<
    UseQueryOptions<
      ApiDataResponse<PaginatedResponse<IdentityClientModel>>,
      Error
    >,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: [...IDSRV_QUERY_KEYS.clients, pagination],
    queryFn: () => getAllClients(pagination),
    ...options,
  });

export const useGetClientById = (
  id: number,
  options?: Omit<
    UseQueryOptions<ApiDataResponse<IdentityClientModel>, Error>,
    "queryKey" | "queryFn"
  >,
) =>
  useQuery({
    queryKey: IDSRV_QUERY_KEYS.clientById(id),
    queryFn: () => getClientById(id),
    ...options,
  });

export const useAddClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addClient,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.clients }),
  });
};

export const useUpdateClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateClient,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.clients });
      queryClient.invalidateQueries({
        queryKey: IDSRV_QUERY_KEYS.clientById(variables.id),
      });
    },
  });
};

export const useDeleteClient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteClient,
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: IDSRV_QUERY_KEYS.clients });
      queryClient.invalidateQueries({
        queryKey: IDSRV_QUERY_KEYS.clientById(id),
      });
    },
  });
};
