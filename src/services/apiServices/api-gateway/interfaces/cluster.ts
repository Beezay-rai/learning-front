import { AuditedEntity } from "@/common/types/api";

export interface AddClusterDestination {
  name: string;
  destinationAddress: string;
}

export interface ClusterDestination extends AuditedEntity {
  clusterId: string;
  name: string;
  destinationAddress: string;
}

export interface Cluster extends AuditedEntity {
  name: string;
  clusterDestination: ClusterDestination[];
}

export interface ClusterRequest {
  name: string;
  clusterDestination: AddClusterDestination[];
}
