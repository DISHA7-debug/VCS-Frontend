import React, { useState } from "react";
import { Badge, Button } from "../ui/Primitives";
import { formatBytes } from "../../lib/format";
import type { TreeListingEntryDto } from "../../types/api";
import { FileTypeIcon } from "./FileTypeIcon";

interface FileTreeSidebarProps {
  repoName: string;
  treePath: string;
  entries: TreeListingEntryDto[];
  selectedFilePath: string | null;
  onSelectFolder: (path: string) => void;
  onSelectFile: (path: string) => void;
}

/**
 * Collapsible repository explorer sidebar showing directories and files with
 * crisp file-type SVG icons, active selection highlighting, and breadcrumb back nav.
 */
export const FileTreeSidebar: React.FC<FileTreeSidebarProps> = ({
  repoName,
  treePath,
  entries,
  selectedFilePath,
  onSelectFolder,
  onSelectFile,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const parentFolder = treePath.includes("/")
    ? treePath.slice(0, treePath.lastIndexOf("/"))
    : "";

  return (
    <aside
      className={`rs-card rs-tree-sidebar ${collapsed ? "rs-tree-sidebar-collapsed" : ""}`}
      aria-label="Repository file tree"
    >
      <div className="rs-tree-header">
        {!collapsed ? (
          <div
            className="rs-mono-label"
            style={{ overflow: "hidden", textOverflow: "ellipsis" }}
          >
            {treePath ? `${repoName}/${treePath}` : repoName}
          </div>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand file tree" : "Collapse file tree"}
          title={collapsed ? "Expand file tree" : "Collapse file tree"}
          onClick={() => setCollapsed((prev) => !prev)}
        >
          {collapsed ? "Files →" : "←"}
        </Button>
      </div>

      {!collapsed ? (
        <ul className="rs-tree-list">
          {treePath ? (
            <li className="rs-tree-row">
              <button
                type="button"
                className="rs-tree-item"
                onClick={() => onSelectFolder(parentFolder)}
              >
                <FileTypeIcon name=".." isDir expanded />
                <span className="rs-mono">..</span>
              </button>
            </li>
          ) : null}

          {entries.map((entry) => {
            const isSelected = selectedFilePath === entry.path;
            const isDir = entry.type === "tree";
            return (
              <li
                key={entry.path}
                className={`rs-tree-row ${isSelected ? "rs-tree-item-active" : ""}`}
              >
                <button
                  type="button"
                  className="rs-tree-item"
                  onClick={() => {
                    if (isDir) {
                      onSelectFolder(entry.path);
                    } else {
                      onSelectFile(entry.path);
                    }
                  }}
                >
                  <FileTypeIcon name={entry.name} isDir={isDir} />
                  <span className="rs-tree-item-name">
                    {isDir ? `[dir] ${entry.name}` : entry.name}
                  </span>
                </button>
                {entry.size !== undefined ? (
                  <Badge variant="neutral">{formatBytes(entry.size)}</Badge>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </aside>
  );
};
