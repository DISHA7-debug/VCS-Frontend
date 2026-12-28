# RepoSphere Frontend

[![CI](https://github.com/DISHA7-debug/VCS-Frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/DISHA7-debug/VCS-Frontend/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](./LICENSE)

**A fast, accessible React 19 + TypeScript web interface for RepoSphere—browse repositories, inspect SHA-256 commits and unified diffs, collaborate on issues and fast-forward pull requests, and receive real-time notifications with zero tokens in Web Storage.**

---

## Live Application & Backend Repository

- **Live Web App:** [vcs-frontend-five.vercel.app](https://vcs-frontend-five.vercel.app)
- **Backend & CLI Repository:** [DISHA7-debug/VCS-Backend](https://github.com/DISHA7-debug/VCS-Backend)

---

## Table of Contents

- [Key Features](#key-features)
- [Client & Session Flow](#client--session-flow)
- [Engineering & Security Controls](#engineering--security-controls)
- [Routes Overview](#routes-overview)
- [Measured Performance, Lighthouse & Tests](#measured-performance-lighthouse--tests)
- [Local Quickstart](#local-quickstart)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Contributing, Security & License](#contributing-security--license)

---

## Key Features

- **Dark-First & Light Themes:** Calibrated amber-and-slate token system with WCAG AA verified contrast ratios across every interactive state, persisted theme preference, and self-hosted fonts (`Inter` 400/600, `JetBrains Mono` 400).
- **Repository Code & Diff Explorer:** Collapsible file tree, React-element syntax highlighting (`prism-react-renderer`), sanitized `README.md` preview, raw/presigned downloads, commit history pagination, and dual-gutter unified diffs with automatic collapse for large diffs.
- **Issues & Pull Requests:** Create, filter, label, comment, close/reopen issues; create and merge fast-forward pull requests between branches with conflict feedback.
- **Social, Search & Live Updates:** Repository stars, user followers/following, keyboard-navigable Command Palette (`Ctrl+K`) querying live repositories and users, real-time notification bell (`Socket.IO`), and UTC contribution heatmap on user profiles.
- **Account & Token Security UI:** Profile editing (`https`-only avatar URLs), active session listing with per-session revoke and sign-out-everywhere, and one-time Personal Access Token creation (`rsp_...`) cleared immediately on dialog close or navigation.

---

## Client & Session Flow

```mermaid
flowchart LR
  UI[React 19 + TanStack Query] --> Client[Single Axios Client]
  Client -->|Authorization: Bearer in-memory JWT| API["/api/v1 (Same-Origin Rewrite or localhost:3002)"]
  Client -->|rs_session hint present + Web Lock single-flight| Refresh["POST /api/v1/auth/refresh (HttpOnly Cookie)"]
  UI -->|Lazy Socket.IO + JWT| RT[Real-Time Notification Bell]
  UI -->|Direct Presigned / SAS GET| Blob[(Object Storage)]
```

---

## Engineering & Security Controls

- **Zero Persistent Credential Storage:** Short-lived JWTs live exclusively in React context memory (`localStorage` and `sessionStorage` never store tokens). Silent startup refreshes check the non-secret `rs_session` hint cookie, coordinate via Web Locks (`navigator.locks`) and `BroadcastChannel` across tabs cleanly under StrictMode, and avoid unauthenticated `401` noise on public pages.
- **Inert Rendering & XSS Prevention:**
  - Source files render syntax highlighting through React elements (`prism-react-renderer`) without `dangerouslySetInnerHTML`.
  - Markdown READMEs are sanitized with `marked` + `dompurify` (`raw HTML`, `javascript:`, `data:` URLs, and third-party embedded images blocked; `rel="noopener noreferrer"` enforced on external links).
- **Strict Content-Security-Policy (`vercel.json`):** `default-src 'self'; script-src 'self'; font-src 'self'; frame-ancestors 'none'; object-src 'none'`, plus immutable edge caching on `/assets/*` and zero third-party font CDNs.
- **Code Splitting & Fail-Safe Error Handling:** Code viewer, diff viewer, Markdown renderer, pull requests, and collaborators load via `React.lazy`, `/styleguide` is stripped from production bundles (`npm run check:prod-bundle`), and React [`ErrorBoundary`](./src/components/ErrorBoundary.tsx) wraps `<AppRoutes />` with optional lightweight Sentry reporting.

---

## Routes Overview

| Route | Access | Purpose |
| --- | --- | --- |
| `/`, `/explore` | Public / Hybrid | Product landing showcase, paginated public repository directory with search & sort |
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Public | Safe `?next=` validation, Mailpit/SMTP email verification, password reset flows |
| `/`, `/new` | Authenticated | Workspace dashboard (real activity heatmap, open issues, quota meter) & repo creation |
| `/:owner/:name`, `.../commit/:hash`, `.../compare/:range` | Public or Member (404 otherwise) | Code tree, syntax-highlighted blobs, commits, compare diffs, PRs, repo settings |
| `/:owner/:name/issues`, `/:username` | Public or Member (404 otherwise) | Issues & threaded comments; developer profile, followers/following, contribution heatmap |
| `/settings` | Authenticated | Profile, active sessions, personal access tokens (`rsp_`), appearance |

---

## Measured Performance, Lighthouse & Tests

### Lighthouse Scores (Headless Chromium, Mobile Profile)
- **Live Production URL ([vcs-frontend-five.vercel.app](https://vcs-frontend-five.vercel.app)):**
  - **Landing (`/`):** **97 Performance** | **100 Accessibility** | **100 Best Practices** | **100 SEO** (`FCP: 1.4s`, `LCP: 2.3s`, `TBT: 20ms`, `CLS: 0`)
- **Built Production Preview (`vite preview` + Local Seeded API):**
  - **Landing (`/`):** **99 Perf / 100 A11y / 100 BP / 100 SEO** (`FCP: 0.8s`, `LCP: 2.2s`, `TBT: 0ms`, `CLS: 0`)
  - **Explore (`/explore`):** **97 Perf / 100 A11y / 100 BP / 100 SEO** (`FCP: 0.8s`, `LCP: 2.6s`, `TBT: 0ms`, `CLS: 0`)
  - **Repository (`/:owner/:name`):** **93 Perf / 100 A11y / 100 BP / 100 SEO** (`FCP: 0.8s`, `LCP: 3.2s`, `TBT: 0ms`, `CLS: 0.013`)
  - **Commit (`.../commit/:hash`):** **98 Perf / 100 A11y / 100 BP / 100 SEO** (`FCP: 0.8s`, `LCP: 2.4s`, `TBT: 0ms`, `CLS: 0`)

### Bundle Budgets & Automated Tests
- **Production Bundle Audit (`npm run check:prod-bundle`):** **42** files, **3** self-hosted font files, **720.2 kB** total JS (budget `750 kB`), **37.9 kB** total CSS (budget `60 kB`), **0** `styleguide` references.
- **Unit & Integration Suite (`npm run test:coverage`):** **16 Vitest files / 53 tests passing** (`70.76%` statements, `72.31%` lines), covering auth race protection, XSS sanitization, WCAG contrast, Command Palette, PRs, comments, stars/follows, notifications, and `ErrorBoundary`.
- **Playwright E2E:** Built-preview UI checks (`npm run test:e2e`: theme persistence, keyboard navigation, zero overflow at `375px`) and CI full-stack E2E (`register -> Mailpit verify -> login -> create repo -> CLI push -> view commit`).
- **Supply Chain:** `npm audit --omit=dev --audit-level=high` passes with **0 vulnerabilities**.

---

## Local Quickstart

Requires **Node.js `26.x`** (`.nvmrc`) and a running [`VCS-Backend`](https://github.com/DISHA7-debug/VCS-Backend) API on `http://localhost:3002`.

```bash
git clone https://github.com/DISHA7-debug/VCS-Frontend.git && cd VCS-Frontend
cp .env.example .env
npm install
npm run dev            # opens http://localhost:5173
```

Run quality and bundle checks locally:

```bash
npm run lint && npm run format:check && npm run typecheck && npm run test:coverage && npm run build && npm run check:prod-bundle
```

---

## Environment Variables

All `VITE_*` variables are public in the client bundle—never store secrets here. See [`.env.example`](./.env.example):

- `VITE_API_URL`: Backend API origin in local development (default `http://localhost:3002`; `.vercel.app` deployments automatically route through same-origin `/api/v1` rewrites defined in `vercel.json`).
- `VITE_REALTIME_URL`: Optional explicit Socket.IO server origin when running behind a static proxy that does not upgrade WebSockets.
- `VITE_SENTRY_DSN`: Optional Sentry DSN for client error reporting (disabled when empty).

---

## Project Structure

```text
├── public/                # Favicons, robots.txt, Open Graph image
├── scripts/               # Production bundle auditor & Playwright E2E scripts
├── src/
│   ├── components/        # AppShell, Navbar, CommandPalette, NotificationBell, ErrorBoundary, repo/settings/ui modules
│   ├── context/           # In-memory AuthContext (Web Lock refresh + BroadcastChannel), Theme, Toast
│   ├── hooks/             # TanStack Query hooks (repos, issues, pulls, users, notifications, search) & Socket.IO hook
│   ├── lib/               # Single Axios client, typed queryKeys, env/URL guards, optional Sentry reporter
│   ├── pages/             # Route pages (Landing, Explore, Auth flows, Dashboard, Repo, Issues, Profile, Settings, 404)
│   ├── routes/            # Route table with lazy loading and static-before-dynamic ordering
│   ├── services/          # Typed API endpoint wrappers
│   └── styles/            # Design tokens, WCAG contrast tests, self-hosted fonts CSS
└── vercel.json            # Same-origin API rewrite, CSP headers, and immutable asset cache rules
```

---

## Contributing, Security & License

- **Contributing:** [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- **Security Policy:** [`SECURITY.md`](./SECURITY.md)
- **License:** MIT — [`LICENSE`](./LICENSE)
