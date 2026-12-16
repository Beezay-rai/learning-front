"use client";

import { routes } from "@/app/routes.generated";
import ApiProductForm, { ApiProductRequest } from "../../ApiProductForm";
import useOrchestratorApiService from "@/services/apiServices/orchestrator/useOrchestratorApiService";
import EntityLoader from "@/components/ui/EntityLoader";
import { useRouteId } from "@/hooks/useRouteId";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";

export default function EditApiProductPage() {
  const id = useRouteId();
  const { useUpdateApiProduct, useGetApiProductById } =
    useOrchestratorApiService();
  const { data: apiProduct, isLoading } = useGetApiProductById(id);
  const { mutateAsync, isPending } = useUpdateApiProduct();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "API product updated successfully!",
    errorMessage: "Failed to update API product",
    redirectTo: routes["(protected)"]["product-management"]["api-product"].index,
  });

  return (
    <EntityLoader isLoading={isLoading} data={apiProduct?.data}>
      {(product) => (
        <ApiProductForm
          onSubmit={(payload: ApiProductRequest) => submit({ id, payload })}
          loading={isPending}
          isAdd={false}
          defaultValue={product as unknown as ApiProductRequest}
        />
      )}
    </EntityLoader>
  );
}
