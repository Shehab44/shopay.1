"use client";

import { Grid2X2, Grid3X3, LayoutGrid, List, Table2 } from "lucide-react";

interface ViewDensityHudProps {
  visible: boolean;
  level: string;
  label: string;
}

function getLevelIcon(level: string) {
  if (level === "list") return <List className="w-4 h-4 text-[#B87333]" />;
  if (level === "table") return <Table2 className="w-4 h-4 text-[#B87333]" />;
  if (level === "grid-2") return <Grid2X2 className="w-4 h-4 text-[#B87333]" />;
  if (level === "grid-6") return <Grid3X3 className="w-4 h-4 text-[#B87333]" />;
  return <LayoutGrid className="w-4 h-4 text-[#B87333]" />;
}

export default function ViewDensityHud({
  visible,
  level,
  label,
}: ViewDensityHudProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[75] pointer-events-none transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
      }`}
    >
      <div className="inline-flex items-center gap-2.5 rounded-full bg-[#5C4033]/95 text-white px-4 py-2 text-xs font-bold shadow-xl backdrop-blur-sm border border-white/10 whitespace-nowrap">
        {getLevelIcon(level)}
        <span>{label}</span>
      </div>
    </div>
  );
}
