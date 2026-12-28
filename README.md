# RepoSphere Frontend

![CI](https://github.com/DISHA7-debug/VCS-Frontend/actions/workflows/ci.yml/badge.svg)

GitHub-style **React 19 + TypeScript** web interface for RepoSphere: browse repositories, inspect commits and unified diffs, manage issues & fast-forward pull requests, track real-time notifications, and manage personal access tokens without ever storing secrets in Web Storage.

---

## Live Links & Architecture Repo

- **Live Web App (Vercel):** [https://vcs-frontend-five.vercel.app](https://vcs-frontend-five.vercel.app)
- **Live Backend API (Azure Container Apps):** [https://ca-reposphere-api.yellowbeach-06877e84.eastasia.azurecontainerapps.io](https://ca-reposphere-api.yellowbeach-06877e84.eastasia.azurecontainerapps.io)
- **Backend & CLI Repository:** [DISHA7-debug/VCS-Backend](https://github.com/DISHA7-debug/VCS-Backend)

> **Demo Walkthrough:** *Slot reserved for 2–3 minute recorded UI + CLI walkthrough.*

---

## Client & Auth Architecture

```mermaid
flowchart LR
  UI[React 19 Pages + TanStack Query] --> Client[Single Axios Client]
  Client -->|Authorization: Bearer in-memory JWT| API["/api/v1 (Vercel Rewrite or localhost:3002)"]
  Client -->|rs_session hint present + Web Lock single-flight| Refresh["POST /api/v1/auth/refresh (HttpOnly Cookie)"]
  UI -->|Lazy dynamic Socket.IO + JWT| RT[Real-Time Notifications]
  UI -->|Direct Presigned / SAS GET| Blob[(Object Storage)]
```

---

## Key Frontend Engineering & Security Controls

- **In-Memory Session Security:** Access tokens live strictly in React context memory (`localStorage` and `sessionStorage` are never used for tokens). Cross-tab silent refresh coordinates with Web Locks (`navigator.locks`) + BroadcastChannel and only fires on startup when the non-secret `rs_session` cookie hint is present.
- **Zero-XSS Content Rendering:**
  - Code viewer renders syntax highlighting strictly via React elements (`prism-react-renderer`) with **no `dangerouslySetInnerHTML`**.
  - Repository `README.md` renders through `marked` + `dompurify` with raw HTML, `javascript:`, `data:` URLs, and third-party embedded images blocked, plus `rel="noopener noreferrer"` on external links.
- **Performance & Bundle Budget Guardrail (`npm run check:prod-bundle`):**
  - Heavy code viewer (`HighlightedCodeTable`), diff viewer (`DiffViewer`), Markdown renderer (`MarkdownReadme`), pull requests, collaborators, and `/styleguide` (dev-only) are split or excluded cleanly.
  - fonts are self-hosted via `@fontsource` (Inter 400/600, JetBrains Mono 400) with zero third-party font requests.
  - Strict CI Content-Security-Policy (`vercel.json`): `default-src 'self'; script-src 'self'; font-src 'self'; frame-ancestors 'none'; object-src 'none'`.
- **Accessible Design System:** Dark-first palette with mirrored light theme, WCAG AA verified contrast tests (`wcagContrast.test.ts`), keyboard-accessible Command Palette (`Ctrl+K`), responsive layouts verified at `1280px` and `375px`, and React `ErrorBoundary` + optional Sentry envelope reporting.

---

## Features & Routes

- **Public:** `/` (Landing), `/explore` (cursor-paginated public repositories), `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `404` catch-all (also shown for inaccessible private resources)
- **Workspace (Authenticated / Hybrid):**
  - Dashboard (`/`) with real commit activity heatmap, open-issue counts, and storage quota bar
  - Create Repo (`/new`) & Repository Details (`/:owner/:name`) with collapsible file tree, Commit list/detail, Compare diff with truncation notices, Issues (`create`, `labels`, `comments`, `close/reopen`, `delete`), fast-forward Pull Requests, Stars, and Collaborators
  - User Profile (`/:username`) with followers/following counters, Follow toggle, repos, and contribution heatmap
  - Settings (`/settings`) with Profile (`https` avatar URL validation), active Sessions & logout-everywhere, PAT management (one-time secret display cleared on close/navigation), and Theme switcher

---

## Measured Test, Coverage & Bundle Output

- **Unit & Integration Tests (`npm run test:coverage`):** **16 Vitest files / 53 tests passing** (`70.71%` statements, `72.29%` lines) covering auth race conditions, XSS inert rendering, WCAG AA contrast, Command Palette, Pull Requests, Comments, Stars/Follows, Notifications, and ErrorBoundary.
- **Playwright Verification (`npm run test:e2e` + CI `Playwright Full-Flow E2E`):** Verifies built-preview theme persistence, keyboard drawer navigation, zero horizontal overflow at `375px`, and full-stack user registration (Mailpit), login, repo creation, CLI push, and commit viewing against the real Express backend.
- **Production Bundle (`npm run check:prod-bundle`):** **49 files**, **3 self-hosted font files**, **723.0 kB total JS** (budget `750 kB`), **37.9 kB total CSS** (budget `60 kB`), **0 styleguide references**, **0 production vulnerabilities**.

---

## Quickstart (< 5 Commands)

Requires **Node.js `26.x`** (`.nvmrc`) and a running [`VCS-Backend`](https://github.com/DISHA7-debug/VCS-Backend) API on `http://localhost:3002`.

```bash
git clone https://github.com/DISHA7-debug/VCS-Frontend.git && cd VCS-Frontend
cp .env.example .env
npm install
npm run dev            # opens Vite dev server at http://localhost:5173
```

Run checks locally:

```bash
npm run lint && npm run format:check && npm run typecheck && npm run test:coverage && npm run build && npm run check:prod-bundle
```

---

## License

MIT — see [`LICENSE`](./LICENSE).
