"use client";

import { getValidUser, mapUser, userManager } from "@/services/authService";
import { setOIDCUser } from "@/store/appSlices";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Loading from "@/app/loading";
import { useRouter } from "next/navigation";
import { User } from "oidc-client-ts";

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isLoading, setIsLoading] = useState(true);
  const dispatch = useDispatch();
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;

    const signOutLocally = () => {
      dispatch(setOIDCUser(null));
      router.replace("/");
    };

    const loadUser = async () => {
      try {
        // Tries a silent renew when the stored token has expired.
        const user = await getValidUser();
        if (!isMounted) return;

        if (user) {
          dispatch(setOIDCUser(mapUser(user)));
          setIsLoading(false);
        } else {
          signOutLocally();
        }
      } catch (error) {
        console.error("Error loading user:", error);
        if (isMounted) signOutLocally();
      }
    };

    loadUser();

    const onUserLoaded = (user: User) => {
      dispatch(setOIDCUser(mapUser(user)));
    };

    const onUserUnloaded = () => {
      dispatch(setOIDCUser(null));
    };

    // Fired when automatic silent renew could not refresh the token.
    const onSilentRenewError = async () => {
      await userManager.removeUser();
      if (isMounted) signOutLocally();
    };

    // Fired if the token expires without a successful renew.
    const onAccessTokenExpired = async () => {
      const user = await getValidUser();
      if (!isMounted) return;
      if (user) dispatch(setOIDCUser(mapUser(user)));
      else signOutLocally();
    };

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
  }, [dispatch, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loading />
      </div>
    );
  }

  return <>{children}</>;
}
