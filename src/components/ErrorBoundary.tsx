import React from "react";
import { captureFrontendException } from "../lib/sentry";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Unexpected application error",
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    captureFrontendException(error, {
      mechanism: "react.error_boundary",
      componentStack: info.componentStack ?? undefined,
    });
  }

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main className="rs-page-shell" role="alert">
          <div
            className="rs-container rs-stack-md"
            style={{ maxWidth: 560, paddingBlock: 64 }}
          >
            <div className="rs-card rs-stack-sm">
              <h1 style={{ fontSize: "1.35rem", margin: 0 }}>Something went wrong</h1>
              <p className="rs-muted" style={{ margin: 0 }}>
                {this.state.message}
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 8 }}>
                <button
                  type="button"
                  className="rs-btn rs-btn-primary"
                  onClick={() => window.location.reload()}
                >
                  Reload page
                </button>
                <a className="rs-btn rs-btn-secondary" href="/">
                  Go Home
                </a>
              </div>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
