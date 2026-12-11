import React from "react";

interface FileTypeIconProps {
  name: string;
  isDir?: boolean;
  expanded?: boolean;
}

/**
 * Lightweight crisp inline SVG icons for repository tree entries.
 */
export const FileTypeIcon: React.FC<FileTypeIconProps> = ({
  name,
  isDir = false,
  expanded = false,
}) => {
  if (isDir) {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        className="rs-file-icon rs-file-icon-dir"
      >
        {expanded ? (
          <path
            d="M1.75 3.25A1.25 1.25 0 0 1 3 2h3.1c.38 0 .74.18.98.48l.67.85c.1.12.24.17.39.17H13A1.25 1.25 0 0 1 14.25 4.75v.5H2.8a1 1 0 0 0-.96.73L1.75 6.3V3.25Zm.5 3.5h12.2l-1.15 5.45a1.25 1.25 0 0 1-1.22 1H2.8a1.05 1.05 0 0 1-1.02-1.29l1.02-4.44a.9.9 0 0 1 .45-.72Z"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M1.75 3.5A1.25 1.25 0 0 1 3 2.25h3.1c.38 0 .74.18.98.48l.67.85c.1.12.24.17.39.17H13A1.25 1.25 0 0 1 14.25 5v7A1.25 1.25 0 0 1 13 13.25H3A1.25 1.25 0 0 1 1.75 12V3.5Z"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
        )}
      </svg>
    );
  }

  const lower = name.toLowerCase();
  const isCode = /\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|sh)$/.test(lower);
  const isDocs = /\.(md|mdx|txt)$/.test(lower);
  const isConfig = /\.(json|ya?ml|toml|css|html)$/.test(lower);

  const colorClass = isCode
    ? "rs-file-icon-code"
    : isDocs
      ? "rs-file-icon-docs"
      : isConfig
        ? "rs-file-icon-config"
        : "rs-file-icon-generic";

  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={`rs-file-icon ${colorClass}`}
    >
      <path
        d="M3.5 2.25A1.25 1.25 0 0 1 4.75 1h4.69c.33 0 .65.13.88.37l2.31 2.31c.24.23.37.55.37.88v9.19A1.25 1.25 0 0 1 11.75 15h-7A1.25 1.25 0 0 1 3.5 13.75v-11.5Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {isCode ? (
        <path
          d="m6.4 7.5-1.4 1.5 1.4 1.5m3.2-3 1.4 1.5-1.4 1.5"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M5.75 8h4.5m-4.5 2.5h3"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};
