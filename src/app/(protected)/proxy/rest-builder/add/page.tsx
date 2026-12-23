"use client";

import { routes } from "@/app/routes.generated";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";
import useCoreApiService from "@/services/apiServices/core/useCoreApiService";
import RestBuilderForm from "../RestBuilderForm";

export default function AddRestApi() {
  const { useAddRestApiBuilder } = useCoreApiService();
  const { mutateAsync, isPending } = useAddRestApiBuilder();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "REST API created successfully!",
    errorMessage: "Failed to create REST API",
    redirectTo: routes["(protected)"].proxy["rest-builder"].index,
  });

  return <RestBuilderForm onSubmit={submit} loading={isPending} />;
}
