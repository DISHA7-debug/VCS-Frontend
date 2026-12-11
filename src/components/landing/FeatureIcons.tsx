import React from "react";

export const ContentAddressedIcon: React.FC = () => (
  <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <polygon
      points="24,6 40,15 24,24 8,15"
      stroke="var(--rs-text-primary)"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <polygon
      points="8,15 24,24 24,42 8,33"
      stroke="var(--rs-text-muted)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <polygon
      points="40,15 24,24 24,42 40,33"
      stroke="var(--rs-text-primary)"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <circle cx="24" cy="15" r="3.2" fill="#F5A524" />
  </svg>
);

export const DirectTransferIcon: React.FC = () => (
  <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <rect
      x="6"
      y="10"
      width="16"
      height="28"
      rx="3"
      stroke="var(--rs-text-muted)"
      strokeWidth="1.5"
    />
    <rect
      x="26"
      y="10"
      width="16"
      height="28"
      rx="3"
      stroke="var(--rs-text-primary)"
      strokeWidth="1.75"
    />
    <path
      d="M17 24 H31 M27 20 L31 24 L27 28"
      stroke="var(--rs-text-primary)"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="34" cy="16" r="3" fill="#F5A524" />
  </svg>
);

export const SecureDefaultIcon: React.FC = () => (
  <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <path
      d="M24 6 L39 12 V23 C39 32.5 32.4 39.6 24 42.5 C15.6 39.6 9 32.5 9 23 V12 L24 6 Z"
      stroke="var(--rs-text-primary)"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M18 24 L22 28 L31 19"
      stroke="var(--rs-text-muted)"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="24" cy="14" r="3" fill="#F5A524" />
  </svg>
);
