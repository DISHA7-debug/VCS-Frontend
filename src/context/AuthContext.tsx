import React, { useCallback, useEffect, useRef, useState } from "react";
import { clearInMemoryAccessToken, registerAuthFailureHandler } from "../lib/apiClient";
import { broadcastAuthLogout, subscribeAuthLogout } from "../lib/authBroadcast";
import { hasSessionHintCookie } from "../lib/sessionHint";
import {
  fetchCurrentUser,
  loginWithApi,
  logoutAllFromApi,
  logoutFromApi,
  registerWithApi,
  restoreAuthSession,
  type AuthUser,
  type LoginPayload,
  type RegisterOutcome,
  type RegisterPayload,
} from "../services/authApi";
import { AuthContext, type AuthStatus } from "./authContextValue";

export interface AuthProviderProps {
  children: React.ReactNode;
  initialUser?: AuthUser | null;
  initialStatus?: AuthStatus;
  skipInitialRestore?: boolean;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({
  children,
  initialUser = null,
  initialStatus,
  skipInitialRestore = false,
}) => {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [status, setStatus] = useState<AuthStatus>(() => {
    if (initialStatus) return initialStatus;
    if (initialUser) return "authenticated";
    if (skipInitialRestore || !hasSessionHintCookie()) {
      return "unauthenticated";
    }
    return "loading";
  });

  // Survives React StrictMode effect re-invocation so startup restore issues a single refresh request.
  const restorePromiseRef = useRef<Promise<AuthUser | null> | null>(null);

  useEffect(() => {
    const clearSessionLocally = () => {
      clearInMemoryAccessToken();
      setUser(null);
      setStatus("unauthenticated");
    };

    registerAuthFailureHandler(() => {
      clearSessionLocally();
      broadcastAuthLogout();
    });

    const unsubscribeBroadcast = subscribeAuthLogout(clearSessionLocally);

    return () => {
      registerAuthFailureHandler(null);
      unsubscribeBroadcast();
    };
  }, []);

  useEffect(() => {
    if (skipInitialRestore || initialStatus || initialUser) {
      return;
    }

    if (!hasSessionHintCookie()) {
      return;
    }

    let cancelled = false;
    if (!restorePromiseRef.current) {
      restorePromiseRef.current = restoreAuthSession();
    }

    void restorePromiseRef.current.then((restoredUser) => {
      if (cancelled) return;
      if (restoredUser) {
        setUser(restoredUser);
        setStatus("authenticated");
      } else {
        setUser(null);
        setStatus("unauthenticated");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [initialStatus, initialUser, skipInitialRestore]);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const res = await loginWithApi(payload);
    setUser(res.user);
    setStatus("authenticated");
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload): Promise<RegisterOutcome> => {
      const outcome = await registerWithApi(payload);
      if (!outcome.neutral) {
        setUser(outcome.user);
        setStatus("authenticated");
      }
      return outcome;
    },
    []
  );

  const logout = useCallback(async () => {
    await logoutFromApi();
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const logoutAll = useCallback(async () => {
    await logoutAllFromApi();
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const me = await fetchCurrentUser();
      setUser(me);
      setStatus("authenticated");
      return me;
    } catch {
      clearInMemoryAccessToken();
      setUser(null);
      setStatus("unauthenticated");
      return null;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        status,
        login,
        register,
        logout,
        logoutAll,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
