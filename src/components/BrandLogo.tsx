import React from "react";

export interface BrandMarkProps {
  className?: string;
}

/**
 * Official ALNOOR STORE geometric mark:
 * Folded espresso N (#5C4033 / #463026) with ascending copper arrow (#B87333).
 */
export function BrandMark({ className = "w-10 h-9" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 140 120"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Middle Folded Espresso Depth (#463026) */}
      <polygon points="42,42 62,42 86,106 66,106" fill="#463026" />
      {/* Left Espresso Leg (#5C4033) */}
      <polygon points="10,106 30,106 62,42 42,42" fill="#5C4033" />
      {/* Ascending Copper Arrow Ribbon (#B87333) */}
      <polygon
        points="66,106 86,106 117,44 127,49 121.5,15 91,31 101,36"
        fill="#B87333"
      />
    </svg>
  );
}

export interface BrandLogoProps {
  variant?: "horizontal" | "stacked" | "mark";
  size?: "sm" | "md" | "lg";
  theme?: "light" | "dark";
  arabicTitle?: string;
  showArabic?: boolean;
  className?: string;
}

const MARK_SIZES = {
  sm: "w-8 h-7",
  md: "w-10 h-9 sm:w-11 sm:h-10",
  lg: "w-16 h-14",
} as const;

const ARABIC_SIZES = {
  sm: "text-sm sm:text-[15px]",
  md: "text-lg sm:text-xl",
  lg: "text-2xl sm:text-3xl",
} as const;

const EN_MAIN_SIZES = {
  sm: "text-[9.5px] tracking-[0.14em]",
  md: "text-[10.5px] sm:text-[11px] tracking-[0.16em]",
  lg: "text-sm sm:text-base tracking-[0.16em]",
} as const;

const EN_SUB_SIZES = {
  sm: "text-[8.5px] tracking-[0.24em]",
  md: "text-[9.5px] sm:text-[10px] tracking-[0.26em]",
  lg: "text-[11px] tracking-[0.38em]",
} as const;

export default function BrandLogo({
  variant = "horizontal",
  size = "md",
  theme = "light",
  arabicTitle = "متجر النور",
  showArabic = true,
  className = "",
}: BrandLogoProps) {
  const isDark = theme === "dark";

  const markElement = isDark ? (
    <span className="inline-flex items-center justify-center rounded-lg bg-white p-1.5 border border-[#EAE4DC]/20 shrink-0 shadow-xs">
      <BrandMark className={MARK_SIZES[size]} />
    </span>
  ) : (
    <BrandMark className={`${MARK_SIZES[size]} shrink-0`} />
  );

  if (variant === "mark") {
    return <span className={`inline-flex items-center ${className}`}>{markElement}</span>;
  }

  const isStacked = variant === "stacked";

  return (
    <span
      className={`inline-flex ${
        isStacked ? "flex-col items-center text-center gap-2.5" : "items-center gap-2.5 sm:gap-3"
      } ${className}`}
    >
      {markElement}

      <span
        className={`flex flex-col leading-none ${
          isStacked ? "items-center" : "items-start"
        }`}
      >
        {showArabic && (
          <span
            className={`font-extrabold tracking-tight leading-none ${ARABIC_SIZES[size]} ${
              isDark
                ? "text-white"
                : "text-[#1C1917] group-hover:text-[#5C4033] transition-colors"
            }`}
          >
            {arabicTitle}
          </span>
        )}

        <span
          className={`inline-flex items-baseline gap-1.5 leading-none ${
            showArabic ? "mt-1" : ""
          }`}
          dir="ltr"
        >
          <span
            className={`font-extrabold ${EN_MAIN_SIZES[size]} ${
              isDark ? "text-white/95" : "text-[#5C4033]"
            }`}
          >
            ALNOOR
          </span>
          <span className={`font-bold text-[#B87333] ${EN_SUB_SIZES[size]}`}>
            STORE
          </span>
        </span>
      </span>
    </span>
  );
}
