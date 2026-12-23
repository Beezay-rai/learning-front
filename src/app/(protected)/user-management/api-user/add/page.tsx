"use client";

import { routes } from "@/app/routes.generated";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";
import useOrchestratorApiService from "@/services/apiServices/orchestrator/useOrchestratorApiService";
import ApiUserForm from "../ApiUserForm";

export default function AddApiUser() {
  const { useAddApiUser } = useOrchestratorApiService();
  const { mutateAsync, isPending } = useAddApiUser();
  const listUrl = routes["(protected)"]["user-management"]["api-user"].index;

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "API user created successfully!",
    errorMessage: "Failed to create API user",
    redirectTo: listUrl,
  });

  return (
    <ApiUserForm onSubmit={submit} loading={isPending} isAdd={true} cancelUrl={listUrl} />
  );
}
