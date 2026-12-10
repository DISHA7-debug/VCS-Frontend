import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { useCreateRepoMutation } from "../hooks/queries/useRepoQueries";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { toApiClientError } from "../lib/apiClient";

const CreateRepoPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const createRepoMutation = useCreateRepoMutation(user?.username);

  const [repoName, setRepoName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleCreateRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);

    const trimmedName = repoName.trim();
    if (!trimmedName) {
      const msg = "Repository name is required.";
      setFieldError(msg);
      toast.error(msg);
      return;
    }

    if (!/^[A-Za-z0-9._-]{1,100}$/.test(trimmedName)) {
      const msg =
        "Repository name must be 1-100 characters using letters, numbers, '.', '_', or '-'.";
      setFieldError(msg);
      toast.error(msg);
      return;
    }

    try {
      const created = await createRepoMutation.mutateAsync({
        name: trimmedName,
        ...(description.trim() ? { description: description.trim() } : {}),
        visibility,
      });

      toast.success(`Created repository ${created.name}`);
      const ownerUsername =
        typeof created.owner === "object" && created.owner !== null
          ? created.owner.username
          : user?.username;
      navigate(ownerUsername ? `/${ownerUsername}/${created.name}` : "/");
    } catch (err) {
      const apiErr = toApiClientError(err);
      setFieldError(apiErr.message);
      toast.error(apiErr.message || "Failed to create repository.");
    }
  };

  return (
    <AppShell>
      <main className="rs-page" style={{ maxWidth: 760 }}>
        <h1 style={{ margin: "0 0 6px", fontSize: 28 }}>Create a new repository</h1>
        <p style={{ margin: "0 0 22px", color: "var(--rs-text-muted)" }}>
          Repositories store your project files, commits, and issues.
        </p>

        <form className="rs-card" onSubmit={handleCreateRepo} noValidate>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(150px, 220px) 1fr",
              gap: 14,
              marginBottom: 16,
            }}
          >
            <div>
              <label
                htmlFor="repo-owner"
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                Owner
              </label>
              <div
                id="repo-owner"
                style={{
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--rs-border)",
                  background: "var(--rs-bg-input)",
                  color: "var(--rs-text-muted)",
                  fontSize: 14,
                }}
              >
                @{user?.username ?? "owner"}
              </div>
            </div>

            <div>
              <label
                htmlFor="repo-name"
                style={{
                  display: "block",
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                Repository name *
              </label>
              <input
                id="repo-name"
                type="text"
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
                placeholder="my-project"
                required
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid var(--rs-border)",
                  background: "var(--rs-bg-input)",
                  color: "var(--rs-text-primary)",
                  fontSize: 14,
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <label
              htmlFor="repo-description"
              style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6 }}
            >
              Description (optional)
            </label>
            <input
              id="repo-description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of this repository"
              style={{
                width: "100%",
                padding: "9px 12px",
                borderRadius: 8,
                border: "1px solid var(--rs-border)",
                background: "var(--rs-bg-input)",
                color: "var(--rs-text-primary)",
                fontSize: 14,
              }}
            />
          </div>

          <fieldset
            style={{
              border: "none",
              padding: 0,
              margin: "0 0 20px",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
              Visibility *
            </legend>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                padding: 12,
                borderRadius: 10,
                border: "1px solid var(--rs-border)",
                background: "var(--rs-bg-input)",
                cursor: "pointer",
              }}
            >
              <input
                type="radio"
                name="visibility"
                value="public"
                checked={visibility === "public"}
                onChange={() => setVisibility("public")}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Public</div>
                <div style={{ fontSize: 13, color: "var(--rs-text-muted)" }}>
                  Anyone can see this repository. Requires a verified email.
                </div>
              </div>
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                padding: 12,
                borderRadius: 10,
                border: "1px solid var(--rs-border)",
                background: "var(--rs-bg-input)",
                cursor: "pointer",
              }}
            >
              <input
                type="radio"
                name="visibility"
                value="private"
                checked={visibility === "private"}
                onChange={() => setVisibility("private")}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Private</div>
                <div style={{ fontSize: 13, color: "var(--rs-text-muted)" }}>
                  Only you and explicit collaborators can see this repository.
                </div>
              </div>
            </label>
          </fieldset>

          {fieldError ? (
            <p
              role="alert"
              style={{
                margin: "0 0 14px",
                padding: "10px 12px",
                borderRadius: 8,
                background: "var(--rs-danger-bg)",
                border: "1px solid var(--rs-danger-border)",
                color: "var(--rs-danger-text)",
                fontSize: 14,
              }}
            >
              {fieldError}
            </p>
          ) : null}

          <button
            type="submit"
            className="rs-btn rs-btn-primary"
            disabled={createRepoMutation.isPending}
          >
            {createRepoMutation.isPending ? "Creating..." : "Create repository"}
          </button>
        </form>
      </main>
    </AppShell>
  );
};

export default CreateRepoPage;
