import React, { useMemo } from "react";
import HeatMap from "@uiw/react-heat-map";
import { useAppTheme } from "../../hooks/useTheme";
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

  const values = useMemo(
    () =>
      items.map((entry) => ({
        date: toHeatMapDate(entry.date),
        count: entry.count,
      })),
    [items]
  );

  const panelColors = useMemo(
    () =>
      theme === "dark"
        ? {
            0: "#1e293b",
            1: "#0e4429",
            4: "#006d32",
            8: "#26a641",
            12: "#39d353",
          }
        : {
            0: "#e2e8f0",
            1: "#9be9a8",
            4: "#40c463",
            8: "#30a14e",
            12: "#216e39",
          },
    [theme]
  );

  const startDate = useMemo(() => {
    const parsed = new Date(`${from}T00:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? new Date("2026-01-01T00:00:00Z") : parsed;
  }, [from]);

  return (
    <div className="rs-card">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "baseline",
          gap: 8,
          marginBottom: 14,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 18 }}>Contribution activity</h2>
        <span style={{ color: "var(--rs-text-muted)", fontSize: 13 }}>
          {totalCommits} {totalCommits === 1 ? "commit" : "commits"} in window
        </span>
      </div>

      <div style={{ width: "100%", overflowX: "auto" }}>
        <HeatMap
          value={values}
          startDate={startDate}
          rectSize={12}
          space={3}
          width={720}
          style={{
            color: theme === "dark" ? "#94a3b8" : "#475569",
          }}
          panelColors={panelColors}
          weekLabels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]}
        />
      </div>
    </div>
  );
};
