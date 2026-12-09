"use client";

import { ClusterRequest } from "@/services/apiServices/api-gateway/interfaces/cluster";
import { routes } from "@/app/routes.generated";
import ClusterForm from "../../ClusterForm";
import useApiGatewayService from "@/services/apiServices/api-gateway/useApiGatewayService";
import EntityLoader from "@/components/ui/EntityLoader";
import { useRouteId } from "@/hooks/useRouteId";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";

export default function EditClusterPage() {
  const id = useRouteId();
  const { useGetClusterById, useUpdateCluster } = useApiGatewayService();
  const { data: cluster, isLoading } = useGetClusterById(id, {
    enabled: id > 0,
  });
  const { mutateAsync, isPending } = useUpdateCluster();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "Cluster updated successfully!",
    errorMessage: "Failed to update cluster",
    redirectTo: routes["(protected)"]["api-gateway"].cluster.index,
  });

  return (
    <EntityLoader isLoading={isLoading} data={cluster?.data}>
      {(defaultValue) => (
        <ClusterForm
          isAdd={false}
          onSubmit={(payload: ClusterRequest) =>
            submit({ clusterId: id, payload })
          }
          defaultValue={defaultValue}
          loading={isPending}
        />
      )}
    </EntityLoader>
  );
}
