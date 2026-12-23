"use client";

import { routes } from "@/app/routes.generated";
import { ApiUserRequest } from "@/services/apiServices/core/interface/apiUserModel";
import ApiUserForm from "../../ApiUserForm";
import useOrchestratorApiService from "@/services/apiServices/orchestrator/useOrchestratorApiService";
import EntityLoader from "@/components/ui/EntityLoader";
import { useRouteId } from "@/hooks/useRouteId";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";

export default function EditApiUserPage() {
  const id = useRouteId();
  const listUrl = routes["(protected)"]["user-management"]["api-user"].index;
  const { useGetApiUserById, useUpdateApiUser } = useOrchestratorApiService();
  const { data: user, isLoading } = useGetApiUserById(id);
  const { mutateAsync, isPending } = useUpdateApiUser();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "API user updated successfully!",
    errorMessage: "Failed to update API user",
    redirectTo: listUrl,
  });

  return (
    <EntityLoader isLoading={isLoading} data={user?.data}>
      {(apiUser) => {
        const defaultValue: ApiUserRequest = {
          name: apiUser.name ?? "",
          userName:
            "userName" in apiUser && typeof apiUser.userName === "string"
              ? apiUser.userName
              : "",
          password: "",
        };
        return (
          <ApiUserForm
            onSubmit={(payload: ApiUserRequest) => submit({ id, payload })}
            defaultValue={defaultValue}
            loading={isPending}
            isAdd={false}
            cancelUrl={listUrl}
          />
        );
      }}
    </EntityLoader>
  );
}
