"use client";

import { routes } from "@/app/routes.generated";
import { RouteRequest } from "@/services/apiServices/api-gateway/interfaces/route";
import RouteForm from "../../RouteForm";
import useApiGatewayService from "@/services/apiServices/api-gateway/useApiGatewayService";
import EntityLoader from "@/components/ui/EntityLoader";
import { useRouteId } from "@/hooks/useRouteId";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";

export default function EditRoutePage() {
  const id = useRouteId();
  const { useGetRouteById, useUpdateRoute } = useApiGatewayService();
  const { data: route, isLoading } = useGetRouteById(id, { enabled: id > 0 });
  const { mutateAsync, isPending } = useUpdateRoute();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "Route updated successfully!",
    errorMessage: "Failed to update route",
    redirectTo: routes["(protected)"]["api-gateway"].route.index,
  });

  return (
    <EntityLoader isLoading={isLoading} data={route?.data}>
      {(defaultValue) => (
        <RouteForm
          isAdd={false}
          onSubmit={(payload: RouteRequest) => submit({ routeId: id, payload })}
          loading={isPending}
          defaultValue={defaultValue}
        />
      )}
    </EntityLoader>
  );
}
