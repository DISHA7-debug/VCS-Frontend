import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { buildLoginRedirectPath } from "../../lib/navigation";
import "../../styles/auth.css";

export const ProtectedRoute: React.FC<{ children?: React.ReactNode }> = ({
  children,
}) => {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div
        className="rs-loading-screen"
        role="status"
        aria-live="polite"
        aria-label="Restoring session"
      >
        Restoring session...
      </div>
    );
  }

  if (status === "unauthenticated") {
    const loginPath = buildLoginRedirectPath(location.pathname, location.search);
    return <Navigate to={loginPath} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};
