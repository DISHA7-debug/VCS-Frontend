import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePublicReposQuery } from "../hooks/queries/useRepoQueries";
import { useSearchPlatformQuery } from "../hooks/queries/useNotificationQueries";
import { useUserReposQuery } from "../hooks/queries/useUserQueries";
import { useAuth } from "../hooks/useAuth";
import { useAppTheme } from "../hooks/useTheme";
import { getOwnerUsername } from "../types/api";
import { Badge, Button } from "./ui/Primitives";
import { EmptyState, SkeletonList } from "./ui/StateViews";
import "./commandPalette.css";

export type CommandScope = "all" | "repositories" | "actions";

export interface RecentPaletteItem {
  id: string;
  label: string;
  subtitle: string;
  to: string;
}

interface CommandPaletteProps {
  onClose: () => void;
  recentItems: RecentPaletteItem[];
  onRecordRecent: (item: RecentPaletteItem) => void;
}

interface PaletteEntry {
  id: string;
  section: "Recent" | "Repositories" | "Users" | "Actions";
  title: string;
  subtitle: string;
  badge?: string;
  shortcut?: string;
  onSelect: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  onClose,
  recentItems,
  onRecordRecent,
}) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useAppTheme();
  const navigate = useNavigate();

  const [scope, setScope] = useState<CommandScope>("all");
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const trimmed = query.trim();
  const normalized = trimmed.toLowerCase();

  const userReposQuery = useUserReposQuery(user?.username);
  const publicReposQuery = usePublicReposQuery(trimmed || undefined);
  const searchQuery = useSearchPlatformQuery(trimmed, "users");
  const searchUsers = searchQuery.data?.users;

  useEffect(() => {
    inputRef.current?.focus();
    const onGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onGlobalKeyDown);
    return () => window.removeEventListener("keydown", onGlobalKeyDown);
  }, [onClose]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const items: PaletteEntry[] = [];
    const seenRepoSlugs = new Set<string>();

    if (scope === "all" && !normalized) {
      for (const recent of recentItems) {
        items.push({
          id: `recent:${recent.id}`,
          section: "Recent",
          title: recent.label,
          subtitle: recent.subtitle,
          badge: "Recent",
          onSelect: () => {
            navigate(recent.to);
            onClose();
          },
        });
      }
    }

    if (scope === "all" || scope === "repositories") {
      const ownRepos = userReposQuery.data?.items ?? [];
      const publicRepos = publicReposQuery.data?.items ?? [];

      for (const repo of [...ownRepos, ...publicRepos]) {
        const owner = getOwnerUsername(repo.owner);
        const slug = `${owner}/${repo.name}`.toLowerCase();
        if (seenRepoSlugs.has(slug)) continue;
        seenRepoSlugs.add(slug);

        const matches =
          !normalized ||
          slug.includes(normalized) ||
          (repo.description ?? "").toLowerCase().includes(normalized);
        if (!matches) continue;

        const targetPath = `/${owner}/${repo.name}`;
        items.push({
          id: `repo:${slug}`,
          section: "Repositories",
          title: `${owner}/${repo.name}`,
          subtitle: repo.description || `Branch ${repo.defaultBranch}`,
          badge: repo.visibility,
          onSelect: () => {
            onRecordRecent({
              id: slug,
              label: `${owner}/${repo.name}`,
              subtitle: repo.description || "Repository",
              to: targetPath,
            });
            navigate(targetPath);
            onClose();
          },
        });
      }
    }

    if (scope === "all" && normalized.length > 0) {
      const matchedUsers = searchUsers?.items ?? [];
      for (const dev of matchedUsers) {
        items.push({
          id: `user:${dev.username}`,
          section: "Users",
          title: `@${dev.username}`,
          subtitle: dev.bio || `${dev.counts.repos} repositories`,
          badge: "User",
          onSelect: () => {
            navigate(`/${dev.username}`);
            onClose();
          },
        });
      }
    }

    if (scope === "all" || scope === "actions") {
      const profilePath = user?.username ? `/${user.username}` : "/profile";
      const quickActions: Omit<PaletteEntry, "section">[] = [
        {
          id: "action:new-repo",
          title: "New repository",
          subtitle: "Create a public or private repository",
          shortcut: "/new",
          onSelect: () => {
            navigate("/new");
            onClose();
          },
        },
        {
          id: "action:dashboard",
          title: "Go to Dashboard",
          subtitle: "View workspace metrics and activity",
          shortcut: "/",
          onSelect: () => {
            navigate("/");
            onClose();
          },
        },
        {
          id: "action:explore",
          title: "Explore public repositories",
          subtitle: "Browse public repositories pushed via CLI",
          shortcut: "/explore",
          onSelect: () => {
            navigate("/explore");
            onClose();
          },
        },
        {
          id: "action:issues",
          title: "Go to Issues",
          subtitle: "Track, filter, and manage repository issues",
          shortcut: "/issues",
          onSelect: () => {
            navigate("/issues");
            onClose();
          },
        },
        {
          id: "action:profile",
          title: "Open profile",
          subtitle: user?.username ? `@${user.username}` : "View profile",
          onSelect: () => {
            navigate(profilePath);
            onClose();
          },
        },
        {
          id: "action:settings",
          title: "Open Settings",
          subtitle: "Profile, sessions, personal access tokens, and theme",
          shortcut: "/settings",
          onSelect: () => {
            navigate("/settings");
            onClose();
          },
        },
        {
          id: "action:theme",
          title: `Switch to ${theme === "dark" ? "light" : "dark"} mode`,
          subtitle: "Toggle interface color theme",
          onSelect: () => {
            toggleTheme();
            onClose();
          },
        },
      ];

      if (user) {
        quickActions.push({
          id: "action:logout",
          title: "Sign out",
          subtitle: "End your current browser session",
          onSelect: () => {
            void logout().then(() => {
              navigate("/login");
              onClose();
            });
          },
        });
      }

      for (const action of quickActions) {
        const matches =
          !normalized ||
          action.title.toLowerCase().includes(normalized) ||
          action.subtitle.toLowerCase().includes(normalized);
        if (matches) {
          items.push({ ...action, section: "Actions" });
        }
      }
    }

    return items;
  }, [
    logout,
    navigate,
    normalized,
    onClose,
    onRecordRecent,
    publicReposQuery.data?.items,
    recentItems,
    scope,
    searchUsers,
    theme,
    toggleTheme,
    user,
    userReposQuery.data?.items,
  ]);

  const safeIndex = entries.length > 0 ? Math.min(activeIndex, entries.length - 1) : -1;
  const activeOptionId = safeIndex >= 0 ? `rs-cmdk-opt-${safeIndex}` : undefined;

  const isLoadingRepos =
    (scope === "all" || scope === "repositories") &&
    userReposQuery.isPending &&
    publicReposQuery.isPending;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key === "Tab" && dialogRef.current) {
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          "input, button, [href], [tabindex]:not([tabindex='-1'])"
        )
      ).filter((el) => !el.hasAttribute("disabled"));
      if (focusable.length > 0) {
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (entries.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % entries.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + entries.length) % entries.length);
    } else if (event.key === "Enter" && document.activeElement === inputRef.current) {
      event.preventDefault();
      const target = entries[safeIndex];
      target?.onSelect();
    }
  };

  let lastSection: PaletteEntry["section"] | null = null;

  return (
    <div
      className="rs-cmdk-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="rs-cmdk-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onKeyDown={handleKeyDown}
      >
        <div className="rs-cmdk-header">
          <input
            ref={inputRef}
            type="text"
            className="rs-cmdk-input"
            role="combobox"
            aria-label="Search repositories or run an action"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listboxId}
            aria-activedescendant={activeOptionId}
            placeholder="Search repositories or jump to an action..."
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
          />
          <Button size="sm" onClick={onClose} aria-label="Close dialog">
            Esc
          </Button>
        </div>

        <div className="rs-cmdk-tabs" role="tablist" aria-label="Command search scope">
          {(
            [
              { id: "all", label: "All" },
              { id: "repositories", label: "Repositories" },
              { id: "actions", label: "Actions" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={scope === tab.id}
              className="rs-cmdk-tab"
              onClick={() => {
                setScope(tab.id);
                setActiveIndex(0);
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          id={listboxId}
          role="listbox"
          aria-label="Command results"
          className="rs-cmdk-list"
        >
          {isLoadingRepos ? (
            <div style={{ padding: 12 }}>
              <SkeletonList rows={3} label="Searching repositories" />
            </div>
          ) : entries.length === 0 ? (
            <EmptyState
              illustration="no-search"
              title="No matching results"
              description={
                trimmed
                  ? `Nothing found for "${trimmed}".`
                  : "No items available in this scope."
              }
            />
          ) : (
            entries.map((entry, idx) => {
              const showGroup = entry.section !== lastSection;
              lastSection = entry.section;
              const isSelected = idx === safeIndex;

              return (
                <React.Fragment key={entry.id}>
                  {showGroup ? (
                    <div className="rs-cmdk-group-label">{entry.section}</div>
                  ) : null}
                  <button
                    id={`rs-cmdk-opt-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className="rs-cmdk-item"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={entry.onSelect}
                  >
                    <span className="rs-cmdk-item-main">
                      <span className="rs-cmdk-item-title">{entry.title}</span>
                      <span className="rs-cmdk-item-sub">{entry.subtitle}</span>
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {entry.badge ? (
                        <Badge variant={entry.badge === "public" ? "info" : "neutral"}>
                          {entry.badge}
                        </Badge>
                      ) : null}
                      {entry.shortcut ? (
                        <kbd className="rs-kbd">{entry.shortcut}</kbd>
                      ) : null}
                    </span>
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="rs-cmdk-footer">
          <div className="rs-cmdk-hints">
            <span>
              <kbd className="rs-kbd">↑↓</kbd> Select
            </span>
            <span>
              <kbd className="rs-kbd">↵</kbd> Open
            </span>
            <span>
              <kbd className="rs-kbd">Esc</kbd> Close
            </span>
          </div>
          <span>Real repository search via /api/v1/repos</span>
        </div>
      </div>
    </div>
  );
};
