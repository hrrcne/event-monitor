import type { EventCategory, EventSeverity } from "./types";

/* ── Severity ── */
export const SEVERITY_TR: Record<EventSeverity, string> = {
  critical: "KRİTİK",
  high: "YÜKSEK",
  medium: "ORTA",
  low: "DÜŞÜK",
};

/* ── Categories ── */
export const CATEGORY_TR: Record<EventCategory, string> = {
  conflict: "ÇATIŞMA",
  breaking: "SON DAKİKA",
  politics: "SİYASET",
  economy: "EKONOMİ",
  disaster: "AFET",
  general: "GENEL",
};

/* ── Time ago ── */
export function timeAgoTR(dateStr: string): { relative: string; absolute: string } {
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const absolute = date.toLocaleString("tr-TR", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
  if (mins < 1) return { relative: "az önce", absolute };
  if (mins < 60) return { relative: `${mins}dk önce`, absolute };
  const hours = Math.floor(mins / 60);
  if (hours < 24) return { relative: `${hours}sa önce`, absolute };
  return { relative: `${Math.floor(hours / 24)}g önce`, absolute };
}

/* ── Countries ── */
export const COUNTRY_TR: Record<string, string> = {
  IR: "İran", IQ: "Irak", IL: "İsrail", LB: "Lübnan", SY: "Suriye",
  TR: "Türkiye", AE: "BAE", SA: "S. Arabistan", EG: "Mısır", JO: "Ürdün",
  CY: "Kıbrıs", GR: "Yunanistan", US: "ABD", GB: "İngiltere",
  UA: "Ukrayna", RU: "Rusya", DE: "Almanya", FR: "Fransa", ES: "İspanya",
  IT: "İtalya", PL: "Polonya", NL: "Hollanda", BE: "Belçika",
  PS: "Filistin", YE: "Yemen", OM: "Umman", KW: "Kuveyt", QA: "Katar",
  BH: "Bahreyn", PK: "Pakistan", AF: "Afganistan", IN: "Hindistan",
  CN: "Çin", JP: "Japonya", KR: "G. Kore", AU: "Avustralya",
  CA: "Kanada", MX: "Meksika", BR: "Brezilya", AR: "Arjantin",
  ZA: "G. Afrika", NG: "Nijerya", KE: "Kenya", ET: "Etiyopya",
  SD: "Sudan", LY: "Libya", TN: "Tunus", DZ: "Cezayir", MA: "Fas",
};

/* ── Aircraft roles ── */
export const AIRCRAFT_ROLE_TR: Record<string, string> = {
  Military: "Askeri",
  Cargo: "Kargo",
  Transport: "Nakliye",
  Fighter: "Savaş Uçağı",
  Tanker: "Tanker",
  Reconnaissance: "Keşif",
  Bomber: "Bombardıman",
  Trainer: "Eğitim",
  Helicopter: "Helikopter",
  UAV: "İHA",
  "Electronic Warfare": "Elektronik Harp",
  "Search & Rescue": "Arama Kurtarma",
  "Special Ops": "Özel Harekat",
  Patrol: "Devriye",
  AWACS: "AWACS",
  Surveillance: "Gözetleme",
};

/* ── Ship categories ── */
export const SHIP_CATEGORY_TR: Record<string, string> = {
  Military: "Askeri",
  Patrol: "Devriye",
  "Search & Rescue": "Arama Kurtarma",
  Medical: "Tıbbi",
  Cargo: "Kargo",
  Tanker: "Tanker",
  Vessel: "Gemi",
  Submarine: "Denizaltı",
  Carrier: "Uçak Gemisi",
  Destroyer: "Muhrip",
  Frigate: "Fırkateyn",
  Corvette: "Korvet",
  Amphibious: "Amfibi",
  Auxiliary: "Yardımcı",
  Intelligence: "İstihbarat",
};

/* ── Nav status ── */
export const NAV_STATUS_TR: Record<string, string> = {
  "Under way using engine": "Makine ile seyir",
  "At anchor": "Demirlemiş",
  "Not under command": "Manevrasız",
  "Restricted manoeuvrability": "Kısıtlı manevra",
  "Constrained by her draught": "Su çekimi kısıtlı",
  "Moored": "Bağlı",
  "Aground": "Karaya oturmuş",
  "Engaged in Fishing": "Balıkçılık",
  "Under way sailing": "Yelken ile seyir",
  "Stationary": "Sabit",
};

/* ── UI Labels ── */
export const UI = {
  // Feed
  liveFeed: "CANLI AKIŞ",
  events: "olay",
  scanningFeeds: "AKIŞLAR TARANIYOR...",
  noEvents: "OLAY YOK",
  newEvents: (n: number) => `${n} yeni haber`,
  lastUpdate: "Son güncelleme",

  // Card
  more: "Devamı",
  less: "Kapat",
  details: "Detay",
  location: "Konum",
  severity: "Önem",
  source: "Kaynak",
  coordinates: "Koordinat",

  // Pulse
  pulse: "NABIZ",
  regions: "BÖLGELER",
  trending: "GÜNDEM",
  categories: "KATEGORİLER",
  activity: "AKTİVİTE",
  aircraftTracked: "uçak takipte",
  vesselsTracked: "gemi takipte",
  mapped: "haritalandı",
  geocoded: "konumlandı",
  live: "canlı",

  // Aircraft popup
  altitude: "İrtifa",
  speed: "Hız",
  heading: "Yön",
  trackLive: "Canlı Takip",
  ground: "Yerde",

  // Ship popup
  course: "Rota",
  destination: "Varış",
  stationary: "Sabit",

  // Map loading
  loadingMap: "Harita Yükleniyor",

  // Mobile
  map: "Harita",
  feed: "Akış",

  // Threat levels
  threatCritical: "KRİTİK",
  threatHigh: "YÜKSEK",
  threatElevated: "YÜKSELMİŞ",
  threatNormal: "NORMAL",

  // Page
  urgent: "acil",
} as const;

/* ── Threat level TR ── */
export const THREAT_LEVEL_TR: Record<string, string> = {
  CRITICAL: "KRİTİK",
  HIGH: "YÜKSEK",
  ELEVATED: "YÜKSELMİŞ",
  NORMAL: "NORMAL",
};
