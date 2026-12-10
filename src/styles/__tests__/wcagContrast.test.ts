import { describe, expect, it } from "vitest";
import tokensCss from "../tokens.css?raw";
import { contrastRatio } from "../../lib/contrast";

function extractThemeVars(css: string, marker: string): Record<string, string> {
  const startIdx = css.indexOf(marker);
  if (startIdx < 0) {
    throw new Error(`Missing CSS block: ${marker}`);
  }
  const openBrace = css.indexOf("{", startIdx);
  const closeBrace = css.indexOf("}", openBrace);
  const block = css.slice(openBrace + 1, closeBrace);

  const vars: Record<string, string> = {};
  const matches = block.matchAll(/(--rs-[a-z0-9-]+)\s*:\s*([^;]+);/gi);
  for (const m of matches) {
    vars[m[1]!] = m[2]!.trim();
  }
  return vars;
}

interface ContrastPair {
  label: string;
  fgVar: string;
  bgVar: string;
  minRatio: number;
}

const REQUIRED_PAIRS: ContrastPair[] = [
  {
    label: "Primary text on canvas",
    fgVar: "--rs-text-primary",
    bgVar: "--rs-bg-canvas",
    minRatio: 4.5,
  },
  {
    label: "Primary text on surface",
    fgVar: "--rs-text-primary",
    bgVar: "--rs-bg-surface",
    minRatio: 4.5,
  },
  {
    label: "Primary text on elevated",
    fgVar: "--rs-text-primary",
    bgVar: "--rs-bg-elevated",
    minRatio: 4.5,
  },
  {
    label: "Muted text on canvas",
    fgVar: "--rs-text-muted",
    bgVar: "--rs-bg-canvas",
    minRatio: 4.5,
  },
  {
    label: "Muted text on surface",
    fgVar: "--rs-text-muted",
    bgVar: "--rs-bg-surface",
    minRatio: 4.5,
  },
  {
    label: "Muted text on elevated",
    fgVar: "--rs-text-muted",
    bgVar: "--rs-bg-elevated",
    minRatio: 4.5,
  },
  { label: "Link on canvas", fgVar: "--rs-link", bgVar: "--rs-bg-canvas", minRatio: 4.5 },
  {
    label: "Link on surface",
    fgVar: "--rs-link",
    bgVar: "--rs-bg-surface",
    minRatio: 4.5,
  },
  {
    label: "Link on elevated",
    fgVar: "--rs-link",
    bgVar: "--rs-bg-elevated",
    minRatio: 4.5,
  },
  {
    label: "Primary button text",
    fgVar: "--rs-accent-text",
    bgVar: "--rs-accent",
    minRatio: 4.5,
  },
  {
    label: "Primary button hover text",
    fgVar: "--rs-accent-text",
    bgVar: "--rs-accent-hover",
    minRatio: 4.5,
  },
  {
    label: "Danger solid button text",
    fgVar: "--rs-danger-solid-text",
    bgVar: "--rs-danger-solid",
    minRatio: 4.5,
  },
  {
    label: "Neutral badge text",
    fgVar: "--rs-badge-neutral-text",
    bgVar: "--rs-badge-neutral-bg",
    minRatio: 4.5,
  },
  {
    label: "Info badge text",
    fgVar: "--rs-badge-info-text",
    bgVar: "--rs-badge-info-bg",
    minRatio: 4.5,
  },
  {
    label: "Success badge text",
    fgVar: "--rs-badge-success-text",
    bgVar: "--rs-badge-success-bg",
    minRatio: 4.5,
  },
  {
    label: "Warning badge text",
    fgVar: "--rs-badge-warning-text",
    bgVar: "--rs-badge-warning-bg",
    minRatio: 4.5,
  },
  {
    label: "Danger badge / error text",
    fgVar: "--rs-badge-danger-text",
    bgVar: "--rs-badge-danger-bg",
    minRatio: 4.5,
  },
  {
    label: "Diff added text",
    fgVar: "--rs-diff-add-text",
    bgVar: "--rs-diff-add-bg",
    minRatio: 4.5,
  },
  {
    label: "Diff removed text",
    fgVar: "--rs-diff-del-text",
    bgVar: "--rs-diff-del-bg",
    minRatio: 4.5,
  },
  {
    label: "Focus ring on surface",
    fgVar: "--rs-border-focus",
    bgVar: "--rs-bg-surface",
    minRatio: 3.0,
  },
];

describe("Design tokens WCAG AA contrast verification", () => {
  const darkVars = extractThemeVars(tokensCss, '[data-theme="dark"]');
  const lightVars = extractThemeVars(tokensCss, '[data-theme="light"]');

  for (const [themeName, vars] of [
    ["dark", darkVars],
    ["light", lightVars],
  ] as const) {
    it(`meets WCAG AA contrast for every semantic pair in ${themeName} theme`, () => {
      const reportLines: string[] = [];
      for (const pair of REQUIRED_PAIRS) {
        const fg = vars[pair.fgVar];
        const bg = vars[pair.bgVar];
        expect(fg, `Missing ${pair.fgVar} in ${themeName}`).toBeTruthy();
        expect(bg, `Missing ${pair.bgVar} in ${themeName}`).toBeTruthy();
        const ratio = contrastRatio(fg!, bg!);
        reportLines.push(`${pair.label}: ${ratio}:1 (${fg} on ${bg})`);
        expect(
          ratio,
          `${themeName} "${pair.label}" (${fg} on ${bg}) got ${ratio}:1, expected >= ${pair.minRatio}:1`
        ).toBeGreaterThanOrEqual(pair.minRatio);
      }
      // Emit measured ratios to Vitest stdout for CI audit visibility
      console.info(`[WCAG ${themeName}]\n${reportLines.join("\n")}`);
    });
  }
});
