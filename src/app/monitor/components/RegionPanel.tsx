"use client";

import type { MonitorEvent } from "../lib/types";
import { CATEGORY_COLORS } from "../lib/constants";
import type { EventCategory } from "../lib/types";

interface RegionPanelProps {
  events: MonitorEvent[];
  onRegionClick?: (lat: number, lng: number) => void;
}

interface Region {
  code: string;
  name: string;
  count: number;
  topCategory: EventCategory;
  lat: number;
  lng: number;
  hasCritical: boolean;
}

const COUNTRY_NAMES: Record<string, string> = {
  IR: "Iran", IQ: "Iraq", IL: "Israel", LB: "Lebanon", SY: "Syria",
  TR: "Turkey", AE: "UAE", SA: "Saudi Arabia", EG: "Egypt", JO: "Jordan",
  CY: "Cyprus", GR: "Greece", US: "United States", GB: "United Kingdom",
  UA: "Ukraine", RU: "Russia", DE: "Germany", FR: "France", ES: "Spain",
  IT: "Italy", PL: "Poland", NL: "Netherlands", BE: "Belgium",
  PS: "Palestine", YE: "Yemen", OM: "Oman", KW: "Kuwait", QA: "Qatar",
  BH: "Bahrain", PK: "Pakistan", AF: "Afghanistan", IN: "India",
  CN: "China", JP: "Japan", KR: "South Korea", AU: "Australia",
  CA: "Canada", MX: "Mexico", BR: "Brazil", AR: "Argentina",
  ZA: "South Africa", NG: "Nigeria", KE: "Kenya", ET: "Ethiopia",
  SD: "Sudan", LY: "Libya", TN: "Tunisia", DZ: "Algeria", MA: "Morocco",
};

function countryFlag(code: string): string {
  if (code.length !== 2) return "";
  const offset = 0x1f1e6 - 65;
  return Array.from(code.toUpperCase())
    .map((c) => String.fromCodePoint(c.charCodeAt(0) + offset))
    .join("");
}

export default function RegionPanel({ events, onRegionClick }: RegionPanelProps) {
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

  const regions: Region[] = Array.from(regionMap.entries())
    .map(([code, data]) => {
      const cats: Record<string, number> = {};
      let hasCritical = false;
      for (const e of data.events) {
        cats[e.category] = (cats[e.category] || 0) + 1;
        if (e.severity === "critical" || e.severity === "high") hasCritical = true;
      }
      const topCategory = Object.entries(cats).sort((a, b) => b[1] - a[1])[0]?.[0] as EventCategory || "general";
      return {
        code,
        name: COUNTRY_NAMES[code.toUpperCase()] || code,
        count: data.events.length,
        topCategory,
        lat: data.lat,
        lng: data.lng,
        hasCritical,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  if (regions.length === 0) return null;

  return (
    <div className="border-b border-white/[0.06] px-4 py-2.5">
      <div className="flex items-center gap-2 mb-2">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[#CDFD2E]/60">
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        <span className="text-[11px] font-bold text-white/45 tracking-[0.15em] uppercase font-[var(--font-mono)]">Active Regions</span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {regions.map((r) => {
          const flag = countryFlag(r.code);
          return (
            <button
              key={r.code}
              onClick={() => onRegionClick?.(r.lat, r.lng)}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/[0.16] transition-all text-left group"
              title={r.name}
            >
              {flag && <span className="text-[12px] leading-none">{flag}</span>}
              <span className="text-[11px] text-white/55 group-hover:text-white/75 font-medium">
                {r.name}
              </span>
              <span
                className="text-[11px] font-[var(--font-mono)] font-bold"
                style={{ color: r.hasCritical ? "#CDFD2E" : "rgba(255,255,255,0.35)" }}
              >
                {r.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
