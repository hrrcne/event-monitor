"use client";

import type { EventCategory } from "../lib/types";
import { CATEGORY_COLORS, CATEGORY_LABELS } from "../lib/constants";

interface CategoryFilterProps {
  selected: EventCategory | "all";
  onSelect: (category: EventCategory | "all") => void;
  counts?: Record<string, number>;
}

const CATEGORIES: Array<EventCategory | "all"> = [
  "all",
  "breaking",
  "conflict",
  "politics",
  "economy",
  "disaster",
  "general",
];

export default function CategoryFilter({ selected, onSelect, counts }: CategoryFilterProps) {
  return (
    <div className="flex items-center gap-1.5 xl:gap-2 flex-nowrap">
      {CATEGORIES.map((cat) => {
        const isActive = selected === cat;
        const color = cat === "all" ? "#2563eb" : CATEGORY_COLORS[cat];
        const count = counts?.[cat];

        return (
          <button
            key={cat}
            onClick={() => onSelect(cat)}
            className={`inline-flex items-center gap-1.5 xl:gap-2.5 px-2.5 xl:px-4 py-1.5 xl:py-2.5 rounded-xl text-[12px] xl:text-[14px] font-medium transition-all duration-150 font-[var(--font-mono)] whitespace-nowrap ${
              isActive
                ? "bg-blue-50 text-blue-700 border border-blue-200 shadow-sm"
                : "bg-white text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            {cat !== "all" && (
              <span
                className="w-[8px] h-[8px] rounded-full flex-shrink-0"
                style={{ backgroundColor: color, opacity: isActive ? 1 : 0.5, boxShadow: isActive ? `0 0 6px ${color}55` : "none" }}
              />
            )}
            <span className="font-semibold">{CATEGORY_LABELS[cat]}</span>
            {count !== undefined && (
              <span className={`text-[13px] font-bold tabular-nums ${isActive ? "text-blue-700" : "text-slate-400"}`}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
