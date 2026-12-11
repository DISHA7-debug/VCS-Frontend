export const queryKeys = {
  account: {
    me: () => ["account", "me"] as const,
    sessions: () => ["account", "sessions"] as const,
    tokens: () => ["account", "tokens"] as const,
  },
  users: {
    detail: (username: string) =>
      ["users", "detail", username.trim().toLowerCase()] as const,
    repos: (username: string) =>
      ["users", "repos", username.trim().toLowerCase()] as const,
    activity: (username: string, from?: string, to?: string) =>
      ["users", "activity", username.trim().toLowerCase(), from ?? "", to ?? ""] as const,
  },
  repos: {
    publicList: (q?: string) => ["repos", "public", q ?? ""] as const,
    detail: (owner: string, name: string) =>
      ["repos", "detail", owner.trim().toLowerCase(), name] as const,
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
  },
} as const;
