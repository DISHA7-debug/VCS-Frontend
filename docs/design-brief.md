# RepoSphere Design Brief (PR 3)

## 1. Visual Direction
- **Identity:** Dark-first, calm, precise developer tooling with a mirrored warm light theme.
- **Color Roles:**
  - **Amber (`#F5A524`)**: Brand primary actions, active states, focus rings, and a single accent word in hero headlines. Text on `#F5A524` uses `#1A1203`. Accent text/links/focus on light surfaces start at `#B45309` and are adjusted to `#9A4208` so elevated surface (`#F3F1EE`) contrast exceeds WCAG AA (`>= 4.5:1`).
  - **Green (`#3DDC97` dark / `#15803D` light)**: Diff additions, verified/success badges, and the 5-step contribution heatmap.
  - **Red (`#FF6B6B` dark / `#B91C1C` light)**: Diff deletions, destructive controls, and errors.
- **Starting Tokens & Mirrored Surfaces:**
  - **Dark:** canvas `#0B0B0D`, surface `#131316`, elevated `#1B1B1F`, border `#2A2A30`, text `#EDEDF0`, muted `#9A9AA6`.
  - **Light:** canvas `#FAF9F7`, surface `#FFFFFF`, elevated `#F3F1EE`, border `#E4E1DC`, text `#18181B`, muted `#5F5F6B`.
  - Every semantic foreground/background pair is verified programmatically via `src/styles/__tests__/wcagContrast.test.ts` (`>= 4.5:1` normal text, `>= 3.0:1` focus rings).
- **Typography:**
  - **UI:** Self-hosted `Inter` (`@fontsource/inter`, latin subset).
  - **Monospace:** Self-hosted `JetBrains Mono` (`@fontsource/jetbrains-mono`, latin subset) for commit hashes, paths, code, and uppercase letter-spaced section labels.
  - **Font budget:** Maximum **3** self-hosted `.woff2` font files (`inter-latin-400`, `inter-latin-600`, `jetbrains-mono-latin-400`), `font-display: swap`, zero third-party requests.
- **Shape, Borders & Motion:**
  - `8px` control radius, `12px` card radius, `1px solid` borders, minimal/no shadows, pill badges (`999px`) for visibility, branches, and statuses.
  - Background faint grid + soft corner amber glow implemented purely with CSS (`prefers-reduced-motion: reduce` respected; zero JS visual effect libraries).
  - Transitions `150–200ms`.

## 2. Approved Logo & Brand Lockup
- **Chosen Emblem:** **Concept 1 — Branch Monogram** ([`brand-logo.svg`](../src/assets/brand-logo.svg)) — an `R` formed from a bold vertical stem, branching `#F5A524` arc, and two commit nodes (`#F5A524` / `#3DDC97`). Concepts 2 and 3 remain archived solely in [`docs/logos/`](./logos/) and are excluded from the application bundle.
- **16px Legibility Rule:** Within the `64x64` viewBox, the vertical stem uses `8.5` stroke width (`2.125px` at `16px`) and the branching arc uses `8.0` stroke width (`2.0px` at `16px`), keeping every stroke at least `2px` wide in both light and dark browser tabs.
- **Monochrome Variants:**
  - White monochrome ([`brand-logo-mono-white.svg`](../src/assets/brand-logo-mono-white.svg)) for dark backgrounds and watermarks.
  - Black monochrome ([`brand-logo-mono-black.svg`](../src/assets/brand-logo-mono-black.svg)) for light print/backgrounds.
- **Horizontal Lockup & Clear-Space Rules:** [`BrandLockup`](../src/components/ui/BrandLockup.tsx) pairs the emblem with `"RepoSphere"` in `Inter 600` (`-0.02em` tracking). Maintain minimum clear space of **`0.5x` emblem height** around all four sides of the lockup (`>= 14px` clear margin at `28px` mark size), and never render the standalone mark below `16px` or the lockup below `24px` height.

## 3. Inspiration References (Original SVG / Layout Interpretation Only)
Visual direction draws structural inspiration (never copying assets, imagery, copy, or brand names) from:
- Framed dark hero, isometric line-art, code card, mono labels
- Hero pill badge above headline, uppercase mono secondary actions
- Multi-column footer with oversized subtle CSS wordmark
- Diff review header, browser-framed real app preview, dual line-number gutters, tinted add/del rows, changed-files sidebar, summary chips
- IDE explorer tree with file-type icons, tabs, line-numbered syntax viewer
- Signed-in collapsible left sidebar, real-metric stat cards, status/visibility pills, green heatmap
- Centered 720px Settings sub-nav + sticky unsaved-changes bar
- Lightweight custom isometric SVG empty states with single amber focal dot
- Dedicated 404 screen (shared seamlessly for missing and inaccessible private resources)
- Accessible `Ctrl/Cmd+K` command palette with scope tabs, quick actions, and keyboard hints

## 4. PR Split & Scope
- **PR 3A:** Design tokens + WCAG AA contrast audit, UI primitives, 3 logo concepts + 16px favicon/OG assets, AppShell (collapsible sidebar + search trigger + user menu + mobile drawer) + public top Navbar, Toast/StateViews, and dev-only `/styleguide` route.
- **PR 3B (+ Backend seed PR):** Public Landing page (headline `"Version control you can verify."` + WebP real seeded diff screenshot + overlapping CLI commands card + custom isometric SVG feature cards + 3-step how-it-works + real public repos + footer wordmark) and Explore page, plus idempotent `npm run seed:demo` backend PR.
- **PR 3C:** Settings (`/settings` sub-nav: Profile, Security & sessions, Access tokens with copy-once security, Appearance) + sticky unsaved-changes bar.
- **PR 3D:** Restyle Dashboard (real stats + quota check, recent repos table, 12-month green heatmap), Repo code/file tree (`prism-react-renderer` / non-`dangerouslySetInnerHTML`, sanitized Markdown README, empty-repo CLI setup), Commit & Compare dual-gutter diffs (respecting backend diff caps), Issues, and Profile pages.
- **PR 3E:** Accessible `Ctrl/Cmd+K` Command Palette (`All`, `Repositories`, `Actions`), dedicated 404 view, and isometric amber-dot SVG illustrations for empty/error states.

## 5. Quality & Performance Budgets
- Landing LCP `< 2.5s` on throttled mobile profile; hero screenshots in `.webp` with explicit `width` and `height`.
- Screenshots at `1280px` and `375px` (dark + light), WCAG AA contrast report, keyboard navigation check, unit + Playwright tests, CI green, and manual test script on every PR.

## 6. External Avatar CSP & Privacy Trade-Off
- Both client (`Avatar` / `ProfileSettingsSection`) and backend (`PATCH /api/v1/me`) accept **only `https://`** URLs (or an empty string) for `avatarUrl`, rejecting `http://`, `javascript:`, `data:`, and malformed URLs.
- [`vercel.json`](../vercel.json) enforces a deliberate Content Security Policy (`default-src 'self'; script-src 'self'; font-src 'self'; img-src 'self' data: https:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'`) while [`Avatar`](../src/components/ui/Avatar.tsx) applies `loading="lazy"`, `referrerPolicy="no-referrer"`, and falls back automatically to an initials badge when `avatarUrl` is empty or fails to load (`onError`).
- **Privacy trade-off:** Allowing `img-src https:` lets users link any HTTPS avatar host without storing user image binaries in S3 yet, **at the cost that any visitor's browser sends an HTTPS request directly to the third-party host** (revealing viewer IP address and timing to the host owner, though `Referrer` is suppressed via `no-referrer`). A production follow-up can close this metadata leak by routing/proxying uploaded avatars through the first-party S3 bucket behind `/avatars/` so `img-src` narrows to `'self'`.

