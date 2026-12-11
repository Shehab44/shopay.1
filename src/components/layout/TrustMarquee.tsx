import { Sparkles } from "lucide-react";
import type { HomeSectionConfig } from "@/lib/home-sections";

export const DEFAULT_TRUST_MARQUEE_ITEMS = [
  "توصيل سريع لكافة المناطق اللبنانية",
  "أسعار منافسة وتشكيلة متجددة",
  "الدفع نقداً عند الاستلام",
  "استلام مباشر من معرض عنجر",
  "أكثر من 5,000 صنف متوفر يومياً",
];

function extractMarqueeTexts(config?: HomeSectionConfig): string[] {
  if (!config) return DEFAULT_TRUST_MARQUEE_ITEMS;

  if (Array.isArray(config.marqueeItems) && config.marqueeItems.length > 0) {
    const clean = config.marqueeItems
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean);
    if (clean.length > 0) return clean;
  }

  if (Array.isArray(config.items) && config.items.length > 0) {
    const clean = config.items
      .map((entry) => (typeof entry?.text === "string" ? entry.text.trim() : ""))
      .filter(Boolean);
    if (clean.length > 0) return clean;
  }

  return DEFAULT_TRUST_MARQUEE_ITEMS;
}

interface TrustMarqueeProps {
  config?: HomeSectionConfig;
  isActive?: boolean;
}

export default function TrustMarquee({
  config,
  isActive = true,
}: TrustMarqueeProps) {
  if (!isActive) return null;

  const items = extractMarqueeTexts(config);
  if (items.length === 0) return null;

  return (
    <section
      aria-label="مزايا متجر النور"
      className="alnoor-marquee-group w-full bg-[#5C4033] text-[#FAF6F2] py-3 overflow-hidden border-t border-[#5C4033]"
    >
      {/* Animated Infinite Loop (GPU translate3d, LTR container to eliminate RTL jump) */}
      <div dir="ltr" className="w-full overflow-hidden motion-reduce:hidden">
        <div className="alnoor-marquee-track flex w-max shrink-0 items-center">
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              aria-hidden={copyIdx === 1}
              className="flex shrink-0 items-center"
            >
              {items.map((text, idx) => (
                <div
                  key={`${copyIdx}-${idx}`}
                  dir="rtl"
                  className="inline-flex items-center gap-3 px-5 sm:px-7 whitespace-nowrap"
                >
                  <Sparkles
                    className="w-3.5 h-3.5 text-[#B87333] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-bold tracking-wide text-[#FAF6F2]">
                    {text}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Reduced-Motion Static Centered Row */}
      <div className="hidden motion-reduce:flex max-w-7xl mx-auto px-4 flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {items.map((text, idx) => (
          <div
            key={`static-${idx}`}
            className="inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Sparkles
              className="w-3.5 h-3.5 text-[#B87333] shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs sm:text-sm font-bold text-[#FAF6F2]">
              {text}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
