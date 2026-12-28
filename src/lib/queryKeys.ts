export const queryKeys = {
  account: {
    me: () => ["account", "me"] as const,
    sessions: () => ["account", "sessions"] as const,
    tokens: () => ["account", "tokens"] as const,
  },
  notifications: {
    list: (unreadOnly = false) => ["notifications", "list", unreadOnly] as const,
  },
  search: {
    results: (q: string, type: "all" | "repos" | "users" = "all") =>
      ["search", type, q.trim()] as const,
  },
  users: {
    detail: (username: string) =>
      ["users", "detail", username.trim().toLowerCase()] as const,
    follow: (username: string) =>
      ["users", "follow", username.trim().toLowerCase()] as const,
    repos: (username: string) =>
      ["users", "repos", username.trim().toLowerCase()] as const,
    activity: (username: string, from?: string, to?: string) =>
      ["users", "activity", username.trim().toLowerCase(), from ?? "", to ?? ""] as const,
  },
  repos: {
    publicList: (q?: string) => ["repos", "public", q ?? ""] as const,
    detail: (owner: string, name: string) =>
      ["repos", "detail", owner.trim().toLowerCase(), name] as const,
    star: (owner: string, name: string) =>
      ["repos", "star", owner.trim().toLowerCase(), name] as const,
    collaborators: (owner: string, name: string) =>
      ["repos", "collaborators", owner.trim().toLowerCase(), name] as const,
    branches: (owner: string, name: string) =>
      ["repos", "branches", owner.trim().toLowerCase(), name] as const,
    commits: (owner: string, name: string, branch?: string) =>
      ["repos", "commits", owner.trim().toLowerCase(), name, branch ?? ""] as const,
    commitDetail: (owner: string, name: string, hash: string) =>
      ["repos", "commitDetail", owner.trim().toLowerCase(), name, hash] as const,
    compare: (owner: string, name: string, range: string) =>
      ["repos", "compare", owner.trim().toLowerCase(), name, range] as const,
    tree: (owner: string, name: string, ref: string, path?: string) =>
      ["repos", "tree", owner.trim().toLowerCase(), name, ref, path ?? ""] as const,
    blob: (owner: string, name: string, ref: string, path: string) =>
      ["repos", "blob", owner.trim().toLowerCase(), name, ref, path] as const,
    issues: (owner: string, name: string, state?: "open" | "closed" | "all") =>
      ["repos", "issues", owner.trim().toLowerCase(), name, state ?? "all"] as const,
    issueComments: (owner: string, name: string, issueNumber: number) =>
      ["repos", "issueComments", owner.trim().toLowerCase(), name, issueNumber] as const,
    pulls: (owner: string, name: string, state?: "open" | "merged" | "closed" | "all") =>
      ["repos", "pulls", owner.trim().toLowerCase(), name, state ?? "all"] as const,
    pullDetail: (owner: string, name: string, prNumber: number) =>
      ["repos", "pullDetail", owner.trim().toLowerCase(), name, prNumber] as const,
  },
} as const;
