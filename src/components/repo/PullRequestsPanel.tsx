import React, { useState } from "react";
import {
  useCreatePullRequestMutation,
  useMergePullRequestMutation,
  usePullRequestDetailQuery,
  usePullRequestsQuery,
  useUpdatePullRequestMutation,
} from "../../hooks/queries/usePullQueries";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { toApiClientError } from "../../lib/apiClient";
import { formatRelativeTime, shortHash } from "../../lib/format";
import {
  getOwnerUsername,
  type PullRequestState,
  type RepoBranchDto,
} from "../../types/api";
import { Badge, Button, Card, Input, Select, Textarea } from "../ui/Primitives";
import { EmptyState, ErrorState, SkeletonList } from "../ui/StateViews";

interface PullRequestsPanelProps {
  owner: string;
  name: string;
  branches: RepoBranchDto[];
  isOwner: boolean;
  onOpenCompare: (baseHash: string, headHash: string) => void;
}

export const PullRequestsPanel: React.FC<PullRequestsPanelProps> = ({
  owner,
  name,
  branches,
  isOwner,
  onOpenCompare,
}) => {
  const { user } = useAuth();
  const toast = useToast();

  const [stateFilter, setStateFilter] = useState<"all" | PullRequestState>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sourceBranch, setSourceBranch] = useState(
    branches[1]?.name ?? branches[0]?.name ?? ""
  );
  const [targetBranch, setTargetBranch] = useState(branches[0]?.name ?? "main");
  const [selectedPrNumber, setSelectedPrNumber] = useState<number | null>(null);

  const pullsQuery = usePullRequestsQuery(
    owner,
    name,
    stateFilter === "all" ? undefined : stateFilter
  );
  const detailQuery = usePullRequestDetailQuery(owner, name, selectedPrNumber);
  const createPrMutation = useCreatePullRequestMutation(owner, name);
  const updatePrMutation = useUpdatePullRequestMutation(owner, name);
  const mergePrMutation = useMergePullRequestMutation(owner, name);

  const items = pullsQuery.data?.items ?? [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Pull request title is required.");
      return;
    }
    try {
      const created = await createPrMutation.mutateAsync({
        title: title.trim(),
        ...(body.trim() ? { body: body.trim() } : {}),
        sourceBranch,
        targetBranch,
      });
      toast.success(`Opened pull request #${created.number}`);
      setTitle("");
      setBody("");
      setShowCreate(false);
      setSelectedPrNumber(created.number);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleMerge = async (prNumber: number) => {
    try {
      await mergePrMutation.mutateAsync(prNumber);
      toast.success(`Merged pull request #${prNumber} (fast-forward).`);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  const handleToggleState = async (prNumber: number, nextState: "open" | "closed") => {
    try {
      await updatePrMutation.mutateAsync({ prNumber, input: { state: nextState } });
      toast.success(`Pull request #${prNumber} ${nextState}.`);
    } catch (err) {
      toast.error(toApiClientError(err).message);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <Card>
        <div className="rs-section-toolbar">
          <div className="rs-segmented" role="group" aria-label="Pull request filter">
            {(["all", "open", "merged", "closed"] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={stateFilter === st ? "rs-seg-active" : ""}
                onClick={() => setStateFilter(st)}
              >
                {st[0]!.toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>

          {user && branches.length >= 2 ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowCreate((prev) => !prev)}
            >
              {showCreate ? "Cancel" : "New pull request"}
            </Button>
          ) : null}
        </div>

        {showCreate ? (
          <form
            onSubmit={handleCreate}
            style={{
              marginTop: 16,
              paddingTop: 16,
              borderTop: "1px solid var(--rs-border)",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <Input
              id="pr-title"
              label="Pull request title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Merge feature branch into main"
              required
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Select
                id="pr-source-branch"
                label="Source branch (compare)"
                value={sourceBranch}
                onChange={(e) => setSourceBranch(e.target.value)}
              >
                {branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </Select>
              <Select
                id="pr-target-branch"
                label="Target branch (base)"
                value={targetBranch}
                onChange={(e) => setTargetBranch(e.target.value)}
              >
                {branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>
            <Textarea
              id="pr-body"
              label="Description"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              placeholder="Summarize the changes in this pull request"
            />
            <div>
              <Button
                type="submit"
                variant="primary"
                loading={createPrMutation.isPending}
              >
                Create pull request
              </Button>
            </div>
          </form>
        ) : null}
      </Card>

      {pullsQuery.isPending ? (
        <Card>
          <SkeletonList rows={3} label="Loading pull requests" />
        </Card>
      ) : pullsQuery.isError ? (
        <ErrorState
          title="Unable to load pull requests"
          message={toApiClientError(pullsQuery.error).message}
          onRetry={() => void pullsQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          illustration="empty-repo"
          title="No pull requests"
          description={
            branches.length < 2
              ? "Push a second branch via CLI to open a fast-forward pull request."
              : "Open a pull request to propose fast-forwarding one branch into another."
          }
        />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {items.map((pr) => {
            const isSelected = selectedPrNumber === pr.number;
            const authorUsername = getOwnerUsername(pr.author);
            const authorId = typeof pr.author === "object" ? pr.author.id : pr.author;
            const canEdit = Boolean(user && (isOwner || user.id === authorId));

            return (
              <Card key={pr.id}>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <Badge
                        variant={
                          pr.state === "merged"
                            ? "success"
                            : pr.state === "closed"
                              ? "danger"
                              : "info"
                        }
                      >
                        {pr.state}
                      </Badge>
                      <span className="rs-mono" style={{ fontSize: 13 }}>
                        #{pr.number}
                      </span>
                      <strong style={{ fontSize: 16 }}>{pr.title}</strong>
                    </div>
                    <div style={{ fontSize: 13, color: "var(--rs-text-muted)" }}>
                      <span>@{authorUsername}</span> ·{" "}
                      <span className="rs-mono">{pr.sourceBranch}</span> →{" "}
                      <span className="rs-mono">{pr.targetBranch}</span> ·{" "}
                      <span>{formatRelativeTime(pr.createdAt)}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <Button
                      size="sm"
                      onClick={() => setSelectedPrNumber(isSelected ? null : pr.number)}
                    >
                      {isSelected ? "Hide details" : "Inspect"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => onOpenCompare(pr.baseHash, pr.headHash)}
                    >
                      View diff
                    </Button>
                  </div>
                </div>

                {pr.body ? (
                  <p style={{ margin: "10px 0 0", fontSize: 14, whiteSpace: "pre-wrap" }}>
                    {pr.body}
                  </p>
                ) : null}

                {isSelected ? (
                  <div
                    style={{
                      marginTop: 14,
                      paddingTop: 14,
                      borderTop: "1px solid var(--rs-border)",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 13, color: "var(--rs-text-muted)" }}>
                      {detailQuery.isPending ? (
                        "Checking fast-forward status..."
                      ) : detailQuery.data ? (
                        <>
                          <span>
                            {shortHash(detailQuery.data.pullRequest.baseHash, 8)} →{" "}
                            {shortHash(detailQuery.data.pullRequest.headHash, 8)}
                          </span>{" "}
                          {pr.state === "open" ? (
                            detailQuery.data.fastForwardable ? (
                              <Badge variant="success">Fast-forward ready</Badge>
                            ) : (
                              <Badge variant="warning">Branches diverged (non-FF)</Badge>
                            )
                          ) : null}
                        </>
                      ) : null}
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {pr.state === "open" && user ? (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={mergePrMutation.isPending}
                          disabled={Boolean(
                            detailQuery.data && !detailQuery.data.fastForwardable
                          )}
                          onClick={() => void handleMerge(pr.number)}
                        >
                          Fast-forward merge
                        </Button>
                      ) : null}
                      {pr.state !== "merged" && canEdit ? (
                        <Button
                          size="sm"
                          loading={updatePrMutation.isPending}
                          onClick={() =>
                            void handleToggleState(
                              pr.number,
                              pr.state === "open" ? "closed" : "open"
                            )
                          }
                        >
                          {pr.state === "open" ? "Close PR" : "Reopen PR"}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
