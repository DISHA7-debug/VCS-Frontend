# Security Policy

## Reporting a Vulnerability

Please do **not** open a public GitHub issue for XSS findings, CSP bypasses, credential leaks, or authorization bugs.

Report vulnerabilities privately via GitHub Security Advisories (`Security -> Advisories -> Report a vulnerability`) with:

1. Affected route or component
2. Reproduction steps and browser/environment details
3. Potential security impact

## Security Controls Enforced in This Repo

- Access tokens remain in memory; refresh tokens stay in `HttpOnly` cookies on the API domain.
- No `dangerouslySetInnerHTML`; repository README HTML is stripped via DOMPurify with remote images and unsafe URL schemes blocked.
- Strict CSP in `vercel.json` (`default-src 'self'`, `script-src 'self'`, `frame-ancestors 'none'`).
- Gitleaks secret scanning and `npm audit --omit=dev --audit-level=high` run in CI on every PR.
