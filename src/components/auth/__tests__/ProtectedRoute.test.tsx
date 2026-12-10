import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AuthProvider } from "../../../context/AuthContext";
import type { AuthUser } from "../../../services/authApi";
import { ProtectedRoute } from "../ProtectedRoute";

const LocationEcho = () => {
  const loc = useLocation();
  return <div data-testid="location-echo">{`${loc.pathname}${loc.search}`}</div>;
};

const demoUser: AuthUser = {
  id: "u1",
  username: "alice",
  email: "alice@example.com",
  emailVerified: true,
  role: "user",
};

describe("ProtectedRoute", () => {
  it("shows loading indicator while session restore is in flight", () => {
    render(
      <AuthProvider initialStatus="loading" skipInitialRestore>
        <MemoryRouter initialEntries={["/new"]}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/new" element={<div>Secret New Repo Form</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(
      screen.getByRole("status", { name: /restoring session/i })
    ).toBeInTheDocument();
    expect(screen.queryByText(/secret new repo form/i)).not.toBeInTheDocument();
  });

  it("redirects unauthenticated visitors to /login preserving encoded ?next= path", () => {
    render(
      <AuthProvider initialStatus="unauthenticated" skipInitialRestore>
        <MemoryRouter initialEntries={["/alice/app/issues?state=open"]}>
          <Routes>
            <Route path="/login" element={<LocationEcho />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/:owner/:name/issues" element={<div>Protected</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByTestId("location-echo")).toHaveTextContent(
      "/login?next=%2Falice%2Fapp%2Fissues%3Fstate%3Dopen"
    );
  });

  it("renders protected route children when authenticated", () => {
    render(
      <AuthProvider initialUser={demoUser} skipInitialRestore>
        <MemoryRouter initialEntries={["/new"]}>
          <Routes>
            <Route path="/login" element={<div>Login Page</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/new" element={<div>Protected Create Repo</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByText("Protected Create Repo")).toBeInTheDocument();
  });
});
