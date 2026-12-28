import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge, Button, Card } from "../ui/Primitives";
import { EmptyState, ErrorState, SkeletonCard } from "../ui/StateViews";
import {
  useMeQuery,
  useRevokeSessionMutation,
  useSessionsQuery,
} from "../../hooks/queries/useAccountQueries";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { toApiClientError } from "../../lib/apiClient";
import { forgotPasswordWithApi } from "../../services/authApi";

function formatShortDate(value?: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function summarizeUserAgent(ua: string): string {
  const cleaned = ua.trim();
  if (!cleaned) return "Unknown browser or client";
  return cleaned.length > 72 ? `${cleaned.slice(0, 69)}...` : cleaned;
}

export const SecuritySettingsSection: React.FC = () => {
  const { user, logoutAll } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const meQuery = useMeQuery();
  const sessionsQuery = useSessionsQuery();
  const revokeSessionMutation = useRevokeSessionMutation();

  const accountEmail = meQuery.data?.email || user?.email || "";

  const [revokingFamilyId, setRevokingFamilyId] = useState<string | null>(null);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleSendPasswordReset = async () => {
    if (!accountEmail) return;
    setSendingReset(true);
    try {
      const msg = await forgotPasswordWithApi(accountEmail);
      setResetSent(true);
      toast.success(msg);
    } catch (error) {
      toast.error(toApiClientError(error).message);
    } finally {
      setSendingReset(false);
    }
  };

  const handleRevokeSession = async (familyId: string) => {
    setRevokingFamilyId(familyId);
    try {
      await revokeSessionMutation.mutateAsync(familyId);
      toast.success("Session revoked.");
    } catch (error) {
      toast.error(toApiClientError(error).message);
    } finally {
      setRevokingFamilyId(null);
    }
  };

  const handleLogoutAll = async () => {
    setSigningOutAll(true);
    try {
      await logoutAll();
      toast.success("Signed out from all active sessions.");
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(toApiClientError(error).message);
      setSigningOutAll(false);
    }
  };

  const sessions = sessionsQuery.data ?? [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <Card>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <div style={{ maxWidth: 460 }}>
            <h2 style={{ margin: "0 0 6px", fontSize: 16 }}>Password reset</h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--rs-text-muted)" }}>
              Request a single-use password reset link sent to{" "}
              <span className="rs-mono">{accountEmail || "your email"}</span>. Completing
              a reset revokes all existing sessions.
            </p>
          </div>
          <Button
            size="sm"
            loading={sendingReset}
            disabled={!accountEmail || resetSent}
            onClick={() => void handleSendPasswordReset()}
          >
            {resetSent ? "Reset link sent" : "Send password reset email"}
          </Button>
        </div>
      </Card>

      <Card>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: 16 }}>Active sessions</h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--rs-text-muted)" }}>
              Refresh-token families currently authorized to access your account.
            </p>
          </div>
          <Button
            size="sm"
            variant="danger"
            loading={signingOutAll}
            onClick={() => void handleLogoutAll()}
          >
            Sign out everywhere
          </Button>
        </div>

        {sessionsQuery.isPending ? (
          <SkeletonCard rows={3} label="Loading active sessions" />
        ) : sessionsQuery.isError ? (
          <ErrorState
            title="Unable to load active sessions"
            message={toApiClientError(sessionsQuery.error).message}
            onRetry={() => void sessionsQuery.refetch()}
          />
        ) : sessions.length === 0 ? (
          <EmptyState
            illustration="no-tokens"
            title="No active refresh sessions"
            description="Sign in again on any device to establish an active refresh session."
          />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {sessions.map((session) => (
              <div key={session.familyId} className="rs-session-row">
                <div style={{ minWidth: 0, flex: "1 1 240px" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                      marginBottom: 4,
                    }}
                  >
                    <Badge variant="neutral">
                      Session {session.familyId.slice(0, 8)}
                    </Badge>
                    <span
                      className="rs-mono"
                      style={{ fontSize: 12, color: "var(--rs-text-muted)" }}
                    >
                      {session.ip || "Unknown IP"}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, wordBreak: "break-word" }}>
                    {summarizeUserAgent(session.userAgent)}
                  </div>
                  <div
                    style={{ fontSize: 12, color: "var(--rs-text-muted)", marginTop: 4 }}
                  >
                    Started {formatShortDate(session.createdAt)} · Expires{" "}
                    {formatShortDate(session.expiresAt)}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="danger"
                  loading={revokingFamilyId === session.familyId}
                  onClick={() => void handleRevokeSession(session.familyId)}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
