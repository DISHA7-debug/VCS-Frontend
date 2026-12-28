import React, { useState } from "react";
import {
  useRemoveCollaboratorMutation,
  useRepoCollaboratorsQuery,
  useUpsertCollaboratorMutation,
} from "../../hooks/queries/useRepoQueries";
import { useToast } from "../../hooks/useToast";
import { toApiClientError } from "../../lib/apiClient";
import { Badge, Button, Input, Select } from "../ui/Primitives";
import { EmptyState, SkeletonList } from "../ui/StateViews";

interface CollaboratorsSectionProps {
  owner: string;
  name: string;
}

export const CollaboratorsSection: React.FC<CollaboratorsSectionProps> = ({
  owner,
  name,
}) => {
  const toast = useToast();
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<"read" | "write">("read");

  const collaboratorsQuery = useRepoCollaboratorsQuery(owner, name);
  const upsertMutation = useUpsertCollaboratorMutation(owner, name);
  const removeMutation = useRemoveCollaboratorMutation(owner, name);

  const collaborators = collaboratorsQuery.data ?? [];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) {
      toast.error("Enter a collaborator username.");
      return;
    }
    try {
      await upsertMutation.mutateAsync({ username: trimmed, role });
      toast.success(`Updated collaborator @${trimmed} (${role}).`);
      setUsername("");
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleRemove = async (target: string) => {
    try {
      await removeMutation.mutateAsync(target);
      toast.success(`Removed collaborator @${target}.`);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  return (
    <div style={{ borderTop: "1px solid var(--rs-border)", paddingTop: 16 }}>
      <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>Collaborators</h3>
      <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--rs-text-muted)" }}>
        Grant read or write repository access to specific users by username.
      </p>

      <form
        onSubmit={handleAdd}
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          gap: 10,
          marginBottom: 14,
        }}
      >
        <div style={{ flex: "1 1 200px" }}>
          <Input
            id="collab-username"
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="alice-dev"
          />
        </div>
        <div style={{ width: 130 }}>
          <Select
            id="collab-role"
            label="Role"
            value={role}
            onChange={(e) => setRole(e.target.value as "read" | "write")}
          >
            <option value="read">read</option>
            <option value="write">write</option>
          </Select>
        </div>
        <Button type="submit" variant="primary" loading={upsertMutation.isPending}>
          Add / Update
        </Button>
      </form>

      {collaboratorsQuery.isPending ? (
        <SkeletonList rows={2} label="Loading collaborators" />
      ) : collaborators.length === 0 ? (
        <EmptyState
          title="No collaborators yet"
          description="Only the owner can push or view this repository unless collaborators are added."
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {collaborators.map((collab) => (
            <div
              key={collab.userId}
              className="rs-card-elevated"
              style={{
                padding: "10px 12px",
                borderRadius: "var(--rs-radius-md)",
                border: "1px solid var(--rs-border)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <strong>@{collab.username}</strong>
                <Badge variant={collab.role === "write" ? "info" : "neutral"}>
                  {collab.role}
                </Badge>
              </div>
              <Button
                size="sm"
                variant="danger"
                loading={removeMutation.isPending}
                onClick={() => void handleRemove(collab.username)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
