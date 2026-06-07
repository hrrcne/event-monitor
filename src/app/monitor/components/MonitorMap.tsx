"use client";

import { useRef, useEffect, useCallback, useMemo } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { feature, mesh } from "topojson-client";
import countriesTopology from "world-atlas/countries-50m.json";
import type { MonitorEvent, GeoJSONFeature } from "../lib/types";
import { MAP_CONFIG, CATEGORY_COLORS } from "../lib/constants";
import type { EventCategory, EventSeverity } from "../lib/types";
import type { Aircraft } from "../lib/aircraft-types";
import { AIRCRAFT_COLORS } from "../lib/aircraft-types";
import type { Ship } from "../lib/ship-types";
import { SHIP_COLORS } from "../lib/ship-types";

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

interface MonitorMapProps {
  events: MonitorEvent[];
  aircraft: Aircraft[];
  ships: Ship[];
  selectedEventId: string | null;
  onEventClick: (event: MonitorEvent) => void;
  onMapReady: (flyTo: (lng: number, lat: number, zoom?: number) => void) => void;
  turkishMode?: boolean;
  showAircraft?: boolean;
  showShips?: boolean;
}

/* ------------------------------------------------------------------ */
/*  GeoJSON builders                                                   */
/* ------------------------------------------------------------------ */

function buildFeature(e: MonitorEvent, offset: number): GeoJSONFeature {
  const angle = (offset * 137.5 * Math.PI) / 180;
  const dist = offset === 0 ? 0 : 0.05 + offset * 0.02;
  return {
    type: "Feature" as const,
    geometry: {
      type: "Point" as const,
      coordinates: [
        e.longitude! + Math.cos(angle) * dist,
        e.latitude! + Math.sin(angle) * dist,
      ] as [number, number],
    },
    properties: {
      id: e.id,
      event_text: e.event_text,
      source_name: e.source_name,
      source_avatar: e.source_avatar,
      category: e.category,
      severity: e.severity,
      location_name: e.location_name,
      created_at: e.created_at,
      media_url: e.media_url,
      media_type: e.media_type,
      event_text_local: e.event_text_local,
    },
  };
}

function eventsToGeoJSON(events: MonitorEvent[]): GeoJSON.FeatureCollection {
  const coordCounts = new Map<string, number>();
  const features: GeoJSONFeature[] = events
    .filter((e) => e.latitude !== null && e.longitude !== null)
    .map((e) => {
      const key = `${e.latitude!.toFixed(4)},${e.longitude!.toFixed(4)}`;
      const idx = coordCounts.get(key) || 0;
      coordCounts.set(key, idx + 1);
      return buildFeature(e, idx);
    });
  return { type: "FeatureCollection", features };
}

const worldTopology = countriesTopology as unknown as {
  objects: {
    countries: unknown;
  };
};

const WORLD_COUNTRIES = feature(
  countriesTopology as never,
  worldTopology.objects.countries as never,
) as unknown as GeoJSON.FeatureCollection<GeoJSON.Geometry, { name?: string }>;

const WORLD_COASTLINE = mesh(
  countriesTopology as never,
  worldTopology.objects.countries as never,
) as GeoJSON.MultiLineString;

const WORLD_BORDERS = mesh(
  countriesTopology as never,
  worldTopology.objects.countries as never,
  (a, b) => a !== b,
) as GeoJSON.MultiLineString;

const OFFLINE_ROUTES: GeoJSON.FeatureCollection<GeoJSON.LineString, { kind: "air" | "sea" | "signal" }> = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", properties: { kind: "air" }, geometry: { type: "LineString", coordinates: [[-74, 41], [-10, 51], [30, 41], [44, 33]] } },
    { type: "Feature", properties: { kind: "air" }, geometry: { type: "LineString", coordinates: [[2, 49], [29, 41], [55, 25], [77, 28], [103, 1]] } },
    { type: "Feature", properties: { kind: "sea" }, geometry: { type: "LineString", coordinates: [[-6, 36], [14, 36], [31, 31], [33, 24], [43, 12], [80, 7]] } },
    { type: "Feature", properties: { kind: "sea" }, geometry: { type: "LineString", coordinates: [[-80, 9], [-45, -24], [18, -34], [58, -20], [104, 1]] } },
    { type: "Feature", properties: { kind: "signal" }, geometry: { type: "LineString", coordinates: [[-3, 52], [12, 42], [30, 40], [39, 21], [44, 33]] } },
    { type: "Feature", properties: { kind: "signal" }, geometry: { type: "LineString", coordinates: [[35, 39], [50, 45], [69, 41], [90, 28], [121, 31]] } },
  ],
};

function buildGraticule(): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];

  for (let lng = -180; lng <= 180; lng += 20) {
    features.push({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: [[lng, -65], [lng, 80]] },
    });
  }

  for (let lat = -60; lat <= 80; lat += 15) {
    features.push({
      type: "Feature",
      properties: {},
      geometry: { type: "LineString", coordinates: [[-180, lat], [180, lat]] },
    });
  }

  return { type: "FeatureCollection", features };
}

function addOfflineBaseLayers(map: maplibregl.Map) {
  map.addSource("offline-graticule", {
    type: "geojson",
    data: buildGraticule(),
  });

  map.addLayer({
    id: "offline-graticule",
    type: "line",
    source: "offline-graticule",
    paint: {
      "line-color": "rgba(100, 116, 139, 0.24)",
      "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.45, 6, 0.75],
      "line-opacity": ["interpolate", ["linear"], ["zoom"], 2, 0.32, 6, 0.16],
    },
  });

  map.addSource("offline-countries", {
    type: "geojson",
    data: WORLD_COUNTRIES,
  });

  map.addLayer({
    id: "offline-country-fill",
    type: "fill",
    source: "offline-countries",
    paint: {
      "fill-color": [
        "interpolate",
        ["linear"],
        ["to-number", ["id"]],
        4, "#e7eef2",
        250, "#e8f1ec",
        500, "#eef2e8",
        760, "#e4edf0",
        900, "#edf1f5",
      ],
      "fill-opacity": ["interpolate", ["linear"], ["zoom"], 2, 0.92, 5, 0.95, 8, 0.98],
    },
  });

  map.addSource("offline-coastline", {
    type: "geojson",
    data: WORLD_COASTLINE,
  });

  map.addLayer({
    id: "offline-coastline",
    type: "line",
    source: "offline-coastline",
    paint: {
      "line-color": "rgba(71, 85, 105, 0.46)",
      "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.65, 6, 1.0, 9, 1.35],
      "line-opacity": 0.72,
    },
  });

  map.addSource("offline-borders", {
    type: "geojson",
    data: WORLD_BORDERS,
  });

  map.addLayer({
    id: "offline-borders",
    type: "line",
    source: "offline-borders",
    paint: {
      "line-color": "rgba(100, 116, 139, 0.36)",
      "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.35, 5, 0.55, 8, 0.8],
      "line-opacity": ["interpolate", ["linear"], ["zoom"], 2, 0.24, 5, 0.42, 8, 0.58],
    },
  });

  map.addSource("offline-routes", {
    type: "geojson",
    data: OFFLINE_ROUTES,
  });

  map.addLayer({
    id: "offline-routes-glow",
    type: "line",
    source: "offline-routes",
    paint: {
      "line-color": [
        "match",
        ["get", "kind"],
        "air", "#2563eb",
        "sea", "#0891b2",
        "signal", "#CDFD2E",
        "#64748b",
      ],
      "line-width": ["interpolate", ["linear"], ["zoom"], 2, 1.1, 6, 1.8],
      "line-opacity": 0.16,
      "line-blur": 1.8,
    },
  });

  map.addLayer({
    id: "offline-routes",
    type: "line",
    source: "offline-routes",
    paint: {
      "line-color": [
        "match",
        ["get", "kind"],
        "air", "#2563eb",
        "sea", "#0891b2",
        "signal", "#65a30d",
        "#64748b",
      ],
      "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.7, 6, 1.2],
      "line-opacity": 0.44,
      "line-dasharray": [2, 2],
    },
  });
}

/* ── Aircraft GeoJSON ── */

function trRole(role: string): string {
  const map: Record<string, string> = {
    Military: "Askeri", Cargo: "Kargo", Transport: "Nakliye", Fighter: "Savaş Uçağı",
    Tanker: "Tanker", Reconnaissance: "Keşif", Bomber: "Bombardıman", Trainer: "Eğitim",
    Helicopter: "Helikopter", UAV: "İHA", "Electronic Warfare": "Elektronik Harp",
    "Search & Rescue": "Arama Kurtarma", "Special Ops": "Özel Harekat", Patrol: "Devriye",
    AWACS: "AWACS", Surveillance: "Gözetleme",
  };
  return map[role] || role;
}

function trShipCat(cat: string): string {
  const map: Record<string, string> = {
    Military: "Askeri", Patrol: "Devriye", "Search & Rescue": "Arama Kurtarma",
    Medical: "Tıbbi", Cargo: "Kargo", Tanker: "Tanker", Vessel: "Gemi",
    Submarine: "Denizaltı", Carrier: "Uçak Gemisi", Destroyer: "Muhrip",
    Frigate: "Fırkateyn", Corvette: "Korvet", Amphibious: "Amfibi",
    Auxiliary: "Yardımcı", Intelligence: "İstihbarat",
  };
  return map[cat] || cat;
}

function trNav(nav: string): string {
  const map: Record<string, string> = {
    "Under way using engine": "Makine ile seyir", "At anchor": "Demirlemiş",
    "Not under command": "Manevrasız", "Restricted manoeuvrability": "Kısıtlı manevra",
    "Constrained by her draught": "Su çekimi kısıtlı", "Moored": "Bağlı",
    "Aground": "Karaya oturmuş", "Engaged in Fishing": "Balıkçılık",
    "Under way sailing": "Yelken ile seyir", "Stationary": "Sabit",
  };
  return map[nav] || nav;
}

function buildAircraftHoverPopupHTML(props: Record<string, unknown>): string {
  const callsign = String(props.callsign || "N/A");
  const alt = Number(props.alt || 0);
  const speed = Number(props.speed || 0);
  const track = Math.round(Number(props.track || 0));
  const registration = String(props.registration || "");
  const typeFullName = String(props.typeFullName || props.type || "");
  const roleLabel = trRole(String(props.roleLabel || "Military"));
  const roleColor = String(props.roleColor || AIRCRAFT_COLORS.military);
  const cFlag = String(props.countryFlag || "");
  const countryName = String(props.countryName || "");
  const altStr = alt > 0 ? `FL${Math.round(alt / 100)}` : "YERDE";

  return `
    <div style="width:340px;max-width:calc(100vw - 24px);font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.97);border:1px solid rgba(255,255,255,0.12);border-radius:14px;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,0.85);backdrop-filter:blur(20px);">
      <div style="height:3px;background:linear-gradient(90deg,${roleColor},${roleColor}60,transparent);"></div>
      <div style="padding:14px 16px;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
          ${cFlag ? `<span style="font-size:16px;line-height:1;">${cFlag}</span>` : `<span style="font-size:14px;">&#9992;</span>`}
          <span style="font-size:16px;font-weight:700;color:rgba(255,255,255,0.92);">${callsign}</span>
          <span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;color:${roleColor};background:${roleColor}18;letter-spacing:0.06em;margin-left:auto;">${roleLabel}</span>
        </div>
        ${typeFullName ? `<div style="font-size:13px;color:rgba(255,255,255,0.50);margin-bottom:10px;">${typeFullName}${countryName ? ` &#183; ${countryName}` : ""}</div>` : ""}
        <div style="display:flex;align-items:center;gap:14px;font-size:12px;color:rgba(255,255,255,0.55);">
          <span style="font-weight:600;">${altStr}</span>
          ${speed > 0 ? `<span>${Math.round(speed)} kt</span>` : ""}
          ${track > 0 ? `<span>yön ${track}&#176;</span>` : ""}
          ${registration ? `<span style="margin-left:auto;color:rgba(255,255,255,0.30);">${registration}</span>` : ""}
        </div>
      </div>
    </div>
  `;
}

function buildAircraftClickPopupHTML(props: Record<string, unknown>, mobile = false): string {
  const callsign = String(props.callsign || "N/A");
  const alt = Number(props.alt || 0);
  const speed = Number(props.speed || 0);
  const track = Math.round(Number(props.track || 0));
  const registration = String(props.registration || "");
  const squawk = String(props.squawk || "");
  const hex = String(props.hex || "");
  const typeFullName = String(props.typeFullName || props.type || "Bilinmeyen Uçak");
  const roleLabel = trRole(String(props.roleLabel || "Military"));
  const roleColor = String(props.roleColor || AIRCRAFT_COLORS.military);
  const description = String(props.description || "");
  const cFlag = String(props.countryFlag || "");
  const countryName = String(props.countryName || "");
  const altFmt = alt > 0 ? alt.toLocaleString() + " ft" : "Yerde";
  const altFL = alt > 0 ? `FL${Math.round(alt / 100)}` : "";
  const w = mobile ? "calc(100vw - 24px);max-width:380px" : "460px";

  return `
    <div style="width:${w};font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.98);border:1px solid rgba(255,255,255,0.12);border-radius:${mobile ? "14" : "20"}px;overflow:hidden;box-shadow:0 32px 100px rgba(0,0,0,0.9),0 0 0 1px rgba(255,255,255,0.04);backdrop-filter:blur(24px);">
      <!-- Header -->
      <div style="padding:${mobile ? "12px 14px" : "16px 22px"};display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,${roleColor}14,transparent);border-bottom:1px solid ${roleColor}22;">
        <span style="font-size:${mobile ? "16" : "18"}px;">&#9992;</span>
        <span style="font-size:${mobile ? "10" : "12"}px;font-weight:700;color:${roleColor};letter-spacing:0.12em;">${roleLabel.toUpperCase()}</span>
        ${cFlag ? `<span style="margin-left:auto;font-size:${mobile ? "16" : "20"}px;line-height:1;">${cFlag}</span>` : ""}
      </div>

      <div style="padding:${mobile ? "14px" : "22px"};">
        <!-- Identity -->
        <div style="margin-bottom:${mobile ? "14" : "18"}px;">
          <div style="font-size:${mobile ? "22" : "26"}px;font-weight:700;color:rgba(255,255,255,0.95);letter-spacing:0.02em;">${callsign}</div>
          <div style="font-size:${mobile ? "14" : "16"}px;color:rgba(255,255,255,0.50);margin-top:4px;">${typeFullName}</div>
          ${countryName ? `<div style="font-size:${mobile ? "12" : "13"}px;color:rgba(255,255,255,0.30);margin-top:3px;">${cFlag} ${countryName}${registration ? ` &#183; ${registration}` : ""}</div>` : ""}
        </div>

        ${description ? `
        <div style="font-size:${mobile ? "12" : "13"}px;color:rgba(255,255,255,0.40);line-height:1.5;margin-bottom:${mobile ? "14" : "18"}px;padding:${mobile ? "10px" : "12px 14px"};background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:${mobile ? "8" : "10"}px;font-family:Inter,system-ui,sans-serif;">
          ${description}
        </div>` : ""}

        <!-- Flight Data Grid -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:${mobile ? "8" : "10"}px;">
          <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:${mobile ? "10" : "14"}px;padding:${mobile ? "10px 12px" : "14px 16px"};">
            <div style="font-size:${mobile ? "9" : "10"}px;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:${mobile ? "4" : "6"}px;">İrtifa</div>
            <div style="font-size:${mobile ? "17" : "20"}px;color:rgba(255,255,255,0.85);font-weight:700;">${altFmt}</div>
            ${altFL ? `<div style="font-size:${mobile ? "10" : "11"}px;color:rgba(255,255,255,0.25);margin-top:2px;">${altFL}</div>` : ""}
          </div>
          <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:${mobile ? "10" : "14"}px;padding:${mobile ? "10px 12px" : "14px 16px"};">
            <div style="font-size:${mobile ? "9" : "10"}px;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:${mobile ? "4" : "6"}px;">Hız</div>
            <div style="font-size:${mobile ? "17" : "20"}px;color:rgba(255,255,255,0.85);font-weight:700;">${speed > 0 ? Math.round(speed) + " kt" : "N/A"}</div>
            ${speed > 0 ? `<div style="font-size:${mobile ? "10" : "11"}px;color:rgba(255,255,255,0.25);margin-top:2px;">${Math.round(speed * 1.852)} km/h</div>` : ""}
          </div>
          <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:${mobile ? "10" : "14"}px;padding:${mobile ? "10px 12px" : "14px 16px"};">
            <div style="font-size:${mobile ? "9" : "10"}px;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:${mobile ? "4" : "6"}px;">Yön</div>
            <div style="font-size:${mobile ? "17" : "20"}px;color:rgba(255,255,255,0.85);font-weight:700;">${track > 0 ? track + "&#176;" : "N/A"}</div>
          </div>
          <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:${mobile ? "10" : "14"}px;padding:${mobile ? "10px 12px" : "14px 16px"};">
            <div style="font-size:${mobile ? "9" : "10"}px;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:${mobile ? "4" : "6"}px;">Squawk</div>
            <div style="font-size:${mobile ? "17" : "20"}px;color:rgba(255,255,255,0.85);font-weight:700;">${squawk || "N/A"}</div>
          </div>
        </div>

        <!-- Footer -->
        <div style="margin-top:${mobile ? "12" : "16"}px;padding-top:${mobile ? "12" : "14"}px;border-top:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;gap:${mobile ? "8" : "12"}px;flex-wrap:wrap;">
          ${registration ? `<div style="display:flex;align-items:center;gap:5px;">
            <span style="font-size:10px;color:rgba(255,255,255,0.22);text-transform:uppercase;letter-spacing:0.1em;">REG</span>
            <span style="font-size:${mobile ? "12" : "14"}px;color:rgba(255,255,255,0.55);font-weight:600;">${registration}</span>
          </div>` : ""}
          ${hex ? `<div style="display:flex;align-items:center;gap:5px;">
            <span style="font-size:10px;color:rgba(255,255,255,0.22);text-transform:uppercase;letter-spacing:0.1em;">ICAO</span>
            <span style="font-size:${mobile ? "12" : "14"}px;color:rgba(255,255,255,0.45);">${hex.toUpperCase()}</span>
          </div>` : ""}
          <span style="margin-left:auto;display:flex;align-items:center;gap:6px;font-size:${mobile ? "11" : "13"}px;font-weight:600;color:${roleColor};padding:${mobile ? "6px 10px" : "8px 14px"};border-radius:${mobile ? "8" : "10"}px;background:${roleColor}0e;letter-spacing:0.03em;">
            Yerel Detay
          </span>
        </div>
      </div>
    </div>
  `;
}

/* ── Ship GeoJSON ── */

function shipsToGeoJSON(ships: Ship[]): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: ships.map((s) => ({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [s.lon, s.lat] as [number, number],
      },
      properties: {
        mmsi: s.mmsi,
        name: s.name,
        speed: s.speed,
        course: s.course,
        heading: s.heading,
        shipType: s.shipType,
        category: s.category,
        categoryLabel: s.categoryLabel,
        categoryColor: s.categoryColor,
        destination: s.destination,
        callSign: s.callSign,
        country: s.country,
        countryFlag: s.countryFlag,
        navStatus: s.navStatus,
        lastUpdate: s.lastUpdate,
      },
    })),
  };
}

function buildShipHoverPopupHTML(props: Record<string, unknown>): string {
  const name = String(props.name || "Bilinmeyen Gemi");
  const speed = Number(props.speed || 0);
  const course = Math.round(Number(props.course || 0));
  const categoryLabel = trShipCat(String(props.categoryLabel || "Vessel"));
  const categoryColor = String(props.categoryColor || SHIP_COLORS.military);
  const cFlag = String(props.countryFlag || "");
  const country = String(props.country || "");
  const navStatus = trNav(String(props.navStatus || ""));

  return `
    <div style="width:340px;max-width:calc(100vw - 24px);font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.97);border:1px solid rgba(255,255,255,0.12);border-radius:14px;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,0.85);backdrop-filter:blur(20px);">
      <div style="height:3px;background:linear-gradient(90deg,${categoryColor},${categoryColor}60,transparent);"></div>
      <div style="padding:14px 16px;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
          ${cFlag ? `<span style="font-size:16px;line-height:1;">${cFlag}</span>` : `<span style="font-size:14px;">&#9875;</span>`}
          <span style="font-size:16px;font-weight:700;color:rgba(255,255,255,0.92);">${name}</span>
          <span style="font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;color:${categoryColor};background:${categoryColor}18;letter-spacing:0.06em;margin-left:auto;">${categoryLabel}</span>
        </div>
        ${navStatus ? `<div style="font-size:12px;color:rgba(255,255,255,0.40);margin-bottom:8px;">${navStatus}</div>` : ""}
        <div style="display:flex;align-items:center;gap:14px;font-size:12px;color:rgba(255,255,255,0.55);">
          ${speed > 0 ? `<span style="font-weight:600;">${speed.toFixed(1)} kt</span>` : `<span style="font-weight:600;">Sabit</span>`}
          ${course > 0 ? `<span>rota ${course}&#176;</span>` : ""}
          ${country ? `<span style="margin-left:auto;color:rgba(255,255,255,0.30);">${country}</span>` : ""}
        </div>
      </div>
    </div>
  `;
}

function buildShipClickPopupHTML(props: Record<string, unknown>, mobile = false): string {
  const name = String(props.name || "Bilinmeyen Gemi");
  const mmsi = String(props.mmsi || "");
  const speed = Number(props.speed || 0);
  const course = Math.round(Number(props.course || 0));
  const heading = Math.round(Number(props.heading || 0));
  const categoryLabel = trShipCat(String(props.categoryLabel || "Vessel"));
  const categoryColor = String(props.categoryColor || SHIP_COLORS.military);
  const cFlag = String(props.countryFlag || "");
  const countryName = String(props.country || "");
  const callSign = String(props.callSign || "");
  const destination = String(props.destination || "");
  const navStatus = trNav(String(props.navStatus || ""));
  const w = mobile ? "calc(100vw - 24px);max-width:380px" : "420px";

  return `
    <div style="width:${w};font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.98);border:1px solid rgba(255,255,255,0.12);border-radius:${mobile ? "14" : "20"}px;overflow:hidden;box-shadow:0 32px 100px rgba(0,0,0,0.9),0 0 0 1px rgba(255,255,255,0.04);backdrop-filter:blur(24px);">
      <!-- Header -->
      <div style="padding:${mobile ? "12px 14px" : "16px 22px"};display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,${categoryColor}14,transparent);border-bottom:1px solid ${categoryColor}22;">
        <span style="font-size:${mobile ? "16" : "18"}px;">&#9875;</span>
        <span style="font-size:${mobile ? "10" : "12"}px;font-weight:700;color:${categoryColor};letter-spacing:0.12em;">${categoryLabel.toUpperCase()}</span>
        ${cFlag ? `<span style="margin-left:auto;font-size:${mobile ? "16" : "20"}px;line-height:1;">${cFlag}</span>` : ""}
      </div>

      <div style="padding:${mobile ? "14px" : "22px"};">
        <!-- Identity -->
        <div style="margin-bottom:${mobile ? "14" : "18"}px;">
          <div style="font-size:${mobile ? "20" : "24"}px;font-weight:700;color:rgba(255,255,255,0.95);letter-spacing:0.02em;">${name}</div>
          ${navStatus ? `<div style="font-size:${mobile ? "12" : "14"}px;color:rgba(255,255,255,0.45);margin-top:4px;">${navStatus}</div>` : ""}
          ${countryName ? `<div style="font-size:${mobile ? "11" : "12"}px;color:rgba(255,255,255,0.30);margin-top:3px;">${cFlag} ${countryName}</div>` : ""}
        </div>

        <!-- Data Grid -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:${mobile ? "8" : "10"}px;">
          <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:${mobile ? "10" : "14"}px;padding:${mobile ? "10px 12px" : "14px 16px"};">
            <div style="font-size:${mobile ? "9" : "10"}px;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:${mobile ? "4" : "6"}px;">Hız</div>
            <div style="font-size:${mobile ? "17" : "20"}px;color:rgba(255,255,255,0.85);font-weight:700;">${speed > 0 ? speed.toFixed(1) + " kt" : "N/A"}</div>
            ${speed > 0 ? `<div style="font-size:${mobile ? "10" : "11"}px;color:rgba(255,255,255,0.25);margin-top:2px;">${(speed * 1.852).toFixed(1)} km/h</div>` : ""}
          </div>
          <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:${mobile ? "10" : "14"}px;padding:${mobile ? "10px 12px" : "14px 16px"};">
            <div style="font-size:${mobile ? "9" : "10"}px;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:${mobile ? "4" : "6"}px;">Rota</div>
            <div style="font-size:${mobile ? "17" : "20"}px;color:rgba(255,255,255,0.85);font-weight:700;">${course > 0 ? course + "&#176;" : "N/A"}</div>
          </div>
          <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:${mobile ? "10" : "14"}px;padding:${mobile ? "10px 12px" : "14px 16px"};">
            <div style="font-size:${mobile ? "9" : "10"}px;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:${mobile ? "4" : "6"}px;">Yön</div>
            <div style="font-size:${mobile ? "17" : "20"}px;color:rgba(255,255,255,0.85);font-weight:700;">${heading > 0 ? heading + "&#176;" : "N/A"}</div>
          </div>
          <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:${mobile ? "10" : "14"}px;padding:${mobile ? "10px 12px" : "14px 16px"};">
            <div style="font-size:${mobile ? "9" : "10"}px;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:${mobile ? "4" : "6"}px;">Varış</div>
            <div style="font-size:${mobile ? "14" : "16"}px;color:rgba(255,255,255,0.85);font-weight:700;word-break:break-word;">${destination || "N/A"}</div>
          </div>
        </div>

        <!-- Footer -->
        <div style="margin-top:${mobile ? "12" : "16"}px;padding-top:${mobile ? "12" : "14"}px;border-top:1px solid rgba(255,255,255,0.06);display:flex;align-items:center;gap:${mobile ? "8" : "12"}px;flex-wrap:wrap;">
          ${callSign ? `<div style="display:flex;align-items:center;gap:5px;">
            <span style="font-size:10px;color:rgba(255,255,255,0.22);text-transform:uppercase;letter-spacing:0.1em;">ÇAĞRI</span>
            <span style="font-size:${mobile ? "12" : "14"}px;color:rgba(255,255,255,0.55);font-weight:600;">${callSign}</span>
          </div>` : ""}
          ${mmsi ? `<div style="display:flex;align-items:center;gap:5px;">
            <span style="font-size:10px;color:rgba(255,255,255,0.22);text-transform:uppercase;letter-spacing:0.1em;">MMSI</span>
            <span style="font-size:${mobile ? "12" : "14"}px;color:rgba(255,255,255,0.45);">${mmsi}</span>
          </div>` : ""}
          <span style="margin-left:auto;display:flex;align-items:center;gap:6px;font-size:${mobile ? "11" : "13"}px;font-weight:600;color:${categoryColor};padding:${mobile ? "6px 10px" : "8px 14px"};border-radius:${mobile ? "8" : "10"}px;background:${categoryColor}0e;letter-spacing:0.03em;">
            Yerel Detay
          </span>
        </div>
      </div>
    </div>
  `;
}

function createShipIcon(color: string): { width: number; height: number; data: Uint8Array } {
  const size = 28;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const cx = size / 2;
  const cy = size / 2;
  ctx.translate(cx, cy);

  // Outer glow
  ctx.shadowColor = color;
  ctx.shadowBlur = 3;

  ctx.fillStyle = color;
  ctx.beginPath();
  // Ship silhouette pointing UP (bow at top)
  ctx.moveTo(0, -11);    // bow
  ctx.lineTo(5, -4);     // right bow curve
  ctx.lineTo(6, 4);      // right hull
  ctx.lineTo(5, 9);      // right stern
  ctx.lineTo(-5, 9);     // left stern
  ctx.lineTo(-6, 4);     // left hull
  ctx.lineTo(-5, -4);    // left bow curve
  ctx.closePath();
  ctx.fill();

  // Bridge (center rectangle)
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(-2.5, -1, 5, 4);

  const imageData = ctx.getImageData(0, 0, size, size);
  return { width: size, height: size, data: new Uint8Array(imageData.data.buffer) };
}

/* ── Aircraft position interpolation helper ── */

function interpolateAircraftGeoJSON(
  aircraft: Aircraft[],
  baseTimestamp: number,
): GeoJSON.FeatureCollection {
  const elapsed = Math.min((Date.now() - baseTimestamp) / 1000, 30); // cap at 30s

  return {
    type: "FeatureCollection",
    features: aircraft.map((ac) => {
      let lon = ac.lon;
      let lat = ac.lat;

      // Only interpolate for moving aircraft
      if (ac.speed > 5 && elapsed > 0) {
        const speedNmPerSec = ac.speed / 3600;
        const distNm = speedNmPerSec * elapsed;
        const headingRad = ((ac.track || 0) * Math.PI) / 180;

        const deltaLat = (distNm / 60) * Math.cos(headingRad);
        const cosLat = Math.cos((ac.lat * Math.PI) / 180);
        const deltaLon = cosLat > 0.001 ? (distNm / 60) * Math.sin(headingRad) / cosLat : 0;

        lat = ac.lat + deltaLat;
        lon = ac.lon + deltaLon;
      }

      return {
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [lon, lat] as [number, number],
        },
        properties: {
          hex: ac.hex,
          callsign: ac.callsign,
          alt: ac.alt,
          speed: ac.speed,
          track: ac.track,
          type: ac.type,
          registration: ac.registration,
          country: ac.country,
          category: ac.category,
          squawk: ac.squawk,
          typeName: ac.typeName || "",
          typeFullName: ac.typeFullName || "",
          role: ac.role || "",
          roleLabel: ac.roleLabel || "",
          description: ac.description || "",
          roleColor: ac.roleColor || "",
          countryName: ac.countryName || "",
          countryFlag: ac.countryFlag || "",
        },
      };
    }),
  };
}

function createPlaneIcon(color: string): { width: number; height: number; data: Uint8Array } {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  const cx = size / 2;
  const cy = size / 2;
  ctx.translate(cx, cy);

  // Outer glow
  ctx.shadowColor = color;
  ctx.shadowBlur = 4;

  ctx.fillStyle = color;
  ctx.beginPath();
  // Plane silhouette pointing UP (0 degrees = north), scaled for 32px
  ctx.moveTo(0, -13);    // nose
  ctx.lineTo(3, -7);
  ctx.lineTo(12, 2);     // right wing tip
  ctx.lineTo(12, 4);
  ctx.lineTo(3, 1);
  ctx.lineTo(2.5, 7);
  ctx.lineTo(6, 10);     // right tail
  ctx.lineTo(6, 12);
  ctx.lineTo(0, 9);
  ctx.lineTo(-6, 12);    // left tail
  ctx.lineTo(-6, 10);
  ctx.lineTo(-2.5, 7);
  ctx.lineTo(-3, 1);
  ctx.lineTo(-12, 4);    // left wing tip
  ctx.lineTo(-12, 2);
  ctx.lineTo(-3, -7);
  ctx.closePath();
  ctx.fill();

  // Center dot
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.beginPath();
  ctx.arc(0, -2, 1.5, 0, Math.PI * 2);
  ctx.fill();

  const imageData = ctx.getImageData(0, 0, size, size);
  return { width: size, height: size, data: new Uint8Array(imageData.data.buffer) };
}

/* ── Color expressions ── */

const categoryColorExpr: maplibregl.ExpressionSpecification = [
  "match",
  ["get", "category"],
  "conflict", CATEGORY_COLORS.conflict,
  "politics", CATEGORY_COLORS.politics,
  "economy", CATEGORY_COLORS.economy,
  "disaster", CATEGORY_COLORS.disaster,
  "breaking", CATEGORY_COLORS.breaking,
  CATEGORY_COLORS.general,
];

const severityColorExpr: maplibregl.ExpressionSpecification = [
  "case",
  ["==", ["get", "severity"], "critical"], "#111827",
  ["==", ["get", "severity"], "high"], "#ef4444",
  categoryColorExpr,
];

/* Pin radius: clean, not too big */
const sev = (c: number, h: number, m: number, l: number): maplibregl.ExpressionSpecification =>
  ["match", ["get", "severity"], "critical", c, "high", h, "medium", m, l];

const severityRadiusExpr: maplibregl.ExpressionSpecification = [
  "interpolate", ["linear"], ["zoom"],
  2,  sev(10, 9, 6, 5),
  6,  sev(12, 10, 7, 6),
  10, sev(15, 13, 9, 8),
  14, sev(20, 17, 13, 10),
];

const glowRadiusExpr: maplibregl.ExpressionSpecification = [
  "interpolate", ["linear"], ["zoom"],
  2,  sev(22, 17, 12, 10),
  6,  sev(26, 22, 16, 12),
  10, sev(34, 26, 19, 16),
  14, sev(43, 34, 26, 22),
];

const severityRadiusHoverExpr: maplibregl.ExpressionSpecification = [
  "interpolate", ["linear"], ["zoom"],
  2,  sev(11, 9, 7, 6),
  6,  sev(13, 11, 8, 7),
  10, sev(16, 14, 10, 9),
  14, sev(22, 18, 14, 12),
];

const strokeWidthExpr: maplibregl.ExpressionSpecification = [
  "interpolate", ["linear"], ["zoom"],
  2,  sev(2.5, 2, 1.5, 1),
  6,  sev(3, 2.5, 1.5, 1),
  10, sev(3.5, 3, 2, 1.5),
  14, sev(4, 3.5, 2.5, 2),
];

/* ------------------------------------------------------------------ */
/*  Popup HTML                                                        */
/* ------------------------------------------------------------------ */

function formatTimeAgo(createdAt: string | null): string {
  if (!createdAt) return "";
  const diff = Date.now() - new Date(createdAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  return `${Math.floor(mins / 1440)}d ago`;
}

function formatAbsoluteTime(createdAt: string | null): string {
  if (!createdAt) return "";
  return new Date(createdAt).toLocaleString("en-GB", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

const CLABELS: Record<string, string> = {
  conflict: "CONFLICT", politics: "POLITICS", economy: "ECONOMY",
  disaster: "DISASTER", breaking: "BREAKING", general: "GENERAL",
};

function extractPopupProps(props: Record<string, unknown>, useTurkish = false) {
  const author = String(props?.source_name ?? "");
  const location = String(props?.location_name ?? "");
  const rawText = String(props?.event_text ?? "");
  const trText = props?.event_text_local ? String(props.event_text_local) : null;
  const text = (useTurkish && trText) || rawText;
  const category = String(props?.category ?? "general") as EventCategory;
  const severity = String(props?.severity ?? "low") as EventSeverity;
  const mediaUrl = props?.media_url ? String(props.media_url) : null;
  const mediaType = props?.media_type ? String(props.media_type) : null;
  const createdAt = props?.created_at ? String(props.created_at) : null;
  const avatarUrl = props?.source_avatar ? String(props.source_avatar) : null;
  const categoryColor = CATEGORY_COLORS[category] || CATEGORY_COLORS.general;
  const isCritical = severity === "critical";
  const isHigh = severity === "high";
  const accentColor = isCritical ? "#CDFD2E" : isHigh ? "#ef4444" : categoryColor;
  const categoryLabel = CLABELS[category] || category.toUpperCase();
  return { author, location, text, category, severity, mediaUrl, mediaType, createdAt, avatarUrl, categoryColor, isCritical, isHigh, accentColor, categoryLabel };
}

function buildAvatarHTML(avatarUrl: string | null, author: string, size = 36): string {
  return avatarUrl
    ? `<img src="${avatarUrl}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex-shrink:0;border:2px solid rgba(255,255,255,0.08);" onerror="this.style.display='none'" />`
    : `<div style="width:${size}px;height:${size}px;border-radius:50%;flex-shrink:0;background:rgba(255,255,255,0.06);border:2px solid rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:center;">
        <span style="font-size:${Math.round(size * 0.36)}px;font-weight:700;color:rgba(255,255,255,0.3);">${author[0]?.toUpperCase() || "?"}</span>
      </div>`;
}

/* ── Hover popup ── */

function buildPopupHTML(props: Record<string, unknown>, useTurkish = false): string {
  const { author, location, text, categoryColor, accentColor, categoryLabel, createdAt } = extractPopupProps(props, useTurkish);
  const timeAgoStr = formatTimeAgo(createdAt);
  const truncated = text.length > 120 ? text.slice(0, 117) + "..." : text;

  return `
    <div style="width:320px;max-width:calc(100vw - 24px);font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.97);border:1px solid rgba(255,255,255,0.10);border-radius:12px;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,0.85);backdrop-filter:blur(20px);">
      <div style="height:3px;background:linear-gradient(90deg,${accentColor},${accentColor}60,transparent);"></div>
      <div style="padding:12px 14px;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <span style="font-size:13px;font-weight:600;color:rgba(255,255,255,0.88);">${author}</span>
          <span style="width:7px;height:7px;border-radius:50%;background:${categoryColor};"></span>
          <span style="font-size:10px;color:rgba(255,255,255,0.32);text-transform:uppercase;letter-spacing:0.06em;">${categoryLabel}</span>
          ${timeAgoStr ? `<span style="margin-left:auto;font-size:10px;color:rgba(255,255,255,0.25);">${timeAgoStr}</span>` : ""}
        </div>
        <div style="font-size:12px;color:rgba(255,255,255,0.65);line-height:1.55;word-break:break-word;font-family:Inter,system-ui,sans-serif;">${truncated}</div>
        ${location ? `<div style="margin-top:8px;font-size:10px;color:rgba(255,255,255,0.25);display:flex;align-items:center;gap:4px;">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="opacity:0.4;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          ${location}
        </div>` : ""}
      </div>
    </div>
  `;
}

/* ── Cluster hover popup (compact) ── */

function buildClusterHoverHTML(leaves: GeoJSON.Feature[], totalCount: number): string {
  const catCounts: Record<string, number> = {};
  for (const f of leaves) {
    const cat = String(f.properties?.category || "general");
    catCounts[cat] = (catCounts[cat] || 0) + 1;
  }
  // Find dominant category from all leaves
  const dominant = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0];
  const dominantCat = dominant ? dominant[0] as EventCategory : "general";
  const dominantColor = CATEGORY_COLORS[dominantCat] || CATEGORY_COLORS.general;
  const dominantLabel = CLABELS[dominantCat] || dominantCat.toUpperCase();

  return `
    <div style="font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.95);border:1px solid rgba(255,255,255,0.12);border-radius:12px;padding:12px 16px;box-shadow:0 12px 40px rgba(0,0,0,0.7);backdrop-filter:blur(16px);display:flex;align-items:center;gap:10px;">
      <span style="font-size:18px;font-weight:700;color:#CDFD2E;font-variant-numeric:tabular-nums;">${totalCount}</span>
      <span style="font-size:12px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.08em;">events</span>
      <span style="width:1px;height:14px;background:rgba(255,255,255,0.1);"></span>
      <span style="width:8px;height:8px;border-radius:50%;background:${dominantColor};flex-shrink:0;"></span>
      <span style="font-size:12px;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:0.06em;">${dominantLabel}</span>
    </div>
  `;
}

/* ── Cluster popup ── */

function buildClusterPopupHTML(leaves: GeoJSON.Feature[], totalCount: number, useTurkish = false, mobile = false): string {
  const items = leaves.map((f) => {
    const props = f.properties || {};
    const author = String(props.source_name || "");
    const rawText = String(props.event_text || "");
    const trText = props.event_text_local ? String(props.event_text_local) : null;
    const text = (useTurkish && trText) || rawText;
    const category = String(props.category || "general") as EventCategory;
    const severity = String(props.severity || "low") as EventSeverity;
    const createdAt = props.created_at ? String(props.created_at) : null;
    const catColor = CATEGORY_COLORS[category] || CATEGORY_COLORS.general;
    const timeAgo = formatTimeAgo(createdAt);
    const truncated = text.length > (mobile ? 60 : 80) ? text.slice(0, mobile ? 57 : 77) + "..." : text;
    const isCrit = severity === "critical";
    const isHigh = severity === "high";

    return `
      <div data-event-id="${props.id}" style="padding:${mobile ? "8px 12px" : "12px 16px"};cursor:pointer;transition:background 0.15s;border-bottom:1px solid rgba(255,255,255,0.06);"
        onmouseover="this.style.background='rgba(255,255,255,0.06)'" onmouseout="this.style.background='transparent'">
        <div style="display:flex;align-items:center;gap:${mobile ? "6" : "8"}px;margin-bottom:${mobile ? "3" : "5"}px;">
          <span style="width:${mobile ? "6" : "8"}px;height:${mobile ? "6" : "8"}px;border-radius:50%;background:${catColor};flex-shrink:0;${isCrit ? "box-shadow:0 0 6px #CDFD2E;" : ""}"></span>
          <span style="font-size:${mobile ? "12" : "15"}px;font-weight:600;color:rgba(255,255,255,0.82);">${author}</span>
          ${(isCrit || isHigh) ? `<span style="font-size:${mobile ? "9" : "11"}px;font-weight:700;padding:${mobile ? "1px 4px" : "2px 6px"};border-radius:4px;color:${isCrit ? "#0a0a0a" : "#ef4444"};background:${isCrit ? "#CDFD2E" : "rgba(239,68,68,0.15)"};">${isCrit ? "CRIT" : "HIGH"}</span>` : ""}
          ${timeAgo ? `<span style="margin-left:auto;font-size:${mobile ? "10" : "12"}px;color:rgba(255,255,255,0.25);">${timeAgo}</span>` : ""}
        </div>
        <div style="font-size:${mobile ? "11" : "13"}px;color:rgba(255,255,255,0.50);line-height:1.5;font-family:Inter,system-ui,sans-serif;">${truncated}</div>
      </div>`;
  }).join("");

  const remaining = totalCount - leaves.length;

  return `
    <div style="${mobile ? "width:calc(100vw - 24px);max-width:320px" : "width:380px"};font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.97);border:1px solid rgba(255,255,255,0.10);border-radius:${mobile ? "12" : "16"}px;overflow:hidden;box-shadow:0 24px 80px rgba(0,0,0,0.85);backdrop-filter:blur(20px);">
      <div style="padding:${mobile ? "10px 12px" : "14px 16px"};border-bottom:1px solid rgba(255,255,255,0.08);display:flex;align-items:center;gap:${mobile ? "6" : "8"}px;">
        <span style="font-size:${mobile ? "18" : "24"}px;font-weight:700;color:#CDFD2E;font-variant-numeric:tabular-nums;">${totalCount}</span>
        <span style="font-size:${mobile ? "11" : "13"}px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.1em;">events</span>
      </div>
      <div style="max-height:${mobile ? "220" : "320"}px;overflow-y:auto;">
        ${items}
      </div>
      <div style="padding:${mobile ? "8px 12px" : "10px 16px"};border-top:1px solid rgba(255,255,255,0.08);">
        <div data-zoom-cluster style="cursor:pointer;text-align:center;padding:${mobile ? "8" : "10"}px;border-radius:${mobile ? "8" : "10"}px;background:rgba(205,253,46,0.06);color:rgba(205,253,46,0.7);font-size:${mobile ? "11" : "13"}px;font-weight:600;letter-spacing:0.05em;transition:background 0.15s;"
          onmouseover="this.style.background='rgba(205,253,46,0.12)'" onmouseout="this.style.background='rgba(205,253,46,0.06)'">
          ${remaining > 0 ? `+${remaining} more · ` : ""}Zoom &rarr;
        </div>
      </div>
    </div>`;
}

/* ── Click popup (rich persistent card) ── */

function buildClickPopupHTML(props: Record<string, unknown>, useTurkish = false, mobile = false): string {
  const { author, location, text, categoryColor, isCritical, isHigh, accentColor, categoryLabel, mediaUrl, mediaType, createdAt, avatarUrl } = extractPopupProps(props, useTurkish);
  const timeAgoStr = formatTimeAgo(createdAt);
  const absTime = formatAbsoluteTime(createdAt);

  if (mobile) {
    const mText = text.length > 180 ? text.slice(0, 177) + "..." : text;
    return `
      <div style="width:calc(100vw - 24px);max-width:360px;font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.98);border:1px solid rgba(255,255,255,0.12);border-radius:14px;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,0.9);backdrop-filter:blur(20px);">
        ${(isCritical || isHigh) ? `
        <div style="padding:8px 14px;display:flex;align-items:center;gap:8px;
          background:linear-gradient(90deg,${isCritical ? "rgba(205,253,46,0.10)" : "rgba(239,68,68,0.10)"},transparent);
          border-bottom:1px solid ${isCritical ? "rgba(205,253,46,0.12)" : "rgba(239,68,68,0.12)"};">
          <span style="width:8px;height:8px;border-radius:50%;background:${accentColor};${isCritical ? "animation:pulse 2s infinite;" : ""}"></span>
          <span style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${isCritical ? "rgba(205,253,46,0.85)" : "rgba(239,68,68,0.85)"};">
            ${isCritical ? "CRITICAL" : "HIGH"}
          </span>
          <span style="margin-left:auto;font-size:10px;color:${isCritical ? "rgba(205,253,46,0.4)" : "rgba(239,68,68,0.4)"};">${timeAgoStr}</span>
        </div>` : ""}
        <div style="padding:12px 14px;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
            ${buildAvatarHTML(avatarUrl, author, 32)}
            <div style="flex:1;min-width:0;">
              <div style="font-size:14px;font-weight:600;color:rgba(255,255,255,0.92);">${author}</div>
              <div style="display:flex;align-items:center;gap:5px;margin-top:2px;">
                <span style="width:6px;height:6px;border-radius:50%;background:${categoryColor};"></span>
                <span style="font-size:10px;color:rgba(255,255,255,0.38);text-transform:uppercase;letter-spacing:0.06em;">${categoryLabel}</span>
                ${!(isCritical || isHigh) && timeAgoStr ? `<span style="font-size:10px;color:rgba(255,255,255,0.25);">· ${timeAgoStr}</span>` : ""}
              </div>
            </div>
          </div>
          <div style="font-size:13px;color:rgba(255,255,255,0.8);line-height:1.6;word-break:break-word;font-family:Inter,system-ui,sans-serif;">${mText}</div>
          ${mediaUrl ? (mediaType === "video" ? `<div style="display:block;margin:10px 0 0;border-radius:8px;overflow:hidden;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);padding:18px;text-align:center;">
            <div style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:center;margin:0 auto 6px;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white" style="margin-left:2px;opacity:0.7;"><polygon points="6,3 20,12 6,21"/></svg>
            </div>
            <span style="font-size:10px;color:rgba(255,255,255,0.3);">Video — preview unavailable</span>
          </div>` : `<div style="margin:10px 0 0;border-radius:8px;overflow:hidden;position:relative;">
            <img src="${mediaUrl}" alt="" style="width:100%;max-height:140px;object-fit:cover;display:block;opacity:0.9;" onerror="this.parentElement.style.display='none'" />
          </div>`) : ""}
          ${location ? `<div style="display:flex;align-items:center;gap:5px;margin-top:10px;padding:8px 10px;background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:8px;">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="opacity:0.4;flex-shrink:0;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span style="font-size:11px;color:rgba(255,255,255,0.5);">${location}</span>
          </div>` : ""}
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.06);">
            <span style="font-size:10px;color:rgba(255,255,255,0.25);">${absTime}</span>
            <span style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:600;color:rgba(205,253,46,0.65);padding:6px 10px;border-radius:8px;background:rgba(205,253,46,0.06);">
              View details
            </span>
          </div>
        </div>
      </div>`;
  }

  const signalBanner = (isCritical || isHigh) ? `
    <div style="padding:12px 22px;display:flex;align-items:center;gap:10px;
      background:linear-gradient(90deg,${isCritical ? "rgba(205,253,46,0.10)" : "rgba(239,68,68,0.10)"},transparent);
      border-bottom:1px solid ${isCritical ? "rgba(205,253,46,0.12)" : "rgba(239,68,68,0.12)"};">
      <span style="width:10px;height:10px;border-radius:50%;background:${accentColor};${isCritical ? "animation:pulse 2s infinite;" : ""}"></span>
      <span style="font-size:13px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${isCritical ? "rgba(205,253,46,0.85)" : "rgba(239,68,68,0.85)"};">
        ${isCritical ? "CRITICAL SIGNAL" : "HIGH PRIORITY"}
      </span>
      <span style="margin-left:auto;font-size:12px;color:${isCritical ? "rgba(205,253,46,0.4)" : "rgba(239,68,68,0.4)"};">${timeAgoStr}</span>
    </div>` : "";

  const mediaHTML = mediaUrl ? (mediaType === "video" ? `
    <div style="display:block;margin:14px 0 0;border-radius:10px;overflow:hidden;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);padding:20px;text-align:center;">
      <div style="width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,0.08);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;margin:0 auto 8px;border:1px solid rgba(255,255,255,0.12);">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white" style="margin-left:2px;opacity:0.7;"><polygon points="6,3 20,12 6,21"/></svg>
      </div>
      <span style="font-size:11px;color:rgba(255,255,255,0.3);font-family:'JetBrains Mono',monospace;">Video — preview unavailable</span>
    </div>` : `
    <div style="margin:14px 0 0;border-radius:10px;overflow:hidden;position:relative;">
      <img src="${mediaUrl}" alt="" style="width:100%;max-height:200px;object-fit:cover;display:block;opacity:0.9;" onerror="this.parentElement.style.display='none'" />
      <div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0.5),transparent);"></div>
    </div>`) : "";

  const detailsHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;">
      ${location ? `<div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:12px 14px;">
        <div style="font-size:10px;color:rgba(255,255,255,0.3);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:6px;">Location</div>
        <div style="font-size:13px;color:rgba(255,255,255,0.65);display:flex;align-items:center;gap:6px;">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="opacity:0.4;flex-shrink:0;"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          ${location}
        </div>
      </div>` : ""}
      <div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:12px 14px;">
        <div style="font-size:10px;color:rgba(255,255,255,0.3);text-transform:uppercase;letter-spacing:0.12em;margin-bottom:6px;">Category</div>
        <div style="font-size:13px;color:rgba(255,255,255,0.65);display:flex;align-items:center;gap:8px;">
          <span style="width:8px;height:8px;border-radius:50%;background:${categoryColor};flex-shrink:0;"></span>
          ${categoryLabel}
        </div>
      </div>
    </div>`;

  const dText = text.length > 300 ? text.slice(0, 297) + "..." : text;

  return `
    <div style="width:100%;max-width:480px;font-family:'JetBrains Mono',monospace;background:rgba(10,10,10,0.98);border:1px solid rgba(255,255,255,0.12);border-radius:16px;overflow:hidden;box-shadow:0 24px 80px rgba(0,0,0,0.9),0 0 0 1px rgba(255,255,255,0.04);backdrop-filter:blur(24px);">
      ${signalBanner}
      <div style="padding:18px 22px;">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
          ${buildAvatarHTML(avatarUrl, author, 44)}
          <div style="flex:1;min-width:0;">
            <div style="font-size:17px;font-weight:600;color:rgba(255,255,255,0.92);">${author}</div>
            <div style="display:flex;align-items:center;gap:6px;margin-top:4px;">
              <span style="width:7px;height:7px;border-radius:50%;background:${categoryColor};"></span>
              <span style="font-size:11px;color:rgba(255,255,255,0.38);text-transform:uppercase;letter-spacing:0.08em;">${categoryLabel}</span>
              ${!(isCritical || isHigh) && timeAgoStr ? `<span style="font-size:11px;color:rgba(255,255,255,0.25);">· ${timeAgoStr}</span>` : ""}
            </div>
          </div>
          ${(isCritical || isHigh) ? `
            <span style="font-size:11px;font-weight:700;letter-spacing:0.1em;padding:5px 12px;border-radius:10px;flex-shrink:0;
              color:${isCritical ? "#0a0a0a" : "#ef4444"};
              background:${isCritical ? "#CDFD2E" : "rgba(239,68,68,0.15)"};">
              ${isCritical ? "CRITICAL" : "HIGH"}
            </span>` : ""}
        </div>

        <div style="font-size:10px;font-weight:700;color:rgba(255,255,255,0.28);text-transform:uppercase;letter-spacing:0.14em;margin-bottom:8px;">What happened</div>
        <div style="font-size:14px;color:rgba(255,255,255,0.8);line-height:1.7;word-break:break-word;font-family:Inter,system-ui,sans-serif;">
          ${dText}
        </div>
        ${mediaHTML}
        ${detailsHTML}

        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.06);">
          <span style="font-size:11px;color:rgba(255,255,255,0.25);">${absTime}</span>
          <span style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:rgba(205,253,46,0.65);padding:7px 14px;border-radius:10px;background:rgba(205,253,46,0.06);letter-spacing:0.03em;">
            View details
          </span>
        </div>
      </div>
    </div>
  `;
}

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

export default function MonitorMap({ events, aircraft, ships, selectedEventId, onEventClick, onMapReady, turkishMode, showAircraft = true, showShips = true }: MonitorMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const clickPopupRef = useRef<maplibregl.Popup | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const eventsRef = useRef<MonitorEvent[]>(events);
  eventsRef.current = events;
  const turkishModeRef = useRef(turkishMode);
  turkishModeRef.current = turkishMode;
  const animIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const aircraftInterpRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const aircraftBaseRef = useRef<{ aircraft: Aircraft[]; timestamp: number }>({ aircraft: [], timestamp: 0 });

  const flyTo = useCallback((lng: number, lat: number, zoom = 8) => {
    mapRef.current?.flyTo({ center: [lng, lat], zoom, duration: 1500 });
  }, []);

  /* ---- Init map ---- */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_CONFIG.style,
      center: MAP_CONFIG.center,
      zoom: MAP_CONFIG.zoom,
      minZoom: MAP_CONFIG.minZoom,
      maxZoom: MAP_CONFIG.maxZoom,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-left");
    mapRef.current = map;

    map.on("load", () => {
      addOfflineBaseLayers(map);

      /* ── Events source ── */
      map.addSource("events", {
        type: "geojson",
        data: eventsToGeoJSON(eventsRef.current),
        cluster: true,
        clusterMaxZoom: 11,
        clusterRadius: 45,
      });

      /* ====== CLUSTER LAYERS ====== */

      map.addLayer({
        id: "cluster-glow",
        type: "circle",
        source: "events",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": [
            "step", ["get", "point_count"],
            "rgba(148,163,184,0.05)",
            8, "rgba(205,253,46,0.07)",
            20, "rgba(205,253,46,0.10)",
          ],
          "circle-radius": ["step", ["get", "point_count"], 34, 8, 42, 20, 52],
          "circle-blur": 0.5,
          "circle-stroke-width": 0,
        },
      });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "events",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": [
            "step", ["get", "point_count"],
            "rgba(10,10,10,0.88)",
            8, "rgba(10,10,10,0.90)",
            20, "rgba(10,10,10,0.92)",
          ],
          "circle-radius": ["step", ["get", "point_count"], 20, 8, 26, 20, 30],
          "circle-stroke-width": ["step", ["get", "point_count"], 1.5, 8, 2, 20, 2.5],
          "circle-stroke-color": [
            "step", ["get", "point_count"],
            "rgba(255,255,255,0.16)",
            8, "rgba(205,253,46,0.30)",
            20, "rgba(205,253,46,0.50)",
          ],
        },
      });

      /* ====== UNCLUSTERED EVENT LAYERS ====== */

      /* ── Outer glow (subtle bloom) ── */
      map.addLayer({
        id: "unclustered-glow",
        type: "circle",
        source: "events",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": severityColorExpr,
          "circle-radius": glowRadiusExpr,
          "circle-blur": 0.7,
          "circle-opacity": [
            "match", ["get", "severity"],
            "critical", 0.22,
            "high", 0.15,
            "medium", 0.06,
            0.04,
          ],
          "circle-stroke-width": 0,
        },
      });

      /* ── Pulse rings for critical/high ── */
      map.addLayer({
        id: "pulse-ring-1",
        type: "circle",
        source: "events",
        filter: [
          "all",
          ["!", ["has", "point_count"]],
          ["any", ["==", ["get", "severity"], "critical"], ["==", ["get", "severity"], "high"]],
        ],
        paint: {
          "circle-color": "transparent",
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 14, 6, 18, 10, 24, 14, 32],
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 2, 1.5, 10, 2.5, 14, 3.5],
          "circle-stroke-color": severityColorExpr,
          "circle-stroke-opacity": 0.4,
        },
      });

      map.addLayer({
        id: "pulse-ring-2",
        type: "circle",
        source: "events",
        filter: [
          "all",
          ["!", ["has", "point_count"]],
          ["==", ["get", "severity"], "critical"],
        ],
        paint: {
          "circle-color": "transparent",
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 14, 6, 18, 10, 24, 14, 32],
          "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 2, 1.2, 10, 2, 14, 3],
          "circle-stroke-color": "#CDFD2E",
          "circle-stroke-opacity": 0.3,
        },
      });

      /* ── Main pin (arcade neon disc) ── */
      map.addLayer({
        id: "unclustered-point",
        type: "circle",
        source: "events",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": severityColorExpr,
          "circle-radius": severityRadiusExpr,
          "circle-opacity": 0.95,
          "circle-stroke-width": strokeWidthExpr,
          "circle-stroke-color": [
            "case",
            ["==", ["get", "severity"], "critical"], "rgba(205,253,46,0.75)",
            ["==", ["get", "severity"], "high"], "rgba(255,71,87,0.65)",
            "rgba(255,255,255,0.25)",
          ],
        },
      });


      /* ====== PULSE ANIMATION ====== */
      let phase = 0;
      animIntervalRef.current = setInterval(() => {
        if (!map.getLayer("pulse-ring-1")) return;
        phase = (phase + 0.008) % 1;

        try {
          const ease = (t: number) => 1 - Math.pow(1 - t, 3);

          const t1 = phase;
          const e1 = ease(t1);
          const baseR = 18 + e1 * 30;
          const o1Crit = 0.55 * (1 - t1);
          const o1High = 0.38 * (1 - t1);
          const w1 = 2.8 * (1 - t1 * 0.6);

          map.setPaintProperty("pulse-ring-1", "circle-radius", baseR);
          map.setPaintProperty("pulse-ring-1", "circle-stroke-opacity", [
            "case",
            ["==", ["get", "severity"], "critical"], o1Crit,
            o1High,
          ]);
          map.setPaintProperty("pulse-ring-1", "circle-stroke-width", w1);

          const t2 = (phase + 0.5) % 1;
          const e2 = ease(t2);
          map.setPaintProperty("pulse-ring-2", "circle-radius", 18 + e2 * 30);
          map.setPaintProperty("pulse-ring-2", "circle-stroke-opacity", 0.45 * (1 - t2));
          map.setPaintProperty("pulse-ring-2", "circle-stroke-width", 2.2 * (1 - t2 * 0.6));

          const breathe = Math.sin(phase * Math.PI * 2) * 0.03;
          map.setPaintProperty("unclustered-glow", "circle-opacity", [
            "match", ["get", "severity"],
            "critical", 0.18 + breathe,
            "high", 0.12 + breathe * 0.7,
            "medium", 0.05 + breathe * 0.4,
            0.03 + breathe * 0.3,
          ]);
        } catch {
          // layer removed during cleanup
        }
      }, 50);

      /* ====== INTERACTIONS ====== */

      map.on("click", "clusters", async (e) => {
        const features = map.queryRenderedFeatures(e.point, { layers: ["clusters"] });
        const feature = features[0];
        const clusterId = feature?.properties?.cluster_id;
        if (clusterId === undefined) return;
        const geom = feature.geometry;
        if (geom.type !== "Point") return;

        const src = map.getSource("events") as maplibregl.GeoJSONSource;
        if (!src) return;

        try {
          const [leaves, expansionZoom] = await Promise.all([
            src.getClusterLeaves(clusterId, 8, 0),
            src.getClusterExpansionZoom(clusterId),
          ]);
          const totalCount = feature.properties?.point_count || leaves.length;

          popupRef.current?.remove();
          popupRef.current = null;
          clickPopupRef.current?.remove();
          clickPopupRef.current = null;

          const mob = window.innerWidth < 768;
          clickPopupRef.current = new maplibregl.Popup({
            closeButton: true,
            closeOnClick: false,
            offset: mob ? 12 : 22,
            className: "monitor-map-popup monitor-click-popup",
            maxWidth: mob ? "calc(100vw - 16px)" : "500px",
          })
            .setLngLat(geom.coordinates as [number, number])
            .setHTML(buildClusterPopupHTML(leaves, totalCount, turkishModeRef.current, mob))
            .addTo(map);

          requestAnimationFrame(() => {
            const el = clickPopupRef.current?.getElement();
            if (!el) return;

            el.querySelectorAll<HTMLElement>("[data-event-id]").forEach((item) => {
              item.addEventListener("click", () => {
                const eventId = item.dataset.eventId;
                const found = eventsRef.current.find((ev) => ev.id === eventId);
                if (found && found.latitude && found.longitude) {
                  clickPopupRef.current?.remove();
                  clickPopupRef.current = null;
                  map.flyTo({ center: [found.longitude, found.latitude], zoom: 10, duration: 1200 });
                  onEventClick(found);
                }
              });
            });

            el.querySelector<HTMLElement>("[data-zoom-cluster]")?.addEventListener("click", () => {
              clickPopupRef.current?.remove();
              clickPopupRef.current = null;
              map.easeTo({ center: geom.coordinates as [number, number], zoom: expansionZoom });
            });
          });

          clickPopupRef.current.on("close", () => {
            clickPopupRef.current = null;
          });
        } catch {
          const expansionZoom = await (map.getSource("events") as maplibregl.GeoJSONSource).getClusterExpansionZoom(clusterId);
          map.easeTo({ center: geom.coordinates as [number, number], zoom: expansionZoom });
        }
      });

      map.on("click", "unclustered-point", (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
        e.originalEvent.stopPropagation();

        popupRef.current?.remove();
        popupRef.current = null;
        clickPopupRef.current?.remove();
        clickPopupRef.current = null;

        const mob = window.innerWidth < 768;
        clickPopupRef.current = new maplibregl.Popup({
          closeButton: true,
          closeOnClick: false,
          offset: mob ? 12 : 22,
          className: "monitor-map-popup monitor-click-popup",
          maxWidth: mob ? "calc(100vw - 16px)" : "500px",
        })
          .setLngLat(feature.geometry.coordinates as [number, number])
          .setHTML(buildClickPopupHTML(feature.properties ?? {}, turkishModeRef.current, mob))
          .addTo(map);

        clickPopupRef.current.on("close", () => {
          clickPopupRef.current = null;
        });

        const eventId = feature.properties?.id;
        const found = eventsRef.current.find((ev) => ev.id === eventId);
        if (found) onEventClick(found);
      });

      map.on("click", (e) => {
        const layers = ["unclustered-point", "clusters"];
        if (map.getLayer("aircraft-hit")) layers.push("aircraft-hit");
        if (map.getLayer("ship-hit")) layers.push("ship-hit");
        const features = map.queryRenderedFeatures(e.point, { layers });
        if (features.length === 0 && clickPopupRef.current) {
          clickPopupRef.current.remove();
          clickPopupRef.current = null;
        }
      });

      /* ── Unified hover system (mousemove-based — covers events, aircraft, ships) ── */
      let lastHoveredFeatureId: string | number | null = null;
      let clusterHoverPending = false;
      let lastMousePoint: [number, number] | null = null;

      const clearHover = () => {
        if (lastHoveredFeatureId !== null) {
          lastHoveredFeatureId = null;
          hoveredIdRef.current = null;
          map.getCanvas().style.cursor = "";
          popupRef.current?.remove();
          popupRef.current = null;
        }
      };

      const handleHover = (point: [number, number]) => {
        if (clickPopupRef.current) return;

        // Collect all interactive layers that exist
        const layers: string[] = [];
        for (const id of ["unclustered-point", "clusters", "aircraft-hit", "ship-hit"]) {
          if (map.getLayer(id)) layers.push(id);
        }
        if (layers.length === 0) return;

        const features = map.queryRenderedFeatures(point, { layers });

        if (features.length === 0) {
          clearHover();
          return;
        }

        const feature = features[0];
        if (!feature || feature.geometry.type !== "Point") return;
        const coords = (feature.geometry as GeoJSON.Point).coordinates as [number, number];
        const layerId = feature.layer?.id;

        map.getCanvas().style.cursor = "pointer";

        // Build unique key per feature type
        let featureKey: string | number | null;
        if (feature.properties?.cluster_id !== undefined) {
          featureKey = `cluster-${feature.properties.cluster_id}`;
        } else if (layerId === "aircraft-hit") {
          featureKey = `ac-${feature.properties?.callsign || feature.properties?.hex || feature.id}`;
        } else if (layerId === "ship-hit") {
          featureKey = `sh-${feature.properties?.mmsi || feature.id}`;
        } else {
          featureKey = feature.properties?.id ?? null;
        }

        // Same feature — skip
        if (featureKey === lastHoveredFeatureId) return;
        lastHoveredFeatureId = featureKey;

        popupRef.current?.remove();
        popupRef.current = null;

        if (feature.properties?.cluster_id !== undefined) {
          // Cluster hover
          const clusterId = feature.properties.cluster_id;
          const totalCount = feature.properties?.point_count || 0;
          if (clusterHoverPending) return;

          clusterHoverPending = true;
          const src = map.getSource("events") as maplibregl.GeoJSONSource;
          src.getClusterLeaves(clusterId, 3, 0).then((leaves) => {
            clusterHoverPending = false;
            if (lastHoveredFeatureId !== `cluster-${clusterId}`) return;
            popupRef.current = new maplibregl.Popup({
              closeButton: false, closeOnClick: false, offset: 18,
              className: "monitor-map-popup", maxWidth: "320px",
            })
              .setLngLat(coords)
              .setHTML(buildClusterHoverHTML(leaves, totalCount))
              .addTo(map);
          }).catch(() => { clusterHoverPending = false; });

        } else if (layerId === "aircraft-hit") {
          // Aircraft hover
          popupRef.current = new maplibregl.Popup({
            closeButton: false, closeOnClick: false, offset: 18,
            className: "monitor-map-popup", maxWidth: "360px",
          })
            .setLngLat(coords)
            .setHTML(buildAircraftHoverPopupHTML(feature.properties ?? {}))
            .addTo(map);

        } else if (layerId === "ship-hit") {
          // Ship hover
          popupRef.current = new maplibregl.Popup({
            closeButton: false, closeOnClick: false, offset: 16,
            className: "monitor-map-popup", maxWidth: "360px",
          })
            .setLngLat(coords)
            .setHTML(buildShipHoverPopupHTML(feature.properties ?? {}))
            .addTo(map);

        } else {
          // Single event point hover
          hoveredIdRef.current = feature.properties?.id ?? null;
          popupRef.current = new maplibregl.Popup({
            closeButton: false, closeOnClick: false, offset: 18,
            className: "monitor-map-popup", maxWidth: "500px",
          })
            .setLngLat(coords)
            .setHTML(buildPopupHTML(feature.properties ?? {}, turkishModeRef.current))
            .addTo(map);
        }
      };

      map.on("mousemove", (e) => {
        lastMousePoint = [e.point.x, e.point.y];
        handleHover(lastMousePoint);
      });

      map.on("mouseout", () => {
        lastMousePoint = null;
        if (!clickPopupRef.current) clearHover();
      });

      /* ── Re-evaluate hover when source data finishes loading ── */
      /* Fixes: hover not working on initial load because queryRenderedFeatures
         returns empty until source tiles are fully processed/rendered. When the
         source data becomes ready, we re-run the hover logic at the last known
         mouse position so the popup appears without requiring extra mouse movement. */
      map.on("sourcedata", (e) => {
        if (!lastMousePoint) return;
        if (!e.isSourceLoaded) return;
        const srcId = e.sourceId;
        if (srcId !== "events" && srcId !== "aircraft" && srcId !== "ships") return;
        // Reset lastHoveredFeatureId so the re-evaluation isn't skipped by the
        // "same feature" dedup check — the feature wasn't shown before.
        lastHoveredFeatureId = null;
        handleHover(lastMousePoint);
      });

      /* ====== AIRCRAFT LAYERS ====== */

      // Create plane icon (32x32, {width, height, data} format for MapLibre)
      const planeIconData = createPlaneIcon(AIRCRAFT_COLORS.military);
      map.addImage("plane-mil", planeIconData, { sdf: false });

      map.addSource("aircraft", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // Soft glow behind aircraft
      map.addLayer({
        id: "aircraft-glow",
        type: "circle",
        source: "aircraft",
        paint: {
          "circle-color": AIRCRAFT_COLORS.military,
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 12, 6, 18, 10, 24],
          "circle-opacity": 0.12,
          "circle-blur": 0.7,
          "circle-stroke-width": 0,
        },
      });

      // Plane icon with rotation (symbol layer)
      map.addLayer({
        id: "aircraft-icon",
        type: "symbol",
        source: "aircraft",
        layout: {
          "icon-image": "plane-mil",
          "icon-size": ["interpolate", ["linear"], ["zoom"], 2, 0.6, 5, 0.8, 8, 1.0, 12, 1.2],
          "icon-rotate": ["get", "track"],
          "icon-rotation-alignment": "map",
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "icon-pitch-alignment": "map",
        },
      });

      // Invisible hit area for easier clicking/hovering (circle under icon)
      map.addLayer({
        id: "aircraft-hit",
        type: "circle",
        source: "aircraft",
        paint: {
          "circle-color": "transparent",
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 14, 6, 18, 10, 22],
          "circle-stroke-width": 0,
        },
      });

      // Aircraft hover handled by unified mousemove system above

      // Aircraft click
      map.on("click", "aircraft-hit", (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
        e.originalEvent.stopPropagation();

        popupRef.current?.remove();
        popupRef.current = null;
        clickPopupRef.current?.remove();
        clickPopupRef.current = null;

        const mob = window.innerWidth < 768;
        clickPopupRef.current = new maplibregl.Popup({
          closeButton: true,
          closeOnClick: false,
          offset: mob ? 14 : 22,
          className: "monitor-map-popup monitor-click-popup",
          maxWidth: mob ? "calc(100vw - 16px)" : "500px",
        })
          .setLngLat(feature.geometry.coordinates as [number, number])
          .setHTML(buildAircraftClickPopupHTML(feature.properties ?? {}, mob))
          .addTo(map);

        clickPopupRef.current.on("close", () => {
          clickPopupRef.current = null;
        });
      });

      /* ── Aircraft smooth position interpolation (200ms) ── */
      aircraftInterpRef.current = setInterval(() => {
        const base = aircraftBaseRef.current;
        if (!base.aircraft.length || !base.timestamp) return;
        const src = map.getSource("aircraft") as maplibregl.GeoJSONSource | undefined;
        if (!src) return;
        src.setData(interpolateAircraftGeoJSON(base.aircraft, base.timestamp));
      }, 200);

      /* ====== SHIP LAYERS ====== */

      const shipIconData = createShipIcon(SHIP_COLORS.military);
      map.addImage("ship-mil", shipIconData, { sdf: false });

      map.addSource("ships", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // Ship glow
      map.addLayer({
        id: "ship-glow",
        type: "circle",
        source: "ships",
        paint: {
          "circle-color": ["coalesce", ["get", "categoryColor"], SHIP_COLORS.military],
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 10, 6, 14, 10, 20],
          "circle-opacity": 0.10,
          "circle-blur": 0.6,
          "circle-stroke-width": 0,
        },
      });

      // Ship icon
      map.addLayer({
        id: "ship-icon",
        type: "symbol",
        source: "ships",
        layout: {
          "icon-image": "ship-mil",
          "icon-size": ["interpolate", ["linear"], ["zoom"], 2, 0.5, 5, 0.7, 8, 0.9, 12, 1.1],
          "icon-rotate": ["get", "heading"],
          "icon-rotation-alignment": "map",
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "icon-pitch-alignment": "map",
        },
      });

      // Ship hit area
      map.addLayer({
        id: "ship-hit",
        type: "circle",
        source: "ships",
        paint: {
          "circle-color": "transparent",
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 2, 12, 6, 16, 10, 20],
          "circle-stroke-width": 0,
        },
      });

      // Ship hover handled by unified mousemove system above

      // Ship click
      map.on("click", "ship-hit", (e) => {
        const feature = e.features?.[0];
        if (!feature || feature.geometry.type !== "Point") return;
        e.originalEvent.stopPropagation();

        popupRef.current?.remove();
        popupRef.current = null;
        clickPopupRef.current?.remove();
        clickPopupRef.current = null;

        const mob = window.innerWidth < 768;
        clickPopupRef.current = new maplibregl.Popup({
          closeButton: true,
          closeOnClick: false,
          offset: mob ? 14 : 22,
          className: "monitor-map-popup monitor-click-popup",
          maxWidth: mob ? "calc(100vw - 16px)" : "500px",
        })
          .setLngLat(feature.geometry.coordinates as [number, number])
          .setHTML(buildShipClickPopupHTML(feature.properties ?? {}, mob))
          .addTo(map);

        clickPopupRef.current.on("close", () => {
          clickPopupRef.current = null;
        });
      });

      onMapReady(flyTo);
    });

    /* ── Resize on visibility change (mobile tab switch) ── */
    const observer = new ResizeObserver(() => {
      map.resize();
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      if (animIntervalRef.current) clearInterval(animIntervalRef.current);
      if (aircraftInterpRef.current) clearInterval(aircraftInterpRef.current);
      clickPopupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---- Memoize GeoJSON to avoid re-computing on every render ---- */
  const eventsGeoJSON = useMemo(() => eventsToGeoJSON(events), [events]);

  /* ---- Update event data (retry-safe) ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const tryUpdate = () => {
      const src = map.getSource("events") as maplibregl.GeoJSONSource | undefined;
      if (src) { src.setData(eventsGeoJSON); return true; }
      return false;
    };

    if (tryUpdate()) return;

    // Source not ready — poll until it exists (covers post-load gap state)
    let attempts = 0;
    const interval = setInterval(() => {
      if (tryUpdate() || ++attempts >= 50) clearInterval(interval);
    }, 100);

    const onLoad = () => {
      requestAnimationFrame(() => { if (tryUpdate()) clearInterval(interval); });
    };
    map.once("load", onLoad);

    return () => { clearInterval(interval); map.off("load", onLoad); };
  }, [eventsGeoJSON]);

  /* ---- Update aircraft data (interpolation base) ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Update base data for interpolation
    aircraftBaseRef.current = {
      aircraft: showAircraft ? aircraft : [],
      timestamp: Date.now(),
    };

    const update = () => {
      // Toggle layer visibility
      for (const layerId of ["aircraft-glow", "aircraft-icon", "aircraft-hit"]) {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, "visibility", showAircraft ? "visible" : "none");
        }
      }
      // If hiding, clear the source immediately
      if (!showAircraft) {
        const src = map.getSource("aircraft") as maplibregl.GeoJSONSource | undefined;
        if (src) src.setData({ type: "FeatureCollection", features: [] });
      }
    };
    if (map.isStyleLoaded()) update();
    else map.once("load", update);
  }, [aircraft, showAircraft]);

  /* ---- Update ship data ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const update = () => {
      const src = map.getSource("ships") as maplibregl.GeoJSONSource | undefined;
      if (!src) return;
      src.setData(shipsToGeoJSON(showShips ? ships : []));
      for (const layerId of ["ship-glow", "ship-icon", "ship-hit"]) {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, "visibility", showShips ? "visible" : "none");
        }
      }
    };
    if (map.isStyleLoaded()) update();
    else map.once("load", update);
  }, [ships, showShips]);

  /* ---- Selected event highlight + auto-popup ---- */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (selectedEventId) {
      map.setPaintProperty("unclustered-point", "circle-stroke-width", [
        "case",
        ["==", ["get", "id"], selectedEventId],
        4.5,
        ["match", ["get", "severity"], "critical", 3, "high", 2.5, "medium", 1.5, 1],
      ]);
      map.setPaintProperty("unclustered-point", "circle-stroke-color", [
        "case",
        ["==", ["get", "id"], selectedEventId],
        "#CDFD2E",
        ["case",
          ["==", ["get", "severity"], "critical"], "rgba(205,253,46,0.50)",
          ["==", ["get", "severity"], "high"], "rgba(239,68,68,0.40)",
          "rgba(255,255,255,0.15)",
        ],
      ]);

      // Auto-open popup after flyTo completes
      const found = eventsRef.current.find((e) => e.id === selectedEventId);
      if (found?.latitude && found?.longitude) {
        // Close any existing popup first
        clickPopupRef.current?.remove();
        clickPopupRef.current = null;
        popupRef.current?.remove();
        popupRef.current = null;

        let cancelled = false;
        let opened = false;

        const openPopup = () => {
          if (cancelled || opened) return;
          opened = true;

          const mob = window.innerWidth < 768;
          const feature = buildFeature(found, 0);
          clickPopupRef.current = new maplibregl.Popup({
            closeButton: true,
            closeOnClick: false,
            offset: mob ? 12 : 22,
            className: "monitor-map-popup monitor-click-popup",
            maxWidth: mob ? "calc(100vw - 16px)" : "500px",
          })
            .setLngLat([found.longitude!, found.latitude!])
            .setHTML(buildClickPopupHTML(feature.properties as unknown as Record<string, unknown>, turkishModeRef.current, mob))
            .addTo(map);

          clickPopupRef.current.on("close", () => {
            clickPopupRef.current = null;
          });
        };

        const onMoveEnd = () => {
          setTimeout(openPopup, 150);
        };
        map.once("moveend", onMoveEnd);

        // Fallback: if map doesn't move (same location), open popup after timeout
        const fallbackTimer = setTimeout(() => {
          if (!opened && !cancelled) {
            map.off("moveend", onMoveEnd);
            openPopup();
          }
        }, 1800);

        return () => {
          cancelled = true;
          clearTimeout(fallbackTimer);
          map.off("moveend", onMoveEnd);
        };
      }
    } else {
      map.setPaintProperty("unclustered-point", "circle-stroke-width", [
        "match", ["get", "severity"], "critical", 3, "high", 2.5, "medium", 1.5, 1,
      ]);
      map.setPaintProperty("unclustered-point", "circle-stroke-color", [
        "case",
        ["==", ["get", "severity"], "critical"], "rgba(205,253,46,0.50)",
        ["==", ["get", "severity"], "high"], "rgba(239,68,68,0.40)",
        "rgba(255,255,255,0.15)",
      ]);
    }
  }, [selectedEventId]);

  return (
    <>
      <style jsx global>{`
        .monitor-map-popup .maplibregl-popup-content {
          background: transparent !important;
          box-shadow: none !important;
          padding: 0 !important;
          border-radius: 0 !important;
        }
        .monitor-map-popup .maplibregl-popup-tip {
          display: none !important;
        }
        .monitor-click-popup .maplibregl-popup-close-button {
          color: rgba(255, 255, 255, 0.5) !important;
          font-size: 18px !important;
          width: 28px !important;
          height: 28px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          right: 4px !important;
          top: 4px !important;
          border-radius: 6px !important;
          transition: all 0.15s !important;
          z-index: 10 !important;
          background: rgba(0, 0, 0, 0.4) !important;
        }
        .monitor-click-popup .maplibregl-popup-close-button:hover {
          color: rgba(255, 255, 255, 0.7) !important;
          background: rgba(255, 255, 255, 0.08) !important;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .maplibregl-ctrl-group {
          background: rgba(10, 10, 10, 0.90) !important;
          border: 1px solid rgba(255, 255, 255, 0.08) !important;
          border-radius: 12px !important;
          overflow: hidden;
          backdrop-filter: blur(20px);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6) !important;
        }
        .maplibregl-ctrl-group button {
          width: 40px !important;
          height: 40px !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.04) !important;
          transition: background 0.2s ease;
        }
        .maplibregl-ctrl-group button:last-child {
          border-bottom: none !important;
        }
        .maplibregl-ctrl-group button + button {
          border-top: none !important;
        }
        .maplibregl-ctrl-group .maplibregl-ctrl-zoom-in .maplibregl-ctrl-icon,
        .maplibregl-ctrl-group .maplibregl-ctrl-zoom-out .maplibregl-ctrl-icon {
          filter: invert(1) opacity(0.40);
        }
        .maplibregl-ctrl-group button:hover {
          background: rgba(205, 253, 46, 0.08) !important;
        }
        .maplibregl-ctrl-group button:hover .maplibregl-ctrl-icon {
          filter: invert(1) opacity(0.85);
        }
      `}</style>
      <div ref={containerRef} className="w-full h-full bg-[radial-gradient(circle_at_45%_35%,#ffffff_0%,#f7f9fb_46%,#edf2f7_100%)]" />
    </>
  );
}
