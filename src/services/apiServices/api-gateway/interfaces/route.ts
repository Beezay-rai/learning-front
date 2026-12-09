import { AuditedEntity } from "@/common/types/api";

export interface Route extends AuditedEntity {
  name: string;
  clusterId: string;
  methods: string[];
  path: string;
}

export interface RouteConfigure {
  auth?: string;
  rateLimit?: string;
}

export interface RouteRequest {
  name: string;
  clusterId: string;
  methods: string[];
  path: string;
}

export interface RouteConfigureRequest {
  auth?: string;
  rateLimit?: string;
}
