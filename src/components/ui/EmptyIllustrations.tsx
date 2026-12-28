import React from "react";

export type EmptyIllustrationKind =
  | "no-repos"
  | "empty-repo"
  | "no-issues"
  | "no-search"
  | "no-tokens"
  | "no-activity"
  | "not-found";

interface EmptyIllustrationProps {
  kind: EmptyIllustrationKind;
  className?: string;
}

/**
 * Lightweight inline isometric SVG illustrations for empty and 404 states.
 * Uses theme border/text strokes and a single #F5A524 amber accent node.
 */
export const EmptyIllustration: React.FC<EmptyIllustrationProps> = ({
  kind,
  className = "",
}) => {
  return (
    <svg
      viewBox="0 0 120 88"
      width="120"
      height="88"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{
        display: "block",
        margin: "0 auto 14px",
        color: "var(--rs-text-muted)",
      }}
    >
      <defs>
        <pattern
          id={`iso-grid-${kind}`}
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 16 0 L 0 0 0 16"
            stroke="currentColor"
            strokeOpacity="0.12"
            strokeWidth="0.75"
          />
        </pattern>
      </defs>
      <rect x="8" y="6" width="104" height="76" rx="12" fill={`url(#iso-grid-${kind})`} />

      {kind === "no-repos" ? (
        <g stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round">
          <path d="M60 18 88 32 60 46 32 32 60 18Z" />
          <path d="M32 32v24l28 14 28-14V32" strokeOpacity="0.8" />
          <path d="M60 46v24" strokeOpacity="0.6" />
          <circle cx="84" cy="24" r="4.5" fill="#F5A524" stroke="none" />
        </g>
      ) : null}

      {kind === "empty-repo" ? (
        <g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M30 28 60 14 90 28v32L60 74 30 60V28Z" strokeDasharray="3 3" />
          <path d="M46 42h28M46 50h18" strokeOpacity="0.7" />
          <circle cx="76" cy="50" r="4.5" fill="#F5A524" stroke="none" />
        </g>
      ) : null}

      {kind === "no-issues" ? (
        <g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M60 18 86 30v26c0 12-11 19-26 22-15-3-26-10-26-22V30l26-12Z" />
          <path d="m49 46 8 8 15-16" strokeWidth="2" />
          <circle cx="82" cy="22" r="4.5" fill="#F5A524" stroke="none" />
        </g>
      ) : null}

      {kind === "no-search" ? (
        <g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="54" cy="40" r="17" />
          <path d="m66 52 16 14" strokeWidth="2.25" />
          <path d="M47 40h14" strokeOpacity="0.7" />
          <circle cx="67" cy="27" r="4.5" fill="#F5A524" stroke="none" />
        </g>
      ) : null}

      {kind === "no-tokens" ? (
        <g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="44" cy="44" r="13" />
          <circle cx="44" cy="44" r="4" strokeOpacity="0.7" />
          <path d="M57 44h30v8M77 44v6" />
          <circle cx="87" cy="36" r="4.5" fill="#F5A524" stroke="none" />
        </g>
      ) : null}

      {kind === "no-activity" ? (
        <g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="24" y="24" width="16" height="16" rx="3" strokeOpacity="0.45" />
          <rect x="44" y="24" width="16" height="16" rx="3" strokeOpacity="0.75" />
          <rect x="64" y="24" width="16" height="16" rx="3" strokeOpacity="0.45" />
          <rect x="44" y="44" width="16" height="16" rx="3" strokeOpacity="0.45" />
          <rect x="64" y="44" width="16" height="16" rx="3" strokeOpacity="0.75" />
          <circle cx="90" cy="52" r="4.5" fill="#F5A524" stroke="none" />
        </g>
      ) : null}

      {kind === "not-found" ? (
        <g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M34 26 54 18l20 8-20 8-20-8Z" />
          <path d="M34 26v22l20 8" strokeOpacity="0.7" />
          <path d="m74 36 16 14M90 36 74 50" strokeWidth="2" />
          <circle cx="54" cy="64" r="4.5" fill="#F5A524" stroke="none" />
        </g>
      ) : null}
    </svg>
  );
};
