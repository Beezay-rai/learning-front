// Shared API contract types used by every backend service (idsrv, core, gateway, orchestrator).

/** Envelope returned by every backend call. */
export interface ApiResponse {
  status: boolean;
  message: string;
}

/** Envelope with a payload. */
export interface ApiDataResponse<T> extends ApiResponse {
  data: T;
}

/** Paged list returned by the idsrv, core and gateway APIs. */
export interface PaginatedResponse<T> {
  items: T[];
  totalCount: number;
  /** Only sent by some APIs. */
  page?: number;
  pageSize?: number;
}

/** Query parameters for paged list endpoints. */
export class PaginationRequest {
  page: number = 1;
  pageSize: number = 10;
}

/** Every persisted entity has a numeric id. */
export interface BaseEntity {
  id: number;
}

/** Entity with the soft-delete and audit columns the gateway API returns. */
export interface AuditedEntity extends BaseEntity {
  deleted_Status: boolean;
  deleted_date: string;
  deleted_By: string | null;
  created_By: string | null;
  created_date: string;
  updated_By: string | null;
  updated_Date: string;
}
