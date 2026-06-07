import type { StyleSpecification } from "maplibre-gl";
import type { EventCategory, EventSeverity } from "./types";

const OFFLINE_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: "background",
      type: "background",
      paint: { "background-color": "#f7f9fb" },
    },
  ],
};

export const CATEGORY_COLORS: Record<EventCategory, string> = {
  conflict: "#ef4444",
  politics: "#a78bfa",
  economy: "#60a5fa",
  disaster: "#fb923c",
  breaking: "#2563eb",
  general: "#64748b",
};

export const CATEGORY_LABELS: Record<EventCategory | "all", string> = {
  all: "All",
  conflict: "Conflict",
  politics: "Politics",
  economy: "Economy",
  disaster: "Disaster",
  breaking: "Breaking",
  general: "General",
};

export const SEVERITY_COLORS: Record<EventSeverity, string> = {
  critical: "#ef4444",
  high: "#f87171",
  medium: "#94a3b8",
  low: "#64748b",
};

export const MAP_CONFIG = {
  style: OFFLINE_MAP_STYLE,
  center: [35, 39] as [number, number],
  zoom: 3,
  minZoom: 2,
  maxZoom: 16,
};

export const POLLING_INTERVAL = 30_000;
export const MAX_TICKER_ITEMS = 10;
