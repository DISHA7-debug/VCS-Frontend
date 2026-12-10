const AUTH_CHANNEL_NAME = "reposphere-auth";

export interface AuthBroadcastMessage {
  type: "LOGOUT";
}

/**
 * Storage-free cross-tab logout propagation using BroadcastChannel.
 * Gracefully no-ops in environments where BroadcastChannel is unavailable.
 */
export function broadcastAuthLogout(): void {
  if (typeof BroadcastChannel === "undefined") {
    return;
  }
  try {
    const channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
    channel.postMessage({ type: "LOGOUT" } satisfies AuthBroadcastMessage);
    channel.close();
  } catch {
    // Ignore restricted/closed channel errors cleanly
  }
}

export function subscribeAuthLogout(onLogout: () => void): () => void {
  if (typeof BroadcastChannel === "undefined") {
    return () => undefined;
  }

  let channel: BroadcastChannel;
  try {
    channel = new BroadcastChannel(AUTH_CHANNEL_NAME);
  } catch {
    return () => undefined;
  }

  const handler = (event: MessageEvent<unknown>) => {
    const msg = event.data as Partial<AuthBroadcastMessage> | null;
    if (msg && msg.type === "LOGOUT") {
      onLogout();
    }
  };

  channel.addEventListener("message", handler);
  return () => {
    channel.removeEventListener("message", handler);
    channel.close();
  };
}
