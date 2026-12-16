"use client";

import { routes } from "@/app/routes.generated";
import UserForm from "../../UserForm";
import { UpdateUserRequest } from "@/services/apiServices/idsrv/interface/UserModel";
import useIdsrvService from "@/services/apiServices/idsrv/useIdsrvService";
import EntityLoader from "@/components/ui/EntityLoader";
import { useRouteId } from "@/hooks/useRouteId";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";

export default function EditUserPage() {
  const id = useRouteId();
  const listUrl = routes["(protected)"]["user-management"].user.index;
  const { useGetUserById, useUpdateUser } = useIdsrvService();
  const { data: user, isLoading } = useGetUserById(id, { enabled: id > 0 });
  const { mutateAsync, isPending } = useUpdateUser();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "User updated successfully!",
    errorMessage: "Failed to update user",
    redirectTo: listUrl,
  });

  return (
    <EntityLoader isLoading={isLoading} data={user?.data}>
      {(defaultValue) => (
        <UserForm
          onSubmit={(payload: UpdateUserRequest) => submit({ id, payload })}
          defaultValue={defaultValue}
          loading={isPending}
          isAdd={false}
          cancelUrl={listUrl}
        />
      )}
    </EntityLoader>
  );
}
