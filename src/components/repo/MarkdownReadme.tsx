import React, { useMemo } from "react";
import DOMPurify from "dompurify";
import { Marked } from "marked";

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSafeHref(href?: string | null): boolean {
  if (!href) return false;
  const trimmed = href.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

const markdownRenderer = new Marked({
  gfm: true,
  breaks: false,
});

markdownRenderer.use({
  renderer: {
    // Disable raw HTML inside Markdown by rendering raw HTML tokens as escaped text.
    html({ text }) {
      return escapeHtml(text);
    },
    link({ href, title, tokens }) {
      const label = this.parser.parseInline(tokens);
      if (!isSafeHref(href)) {
        return escapeHtml(label);
      }
      const safeTitle = title ? ` title="${escapeHtml(title)}"` : "";
      return `<a href="${escapeHtml(href!)}" rel="noopener noreferrer" target="_blank"${safeTitle}>${label}</a>`;
    },
  },
});

interface MarkdownReadmeProps {
  source: string;
  filename?: string;
}

/**
 * Renders repository Markdown strictly through a raw-HTML-disabled Marked pipeline
 * followed by DOMPurify sanitization. Never used for source code blobs or diffs.
 */
export const MarkdownReadme: React.FC<MarkdownReadmeProps> = ({
  source,
  filename = "README.md",
}) => {
  const cleanHtml = useMemo(() => {
    const rendered = markdownRenderer.parse(source, { async: false });
    return DOMPurify.sanitize(String(rendered), {
      ALLOWED_TAGS: [
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "p",
        "br",
        "hr",
        "ul",
        "ol",
        "li",
        "blockquote",
        "pre",
        "code",
        "strong",
        "em",
        "del",
        "a",
        "table",
        "thead",
        "tbody",
        "tr",
        "th",
        "td",
      ],
      ALLOWED_ATTR: ["href", "title", "rel", "target"],
      FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form", "img", "svg"],
      FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "style"],
    });
  }, [source]);

  return (
    <section className="rs-card rs-readme-card" aria-label={`${filename} preview`}>
      <div className="rs-readme-header">
        <span className="rs-mono-label">{filename}</span>
        <span className="rs-badge">Sanitized Markdown</span>
      </div>
      <div
        className="rs-markdown"
        // Safe: raw HTML tokens are escaped before Marked and output is filtered via strict DOMPurify allowlist.
        dangerouslySetInnerHTML={{ __html: cleanHtml }}
      />
    </section>
  );
};
