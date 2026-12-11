import React, { useState } from "react";
import { normalizeHttpsAvatarSrc } from "../../lib/avatar";

export interface AvatarProps {
  username: string;
  src?: string | null;
  size?: number;
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  username,
  src,
  size = 40,
  className = "",
}) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const safeSrc = normalizeHttpsAvatarSrc(src);
  const initial = (username.trim().slice(0, 1) || "?").toUpperCase();

  if (safeSrc && failedSrc !== safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={`${username} avatar`}
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(safeSrc)}
        className={className}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          objectFit: "cover",
          border: "1px solid var(--rs-border)",
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      aria-label={`${username} avatar placeholder`}
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "var(--rs-accent)",
        color: "var(--rs-accent-text)",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: Math.max(14, Math.round(size * 0.36)),
        fontWeight: 800,
        flexShrink: 0,
      }}
    >
      {initial}
    </div>
  );
};
