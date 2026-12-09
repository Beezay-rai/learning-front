/* =========================
   Interfaces
========================= */
export interface Product {
  id: number;
  name: string;
  description: string;
  created_date: string;
  updated_date: string;
}

export interface ProductVersion {
  id: number;
  productId: number;
  version: string;
  description: string;
  enable: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  totalCount?: number;
}

export interface ApiDataResponse<T> {
  data: T;
  message: string;
  status: boolean;
}

export interface ProductApiEndpoint {
  id: number;
  productVersionId: number;
  name: string;
  description: string;
  apiPath: string;
  runTimeExecutioner: string;
  executionerId: string;
  isEnabled: boolean;
  isDeprecated: boolean;
}

export type ProductApiSpec = Record<string, unknown> | string;

/* =========================
   ProductInfo
========================= */
export interface ProductInfo {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  revokedAt?: string | null;
  revokedReason?: string | null;
  productKey: string;
}

export interface ProductInfoRequest {
  name: string;
  description: string;
  isActive: boolean;
}

export interface RevokeProductInfoKeyRequest {
  reason?: string;
}
