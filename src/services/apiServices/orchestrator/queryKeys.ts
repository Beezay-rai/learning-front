export const ORCHESTRATOR_QUERY_KEYS = {
  products: ["products"] as const,
  productById: (id: number) => ["products", id] as const,
  versions: (productId: number) =>
    ["products", productId, "versions"] as const,

  endpoints: (productId: number, versionId: number) =>
    ["products", productId, "versions", versionId, "endpoints"] as const,
  endpointById: (productId: number, versionId: number, endpointId: number) =>
    [
      "products",
      productId,
      "versions",
      versionId,
      "endpoints",
      endpointId,
    ] as const,
  apiSpec: (productId: number, versionId: number) =>
    ["products", productId, "versions", versionId, "api-spec"] as const,
  productInfo: (productId: number) =>
    ["products", productId, "info"] as const,
  productInfoById: (productId: number, infoId: number) =>
    ["products", productId, "info", infoId] as const,
  apiUsers: ["apiUsers"] as const,
  apiUserById: (id: number) => ["apiUser", id] as const,
  apiUserKeys: (api_user_id: number) => ["apiUserKeys", api_user_id] as const,
};
