"use client";
import { createContext } from "react";
import { User } from "oidc-client-ts";

export interface AuthState {
  /** The signed-in OIDC user, or null. Held in memory only. */
  user: User | null;
  /** True until the stored session has been checked on first load. */
  isLoading: boolean;
  isAuthenticated: boolean;
}

export const AuthContext = createContext<AuthState>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
});
