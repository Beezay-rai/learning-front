"use client";
import {
  User,
  UserManager,
  UserManagerSettings,
  WebStorageStateStore,
} from "oidc-client-ts";

const isBrowser = typeof window !== "undefined";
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
  // Guarded so this module can be evaluated during server-side rendering.
  ...(isBrowser && {
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  }),
};

export const userManager = new UserManager(config);

export const signinRedirect = () => userManager.signinRedirect();

export const signinCallback = () => userManager.signinRedirectCallback();

export const signoutRedirect = () => userManager.signoutRedirect();

/**
 * Returns a valid user, trying a silent renew if the current token has expired.
 * Resolves to null when the user must sign in again.
 */
export async function getValidUser(): Promise<User | null> {
  const user = await userManager.getUser();
  if (user && !user.expired) return user;
  if (!user?.refresh_token) return null;
  // Refresh tokens are one-time-use: share a single in-flight renew so parallel
  // callers (AuthProvider + every API request) don't race and get invalid_grant.
  renewing ??= userManager
    .signinSilent()
    .catch(async () => {
      await userManager.removeUser();
      return null;
    })
    .finally(() => {
      renewing = null;
    });
  return renewing;
}

let renewing: Promise<User | null> | null = null;

export async function getAccessToken(): Promise<string | null> {
  return (await getValidUser())?.access_token ?? null;
}

// Clean up tokens left in localStorage by earlier versions of the app.
if (isBrowser) {
  window.localStorage.removeItem("persist:storeToolkit");
  Object.keys(window.localStorage)
    .filter((key) => key.startsWith("oidc.user:"))
    .forEach((key) => window.localStorage.removeItem(key));
}
