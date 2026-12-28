# Contributing to RepoSphere Frontend

Thank you for contributing!

## Prerequisites

- Node.js `26.x` (matching `.nvmrc`)
- Running local [`VCS-Backend`](https://github.com/DISHA7-debug/VCS-Backend) for full end-to-end flows (`http://localhost:3002`)

## Development Workflow

1. Create a branch from `main` using Conventional Commits prefixes (`feat:`, `fix:`, `docs:`, `chore:`).
2. Copy `.env.example` to `.env` and run `npm install`.
3. Verify all checks before pushing:
   ```bash
   npm run lint
   npm run format:check
   npm run typecheck
   npm run test:coverage
   npm run build
   npm run check:prod-bundle
   ```
4. Preserve accessibility (keyboard navigation, ARIA names, WCAG AA contrast) and keep bundle budgets green.
