import React from "react";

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
      <button type="button" className="rs-btn" onClick={onRetry}>
        Retry
      </button>
    ) : null}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="rs-card" style={{ textAlign: "center", padding: 28 }}>
    <p style={{ margin: "0 0 6px", fontWeight: 700 }}>{title}</p>
    {description ? (
      <p style={{ margin: "0 0 14px", color: "var(--rs-text-muted)", fontSize: 14 }}>
        {description}
      </p>
    ) : null}
    {action ?? null}
  </div>
);
