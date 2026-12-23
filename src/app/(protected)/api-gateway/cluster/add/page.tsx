"use client";

import { routes } from "@/app/routes.generated";
import { useSubmitAndRedirect } from "@/hooks/useSubmitAndRedirect";
import useApiGatewayService from "@/services/apiServices/api-gateway/useApiGatewayService";
import ClusterForm from "../ClusterForm";

export default function AddCluster() {
  const { useAddCluster } = useApiGatewayService();
  const { mutateAsync, isPending } = useAddCluster();

  const submit = useSubmitAndRedirect(mutateAsync, {
    successMessage: "Cluster created successfully!",
    errorMessage: "Failed to create cluster",
    redirectTo: routes["(protected)"]["api-gateway"].cluster.index,
  });

  return <ClusterForm onSubmit={submit} loading={isPending} />;
}
