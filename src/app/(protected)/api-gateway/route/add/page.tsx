"use client";

import { routes } from "@/app/routes.generated";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";
import useApiGatewayService from "@/services/apiServices/api-gateway/useApiGatewayService";
import RouteForm from "../RouteForm";

export default function AddRoutePage() {
  const { useAddRoute } = useApiGatewayService();
  const { mutateAsync, isPending } = useAddRoute();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "Route created successfully!",
    errorMessage: "Failed to create route",
    redirectTo: routes["(protected)"]["api-gateway"].route.index,
  });

  return <RouteForm onSubmit={submit} loading={isPending} />;
}
