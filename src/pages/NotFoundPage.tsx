import React from "react";
import { Link } from "react-router-dom";
import { AdaptiveShell } from "../components/AppShell";
import { NotFoundState } from "../components/ui/StateViews";
import { usePageMeta } from "../lib/pageMeta";

export const NotFoundPage: React.FC = () => {
  usePageMeta({
    title: "404 Not Found — RepoSphere",
    description: "This resource does not exist or is not visible to your account.",
  });

  return (
    <AdaptiveShell>
      <main className="rs-page" style={{ maxWidth: 680 }}>
        <NotFoundState
          code="404"
          title="Page not found"
          description="This resource does not exist or is not visible to your account."
          action={
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <Link to="/" className="rs-btn rs-btn-primary">
                Home
              </Link>
              <Link to="/explore" className="rs-btn">
                Explore
              </Link>
            </div>
          }
        />
      </main>
    </AdaptiveShell>
  );
};

export default NotFoundPage;
