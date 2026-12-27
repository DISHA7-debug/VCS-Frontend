import { useContext } from "react";
import { AuthContext, type AuthContextValue } from "../context/authContextValue";

export interface QueryAuthState {
  authReady: boolean;
  authScope: string;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}

/**
 * Exposes session-restore readiness and cache isolation scope for optional-auth queries.
 * Falls back to ready when rendered without AuthProvider (e.g. isolated hook unit tests).
 */
export function useQueryAuthState(): QueryAuthState {
  const auth = useContext(AuthContext);
  if (!auth) {
    return { authReady: true, authScope: "no-provider" };
  }
  return {
    authReady: auth.status !== "loading",
    authScope: auth.user?.id ?? "anon",
  };
}
