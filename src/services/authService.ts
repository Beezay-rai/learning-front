"use client";
import { User, UserManager, UserManagerSettings } from "oidc-client-ts";
import { WebStorageStateStore } from "oidc-client-ts";
const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

const config: UserManagerSettings = {
  authority:
    process.env.NEXT_PUBLIC_IDENTITY_SERVER_URL_DEV ??
    "https://idsrv.runasp.net",
  client_id: "nextjs-app",
  redirect_uri: `${appBaseUrl}/callback`,
  post_logout_redirect_uri: `${appBaseUrl}`,
  // Renews the access token (via refresh token) shortly before it expires.
  automaticSilentRenew: true,
  response_type: "code",
  scope: "openid profile email api.read api.write",
  refreshTokenAllowedScope: "api.read api.write",
  // sessionStorage: tokens are cleared when the tab closes and are not shared across tabs.
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
};

export const userManager = new UserManager(config);

export const signinRedirect = () => userManager.signinRedirect();

export const signinCallback = () => userManager.signinRedirectCallback();

export const signoutRedirect = () => userManager.signoutRedirect();

/** Plain, serializable snapshot of the OIDC user kept in app state (memory only). */
export const mapUser = (user: User) => ({
  access_token: user.access_token,
  id_token: user.id_token,
  refresh_token: user.refresh_token,
  expires_at: user.expires_at,
  profile: user.profile,
});

/**
 * Returns a valid user, trying a silent renew if the current token has expired.
 * Resolves to null when the user must sign in again.
 */
export async function getValidUser(): Promise<User | null> {
  const user = await userManager.getUser();
  if (user && !user.expired) return user;
  if (!user?.refresh_token) return null;
  try {
    return await userManager.signinSilent();
  } catch {
    await userManager.removeUser();
    return null;
  }
}

export async function getAccessToken(): Promise<string | null> {
  return (await getValidUser())?.access_token ?? null;
}

// Clean up tokens left in localStorage by earlier versions of the app.
if (typeof window !== "undefined") {
  window.localStorage.removeItem("persist:storeToolkit");
  Object.keys(window.localStorage)
    .filter((key) => key.startsWith("oidc.user:"))
    .forEach((key) => window.localStorage.removeItem(key));
}
