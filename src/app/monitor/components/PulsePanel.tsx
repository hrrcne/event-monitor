"use client";

import { useMemo } from "react";
import type { MonitorEvent, EventCategory } from "../lib/types";
import { COUNTRY_TR, UI, timeAgoTR } from "../lib/translations";

function countryFlag(code: string): string {
  if (code.length !== 2) return "";
  const offset = 0x1f1e6 - 65;
  return Array.from(code.toUpperCase())
    .map((c) => String.fromCodePoint(c.charCodeAt(0) + offset))
    .join("");
}

interface PulsePanelProps {
  events: MonitorEvent[];
  geocodedEvents: MonitorEvent[];
  category: EventCategory | "all";
  setCategory: (cat: EventCategory | "all") => void;
  counts: Record<string, number>;
  onRegionClick?: (lat: number, lng: number) => void;
  onEventClick?: (event: MonitorEvent) => void;
  aircraftCount?: number;
  shipCount?: number;
}

interface Region {
  code: string;
  name: string;
  count: number;
  lat: number;
  lng: number;
  hasCritical: boolean;
}

function computeRegions(events: MonitorEvent[]): Region[] {
  const regionMap = new Map<string, { events: MonitorEvent[]; lat: number; lng: number }>();

  for (const e of events) {
    if (!e.location_name || !e.latitude || !e.longitude) continue;
    const key = e.country_code || e.location_name.split(",").pop()?.trim() || e.location_name;
    const existing = regionMap.get(key);
    if (existing) {
      existing.events.push(e);
    } else {
      regionMap.set(key, { events: [e], lat: e.latitude, lng: e.longitude });
    }
  }

  return Array.from(regionMap.entries())
    .map(([code, data]) => {
      let hasCritical = false;
      for (const e of data.events) {
        if (e.severity === "critical" || e.severity === "high") hasCritical = true;
      }
      return {
        code,
        name: COUNTRY_TR[code.toUpperCase()] || code,
        count: data.events.length,
        lat: data.lat,
        lng: data.lng,
        hasCritical,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

/* ── 24h Activity Chart ── */
function ActivityChart({ events }: { events: MonitorEvent[] }) {
  const { buckets, peak, currentHour, total } = useMemo(() => {
    const now = Date.now();
    const hours = 24;
    const bucketMs = 3600_000;
    const counts = new Array(hours).fill(0);

    for (const e of events) {
      const t = new Date(e.occurred_at || e.created_at).getTime();
      const age = now - t;
      const idx = Math.floor(age / bucketMs);
      if (idx >= 0 && idx < hours) {
        counts[hours - 1 - idx]++;
      }
    }

    const peakVal = Math.max(...counts);
    const totalVal = counts.reduce((a: number, b: number) => a + b, 0);
    return { buckets: counts, peak: peakVal, currentHour: counts[hours - 1], total: totalVal };
  }, [events]);

  const max = Math.max(...buckets, 1);
  const barCount = buckets.length;

  return (
    <div className="px-5 py-3 pb-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] text-slate-500 tracking-[0.12em] font-[var(--font-mono)] font-medium uppercase">
          24s Aktivite
        </span>
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-[var(--font-mono)] text-slate-400 tabular-nums">
            {currentHour}/sa
          </span>
          <span className="text-[11px] font-[var(--font-mono)] text-blue-600 tabular-nums">
            zirve {peak}
          </span>
        </div>
      </div>

      {/* Bar chart */}
      <div className="flex items-end gap-[2px] h-[48px]">
        {buckets.map((v: number, i: number) => {
          const pct = (v / max) * 100;
          const isLast = i === barCount - 1;
          const isHigh = v >= peak * 0.8;
          return (
            <div
              key={i}
              className="flex-1 rounded-t-sm transition-all duration-300"
              style={{
                height: `${Math.max(pct, 3)}%`,
                backgroundColor: isLast
                  ? "#2563eb"
                  : isHigh
                    ? "rgba(37, 99, 235, 0.35)"
                    : "rgba(148, 163, 184, 0.24)",
                opacity: isLast ? 0.9 : 0.8,
              }}
              title={`${buckets.length - 1 - i} saat once: ${v} haber`}
            />
          );
        })}
      </div>

      {/* Time labels */}
      <div className="flex justify-between mt-1.5">
        <span className="text-[9px] font-[var(--font-mono)] text-slate-300">24s</span>
        <span className="text-[9px] font-[var(--font-mono)] text-slate-300">12s</span>
        <span className="text-[9px] font-[var(--font-mono)] text-slate-400">simdi</span>
      </div>
    </div>
  );
}

/* ── Threat Overview ── */
function ThreatOverview({
  events,
  aircraftCount,
  shipCount,
}: {
  events: MonitorEvent[];
  aircraftCount: number;
  shipCount: number;
}) {
  const { criticalCount, highCount, eventsPerHour, trend } = useMemo(() => {
    const critical = events.filter((e) => e.severity === "critical").length;
    const high = events.filter((e) => e.severity === "high").length;

    const now = Date.now();
    const oneHourAgo = now - 3600_000;
    const twoHoursAgo = now - 7200_000;

    let lastHour = 0;
    let prevHour = 0;
    for (const e of events) {
      const t = new Date(e.occurred_at || e.created_at).getTime();
      if (t >= oneHourAgo) lastHour++;
      else if (t >= twoHoursAgo) prevHour++;
    }

    const trendDir = lastHour > prevHour ? "up" : lastHour < prevHour ? "down" : "stable";

    return {
      criticalCount: critical,
      highCount: high,
      eventsPerHour: lastHour,
      trend: trendDir as "up" | "down" | "stable",
    };
  }, [events]);

  const trendArrow = trend === "up" ? "\u2191" : trend === "down" ? "\u2193" : "\u2192";
  const trendColor = trend === "up" ? "text-red-500" : trend === "down" ? "text-green-600" : "text-slate-400";

  return (
    <div className="px-5 pt-4 pb-3 space-y-1.5">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0" style={{ boxShadow: "0 0 8px rgba(239,68,68,0.4)" }} />
          <span className="text-[20px] font-[var(--font-mono)] font-bold text-red-400 tabular-nums">{criticalCount}</span>
          <span className="text-[11px] font-[var(--font-mono)] text-red-400/60 font-medium tracking-wider">KRITIK</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 flex-shrink-0" />
          <span className="text-[20px] font-[var(--font-mono)] font-bold text-orange-400 tabular-nums">{highCount}</span>
          <span className="text-[11px] font-[var(--font-mono)] text-orange-400/60 font-medium tracking-wider">YUKSEK</span>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[12px] font-[var(--font-mono)] text-slate-500 tabular-nums">
        <span>{events.length} haber</span>
        <span className="text-slate-300">&middot;</span>
        <span>{eventsPerHour}/saat</span>
        <span className={`font-bold ${trendColor}`}>{trendArrow}</span>
      </div>
      {(aircraftCount > 0 || shipCount > 0) && (
        <div className="flex items-center gap-3 text-[11px] font-[var(--font-mono)] text-slate-400 tabular-nums">
          {aircraftCount > 0 && <span>&#9992; {aircraftCount} ucak</span>}
          {shipCount > 0 && <span>&#9875; {shipCount} gemi</span>}
        </div>
      )}
    </div>
  );
}

/* ── Latest Critical Events ── */
function LatestCritical({
  events,
  onEventClick,
}: {
  events: MonitorEvent[];
  onEventClick?: (event: MonitorEvent) => void;
}) {
  const criticalEvents = useMemo(() => {
    return events
      .filter((e) => e.severity === "critical" || e.severity === "high")
      .sort((a, b) => new Date(b.occurred_at || b.created_at).getTime() - new Date(a.occurred_at || a.created_at).getTime())
      .slice(0, 5);
  }, [events]);

  if (criticalEvents.length === 0) return null;

  return (
    <div className="px-5 py-3">
      <span className="text-[11px] text-slate-500 tracking-[0.12em] font-[var(--font-mono)] font-medium uppercase">
        Son Kritik
      </span>
      <div className="space-y-1 mt-2.5">
        {criticalEvents.map((ev) => {
          const isCritical = ev.severity === "critical";
          const text = (ev.event_text_local || ev.event_text || "").slice(0, 100);
          const truncated = text.length < (ev.event_text_local || ev.event_text || "").length;
          const ago = timeAgoTR(ev.occurred_at || ev.created_at).relative;
          const borderColor = isCritical ? "border-l-red-500/60" : "border-l-orange-500/40";

          return (
            <button
              key={ev.id}
              onClick={() => onEventClick?.(ev)}
              className={`w-full text-left hover:bg-slate-50 active:bg-slate-100 transition-all rounded-lg px-3 py-2.5 group cursor-pointer border-l-2 ${borderColor} bg-white`}
            >
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: isCritical ? "#ef4444" : "#f97316",
                      boxShadow: isCritical ? "0 0 6px rgba(239,68,68,0.5)" : "none",
                    }}
                  />
                  <span className="text-[11px] font-[var(--font-mono)] text-slate-500 group-hover:text-slate-700 transition-colors">
                    {ev.source_name}
                  </span>
                </div>
                <span className="text-[10px] font-[var(--font-mono)] text-slate-400">
                  {ago}
                </span>
              </div>
              <p className="text-[12px] font-[var(--font-mono)] text-slate-600 leading-relaxed group-hover:text-slate-800 transition-colors">
                {text}{truncated && "..."}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function PulsePanel({
  events,
  geocodedEvents,
  onRegionClick,
  onEventClick,
  aircraftCount = 0,
  shipCount = 0,
}: PulsePanelProps) {
  const regions = useMemo(() => computeRegions(geocodedEvents), [geocodedEvents]);

  return (
    <div
      className="bg-white/95 backdrop-blur-2xl rounded-2xl border border-slate-200 pointer-events-auto shadow-[0_18px_50px_rgba(15,23,42,0.14)] overflow-hidden"
      style={{ minWidth: 280, maxWidth: 340 }}
    >
      {/* Threat Overview */}
      <ThreatOverview
        events={events}
        aircraftCount={aircraftCount}
        shipCount={shipCount}
      />

      <div className="h-px bg-slate-200 mx-4" />

      {/* Latest Critical Events */}
      <LatestCritical events={events} onEventClick={onEventClick} />

      {events.some((e) => e.severity === "critical" || e.severity === "high") && (
        <div className="h-px bg-slate-200 mx-4" />
      )}

      {/* Active Regions */}
      {regions.length > 0 && (
        <div className="px-5 py-3">
          <span className="text-[11px] text-slate-500 tracking-[0.12em] font-[var(--font-mono)] font-medium uppercase">
            {UI.regions}
          </span>
          <div className="space-y-1 mt-2">
            {regions.map((r) => {
              const flag = countryFlag(r.code);
              const pct = (r.count / Math.max(events.length, 1)) * 100;
              return (
                <button
                  key={r.code}
                  onClick={() => onRegionClick?.(r.lat, r.lng)}
                  className="flex items-center gap-2 w-full text-left hover:bg-slate-50 transition-colors rounded-md px-1.5 py-1 -mx-1.5"
                  title={r.name}
                >
                  {flag && <span className="text-[13px] leading-none flex-shrink-0">{flag}</span>}
                  <span className="text-[12px] text-slate-600 font-[var(--font-mono)] w-[72px] truncate">
                    {r.name}
                  </span>
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(pct, 3)}%`,
                        backgroundColor: r.hasCritical ? "#2563eb" : "rgba(100,116,139,0.35)",
                        opacity: r.hasCritical ? 0.7 : 0.5,
                      }}
                    />
                  </div>
                  <span
                    className="text-[12px] font-[var(--font-mono)] font-bold tabular-nums w-6 text-right"
                    style={{ color: r.hasCritical ? "#2563eb" : "rgba(100,116,139,0.7)" }}
                  >
                    {r.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="h-px bg-slate-200 mx-4" />

      {/* 24h Activity Bar Chart */}
      <ActivityChart events={events} />
    </div>
  );
}
