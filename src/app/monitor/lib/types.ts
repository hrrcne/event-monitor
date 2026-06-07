export interface MonitorEvent {
  id: string;
  source_item_id: string;
  event_text: string;
  event_text_local: string | null;
  source_name: string;
  source_avatar: string | null;
  occurred_at: string;
  location_name: string | null;
  country_code: string | null;
  latitude: number | null;
  longitude: number | null;
  geo_confidence: number;
  category: EventCategory;
  severity: EventSeverity;
  source_category: string | null;
  media_url: string | null;
  media_type: string | null;
  is_geocoded: boolean;
  is_visible: boolean;
  created_at: string;
}

export interface MonitorSource {
  id: string;
  source_name: string;
  display_name: string | null;
  category: string;
  is_active: boolean;
  priority: number;
  last_source_item_id: string | null;
  last_checked_at: string | null;
  created_at: string;
}

export interface GeoCache {
  location_key: string;
  location_name: string;
  country_code: string | null;
  latitude: number;
  longitude: number;
  hit_count: number;
}

export type EventCategory = "general" | "conflict" | "politics" | "economy" | "disaster" | "breaking";
export type EventSeverity = "low" | "medium" | "high" | "critical";

export interface GeocodedLocation {
  location_name: string;
  country_code: string | null;
  latitude: number;
  longitude: number;
  confidence: number;
}

export interface MonitorFilters {
  category: EventCategory | "all";
  since?: string;
}

export interface MonitorInsight {
  id: string;
  insight_type: "periodic" | "breaking";
  threat_level: "CRITICAL" | "HIGH" | "ELEVATED" | "NORMAL";
  trend_direction: "rising" | "falling" | "stable";
  key_focus: string | null;
  bullets: string[];
  summary: string | null;
  sources_cited: string[] | null;
  content_hash: string | null;
  event_count: number;
  created_at: string;
}

export interface GeoJSONFeature {
  type: "Feature";
  geometry: {
    type: "Point";
    coordinates: [number, number];
  };
  properties: {
    id: string;
    event_text: string;
    event_text_local: string | null;
    source_name: string;
    source_avatar: string | null;
    category: EventCategory;
    severity: EventSeverity;
    location_name: string | null;
    created_at: string;
    media_url: string | null;
    media_type: string | null;
  };
}
