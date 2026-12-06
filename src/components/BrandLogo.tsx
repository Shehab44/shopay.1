import React from "react";

export interface BrandMarkProps {
  className?: string;
  theme?: "light" | "dark";
}

/**
 * Official ALNOOR STORE geometric mark extracted from public/images/alnoor-logo.svg:
 * Folded espresso N (#5C4033 / #463026) with ascending copper arrow (#B87333).
 */
export function BrandMark({
  className = "h-9 w-auto",
  theme = "light",
}: BrandMarkProps) {
  const isDark = theme === "dark";
  return (
    <svg
      viewBox="0 0 117 91"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Middle Folded Espresso Depth */}
      <polygon
        points="32,27 52,27 76,91 56,91"
        fill={isDark ? "#5C4033" : "#463026"}
      />
      {/* Left Espresso Leg */}
      <polygon
        points="0,91 20,91 52,27 32,27"
        fill={isDark ? "#7C5846" : "#5C4033"}
      />
      {/* Ascending Copper Arrow Ribbon (#B87333) */}
      <polygon
        points="56,91 76,91 107,29 117,34 111.5,0 81,16 91,21"
        fill="#B87333"
      />
    </svg>
  );
}

export interface BrandLogoProps {
  variant?: "horizontal" | "mark";
  size?: "sm" | "md" | "lg";
  theme?: "light" | "dark";
  className?: string;
}

const MARK_SIZES = {
  sm: "h-7 w-auto",
  md: "h-9 sm:h-10 w-auto",
  lg: "h-14 w-auto",
} as const;

const LOGO_SIZES = {
  sm: "h-8 w-auto",
  md: "h-8 sm:h-10 lg:h-11 w-auto",
  lg: "h-12 sm:h-16 w-auto",
} as const;

/**
 * Official English-only ALNOOR STORE logo matching public/images/alnoor-logo.svg.
 * On dark surfaces (Footer), ALNOOR switches to white while the ascending arrow and STORE stay #B87333.
 */
export default function BrandLogo({
  variant = "horizontal",
  size = "md",
  theme = "light",
  className = "",
}: BrandLogoProps) {
  if (variant === "mark") {
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        <BrandMark theme={theme} className={MARK_SIZES[size]} />
      </span>
    );
  }

  if (theme === "dark") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 380 92"
        fill="none"
        direction="ltr"
        style={{ direction: "ltr" }}
        role="img"
        aria-label="ALNOOR STORE"
        className={`${LOGO_SIZES[size]} block shrink-0 select-none ${className}`}
      >
        <g>
          <polygon points="32,27 52,27 76,91 56,91" fill="#5C4033" />
          <polygon points="0,91 20,91 52,27 32,27" fill="#7C5846" />
          <polygon
            points="56,91 76,91 107,29 117,34 111.5,0 81,16 91,21"
            fill="#B87333"
          />
        </g>
        <text
          x="134"
          y="56"
          textAnchor="start"
          fill="#FFFFFF"
          fontFamily="'Segoe UI', 'Helvetica Neue', Arial, sans-serif"
          fontSize="50"
          fontWeight="800"
          letterSpacing="2.5"
        >ALNOOR</text>
        <text
          x="254"
          y="87"
          textAnchor="middle"
          fill="#B87333"
          fontFamily="'Segoe UI', 'Helvetica Neue', Arial, sans-serif"
          fontSize="21"
          fontWeight="700"
          letterSpacing="11"
        >STORE</text>
      </svg>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/alnoor-logo.svg"
      alt="ALNOOR STORE"
      className={`${LOGO_SIZES[size]} block shrink-0 select-none ${className}`}
    />
  );
}
