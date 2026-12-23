"use client";

import { routes } from "@/app/routes.generated";
import RestBuilderForm from "../../RestBuilderForm";
import { RestApiBuilderRequest } from "@/services/apiServices/core/interface/restApiBuilderModel";
import useCoreApiService from "@/services/apiServices/core/useCoreApiService";
import EntityLoader from "@/components/ui/EntityLoader";
import { useRouteId } from "@/hooks/useRouteId";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";

export default function EditRestApiBuilderPage() {
  const id = useRouteId();
  const { useGetRestApiBuilderById, useUpdateRestApiBuilder } =
    useCoreApiService();
  const { data: restApiBuilder, isLoading } = useGetRestApiBuilderById(id, {
    enabled: id > 0,
  });
  const { mutateAsync, isPending } = useUpdateRestApiBuilder();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "REST API updated successfully!",
    errorMessage: "Failed to update REST API",
    redirectTo: routes["(protected)"].proxy["rest-builder"].index,
  });

  return (
    <EntityLoader isLoading={isLoading} data={restApiBuilder?.data}>
      {(defaultValue) => (
        <RestBuilderForm
          isAdd={false}
          onSubmit={(payload: RestApiBuilderRequest) => submit({ id, payload })}
          loading={isPending}
          defaultValue={defaultValue}
        />
      )}
    </EntityLoader>
  );
}
