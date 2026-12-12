import React, { useMemo, useState } from "react";
import { Badge, Button, Card } from "../ui/Primitives";
import { useToast } from "../../hooks/useToast";
import { formatBytes, formatDateShort, shortHash } from "../../lib/format";
import type {
  CompareDiffLineDto,
  CompareRefsDto,
  RepoCommitDetailDto,
  RepoCommitTreeEntryDto,
} from "../../types/api";

export type DiffFileStatus = "A" | "M" | "D";

const AUTO_COLLAPSE_LINE_THRESHOLD = 250;
const AUTO_COLLAPSE_BYTE_THRESHOLD = 64 * 1024;
const DIFF_PAGE_SIZE = 200;

export interface NormalizedDiffFile {
  id: string;
  status: DiffFileStatus;
  path: string;
  size?: number;
  oldSize?: number;
  newSize?: number;
  additions: number;
  deletions: number;
  binary: boolean;
  truncated: boolean;
  lines: CompareDiffLineDto[];
}

function normalizeCompareFiles(compare: CompareRefsDto): NormalizedDiffFile[] {
  const addedFiles: NormalizedDiffFile[] = compare.added.map((entry) => ({
    id: `add-${entry.path}`,
    status: "A",
    path: entry.path,
    size: entry.size,
    additions: 0,
    deletions: 0,
    binary: false,
    truncated: false,
    lines: [],
  }));

  const modifiedFiles: NormalizedDiffFile[] = compare.modified.map((entry) => ({
    id: `mod-${entry.path}`,
    status: "M",
    path: entry.path,
    oldSize: entry.oldSize,
    newSize: entry.newSize,
    additions: entry.additions,
    deletions: entry.deletions,
    binary: entry.binary,
    truncated: entry.truncated,
    lines: entry.lines,
  }));

  const removedFiles: NormalizedDiffFile[] = compare.removed.map((entry) => ({
    id: `rem-${entry.path}`,
    status: "D",
    path: entry.path,
    size: entry.size,
    additions: 0,
    deletions: 0,
    binary: false,
    truncated: false,
    lines: [],
  }));

  return [...addedFiles, ...modifiedFiles, ...removedFiles].sort((a, b) =>
    a.path.localeCompare(b.path)
  );
}

interface NumberedDiffRow {
  type: "context" | "add" | "del";
  oldNumber: number | null;
  newNumber: number | null;
  line: string;
}

function buildNumberedRows(lines: CompareDiffLineDto[]): NumberedDiffRow[] {
  let oldLine = 1;
  let newLine = 1;
  return lines.map((entry) => {
    if (entry.type === "add") {
      const row: NumberedDiffRow = {
        type: "add",
        oldNumber: null,
        newNumber: newLine,
        line: entry.line,
      };
      newLine += 1;
      return row;
    }
    if (entry.type === "del") {
      const row: NumberedDiffRow = {
        type: "del",
        oldNumber: oldLine,
        newNumber: null,
        line: entry.line,
      };
      oldLine += 1;
      return row;
    }
    const row: NumberedDiffRow = {
      type: "context",
      oldNumber: oldLine,
      newNumber: newLine,
      line: entry.line,
    };
    oldLine += 1;
    newLine += 1;
    return row;
  });
}

function shouldAutoCollapse(file: NormalizedDiffFile): boolean {
  const byteSize = file.newSize ?? file.size ?? 0;
  return (
    file.lines.length > AUTO_COLLAPSE_LINE_THRESHOLD ||
    byteSize > AUTO_COLLAPSE_BYTE_THRESHOLD
  );
}

function statusBadgeMeta(status: DiffFileStatus): {
  variant: "success" | "info" | "danger";
  text: string;
} {
  if (status === "A") return { variant: "success", text: "Added" };
  if (status === "D") return { variant: "danger", text: "Deleted" };
  return { variant: "info", text: "Modified" };
}

interface DiffViewerProps {
  title: string;
  baseHash?: string;
  headHash: string;
  commitDetail?: RepoCommitDetailDto | null;
  compareData?: CompareRefsDto | null;
  onSelectParentCommit?: (parentHash: string) => void;
  onCompareParent?: (parentHash: string, commitHash: string) => void;
}

/**
 * Commit & ref comparison viewer featuring computed summary chips, changed-file
 * sidebar with A/M/D status pills, auto-collapsing large files, incremental diff-line
 * pagination (200 lines/chunk), dual line-number gutters, and +/- text prefixes.
 */
export const DiffViewer: React.FC<DiffViewerProps> = ({
  title,
  baseHash,
  headHash,
  commitDetail,
  compareData,
  onSelectParentCommit,
  onCompareParent,
}) => {
  const toast = useToast();
  const [collapseOverrides, setCollapseOverrides] = useState<Record<string, boolean>>({});
  const [visibleLineCaps, setVisibleLineCaps] = useState<Record<string, number>>({});
  const [copiedHash, setCopiedHash] = useState(false);

  const files = useMemo<NormalizedDiffFile[]>(() => {
    if (compareData) {
      return normalizeCompareFiles(compareData);
    }
    if (commitDetail) {
      return commitDetail.tree.map((entry: RepoCommitTreeEntryDto) => ({
        id: `root-${entry.path}`,
        status: "A" as const,
        path: entry.path,
        size: entry.size,
        additions: 0,
        deletions: 0,
        binary: false,
        truncated: false,
        lines: [],
      }));
    }
    return [];
  }, [compareData, commitDetail]);

  const totals = useMemo(() => {
    let additions = 0;
    let deletions = 0;
    let addedCount = 0;
    let modifiedCount = 0;
    let removedCount = 0;
    let anyTruncated = false;

    for (const file of files) {
      additions += file.additions;
      deletions += file.deletions;
      if (file.status === "A") addedCount += 1;
      else if (file.status === "D") removedCount += 1;
      else modifiedCount += 1;
      if (file.truncated) anyTruncated = true;
    }

    return {
      filesChanged: files.length,
      additions,
      deletions,
      addedCount,
      modifiedCount,
      removedCount,
      anyTruncated,
    };
  }, [files]);

  const isFileCollapsed = (file: NormalizedDiffFile): boolean => {
    if (file.id in collapseOverrides) {
      return Boolean(collapseOverrides[file.id]);
    }
    return shouldAutoCollapse(file);
  };

  const toggleFile = (file: NormalizedDiffFile) => {
    const nextCollapsed = !isFileCollapsed(file);
    setCollapseOverrides((prev) => ({ ...prev, [file.id]: nextCollapsed }));
  };

  const handleCopyHash = async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(true);
      toast.success("Copied commit hash.");
      window.setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      toast.error("Clipboard copy was blocked.");
    }
  };

  const focusFileCard = (id: string) => {
    setCollapseOverrides((prev) => ({ ...prev, [id]: false }));
    const el = document.getElementById(`diff-file-${id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="rs-diff-wrap">
      <Card elevated className="rs-diff-header-card">
        <div className="rs-diff-header-top">
          <div style={{ minWidth: 0 }}>
            <div className="rs-mono-label" style={{ marginBottom: 4 }}>
              {compareData && baseHash ? "Diff summary" : "Commit snapshot"}
            </div>
            <h3 style={{ margin: 0, fontSize: 18 }}>{title}</h3>
            {commitDetail ? (
              <div className="rs-diff-meta-line">
                <span>
                  {commitDetail.author.name} &lt;{commitDetail.author.email}&gt;
                </span>
                <span>·</span>
                <span>
                  {formatDateShort(
                    commitDetail.committedAt ||
                      new Date(commitDetail.author.timestampSeconds * 1000).toISOString()
                  )}
                </span>
              </div>
            ) : null}
          </div>

          <div className="rs-diff-hash-actions">
            {baseHash ? (
              <Badge variant="neutral" className="rs-mono">
                {shortHash(baseHash)} → {shortHash(headHash)}
              </Badge>
            ) : (
              <Button
                size="sm"
                className="rs-mono"
                onClick={() => void handleCopyHash(headHash)}
                aria-label={`Copy commit hash ${shortHash(headHash)}`}
              >
                {shortHash(headHash)} · {copiedHash ? "Copied" : "Copy"}
              </Button>
            )}

            {commitDetail?.parents[0] ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {onSelectParentCommit ? (
                  <Button
                    size="sm"
                    onClick={() => onSelectParentCommit(commitDetail.parents[0]!)}
                  >
                    Parent {shortHash(commitDetail.parents[0]!, 8)}
                  </Button>
                ) : null}
                {onCompareParent ? (
                  <Button
                    size="sm"
                    onClick={() =>
                      onCompareParent(commitDetail.parents[0]!, commitDetail.hash)
                    }
                  >
                    Diff with parent
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="rs-diff-summary-chips">
          <Badge variant="neutral">
            {totals.filesChanged} {totals.filesChanged === 1 ? "file" : "files"} changed
          </Badge>
          <Badge variant="success">+{totals.additions} additions</Badge>
          <Badge variant="danger">-{totals.deletions} deletions</Badge>
          {totals.addedCount > 0 ? (
            <Badge variant="success">{totals.addedCount} added (A)</Badge>
          ) : null}
          {totals.modifiedCount > 0 ? (
            <Badge variant="info">{totals.modifiedCount} modified (M)</Badge>
          ) : null}
          {totals.removedCount > 0 ? (
            <Badge variant="danger">{totals.removedCount} deleted (D)</Badge>
          ) : null}
        </div>

        {totals.anyTruncated ? (
          <div className="rs-token-warning" role="status" style={{ marginTop: 12 }}>
            One or more files hit the backend diff cap (max 50 inline diffs or 1 MB file
            size). Inspect full blobs in the Code tab.
          </div>
        ) : null}
      </Card>

      {files.length > 0 ? (
        <div className="rs-diff-layout">
          <aside className="rs-card rs-diff-sidebar" aria-label="Changed files">
            <div className="rs-mono-label" style={{ marginBottom: 10 }}>
              Changed files ({files.length})
            </div>
            <ul className="rs-diff-file-nav">
              {files.map((file) => {
                const meta = statusBadgeMeta(file.status);
                return (
                  <li key={file.id}>
                    <button
                      type="button"
                      className="rs-diff-file-nav-btn"
                      onClick={() => focusFileCard(file.id)}
                      title={`${meta.text}: ${file.path}`}
                    >
                      <Badge variant={meta.variant} aria-label={meta.text}>
                        {file.status}
                      </Badge>
                      <span className="rs-mono rs-diff-file-nav-path">{file.path}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <div className="rs-diff-files">
            {files.map((file) => {
              const collapsed = isFileCollapsed(file);
              const autoCollapsed = shouldAutoCollapse(file);
              const meta = statusBadgeMeta(file.status);
              const numberedRows = collapsed ? [] : buildNumberedRows(file.lines);
              const visibleCap = visibleLineCaps[file.id] ?? DIFF_PAGE_SIZE;
              const visibleRows = numberedRows.slice(0, visibleCap);
              const remainingRows = Math.max(0, numberedRows.length - visibleRows.length);
              const oldTotal = Math.max(
                1,
                numberedRows.filter((r) => r.oldNumber !== null).length
              );
              const newTotal = Math.max(
                1,
                numberedRows.filter((r) => r.newNumber !== null).length
              );

              return (
                <article
                  key={file.id}
                  id={`diff-file-${file.id}`}
                  className="rs-card rs-diff-file-card"
                >
                  <div className="rs-diff-file-header">
                    <div className="rs-diff-file-title">
                      <Badge variant={meta.variant}>{file.status}</Badge>
                      <span className="rs-mono" style={{ fontSize: 13, fontWeight: 600 }}>
                        {file.path}
                      </span>
                      {file.status === "M" ? (
                        <span className="rs-mono" style={{ fontSize: 12 }}>
                          <span style={{ color: "var(--rs-diff-add-text)" }}>
                            +{file.additions}
                          </span>{" "}
                          <span style={{ color: "var(--rs-diff-del-text)" }}>
                            -{file.deletions}
                          </span>
                        </span>
                      ) : file.size !== undefined ? (
                        <Badge variant="neutral">{formatBytes(file.size)}</Badge>
                      ) : null}
                      {collapsed && autoCollapsed ? (
                        <Badge variant="warning">
                          Large diff collapsed ({file.lines.length} lines)
                        </Badge>
                      ) : null}
                    </div>

                    <Button
                      size="sm"
                      variant="ghost"
                      aria-expanded={!collapsed}
                      onClick={() => toggleFile(file)}
                    >
                      {collapsed ? "Expand" : "Collapse"}
                    </Button>
                  </div>

                  {!collapsed ? (
                    file.binary ? (
                      <div className="rs-diff-notice">
                        Binary file modified — inline text diff is unavailable.
                      </div>
                    ) : file.truncated ? (
                      <div className="rs-diff-notice">
                        Diff omitted by server size/file cap (
                        {formatBytes(file.newSize ?? file.size ?? 0)}). Open this file in
                        the Code tab to inspect full contents.
                      </div>
                    ) : file.status === "A" ? (
                      <div className="rs-diff-notice">
                        + Added: {file.path}
                        {file.size !== undefined ? ` (${file.size} B)` : ""}
                      </div>
                    ) : file.status === "D" ? (
                      <div className="rs-diff-notice">
                        - Removed: {file.path}
                        {file.size !== undefined ? ` (${file.size} B)` : ""}
                      </div>
                    ) : numberedRows.length === 0 ? (
                      <div className="rs-diff-notice">
                        File mode or empty contents updated without text line changes.
                      </div>
                    ) : (
                      <>
                        <div className="rs-diff-table-scroll">
                          <div className="rs-diff-hunk">
                            @@ -1,{oldTotal} +1,{newTotal} @@
                          </div>
                          <table className="rs-diff-table">
                            <tbody>
                              {visibleRows.map((row, idx) => {
                                const prefix =
                                  row.type === "add"
                                    ? "+"
                                    : row.type === "del"
                                      ? "-"
                                      : " ";
                                const rowClass =
                                  row.type === "add"
                                    ? "rs-diff-row rs-diff-row-add"
                                    : row.type === "del"
                                      ? "rs-diff-row rs-diff-row-del"
                                      : "rs-diff-row";
                                return (
                                  <tr key={idx} className={rowClass}>
                                    <td className="rs-diff-ln" aria-hidden="true">
                                      {row.oldNumber ?? ""}
                                    </td>
                                    <td className="rs-diff-ln" aria-hidden="true">
                                      {row.newNumber ?? ""}
                                    </td>
                                    <td className="rs-diff-code">
                                      <code>{`${prefix} ${row.line}`}</code>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                        {remainingRows > 0 ? (
                          <div className="rs-diff-pagination-bar">
                            <span style={{ fontSize: 12, color: "var(--rs-text-muted)" }}>
                              Showing {visibleRows.length} of {numberedRows.length} lines
                            </span>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              <Button
                                size="sm"
                                onClick={() =>
                                  setVisibleLineCaps((prev) => ({
                                    ...prev,
                                    [file.id]: visibleCap + DIFF_PAGE_SIZE,
                                  }))
                                }
                              >
                                Load next {Math.min(DIFF_PAGE_SIZE, remainingRows)} lines
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setVisibleLineCaps((prev) => ({
                                    ...prev,
                                    [file.id]: numberedRows.length,
                                  }))
                                }
                              >
                                Show all lines
                              </Button>
                            </div>
                          </div>
                        ) : null}
                      </>
                    )
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      ) : null}

      {commitDetail ? (
        <Card className="rs-snapshot-card">
          <div style={{ fontSize: 13 }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>
              Snapshot files ({commitDetail.tree.length}):
            </div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {commitDetail.tree.map((entry) => (
                <li key={entry.path}>
                  <code>{entry.path}</code> ({entry.size} B)
                </li>
              ))}
            </ul>
          </div>
        </Card>
      ) : null}
    </div>
  );
};
