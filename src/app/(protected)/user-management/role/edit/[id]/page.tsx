"use client";

import { routes } from "@/app/routes.generated";
import RoleForm from "../../RoleForm";
import {
  AddRoleRequest,
  UpdateRoleRequest,
} from "@/services/apiServices/idsrv/interface/RoleModel";
import useIdsrvService from "@/services/apiServices/idsrv/useIdsrvService";
import EntityLoader from "@/components/ui/EntityLoader";
import { useRouteId } from "@/hooks/useRouteId";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";

export default function EditRolePage() {
  const id = useRouteId();
  const { useGetRoleById, useUpdateRole } = useIdsrvService();
  const { data: role, isLoading } = useGetRoleById(id, { enabled: id > 0 });
  const { mutateAsync, isPending } = useUpdateRole();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "Role updated successfully!",
    errorMessage: "Failed to update role",
    redirectTo: routes["(protected)"]["user-management"].role.index,
  });

  const onSubmit = (data: AddRoleRequest | UpdateRoleRequest) =>
    submit({
      id,
      payload: {
        name: data.name,
        description: data.description,
        userTypeId: data.userTypeId,
      },
    });

  return (
    <EntityLoader isLoading={isLoading} data={role?.data}>
      {(defaultValue) => (
        <RoleForm
          onSubmit={onSubmit}
          defaultValue={defaultValue}
          loading={isPending}
          isAdd={false}
        />
      )}
    </EntityLoader>
  );
}
