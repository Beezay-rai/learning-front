"use client";

import { useEffect, useMemo, useState } from "react";
import { User } from "oidc-client-ts";
import { getValidUser, userManager } from "@/lib/auth/authService";
import { AuthContext, AuthState } from "@/lib/auth/AuthContext";

/**
 * Keeps the OIDC user in React state for the whole app.
 * Does not redirect: protected routes are guarded by <RequireAuth>.
 */
export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const update = (next: User | null) => {
      if (isMounted) setUser(next);
    };

    // Tries a silent renew when the stored token has expired.
    getValidUser()
      .then(update)
      .catch((error) => {
        console.error("Error loading user:", error);
        update(null);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    const onUserLoaded = (loaded: User) => update(loaded);
    const onUserUnloaded = () => update(null);

    // Fired when automatic silent renew could not refresh the token.
    const onSilentRenewError = async () => {
      await userManager.removeUser();
      update(null);
    };

    // Fired if the token expires without a successful renew.
    const onAccessTokenExpired = async () => update(await getValidUser());

    userManager.events.addUserLoaded(onUserLoaded);
    userManager.events.addUserUnloaded(onUserUnloaded);
    userManager.events.addSilentRenewError(onSilentRenewError);
    userManager.events.addAccessTokenExpired(onAccessTokenExpired);

    return () => {
      isMounted = false;
      userManager.events.removeUserLoaded(onUserLoaded);
      userManager.events.removeUserUnloaded(onUserUnloaded);
      userManager.events.removeSilentRenewError(onSilentRenewError);
      userManager.events.removeAccessTokenExpired(onAccessTokenExpired);
    };
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, isLoading, isAuthenticated: user !== null }),
    [user, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
