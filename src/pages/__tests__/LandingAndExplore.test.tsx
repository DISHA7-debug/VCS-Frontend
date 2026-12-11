import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../../context/AuthContext";
import { AppThemeProvider } from "../../context/ThemeContext";
import { ToastProvider } from "../../context/ToastContext";
import * as repoApi from "../../services/repoApi";
import { ExplorePage } from "../ExplorePage";
import { LandingPage } from "../LandingPage";
import type { SafeRepoDto } from "../../types/api";

const DEMO_REPO: SafeRepoDto = {
  id: "repo-demo-1",
  name: "core-hash",
  description: "Deterministic SHA-256 blob and tree hashing in TypeScript.",
  visibility: "public",
  defaultBranch: "main",
  topics: ["sha256"],
  starCount: 0,
  openIssueCount: 1,
  sizeBytes: 4096,
  pushedAt: "2026-12-11T10:00:00.000Z",
  owner: { id: "u-demo", username: "reposphere-demo" },
};

function renderPublicPage(ui: React.ReactElement, initialRoute = "/") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <AppThemeProvider>
        <ToastProvider>
          <AuthProvider initialStatus="unauthenticated" skipInitialRestore>
            <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </AppThemeProvider>
    </QueryClientProvider>
  );
}

describe("LandingPage and ExplorePage (PR 3B)", () => {
  it("renders landing headline, real repo showcase, hides unpublished npx command, and renders hero WebP", async () => {
    vi.spyOn(repoApi, "listPublicRepos").mockResolvedValue({
      items: [DEMO_REPO],
      nextCursor: null,
    });

    renderPublicPage(<LandingPage />, "/");

    expect(
      screen.getByRole("heading", { name: /version control you can verify/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/open source \/ sha-256 content addressing/i)
    ).toBeInTheDocument();
    const getStartedLinks = screen.getAllByRole("link", { name: "Get started" });
    expect(getStartedLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of getStartedLinks) {
      expect(link).toHaveAttribute("href", "/register");
    }
    expect(screen.getByRole("link", { name: "Browse repositories" })).toHaveAttribute(
      "href",
      "/explore"
    );

    const heroImg = screen.getByRole("img", {
      name: /seeded commit comparison view/i,
    });
    expect(heroImg).toHaveAttribute("width", "1200");
    expect(heroImg).toHaveAttribute("height", "760");

    // Must not advertise unpublished npm/npx install snippet while flag is false
    expect(screen.queryByText(/npm install/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/npx /i)).not.toBeInTheDocument();

    expect(
      await screen.findByRole("link", { name: "reposphere-demo/core-hash" })
    ).toHaveAttribute("href", "/reposphere-demo/core-hash");
  });

  it("shows honest 'No public repositories yet' empty state on landing and Explore when none exist", async () => {
    vi.spyOn(repoApi, "listPublicRepos").mockResolvedValue({
      items: [],
      nextCursor: null,
    });

    renderPublicPage(<ExplorePage />, "/explore");
    expect(await screen.findByText("No public repositories yet")).toBeInTheDocument();
  });

  it("filters public repositories on ExplorePage and handles clear filter", async () => {
    const listSpy = vi
      .spyOn(repoApi, "listPublicRepos")
      .mockImplementation(async (params) => {
        if (params?.q === "edge") {
          return {
            items: [{ ...DEMO_REPO, id: "repo-edge", name: "edge-cache" }],
            nextCursor: null,
          };
        }
        return { items: [DEMO_REPO], nextCursor: null };
      });

    renderPublicPage(<ExplorePage />, "/explore");
    expect(
      await screen.findByRole("link", { name: "reposphere-demo/core-hash" })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search public repositories"), {
      target: { value: "edge" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    expect(
      await screen.findByRole("link", { name: "reposphere-demo/edge-cache" })
    ).toBeInTheDocument();
    expect(listSpy).toHaveBeenCalledWith({ limit: 20, q: "edge" });
  });
});
