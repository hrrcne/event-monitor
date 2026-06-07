"use client";

import type { MonitorEvent, EventCategory } from "../lib/types";
import CategoryFilter from "./CategoryFilter";

interface StatsBarProps {
  events: MonitorEvent[];
  geocodedCount: number;
  selectedCategory: EventCategory | "all";
  onCategoryChange: (cat: EventCategory | "all") => void;
  lastUpdated: Date | null;
}

export default function StatsBar({
  events,
  geocodedCount,
  selectedCategory,
  onCategoryChange,
  lastUpdated,
}: StatsBarProps) {
  const counts: Record<string, number> = { all: events.length };
  for (const e of events) {
    counts[e.category] = (counts[e.category] || 0) + 1;
  }

  const sources = new Set(events.map((e) => e.source_name)).size;
  const criticalCount = events.filter((e) => e.severity === "critical" || e.severity === "high").length;

  return (
    <div className="flex items-center justify-between px-3 xl:px-5 py-2 xl:py-3 border-t border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="flex-1 min-w-0 overflow-x-auto scrollbar-none">
        <CategoryFilter
          selected={selectedCategory}
          onSelect={onCategoryChange}
          counts={counts}
        />
      </div>

      <div className="flex items-center gap-2 xl:gap-4 text-[12px] xl:text-[14px] font-[var(--font-mono)] flex-shrink-0 ml-3">
        {criticalCount > 0 && (
          <>
            <span className="text-red-400/60 font-semibold">{criticalCount} urgent</span>
            <div className="w-px h-4 bg-slate-200" />
          </>
        )}
        <span className="text-slate-500 font-medium hidden xl:inline">{sources} sources</span>
        <div className="w-px h-4 bg-slate-200 hidden xl:block" />
        <span className="text-blue-700 font-semibold">{geocodedCount} mapped</span>
        <div className="w-px h-4 bg-slate-200" />
        <span className="text-slate-500 font-medium">{events.length} total</span>
        {lastUpdated && (
          <>
            <div className="w-px h-4 bg-slate-200" />
            <span className="text-slate-400 tabular-nums">
              {lastUpdated.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
