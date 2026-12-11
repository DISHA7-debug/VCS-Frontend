import { useEffect } from "react";

export interface PageMetaOptions {
  title: string;
  description?: string;
}

const DEFAULT_DESCRIPTION =
  "RepoSphere is a content-addressed version control platform with immutable commits, fast-forward branches, and issue tracking.";

function upsertMeta(
  selector: string,
  attrName: "name" | "property",
  key: string,
  content: string
) {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attrName, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export function usePageMeta({
  title,
  description = DEFAULT_DESCRIPTION,
}: PageMetaOptions): void {
  useEffect(() => {
    const fullTitle = title.includes("RepoSphere") ? title : `${title} • RepoSphere`;
    document.title = fullTitle;
    upsertMeta('meta[name="description"]', "name", "description", description);
    upsertMeta('meta[property="og:title"]', "property", "og:title", fullTitle);
    upsertMeta(
      'meta[property="og:description"]',
      "property",
      "og:description",
      description
    );
  }, [description, title]);
}
