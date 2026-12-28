import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getInMemoryAccessToken } from "../lib/apiClient";
import { API_BASE_URL } from "../lib/env";
import { useAuth } from "./useAuth";

/**
 * Connects authenticated Socket.IO updates in real browser environments
 * while safely skipping connections in unit tests or unauthenticated views.
 */
export function useRealtimeNotifications(): void {
  const { user, status } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (status !== "authenticated" || !user) return;
    if (import.meta.env.MODE === "test") return;

    const token = getInMemoryAccessToken();
    if (!token) return;

    let disposed = false;
    let disconnectFn: (() => void) | null = null;

    void import("socket.io-client")
      .then(({ io }) => {
        if (disposed) return;
        const origin = API_BASE_URL || window.location.origin;
        const socket = io(origin, {
          auth: { token },
          withCredentials: true,
          reconnectionAttempts: 3,
        });
        socket.on("notification", () => {
          void queryClient.invalidateQueries({ queryKey: ["notifications"] });
        });
        disconnectFn = () => socket.disconnect();
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
      disconnectFn?.();
    };
  }, [queryClient, status, user]);
}
