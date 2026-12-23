"use client";

import { routes } from "@/app/routes.generated";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";
import useCoreApiService from "@/services/apiServices/core/useCoreApiService";
import SoapBuilderForm from "../SoapBuilderForm";

export default function AddSoapApi() {
  const { useAddSoapApiBuilder } = useCoreApiService();
  const { mutateAsync, isPending } = useAddSoapApiBuilder();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "SOAP API created successfully!",
    errorMessage: "Failed to create SOAP API",
    redirectTo: routes["(protected)"].proxy["soap-builder"].index,
  });

  return <SoapBuilderForm onSubmit={submit} loading={isPending} />;
}
