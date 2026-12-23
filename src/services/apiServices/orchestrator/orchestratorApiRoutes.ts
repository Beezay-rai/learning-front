/* =========================
   API Routes
========================= */
export const orchestratorApiRoutes = {
  products: "/products",
  productById: (id: number) => `/products/${id}`,
  versions: (productId: number) => `/products/${productId}/versions`,
  versionById: (productId: number, id: number) =>
    `/products/${productId}/versions/${id}`,

  endpoints: (productId: number, versionId: number) =>
    `/products/${productId}/versions/${versionId}/endpoints`,
  endpointById: (productId: number, versionId: number, endpointId: number) =>
    `/products/${productId}/versions/${versionId}/endpoints/${endpointId}`,
  apiSpec: (productId: number, versionId: number) =>
    `/products/${productId}/versions/${versionId}/api-spec`,
  // ProductInfo
  productInfo: (productId: number) => `/products/${productId}/info`,
  productInfoById: (productId: number, infoId: number) =>
    `/products/${productId}/info/${infoId}`,
  revokeProductInfoKey: (productId: number, infoId: number) =>
    `/products/${productId}/info/${infoId}/key/revoke`,
  api_users: "/api-users",
  apiUserKeys: (api_user_id: number) => `/api-users/${api_user_id}/keys`,
  generateApiUserKey: (api_user_id: number) =>
    `/api-users/generate-key/${api_user_id}`,
};
