"use client";

import { useRef, useEffect } from "react";
import type { MonitorEvent } from "../lib/types";
import { CATEGORY_COLORS, MAX_TICKER_ITEMS } from "../lib/constants";
import type { EventCategory } from "../lib/types";

interface LiveTickerProps {
  events: MonitorEvent[];
  turkishMode?: boolean;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "NOW";
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h`;
}

export default function LiveTicker({ events, turkishMode }: LiveTickerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const tickerEvents = events.slice(0, MAX_TICKER_ITEMS);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const content = el.querySelector("[data-ticker-content]");
    if (!content) return;

    const existing = el.querySelector("[data-ticker-clone]");
    if (existing) el.removeChild(existing);

    const clone = content.cloneNode(true) as HTMLElement;
    clone.setAttribute("data-ticker-clone", "true");
    clone.setAttribute("aria-hidden", "true");
    el.appendChild(clone);

    return () => {
      if (el.contains(clone)) el.removeChild(clone);
    };
  }, [tickerEvents]);

  if (tickerEvents.length === 0) return null;

  return (
    <div
      ref={scrollRef}
      className="flex animate-ticker whitespace-nowrap"
      style={{ animationDuration: `${Math.max(tickerEvents.length * 12, 50)}s` }}
    >
      <div data-ticker-content className="flex items-center gap-10 py-3 px-5">
        {tickerEvents.map((event) => {
          const color = CATEGORY_COLORS[event.category as EventCategory] || CATEGORY_COLORS.general;
          const isNow = timeAgo(event.occurred_at || event.created_at) === "NOW";
          const timeStr = timeAgo(event.occurred_at || event.created_at);
          return (
            <span key={event.id} className="inline-flex items-center gap-3.5 text-[15px]">
              <span
                className="inline-block w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}55` }}
              />
              <span className="text-slate-600 font-semibold font-[var(--font-mono)]">{event.source_name}</span>
              <span className="text-slate-700 max-w-[420px] truncate">{(turkishMode && event.event_text_local) || event.event_text}</span>
              <span className={`font-[var(--font-mono)] text-[13px] font-semibold ${isNow ? "text-blue-700" : "text-slate-400"}`}>
                {timeStr}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
