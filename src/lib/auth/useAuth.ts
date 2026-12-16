"use client";
import { useContext } from "react";
import { AuthContext } from "./AuthContext";
import { signinRedirect, signoutRedirect } from "./authService";

export function useAuth() {
  const auth = useContext(AuthContext);
  return {
    ...auth,
    login: signinRedirect,
    logout: signoutRedirect,
    accessToken: auth.user?.access_token,
    profile: auth.user?.profile,
  };
}
