import React, { useState } from "react";
import { Link } from "react-router-dom";
import demoDiffHeroWebp from "../assets/demo-diff-hero.webp";
import Navbar from "../components/Navbar";
import {
  ContentAddressedIcon,
  DirectTransferIcon,
  SecureDefaultIcon,
} from "../components/landing/FeatureIcons";
import { BrandLockup } from "../components/ui/BrandLockup";
import { Badge, Button, Card } from "../components/ui/Primitives";
import { EmptyState, ErrorState, SkeletonCard } from "../components/ui/StateViews";
import { usePublicReposQuery } from "../hooks/queries/useRepoQueries";
import { toApiClientError } from "../lib/apiClient";
import { CLI_SOURCE_INSTALL_DOCS_URL, SHOW_PACKAGE_INSTALL_CMD } from "../lib/env";
import { usePageMeta } from "../lib/pageMeta";
import "../styles/landing.css";

const CLI_SNIPPET = [
  "reposphere init",
  "reposphere add src/verify.ts",
  'reposphere commit -m "fix: verify digest"',
  "reposphere push main",
].join("\n");

function getRepoOwnerUsername(owner: string | { username: string }): string {
  return typeof owner === "object" && owner !== null ? owner.username : owner;
}

export const LandingPage: React.FC = () => {
  usePageMeta({
    title: "Version control you can verify",
    description:
      "Open-source SHA-256 content-addressed version control with direct object storage transfers, fast-forward branches, and issue tracking.",
  });

  const [copiedCli, setCopiedCli] = useState(false);
  const publicReposQuery = usePublicReposQuery();
  const publicRepos = (publicReposQuery.data?.items ?? []).slice(0, 6);

  const handleCopyCli = async () => {
    try {
      await navigator.clipboard.writeText(CLI_SNIPPET);
      setCopiedCli(true);
      window.setTimeout(() => setCopiedCli(false), 1800);
    } catch {
      setCopiedCli(false);
    }
  };

  return (
    <>
      <Navbar />
      <main id="main-content" className="rs-landing">
        <section className="rs-hero">
          <div className="rs-landing-container">
            <div className="rs-hero-head">
              <div className="rs-hero-pill">
                <span className="rs-hero-pill-dot" aria-hidden="true" />
                <span>Open source / SHA-256 content addressing / CLI-first</span>
              </div>

              <h1 className="rs-hero-title">
                Version control you can <span className="rs-hero-accent">verify.</span>
              </h1>

              <p className="rs-hero-sub">
                Every blob, UTF-8 byte-sorted tree, and canonical commit is SHA-256 hashed
                on both client and server before branches advance.
              </p>

              <div className="rs-hero-actions">
                <Link to="/register" className="rs-btn rs-btn-primary">
                  Get started
                </Link>
                <Link to="/explore" className="rs-btn rs-cta-mono">
                  Browse repositories
                </Link>
              </div>
            </div>

            <div className="rs-hero-showcase">
              <div className="rs-browser-frame">
                <div className="rs-browser-chrome">
                  <div className="rs-browser-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="rs-browser-url">
                    reposphere / reposphere-demo / core-hash / compare
                  </div>
                  <Badge variant="success">Verified SHA-256</Badge>
                </div>

                <img
                  src={demoDiffHeroWebp}
                  width={1200}
                  height={760}
                  fetchPriority="high"
                  alt="Seeded commit comparison view in RepoSphere showing real additions and modifications"
                  className="rs-hero-img"
                />
              </div>

              <div className="rs-cli-card" aria-label="CLI workflow example">
                <div className="rs-cli-card-header">
                  <span className="rs-mono-label">CLI WORKFLOW</span>
                  <Button
                    size="sm"
                    onClick={handleCopyCli}
                    aria-label="Copy CLI commands"
                  >
                    {copiedCli ? "Copied" : "Copy"}
                  </Button>
                </div>
                {SHOW_PACKAGE_INSTALL_CMD ? (
                  <pre className="rs-cli-pre" style={{ marginBottom: 8 }}>
                    <code>npm install -g @disha7-debug/reposphere</code>
                  </pre>
                ) : (
                  <p
                    style={{
                      margin: "0 0 8px",
                      fontSize: 12,
                      color: "var(--rs-text-muted)",
                    }}
                  >
                    CLI not yet published to npm ·{" "}
                    <a
                      href={CLI_SOURCE_INSTALL_DOCS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rs-inline-link"
                    >
                      Install from source
                    </a>
                  </p>
                )}
                <pre className="rs-cli-pre">
                  <code>{CLI_SNIPPET}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        <section className="rs-section" aria-labelledby="features-heading">
          <div className="rs-landing-container">
            <div className="rs-section-header">
              <div>
                <div className="rs-mono-label">ARCHITECTURE</div>
                <h2 id="features-heading" className="rs-section-title">
                  Built end-to-end around verifiable invariants
                </h2>
              </div>
            </div>

            <div className="rs-grid-3">
              <Card className="rs-feature-card">
                <ContentAddressedIcon />
                <h3>Content-Addressed Storage</h3>
                <p>
                  Files, UTF-8 byte-ordered trees, and commits are hashed
                  deterministically via <code>@reposphere/core</code> so server and CLI
                  never disagree.
                </p>
              </Card>

              <Card className="rs-feature-card">
                <DirectTransferIcon />
                <h3>Direct-to-S3 Transfers</h3>
                <p>
                  Blobs stream straight to S3/MinIO via short-lived presigned URLs with
                  verified byte lengths, SHA-256 checksums, and atomic quota accounting.
                </p>
              </Card>

              <Card className="rs-feature-card">
                <SecureDefaultIcon />
                <h3>Secure by Default</h3>
                <p>
                  Rotating HttpOnly refresh cookies, hashed <code>rsp_</code> personal
                  access tokens, atomic fast-forward CAS, and 404 isolation for private
                  repos.
                </p>
              </Card>
            </div>
          </div>
        </section>

        <section className="rs-section" aria-labelledby="how-heading">
          <div className="rs-landing-container">
            <div className="rs-section-header">
              <div>
                <div className="rs-mono-label">HOW IT WORKS</div>
                <h2 id="how-heading" className="rs-section-title">
                  From local working tree to verified remote diff
                </h2>
              </div>
            </div>

            <div className="rs-grid-3">
              <Card className="rs-step-card">
                <span className="rs-mono-label">01 / INIT</span>
                <h3>Initialize &amp; commit</h3>
                <p>
                  Stage clean working tree entries with automatic secret-file ignore
                  guards and deterministic SHA-256 commit hashes.
                </p>
              </Card>

              <Card className="rs-step-card">
                <span className="rs-mono-label">02 / PUSH</span>
                <h3>Upload &amp; finalize</h3>
                <p>
                  Upload missing objects in bounded parallel batches, verify stored
                  checksums on finalize, and advance branches atomically.
                </p>
              </Card>

              <Card className="rs-step-card">
                <span className="rs-mono-label">03 / BROWSE</span>
                <h3>Inspect &amp; review</h3>
                <p>
                  Browse repository trees, compare commits with line diffs, download
                  binaries safely, and track repository issues.
                </p>
              </Card>
            </div>
          </div>
        </section>

        <section className="rs-section" aria-labelledby="showcase-heading">
          <div className="rs-landing-container">
            <div className="rs-section-header">
              <div>
                <div className="rs-mono-label">PUBLIC SHOWCASE</div>
                <h2 id="showcase-heading" className="rs-section-title">
                  Live public repositories
                </h2>
              </div>
              <Link to="/explore" className="rs-btn rs-btn-sm rs-cta-mono">
                View all public repos →
              </Link>
            </div>

            {publicReposQuery.isPending ? (
              <div className="rs-grid-3">
                <SkeletonCard rows={2} label="Loading public repositories" />
                <SkeletonCard rows={2} label="Loading public repositories" />
                <SkeletonCard rows={2} label="Loading public repositories" />
              </div>
            ) : publicReposQuery.isError ? (
              <ErrorState
                title="Could not load public repositories"
                message={toApiClientError(publicReposQuery.error).message}
                onRetry={() => void publicReposQuery.refetch()}
              />
            ) : publicRepos.length === 0 ? (
              <EmptyState
                illustration="no-repos"
                title="No public repositories yet"
                description="Run the seed job locally or sign up to publish your first public repository."
                action={
                  <Link to="/register" className="rs-btn rs-btn-primary">
                    Create account
                  </Link>
                }
              />
            ) : (
              <div className="rs-grid-3">
                {publicRepos.map((repo) => {
                  const ownerName = getRepoOwnerUsername(repo.owner);
                  return (
                    <Card key={repo.id} className="rs-repo-card">
                      <div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 8,
                            marginBottom: 8,
                          }}
                        >
                          <Link
                            to={`/${encodeURIComponent(ownerName)}/${encodeURIComponent(repo.name)}`}
                            className="rs-repo-card-title"
                          >
                            {ownerName}/{repo.name}
                          </Link>
                          <Badge variant="info">Public</Badge>
                        </div>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 13,
                            lineHeight: 1.5,
                            color: "var(--rs-text-muted)",
                          }}
                        >
                          {repo.description || "No description provided."}
                        </p>
                      </div>

                      <div className="rs-repo-meta">
                        <Badge variant="neutral">{repo.defaultBranch || "main"}</Badge>
                        <span>{repo.openIssueCount ?? 0} open issues</span>
                        <span>
                          {Math.max(1, Math.round((repo.sizeBytes || 0) / 1024))} KB
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <footer className="rs-footer">
          <div className="rs-landing-container">
            <div className="rs-footer-cols">
              <div>
                <BrandLockup size="sm" />
                <p
                  style={{
                    margin: "12px 0 0",
                    fontSize: 13,
                    lineHeight: 1.55,
                    color: "var(--rs-text-muted)",
                    maxWidth: 260,
                  }}
                >
                  Open-source, content-addressed version control built for deterministic
                  verification.
                </p>
              </div>

              <div>
                <div className="rs-mono-label rs-footer-col-title">Platform</div>
                <ul className="rs-footer-links">
                  <li>
                    <Link to="/explore">Explore repositories</Link>
                  </li>
                  <li>
                    <Link to="/register">Create account</Link>
                  </li>
                  <li>
                    <Link to="/login">Sign in</Link>
                  </li>
                </ul>
              </div>

              <div>
                <div className="rs-mono-label rs-footer-col-title">Capabilities</div>
                <ul className="rs-footer-links">
                  <li>
                    <Link to="/reposphere-demo/core-hash">Sample repository</Link>
                  </li>
                  <li>
                    <Link to="/new">Create repository</Link>
                  </li>
                  <li>
                    <Link to="/issues">Issues workspace</Link>
                  </li>
                </ul>
              </div>

              <div>
                <div className="rs-mono-label rs-footer-col-title">Verification</div>
                <ul className="rs-footer-links">
                  <li>
                    <span style={{ color: "var(--rs-text-muted)" }}>
                      SHA-256 object digests
                    </span>
                  </li>
                  <li>
                    <span style={{ color: "var(--rs-text-muted)" }}>
                      Compare-and-swap heads
                    </span>
                  </li>
                  <li>
                    <span style={{ color: "var(--rs-text-muted)" }}>
                      Presigned storage URLs
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="rs-footer-wordmark" aria-hidden="true">
              RepoSphere
            </div>
          </div>
        </footer>
      </main>
    </>
  );
};
