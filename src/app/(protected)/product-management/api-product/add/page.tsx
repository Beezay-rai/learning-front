"use client";

import { routes } from "@/app/routes.generated";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";
import useOrchestratorApiService from "@/services/apiServices/orchestrator/useOrchestratorApiService";
import ApiProductForm from "../ApiProductForm";

export default function AddProduct() {
  const { useAddApiProduct } = useOrchestratorApiService();
  const { mutateAsync, isPending } = useAddApiProduct();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "API product created successfully!",
    errorMessage: "Failed to create API product",
    redirectTo: routes["(protected)"]["product-management"]["api-product"].index,
  });

  return <ApiProductForm onSubmit={submit} loading={isPending} isAdd={true} />;
}
