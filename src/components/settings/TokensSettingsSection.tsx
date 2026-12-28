import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Badge, Button, Card, Input, Modal, Select } from "../ui/Primitives";
import { EmptyState, ErrorState, SkeletonCard } from "../ui/StateViews";
import {
  useCreateTokenMutation,
  useRevokeTokenMutation,
  useTokensQuery,
} from "../../hooks/queries/useAccountQueries";
import { useToast } from "../../hooks/useToast";
import { toApiClientError } from "../../lib/apiClient";
import type { PatScope, PersonalAccessTokenDto } from "../../types/api";

const SCOPE_OPTIONS: Array<{ value: PatScope; label: string; description: string }> = [
  {
    value: "repo:read",
    label: "repo:read",
    description: "Clone, pull, and read repositories you own or can access.",
  },
  {
    value: "repo:write",
    label: "repo:write",
    description: "Push commits, update branches, and create or edit issues.",
  },
  {
    value: "user:read",
    label: "user:read",
    description: "Read your account profile and private contribution counts.",
  },
];

function formatDate(value: string | null | undefined, fallback = "—"): string {
  if (!value) return fallback;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function getTokenStatus(token: PersonalAccessTokenDto): {
  label: string;
  variant: "success" | "danger" | "warning";
  revokable: boolean;
} {
  if (token.revokedAt) {
    return { label: "Revoked", variant: "danger", revokable: false };
  }
  if (token.expiresAt && new Date(token.expiresAt).getTime() <= Date.now()) {
    return { label: "Expired", variant: "warning", revokable: false };
  }
  return { label: "Active", variant: "success", revokable: true };
}

export const TokensSettingsSection: React.FC = () => {
  const toast = useToast();
  const location = useLocation();

  const tokensQuery = useTokensQuery();
  const createTokenMutation = useCreateTokenMutation();
  const revokeTokenMutation = useRevokeTokenMutation();

  const [name, setName] = useState("");
  const [selectedScopes, setSelectedScopes] = useState<PatScope[]>([
    "repo:read",
    "repo:write",
  ]);
  const [expiryDays, setExpiryDays] = useState<string>("90");
  const [formError, setFormError] = useState<string | null>(null);

  // Ephemeral state for the newly generated raw token — cleared on dialog close, route change, and unmount.
  const [revealedToken, setRevealedToken] = useState<string | null>(null);
  const [revealedTokenName, setRevealedTokenName] = useState<string>("");
  const [copiedToken, setCopiedToken] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const clearRevealedToken = () => {
    setRevealedToken(null);
    setRevealedTokenName("");
    setCopiedToken(false);
  };

  useEffect(() => {
    return () => {
      setRevealedToken(null);
      setRevealedTokenName("");
      setCopiedToken(false);
    };
  }, [location.pathname]);

  const toggleScope = (scope: PatScope) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((item) => item !== scope) : [...prev, scope]
    );
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Token name is required.");
      return;
    }
    if (trimmedName.length > 100) {
      setFormError("Token name must be 100 characters or fewer.");
      return;
    }
    if (selectedScopes.length === 0) {
      setFormError("Select at least one scope.");
      return;
    }

    const parsedDays = expiryDays === "never" ? undefined : Number(expiryDays);

    try {
      const result = await createTokenMutation.mutateAsync({
        name: trimmedName,
        scopes: selectedScopes,
        ...(parsedDays !== undefined ? { expiresInDays: parsedDays } : {}),
      });
      setRevealedToken(result.token);
      setRevealedTokenName(result.personalAccessToken.name);
      setCopiedToken(false);
      setName("");
      toast.success("Personal access token created.");
    } catch (error) {
      const apiErr = toApiClientError(error);
      setFormError(apiErr.message);
      toast.error(apiErr.message);
    }
  };

  const handleCopyToken = async () => {
    if (!revealedToken) return;
    try {
      await navigator.clipboard.writeText(revealedToken);
      setCopiedToken(true);
      toast.success("Token copied to clipboard.");
    } catch {
      toast.error("Unable to copy automatically; select and copy the token manually.");
    }
  };

  const handleRevoke = async (id: string) => {
    setRevokingId(id);
    try {
      await revokeTokenMutation.mutateAsync(id);
      toast.success("Personal access token revoked.");
    } catch (error) {
      toast.error(toApiClientError(error).message);
    } finally {
      setRevokingId(null);
    }
  };

  const tokens = tokensQuery.data ?? [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <Card>
        <h2 style={{ margin: "0 0 6px", fontSize: 16 }}>Generate new token</h2>
        <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--rs-text-muted)" }}>
          Personal access tokens authenticate the RepoSphere CLI over HTTPS instead of
          your account password.
        </p>

        <form
          onSubmit={(e) => void handleCreate(e)}
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
        >
          <Input
            label="Token note"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. MacBook CLI work key"
          />

          <Select
            label="Expiration"
            value={expiryDays}
            onChange={(e) => setExpiryDays(e.target.value)}
          >
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
            <option value="180">180 days</option>
            <option value="365">365 days</option>
            <option value="never">No expiration</option>
          </Select>

          <div>
            <div className="rs-input-label" style={{ marginBottom: 8 }}>
              Scopes
            </div>
            <div className="rs-scope-grid">
              {SCOPE_OPTIONS.map((scope) => {
                const checked = selectedScopes.includes(scope.value);
                return (
                  <label key={scope.value} className="rs-scope-option">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleScope(scope.value)}
                      style={{ marginTop: 2 }}
                    />
                    <div>
                      <div className="rs-mono" style={{ fontSize: 13, fontWeight: 600 }}>
                        {scope.label}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--rs-text-muted)" }}>
                        {scope.description}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
            <p
              data-testid="pat-management-notice"
              style={{ margin: "10px 0 0", fontSize: 12, color: "var(--rs-text-muted)" }}
            >
              Personal access tokens cannot create, view, or revoke other personal access
              tokens.
            </p>
          </div>

          {selectedScopes.includes("repo:write") ? (
            <div
              className="rs-token-warning"
              role="status"
              data-testid="pat-write-warning"
            >
              Warning: <strong>repo:write</strong> grants push access to commits,
              branches, and issues across repositories you can write to. Store this token
              securely and use read-only scopes when write access is not required.
            </div>
          ) : null}

          {formError ? (
            <div className="rs-input-error" role="alert">
              {formError}
            </div>
          ) : null}

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button
              type="submit"
              variant="primary"
              loading={createTokenMutation.isPending}
            >
              Generate token
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 style={{ margin: "0 0 12px", fontSize: 16 }}>Personal access tokens</h2>

        {tokensQuery.isPending ? (
          <SkeletonCard rows={3} label="Loading personal access tokens" />
        ) : tokensQuery.isError ? (
          <ErrorState
            title="Unable to load personal access tokens"
            message={toApiClientError(tokensQuery.error).message}
            onRetry={() => void tokensQuery.refetch()}
          />
        ) : tokens.length === 0 ? (
          <EmptyState
            illustration="no-tokens"
            title="No personal access tokens yet"
            description="Generate a token above to authenticate CLI pushes and pulls."
          />
        ) : (
          <>
            <div className="rs-table-wrap rs-settings-table-wrap">
              <table className="rs-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Prefix</th>
                    <th>Scopes</th>
                    <th>Last used</th>
                    <th>Expires</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {tokens.map((tok) => {
                    const status = getTokenStatus(tok);
                    return (
                      <tr key={tok.id}>
                        <td style={{ fontWeight: 600 }}>{tok.name}</td>
                        <td className="rs-mono">rsp_{tok.prefix}...</td>
                        <td>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                            {tok.scopes.map((scope) => (
                              <Badge key={scope} variant="neutral">
                                {scope}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td>{formatDate(tok.lastUsedAt, "Never")}</td>
                        <td>{formatDate(tok.expiresAt, "Never")}</td>
                        <td>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </td>
                        <td>
                          {status.revokable ? (
                            <Button
                              size="sm"
                              variant="danger"
                              loading={revokingId === tok.id}
                              onClick={() => void handleRevoke(tok.id)}
                            >
                              Revoke
                            </Button>
                          ) : (
                            <span style={{ fontSize: 12, color: "var(--rs-text-muted)" }}>
                              —
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rs-settings-mobile-cards">
              {tokens.map((tok) => {
                const status = getTokenStatus(tok);
                return (
                  <div key={tok.id} className="rs-token-mobile-card">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{tok.name}</span>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                    <div className="rs-mono" style={{ fontSize: 12 }}>
                      rsp_{tok.prefix}...
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      {tok.scopes.map((scope) => (
                        <Badge key={scope} variant="neutral">
                          {scope}
                        </Badge>
                      ))}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--rs-text-muted)" }}>
                      Created {formatDate(tok.createdAt)} · Last used{" "}
                      {formatDate(tok.lastUsedAt, "Never")} · Expires{" "}
                      {formatDate(tok.expiresAt, "Never")}
                    </div>
                    {status.revokable ? (
                      <div>
                        <Button
                          size="sm"
                          variant="danger"
                          loading={revokingId === tok.id}
                          onClick={() => void handleRevoke(tok.id)}
                        >
                          Revoke
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      <Modal
        open={Boolean(revealedToken)}
        title={`Copy token: ${revealedTokenName}`}
        onClose={clearRevealedToken}
        footer={
          <Button variant="primary" onClick={clearRevealedToken}>
            Done
          </Button>
        }
      >
        <div className="rs-token-warning" role="alert">
          Copy this personal access token now. For security reasons, it will not be shown
          again once you close this dialog or navigate away.
        </div>
        <div className="rs-token-reveal-box" data-testid="pat-reveal-value">
          <span>{revealedToken}</span>
          <Button size="sm" onClick={() => void handleCopyToken()}>
            {copiedToken ? "Copied" : "Copy token"}
          </Button>
        </div>
      </Modal>
    </div>
  );
};
