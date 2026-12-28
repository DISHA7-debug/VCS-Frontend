import React from "react";
import { EmptyIllustration, type EmptyIllustrationKind } from "./EmptyIllustrations";
import { Button, Card } from "./Primitives";

export const SkeletonLine: React.FC<{
  width?: string;
  height?: number;
}> = ({ width = "100%", height = 16 }) => (
  <div className="rs-skeleton" style={{ width, height }} aria-hidden="true" />
);

export const SkeletonList: React.FC<{
  rows?: number;
  label?: string;
}> = ({ rows = 3, label = "Loading content" }) => (
  <div
    role="status"
    aria-label={label}
    style={{ display: "flex", flexDirection: "column", gap: 10 }}
  >
    {Array.from({ length: rows }).map((_, index) => (
      <SkeletonLine key={index} height={18} width={index % 2 === 0 ? "100%" : "82%"} />
    ))}
  </div>
);

export const SkeletonCard: React.FC<{
  rows?: number;
  label?: string;
}> = ({ rows = 3, label = "Loading card" }) => (
  <Card role="status" aria-label={label}>
    <SkeletonLine height={20} width="45%" />
    <div style={{ height: 12 }} />
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonLine key={index} height={18} width={index % 2 === 0 ? "100%" : "82%"} />
      ))}
    </div>
  </Card>
);

export const ErrorState: React.FC<{
  title?: string;
  message: string;
  onRetry?: () => void;
}> = ({ title = "Unable to load data", message, onRetry }) => (
  <div
    role="alert"
    className="rs-card"
    style={{
      borderColor: "var(--rs-danger-border)",
      background: "var(--rs-danger-bg)",
      color: "var(--rs-danger-text)",
    }}
  >
    <p style={{ margin: "0 0 6px", fontWeight: 700 }}>{title}</p>
    <p style={{ margin: "0 0 12px", fontSize: 14 }}>{message}</p>
    {onRetry ? (
      <Button size="sm" onClick={onRetry}>
        Retry
      </Button>
    ) : null}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
  illustration?: EmptyIllustrationKind;
}> = ({ title, description, action, illustration }) => (
  <Card style={{ textAlign: "center", padding: 28 }}>
    {illustration ? <EmptyIllustration kind={illustration} /> : null}
    <p style={{ margin: "0 0 6px", fontWeight: 700 }}>{title}</p>
    {description ? (
      <p style={{ margin: "0 0 14px", color: "var(--rs-text-muted)", fontSize: 14 }}>
        {description}
      </p>
    ) : null}
    {action ?? null}
  </Card>
);

export const NotFoundState: React.FC<{
  code?: string;
  title?: string;
  description?: string;
  action?: React.ReactNode;
}> = ({
  code,
  title = "Page not found",
  description = "The resource you requested does not exist or you do not have permission to view it.",
  action,
}) => (
  <Card style={{ textAlign: "center", padding: 36 }}>
    <EmptyIllustration kind="not-found" />
    {code ? (
      <div
        className="rs-mono"
        style={{
          fontSize: 44,
          fontWeight: 700,
          lineHeight: 1,
          marginBottom: 10,
          color: "var(--rs-accent-inline)",
        }}
      >
        {code}
      </div>
    ) : null}
    <p style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700 }}>{title}</p>
    <p style={{ margin: "0 0 18px", color: "var(--rs-text-muted)", fontSize: 14 }}>
      {description}
    </p>
    {action ?? null}
  </Card>
);
