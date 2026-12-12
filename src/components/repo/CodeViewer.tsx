import React, { Suspense, useMemo, useState } from "react";
import type { Language } from "prism-react-renderer";
import { Badge, Button } from "../ui/Primitives";
import { SkeletonList } from "../ui/StateViews";
import { useAppTheme } from "../../hooks/useTheme";
import { useToast } from "../../hooks/useToast";
import { formatBytes } from "../../lib/format";
import type { BlobReadDto } from "../../types/api";
import { FileTypeIcon } from "./FileTypeIcon";

const LazyHighlightedCodeTable = React.lazy(() => import("./HighlightedCodeTable"));
const LazyMarkdownReadme = React.lazy(() =>
  import("./MarkdownReadme").then((m) => ({ default: m.MarkdownReadme }))
);

const MAX_HIGHLIGHT_CHARS = 64_000;
const MAX_HIGHLIGHT_LINES = 1_500;

function detectLanguage(path: string): Language | "plain" {
  const lower = path.toLowerCase();
  if (lower.endsWith(".tsx")) return "tsx";
  if (lower.endsWith(".ts")) return "typescript";
  if (lower.endsWith(".jsx")) return "jsx";
  if (lower.endsWith(".js") || lower.endsWith(".mjs") || lower.endsWith(".cjs")) {
    return "javascript";
  }
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".css")) return "css";
  if (lower.endsWith(".md") || lower.endsWith(".mdx")) return "markdown";
  if (lower.endsWith(".yml") || lower.endsWith(".yaml")) return "yaml";
  if (lower.endsWith(".sh") || lower.endsWith(".bash") || lower.endsWith(".zsh")) {
    return "bash";
  }
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".go")) return "go";
  if (lower.endsWith(".rs")) return "rust";
  if (lower.endsWith(".html") || lower.endsWith(".xml") || lower.endsWith(".svg")) {
    return "markup";
  }
  return "plain";
}

const PlainCodeTable: React.FC<{ lines: readonly string[] }> = ({ lines }) => (
  <table className="rs-code-table">
    <tbody>
      {lines.map((line, lineIdx) => (
        <tr key={lineIdx} style={{ background: "transparent" }}>
          <td className="rs-code-ln" aria-hidden="true">
            {lineIdx + 1}
          </td>
          <td className="rs-code-cell">
            <code className="rs-code-line">{line || "\u200B"}</code>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

interface CodeViewerProps {
  path: string;
  blob: BlobReadDto;
  onClose?: () => void;
}

/**
 * Line-numbered source code viewer built strictly with React elements via
 * lazy-loaded prism-react-renderer (never dangerouslySetInnerHTML). Falls back to
 * plain-text React rendering for large or untyped files.
 */
export const CodeViewer: React.FC<CodeViewerProps> = ({ path, blob, onClose }) => {
  const { theme } = useAppTheme();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const [markdownMode, setMarkdownMode] = useState<"source" | "preview">("source");

  const isMarkdown = /\.(md|mdx)$/i.test(path);
  const content = blob.content ?? "";
  const lines = useMemo(() => content.split(/\r?\n/), [content]);
  const language = useMemo(() => detectLanguage(path), [path]);
  const isLargeForHighlight =
    content.length > MAX_HIGHLIGHT_CHARS || lines.length > MAX_HIGHLIGHT_LINES;
  const shouldHighlight = language !== "plain" && !isLargeForHighlight;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success("Copied file contents.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Clipboard copy was blocked by the browser.");
    }
  };

  const handleDownloadInlineRaw = () => {
    const fileBlob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(fileBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = blob.filename || path.split("/").pop() || "file.txt";
    link.rel = "noopener noreferrer";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="rs-code-card">
      <div className="rs-code-header">
        <div className="rs-code-title-group">
          <FileTypeIcon name={path} />
          <span className="rs-mono" style={{ fontSize: 13, fontWeight: 600 }}>
            {path}
          </span>
          <Badge variant="neutral">{formatBytes(blob.size)}</Badge>
          {blob.mode === "inline" ? (
            <Badge variant="neutral">{lines.length} lines</Badge>
          ) : null}
          {blob.mode === "inline" && isLargeForHighlight ? (
            <Badge variant="neutral">Plain text (large file)</Badge>
          ) : null}
        </div>

        <div className="rs-code-actions">
          {blob.mode === "inline" && isMarkdown ? (
            <div className="rs-segmented" role="group" aria-label="File view mode">
              <button
                type="button"
                className={`rs-seg-btn ${markdownMode === "source" ? "rs-seg-btn-active" : ""}`}
                onClick={() => setMarkdownMode("source")}
              >
                Code
              </button>
              <button
                type="button"
                className={`rs-seg-btn ${markdownMode === "preview" ? "rs-seg-btn-active" : ""}`}
                onClick={() => setMarkdownMode("preview")}
              >
                Preview
              </button>
            </div>
          ) : null}

          {blob.mode === "inline" ? (
            <>
              <Button size="sm" onClick={() => void handleCopy()}>
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button size="sm" onClick={handleDownloadInlineRaw}>
                Raw
              </Button>
            </>
          ) : null}

          {onClose ? (
            <Button size="sm" variant="ghost" onClick={onClose}>
              Close file
            </Button>
          ) : null}
        </div>
      </div>

      {blob.mode === "inline" ? (
        isMarkdown && markdownMode === "preview" ? (
          <div style={{ padding: 16 }}>
            <Suspense fallback={<SkeletonList rows={3} label="Loading preview" />}>
              <LazyMarkdownReadme source={content} filename={path} />
            </Suspense>
          </div>
        ) : (
          <div className="rs-code-scroll">
            {shouldHighlight ? (
              <Suspense fallback={<PlainCodeTable lines={lines} />}>
                <LazyHighlightedCodeTable
                  code={content}
                  language={language}
                  theme={theme}
                />
              </Suspense>
            ) : (
              <PlainCodeTable lines={lines} />
            )}
          </div>
        )
      ) : blob.getUrl ? (
        <div style={{ padding: 18 }}>
          <p style={{ margin: "0 0 12px", fontSize: 14, color: "var(--rs-text-muted)" }}>
            {blob.binary
              ? "Binary file preview is not shown inline."
              : "Large file is available via presigned download."}
          </p>
          <a
            className="rs-btn rs-btn-primary"
            href={blob.getUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={blob.filename}
          >
            Download {blob.filename}
          </a>
        </div>
      ) : null}
    </div>
  );
};

export default CodeViewer;
