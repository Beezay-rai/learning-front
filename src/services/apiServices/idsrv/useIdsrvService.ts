import {
  useGetClients,
  useGetClientById,
  useAddClient,
  useUpdateClient,
  useDeleteClient,
} from "./clients";
import {
  useGetApiScopes,
  useGetApiScopeById,
  useAddApiScope,
  useUpdateApiScope,
  useDeleteApiScope,
} from "./apiScopes";
import {
  useGetUsers,
  useGetUserById,
  useAddUser,
  useUpdateUser,
  useDeleteUser,
} from "./users";
import {
  useGetRoles,
  useGetRoleById,
  useAddRole,
  useUpdateRole,
  useDeleteRole,
} from "./roles";

export * from "./queryKeys";
export * from "./clients";
export * from "./apiScopes";
export * from "./users";
export * from "./roles";

/**
 * Facade kept for existing callers. New code should import the individual hooks
 * directly, e.g. `import { useGetClients } from "./clients"`.
 */
export default function useIdsrvService() {
  return {
    useGetClients,
    useGetClientById,
    useAddClient,
    useUpdateClient,
    useDeleteClient,
    useGetApiScopes,
    useGetApiScopeById,
    useAddApiScope,
    useUpdateApiScope,
    useDeleteApiScope,
    useGetUsers,
    useGetUserById,
    useAddUser,
    useUpdateUser,
    useDeleteUser,
    useGetRoles,
    useGetRoleById,
    useAddRole,
    useUpdateRole,
    useDeleteRole,
  };
}
