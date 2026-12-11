import React from "react";
import colorLogo from "../../assets/brand-logo.svg";
import monoBlackLogo from "../../assets/brand-logo-mono-black.svg";
import monoWhiteLogo from "../../assets/brand-logo-mono-white.svg";

export type BrandLockupVariant = "color" | "mono-white" | "mono-black";
export type BrandLockupSize = "sm" | "md" | "lg";

const SIZE_MAP: Record<BrandLockupSize, { mark: number; fontSize: number; gap: number }> =
  {
    sm: { mark: 28, fontSize: 16, gap: 9 },
    md: { mark: 32, fontSize: 18, gap: 10 },
    lg: { mark: 40, fontSize: 22, gap: 12 },
  };

export interface BrandLockupProps {
  variant?: BrandLockupVariant;
  size?: BrandLockupSize;
  showWordmark?: boolean;
  showClearSpaceGuide?: boolean;
}

export const BrandLockup: React.FC<BrandLockupProps> = ({
  variant = "color",
  size = "md",
  showWordmark = true,
  showClearSpaceGuide = false,
}) => {
  const { mark, fontSize, gap } = SIZE_MAP[size];
  const src =
    variant === "mono-white"
      ? monoWhiteLogo
      : variant === "mono-black"
        ? monoBlackLogo
        : colorLogo;
  const wordmarkColor =
    variant === "mono-white"
      ? "#FFFFFF"
      : variant === "mono-black"
        ? "#0B0B0D"
        : "var(--rs-text-primary)";

  const clearSpace = Math.round(mark * 0.5);

  return (
    <span
      className="rs-brand-lockup"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap,
        padding: showClearSpaceGuide ? clearSpace : 0,
        border: showClearSpaceGuide ? "1px dashed var(--rs-border-focus)" : undefined,
        borderRadius: showClearSpaceGuide ? 8 : undefined,
      }}
    >
      <img
        src={src}
        alt={showWordmark ? "" : "RepoSphere"}
        aria-hidden={showWordmark || undefined}
        width={mark}
        height={mark}
        style={{ display: "block", flexShrink: 0 }}
      />
      {showWordmark ? (
        <span
          style={{
            fontFamily: "var(--rs-font-sans)",
            fontWeight: 600,
            fontSize,
            lineHeight: 1,
            letterSpacing: "-0.02em",
            color: wordmarkColor,
          }}
        >
          RepoSphere
        </span>
      ) : null}
    </span>
  );
};
