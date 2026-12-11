import React, { useState } from "react";
import { Badge, Button, Card, Input, Textarea } from "../ui/Primitives";
import { ErrorState, SkeletonCard } from "../ui/StateViews";
import { useMeQuery, useUpdateMeMutation } from "../../hooks/queries/useAccountQueries";
import { useToast } from "../../hooks/useToast";
import { toApiClientError } from "../../lib/apiClient";
import { resendVerificationWithApi, type AuthUser } from "../../services/authApi";

const USERNAME_PATTERN = /^[a-z0-9-]{3,39}$/;

function isValidAvatarUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return trimmed.startsWith("https://") || trimmed.startsWith("http://");
}

interface ProfileFormProps {
  me: AuthUser;
}

const ProfileForm: React.FC<ProfileFormProps> = ({ me }) => {
  const toast = useToast();
  const updateMeMutation = useUpdateMeMutation();

  const initialUsername = me.username ?? "";
  const initialBio = me.bio ?? "";
  const initialAvatarUrl = me.avatarUrl ?? "";

  const [username, setUsername] = useState(initialUsername);
  const [bio, setBio] = useState(initialBio);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [formError, setFormError] = useState<string | null>(null);
  const [resendingVerification, setResendingVerification] = useState(false);

  const normalizedUsername = username.trim().toLowerCase();
  const normalizedBio = bio.trim();
  const normalizedAvatar = avatarUrl.trim();

  const isDirty =
    normalizedUsername !== initialUsername ||
    normalizedBio !== initialBio.trim() ||
    normalizedAvatar !== initialAvatarUrl.trim();

  const handleReset = () => {
    setUsername(initialUsername);
    setBio(initialBio);
    setAvatarUrl(initialAvatarUrl);
    setFormError(null);
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    try {
      const message = await resendVerificationWithApi(me.email);
      toast.success(message);
    } catch (error) {
      toast.error(toApiClientError(error).message);
    } finally {
      setResendingVerification(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);

    if (!USERNAME_PATTERN.test(normalizedUsername)) {
      setFormError("Username must be 3-39 lowercase letters, numbers, or hyphens.");
      return;
    }

    if (normalizedBio.length > 300) {
      setFormError("Bio must be 300 characters or fewer.");
      return;
    }

    if (!isValidAvatarUrl(normalizedAvatar)) {
      setFormError("Avatar URL must start with https:// or http:// (or be left blank).");
      return;
    }

    const payload: { username?: string; bio?: string; avatarUrl?: string } = {};
    if (normalizedUsername !== initialUsername) payload.username = normalizedUsername;
    if (normalizedBio !== initialBio.trim()) payload.bio = normalizedBio;
    if (normalizedAvatar !== initialAvatarUrl.trim())
      payload.avatarUrl = normalizedAvatar;

    if (Object.keys(payload).length === 0) return;

    try {
      await updateMeMutation.mutateAsync(payload);
      toast.success("Profile settings updated.");
    } catch (error) {
      const apiErr = toApiClientError(error);
      setFormError(apiErr.message);
      toast.error(apiErr.message);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <Card>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div className="rs-mono-label">ACCOUNT EMAIL</div>
            <div style={{ fontSize: 15, fontWeight: 600, marginTop: 4 }}>{me.email}</div>
          </div>
          <div
            style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}
          >
            <Badge variant={me.emailVerified ? "success" : "warning"}>
              {me.emailVerified ? "Verified email" : "Pending verification"}
            </Badge>
            {!me.emailVerified ? (
              <Button
                size="sm"
                loading={resendingVerification}
                onClick={() => void handleResendVerification()}
              >
                Resend verification
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      <Card>
        <form
          onSubmit={(e) => void handleSubmit(e)}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <Input
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            hint="Used in your profile and repository URLs (3-39 lowercase letters, numbers, hyphens)."
            autoComplete="username"
          />

          <Textarea
            label="Bio"
            rows={4}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell visitors what you build with RepoSphere."
          />
          <div
            style={{
              marginTop: -10,
              fontSize: 12,
              color: "var(--rs-text-muted)",
              textAlign: "right",
            }}
          >
            {bio.trim().length}/300
          </div>

          <Input
            label="Avatar URL"
            type="url"
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
            placeholder="https://example.com/avatar.png"
            hint="Optional public image URL starting with https:// or http://."
          />

          {isValidAvatarUrl(normalizedAvatar) && normalizedAvatar ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <img
                src={normalizedAvatar}
                alt={`${normalizedUsername || me.username} avatar preview`}
                width={40}
                height={40}
                style={{
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "1px solid var(--rs-border)",
                }}
              />
              <span style={{ fontSize: 13, color: "var(--rs-text-muted)" }}>
                Avatar preview
              </span>
            </div>
          ) : null}

          {formError ? (
            <div className="rs-input-error" role="alert">
              {formError}
            </div>
          ) : null}

          {isDirty ? (
            <div
              className="rs-sticky-save-bar"
              role="region"
              aria-label="Unsaved profile changes"
            >
              <span style={{ fontSize: 13, fontWeight: 500 }}>
                You have unsaved profile changes.
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <Button size="sm" onClick={handleReset}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant="primary"
                  loading={updateMeMutation.isPending}
                >
                  Save changes
                </Button>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button type="submit" variant="primary" disabled>
                Up to date
              </Button>
            </div>
          )}
        </form>
      </Card>
    </div>
  );
};

export const ProfileSettingsSection: React.FC = () => {
  const meQuery = useMeQuery();

  if (meQuery.isPending) {
    return <SkeletonCard rows={4} label="Loading profile settings" />;
  }

  if (meQuery.isError || !meQuery.data) {
    return (
      <ErrorState
        title="Unable to load profile settings"
        message={
          meQuery.error
            ? toApiClientError(meQuery.error).message
            : "Account data is unavailable."
        }
        onRetry={() => void meQuery.refetch()}
      />
    );
  }

  const me = meQuery.data;
  const resetKey = `${me.username}|${me.bio ?? ""}|${me.avatarUrl ?? ""}|${String(me.emailVerified)}`;

  return <ProfileForm key={resetKey} me={me} />;
};
