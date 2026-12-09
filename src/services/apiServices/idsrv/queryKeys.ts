// --- QUERY KEYS ---
export const IDSRV_QUERY_KEYS = {
  clients: ["idsrv", "clients"] as const,
  clientById: (id: number) => ["idsrv", "client", id] as const,
  apiScopes: ["idsrv", "api-scopes"] as const,
  apiScopeById: (id: number) => ["idsrv", "api-scope", id] as const,
  users: ["idsrv", "users"] as const,
  userById: (id: number) => ["idsrv", "user", id] as const,
  roles: ["idsrv", "roles"] as const,
  roleById: (id: number) => ["idsrv", "role", id] as const,
};
