import React, { useState } from "react";
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  Select,
  Textarea,
} from "../components/ui/Primitives";
import {
  EmptyState,
  ErrorState,
  NotFoundState,
  SkeletonCard,
} from "../components/ui/StateViews";
import Navbar from "../components/Navbar";
import { useAppTheme } from "../hooks/useTheme";
import { useToast } from "../hooks/useToast";
import { usePageMeta } from "../lib/pageMeta";
import concept1 from "../assets/logos/concept1-branch-monogram.svg";
import concept2 from "../assets/logos/concept2-hash-cube.svg";
import concept3 from "../assets/logos/concept3-sphere-orbit.svg";

const SAMPLE_TOKENS = [
  { name: "Canvas", cssVar: "--rs-bg-canvas" },
  { name: "Surface", cssVar: "--rs-bg-surface" },
  { name: "Elevated", cssVar: "--rs-bg-elevated" },
  { name: "Border", cssVar: "--rs-border" },
  { name: "Primary Text", cssVar: "--rs-text-primary" },
  { name: "Muted Text", cssVar: "--rs-text-muted" },
  { name: "Amber Accent", cssVar: "--rs-accent" },
  { name: "Success", cssVar: "--rs-success-text" },
  { name: "Danger", cssVar: "--rs-danger-text" },
];

export const StyleguidePage: React.FC = () => {
  usePageMeta({
    title: "Design System Styleguide",
    description:
      "Dev-only preview of RepoSphere tokens, typography, primitives, and state views.",
  });

  const { theme, setTheme } = useAppTheme();
  const toast = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [sampleName, setSampleName] = useState("acme/core-engine");

  const renderShowcase = (panelTheme: "dark" | "light") => (
    <section
      data-theme={panelTheme}
      style={{
        background: "var(--rs-bg-canvas)",
        color: "var(--rs-text-primary)",
        border: "1px solid var(--rs-border)",
        borderRadius: 12,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 18,
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
      >
        <span className="rs-mono-label">{panelTheme} theme preview</span>
        <Badge variant="info">WCAG AA verified</Badge>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {SAMPLE_TOKENS.map((t) => (
          <div
            key={t.cssVar}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "6px 10px",
              borderRadius: 8,
              border: "1px solid var(--rs-border)",
              background: "var(--rs-bg-surface)",
              fontSize: 12,
            }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 4,
                border: "1px solid var(--rs-border)",
                background: `var(${t.cssVar})`,
              }}
            />
            <span>{t.name}</span>
          </div>
        ))}
      </div>

      <Card>
        <div className="rs-mono-label" style={{ marginBottom: 10 }}>
          Buttons &amp; Pills
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          <Button variant="primary">Primary Action</Button>
          <Button>Secondary</Button>
          <Button variant="danger">Delete</Button>
          <Button variant="ghost">Ghost</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Badge variant="neutral">main</Badge>
          <Badge variant="info">public</Badge>
          <Badge variant="success">+42 added</Badge>
          <Badge variant="warning">dirty</Badge>
          <Badge variant="danger">-11 removed</Badge>
        </div>
      </Card>

      <Card>
        <div className="rs-mono-label" style={{ marginBottom: 10 }}>
          Inputs
        </div>
        <div style={{ display: "grid", gap: 12 }}>
          <Input
            label="Repository slug"
            value={sampleName}
            onChange={(e) => setSampleName(e.target.value)}
            hint="Lowercase alphanumeric and hyphens only."
          />
          <Select label="Visibility" defaultValue="public">
            <option value="public">Public</option>
            <option value="private">Private</option>
          </Select>
          <Textarea
            label="Commit message"
            rows={2}
            placeholder="feat: verify tree hashing"
          />
          <Input label="Validation example" error="Branch name cannot contain /." />
        </div>
      </Card>

      <div className="rs-table-wrap">
        <table className="rs-table">
          <thead>
            <tr>
              <th>Repository</th>
              <th>Branch</th>
              <th>Visibility</th>
              <th>Head Commit</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>reposphere/core</td>
              <td>
                <Badge variant="neutral">main</Badge>
              </td>
              <td>
                <Badge variant="info">Public</Badge>
              </td>
              <td className="rs-mono">a9f3e12</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        <SkeletonCard rows={2} label="Styleguide skeleton" />
        <EmptyState
          title="No repositories yet"
          description="Initialize a local repository or push over CLI to see objects here."
          action={<Button variant="primary">New repository</Button>}
        />
        <ErrorState
          title="Network timeout"
          message="Could not reach object storage."
          onRetry={() => toast.info("Retry clicked")}
        />
        <NotFoundState title="404 • Repository not found" />
      </div>
    </section>
  );

  return (
    <>
      <Navbar />
      <main
        className="rs-page"
        style={{ display: "flex", flexDirection: "column", gap: 20 }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div className="rs-mono-label">DEV-ONLY DESIGN REVIEW ROUTE</div>
            <h1 style={{ margin: "4px 0 0" }}>
              RepoSphere{" "}
              <span style={{ color: "var(--rs-accent-inline)" }}>Styleguide</span>
            </h1>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <Button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              Active theme: {theme}
            </Button>
            <Button onClick={() => toast.success("Commit verified and indexed")}>
              Success Toast
            </Button>
            <Button onClick={() => toast.error("Fast-forward check failed")}>
              Error Toast
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(true)}>
              Open Modal
            </Button>
          </div>
        </div>

        <Card>
          <div className="rs-mono-label" style={{ marginBottom: 10 }}>
            Logo Concepts (16px / 32px / 48px)
          </div>
          <div
            style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}
          >
            {[
              ["1. Branch Monogram (Default)", concept1],
              ["2. Hash Cube", concept2],
              ["3. Sphere & Orbit", concept3],
            ].map(([label, src]) => (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <img src={src} alt={label} width={40} height={40} />
                <img src={src} alt="" width={16} height={16} />
                <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
              </div>
            ))}
          </div>
        </Card>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
            gap: 20,
          }}
        >
          {renderShowcase("dark")}
          {renderShowcase("light")}
        </div>

        <Modal
          open={modalOpen}
          title="Example Accessible Modal"
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <Button onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => setModalOpen(false)}>
                Confirm
              </Button>
            </>
          }
        >
          <p style={{ margin: 0, color: "var(--rs-text-muted)", fontSize: 14 }}>
            Press Escape or click outside to close and restore focus cleanly.
          </p>
        </Modal>
      </main>
    </>
  );
};
