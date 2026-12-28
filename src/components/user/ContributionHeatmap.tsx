import React, { useMemo, useState } from "react";
import HeatMap from "@uiw/react-heat-map";
import { useAppTheme } from "../../hooks/useTheme";
import { EmptyIllustration } from "../ui/EmptyIllustrations";
import type { ActivityDayDto } from "../../types/api";

interface ContributionHeatmapProps {
  items: ActivityDayDto[];
  totalCommits: number;
  from: string;
}

function toHeatMapDate(isoDate: string): string {
  return isoDate.replace(/-/g, "/");
}

export const ContributionHeatmap: React.FC<ContributionHeatmapProps> = ({
  items,
  totalCommits,
  from,
}) => {
  const { theme } = useAppTheme();
  const [hoveredCell, setHoveredCell] = useState<{ date: string; count: number } | null>(
    null
  );

  const values = useMemo(
    () =>
      items.map((entry) => ({
        date: toHeatMapDate(entry.date),
        count: entry.count,
      })),
    [items]
  );

  const palette = useMemo(
    () =>
      theme === "dark"
        ? ["#1b1b1f", "#0e4429", "#166534", "#22a559", "#3ddc97"]
        : ["#ebedf0", "#bbf7d0", "#4ade80", "#16a34a", "#15803d"],
    [theme]
  );

  const panelColors = useMemo(
    () => ({
      0: palette[0]!,
      1: palette[1]!,
      4: palette[2]!,
      8: palette[3]!,
      12: palette[4]!,
    }),
    [palette]
  );

  const startDate = useMemo(() => {
    const parsed = new Date(`${from}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? new Date("2026-01-01T00:00:00Z") : parsed;
  }, [from]);

  return (
    <div className="rs-card">
      <div className="rs-heatmap-header">
        <div>
          <div className="rs-mono-label" style={{ marginBottom: 4 }}>
            Activity (UTC)
          </div>
          <h2 style={{ margin: 0, fontSize: 18 }}>Contribution activity</h2>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          {hoveredCell ? (
            <span className="rs-badge rs-badge-info rs-mono">
              {hoveredCell.date}: {hoveredCell.count}{" "}
              {hoveredCell.count === 1 ? "commit" : "commits"}
            </span>
          ) : null}
          <span style={{ color: "var(--rs-text-muted)", fontSize: 13 }}>
            {totalCommits} {totalCommits === 1 ? "commit" : "commits"} in window
          </span>
        </div>
      </div>

      <div style={{ width: "100%", overflowX: "auto" }}>
        <HeatMap
          value={values}
          startDate={startDate}
          rectSize={12}
          space={3}
          width={720}
          style={{
            color: theme === "dark" ? "#9a9aa6" : "#5f5f6b",
          }}
          panelColors={panelColors}
          weekLabels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}
          rectRender={(props, data) => {
            const { key: _ignoredKey, ...safeRectProps } =
              props as React.SVGProps<SVGRectElement> & { key?: React.Key };
            const cellCount = data.count ?? 0;
            const dateLabel = data.date || "";
            return (
              <rect
                key={`${dateLabel}-${safeRectProps.x}-${safeRectProps.y}`}
                {...safeRectProps}
                onMouseEnter={() => setHoveredCell({ date: dateLabel, count: cellCount })}
                onMouseLeave={() => setHoveredCell(null)}
              >
                <title>
                  {dateLabel}: {cellCount} {cellCount === 1 ? "commit" : "commits"}
                </title>
              </rect>
            );
          }}
        />
      </div>

      <div className="rs-heatmap-legend" aria-label="Contribution intensity scale">
        <span>Less</span>
        {palette.map((swatch, idx) => (
          <span
            key={idx}
            className="rs-heatmap-swatch"
            style={{ backgroundColor: swatch }}
            aria-hidden="true"
          />
        ))}
        <span>More</span>
      </div>

      {totalCommits === 0 ? (
        <div
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTop: "1px solid var(--rs-border)",
            display: "flex",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <div style={{ width: 92, flexShrink: 0 }}>
            <EmptyIllustration kind="no-activity" />
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "var(--rs-text-muted)" }}>
            No commits recorded in this UTC window yet. Push from the RepoSphere CLI to
            light up the graph.
          </p>
        </div>
      ) : null}
    </div>
  );
};
