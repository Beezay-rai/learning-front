"use client";

import { routes } from "@/app/routes.generated";
import SoapBuilderForm from "../../SoapBuilderForm";
import { SoapApiBuilderRequest } from "@/services/apiServices/core/interface/soapApiBuilderModel";
import useCoreApiService from "@/services/apiServices/core/useCoreApiService";
import EntityLoader from "@/components/ui/EntityLoader";
import { useRouteId } from "@/hooks/useRouteId";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";

export default function EditSoapApiBuilderPage() {
  const id = useRouteId();
  const { useGetSoapApiBuilderById, useUpdateSoapApiBuilder } =
    useCoreApiService();
  const { data: soapApiBuilder, isLoading } = useGetSoapApiBuilderById(id, {
    enabled: id > 0,
  });
  const { mutateAsync, isPending } = useUpdateSoapApiBuilder();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "SOAP API updated successfully!",
    errorMessage: "Failed to update SOAP API",
    redirectTo: routes["(protected)"].proxy["soap-builder"].index,
  });

  return (
    <EntityLoader isLoading={isLoading} data={soapApiBuilder?.data}>
      {(defaultValue) => (
        <SoapBuilderForm
          isAdd={false}
          onSubmit={(payload: SoapApiBuilderRequest) => submit({ id, payload })}
          loading={isPending}
          defaultValue={defaultValue}
        />
      )}
    </EntityLoader>
  );
}
