"use client";

import { toast } from "react-toastify";
import { routes } from "@/app/routes.generated";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";
import {
  AddRoleRequest,
  UpdateRoleRequest,
} from "@/services/apiServices/idsrv/interface/RoleModel";
import useIdsrvService from "@/services/apiServices/idsrv/useIdsrvService";
import RoleForm from "../RoleForm";

export default function AddRole() {
  const { useAddRole } = useIdsrvService();
  const { mutateAsync, isPending } = useAddRole();

  const createRole = useSubmitAndRedirect(mutateAsync, {
    successMessage: "Role created successfully!",
    errorMessage: "Failed to create role",
    redirectTo: routes["(protected)"]["user-management"]["role"].index,
  });

  const submit = (data: AddRoleRequest | UpdateRoleRequest) => {
    if (typeof data.userTypeId !== "number") {
      toast.error("User type is required");
      return;
    }
    return createRole({
      name: data.name,
      description: data.description,
      userTypeId: data.userTypeId,
    });
  };

  return <RoleForm onSubmit={submit} loading={isPending} isAdd={true} />;
}
