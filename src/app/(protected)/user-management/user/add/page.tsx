"use client";

import { routes } from "@/app/routes.generated";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";
import useIdsrvService from "@/services/apiServices/idsrv/useIdsrvService";
import UserForm from "../UserForm";

export default function AddUser() {
  const { useAddUser } = useIdsrvService();
  const { mutateAsync, isPending } = useAddUser();
  const listUrl = routes["(protected)"]["user-management"]["user"].index;

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "User created successfully!",
    errorMessage: "Failed to create user",
    redirectTo: listUrl,
  });

  return (
    <UserForm onSubmit={submit} loading={isPending} isAdd={true} cancelUrl={listUrl} />
  );
}
