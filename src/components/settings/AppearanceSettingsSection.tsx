import React from "react";
import { Badge, Card } from "../ui/Primitives";
import { useAppTheme } from "../../hooks/useTheme";

export const AppearanceSettingsSection: React.FC = () => {
  const { theme, setTheme } = useAppTheme();

  return (
    <Card>
      <h2 style={{ margin: "0 0 6px", fontSize: 16 }}>Theme preference</h2>
      <p style={{ margin: "0 0 16px", fontSize: 13, color: "var(--rs-text-muted)" }}>
        Choose between the dark-first Obsidian surface and the mirrored Warm Stone light
        theme. Saved without using localStorage.
      </p>

      <div className="rs-theme-cards" role="group" aria-label="Interface theme selection">
        <button
          type="button"
          className="rs-theme-card"
          aria-pressed={theme === "dark"}
          onClick={() => setTheme("dark")}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              width: "100%",
            }}
          >
            <span style={{ fontWeight: 600, fontSize: 15 }}>Obsidian Dark</span>
            {theme === "dark" ? <Badge variant="info">Active</Badge> : null}
          </div>
          <div
            aria-hidden="true"
            style={{
              display: "flex",
              gap: 6,
              padding: 10,
              borderRadius: 8,
              background: "#0B0B0D",
              border: "1px solid #2A2A30",
              width: "100%",
              boxSizing: "border-box",
            }}
          >
            <span
              style={{
                width: 24,
                height: 16,
                borderRadius: 4,
                background: "#131316",
                border: "1px solid #2A2A30",
              }}
            />
            <span
              style={{ width: 24, height: 16, borderRadius: 4, background: "#F5A524" }}
            />
            <span
              style={{ width: 24, height: 16, borderRadius: 4, background: "#3DDC97" }}
            />
          </div>
          <span style={{ fontSize: 12, color: "var(--rs-text-muted)" }}>
            Low-glare charcoal surfaces with high-contrast amber highlights.
          </span>
        </button>

        <button
          type="button"
          className="rs-theme-card"
          aria-pressed={theme === "light"}
          onClick={() => setTheme("light")}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              width: "100%",
            }}
          >
            <span style={{ fontWeight: 600, fontSize: 15 }}>Warm Stone Light</span>
            {theme === "light" ? <Badge variant="info">Active</Badge> : null}
          </div>
          <div
            aria-hidden="true"
            style={{
              display: "flex",
              gap: 6,
              padding: 10,
              borderRadius: 8,
              background: "#FAF9F7",
              border: "1px solid #E4E1DC",
              width: "100%",
              boxSizing: "border-box",
            }}
          >
            <span
              style={{
                width: 24,
                height: 16,
                borderRadius: 4,
                background: "#FFFFFF",
                border: "1px solid #E4E1DC",
              }}
            />
            <span
              style={{ width: 24, height: 16, borderRadius: 4, background: "#F5A524" }}
            />
            <span
              style={{ width: 24, height: 16, borderRadius: 4, background: "#15803D" }}
            />
          </div>
          <span style={{ fontSize: 12, color: "var(--rs-text-muted)" }}>
            Paper canvas with WCAG AA contrast across badges and diffs.
          </span>
        </button>
      </div>
    </Card>
  );
};
