export interface Ship {
  mmsi: string;
  name: string;
  lat: number;
  lon: number;
  speed: number; // knots (SOG)
  course: number; // degrees (COG)
  heading: number; // degrees
  shipType: number;
  category: "military" | "patrol" | "sar" | "special";
  categoryLabel: string;
  categoryColor: string;
  destination: string;
  callSign: string;
  country: string;
  countryFlag: string;
  navStatus: string;
  lastUpdate: number;
}

export const SHIP_COLORS = {
  military: "#ef4444",
  patrol: "#f59e0b",
  sar: "#10b981",
  special: "#8b5cf6",
} as const;

export const SHIP_TYPE_MAP: Record<number, { category: Ship["category"]; label: string; color: string }> = {
  35: { category: "military", label: "Military", color: SHIP_COLORS.military },
  55: { category: "patrol", label: "Law Enforcement", color: SHIP_COLORS.patrol },
  51: { category: "sar", label: "Search & Rescue", color: SHIP_COLORS.sar },
  52: { category: "sar", label: "Search & Rescue", color: SHIP_COLORS.sar },
  53: { category: "sar", label: "Search & Rescue", color: SHIP_COLORS.sar },
  58: { category: "special", label: "Medical Transport", color: SHIP_COLORS.special },
};

// MID (Maritime Identification Digits) → Country
// First 3 digits of MMSI identify the country
const MID_COUNTRIES: Record<string, { code: string; name: string }> = {
  "201": { code: "AL", name: "Albania" },
  "211": { code: "DE", name: "Germany" },
  "219": { code: "DK", name: "Denmark" },
  "220": { code: "DK", name: "Denmark" },
  "224": { code: "ES", name: "Spain" },
  "225": { code: "ES", name: "Spain" },
  "226": { code: "FR", name: "France" },
  "227": { code: "FR", name: "France" },
  "228": { code: "FR", name: "France" },
  "229": { code: "MT", name: "Malta" },
  "230": { code: "FI", name: "Finland" },
  "231": { code: "FO", name: "Faroe Islands" },
  "232": { code: "GB", name: "United Kingdom" },
  "233": { code: "GB", name: "United Kingdom" },
  "234": { code: "GB", name: "United Kingdom" },
  "235": { code: "GB", name: "United Kingdom" },
  "236": { code: "GI", name: "Gibraltar" },
  "237": { code: "GR", name: "Greece" },
  "238": { code: "HR", name: "Croatia" },
  "239": { code: "GR", name: "Greece" },
  "240": { code: "GR", name: "Greece" },
  "241": { code: "GR", name: "Greece" },
  "244": { code: "NL", name: "Netherlands" },
  "245": { code: "NL", name: "Netherlands" },
  "246": { code: "NL", name: "Netherlands" },
  "247": { code: "IT", name: "Italy" },
  "249": { code: "MT", name: "Malta" },
  "250": { code: "IE", name: "Ireland" },
  "255": { code: "PT", name: "Portugal" },
  "256": { code: "PT", name: "Portugal" },
  "257": { code: "NO", name: "Norway" },
  "258": { code: "NO", name: "Norway" },
  "259": { code: "NO", name: "Norway" },
  "261": { code: "PL", name: "Poland" },
  "263": { code: "PT", name: "Portugal" },
  "265": { code: "SE", name: "Sweden" },
  "266": { code: "SE", name: "Sweden" },
  "269": { code: "CZ", name: "Czech Republic" },
  "271": { code: "TR", name: "Turkey" },
  "272": { code: "UA", name: "Ukraine" },
  "273": { code: "RU", name: "Russia" },
  "274": { code: "UA", name: "Ukraine" },
  "275": { code: "LV", name: "Latvia" },
  "276": { code: "EE", name: "Estonia" },
  "277": { code: "LT", name: "Lithuania" },
  "278": { code: "SI", name: "Slovenia" },
  "279": { code: "HR", name: "Croatia" },
  "209": { code: "CY", name: "Cyprus" },
  "210": { code: "CY", name: "Cyprus" },
  "212": { code: "CY", name: "Cyprus" },
  "303": { code: "US", name: "United States" },
  "338": { code: "US", name: "United States" },
  "366": { code: "US", name: "United States" },
  "367": { code: "US", name: "United States" },
  "368": { code: "US", name: "United States" },
  "369": { code: "US", name: "United States" },
  "370": { code: "PA", name: "Panama" },
  "371": { code: "PA", name: "Panama" },
  "372": { code: "PA", name: "Panama" },
  "373": { code: "PA", name: "Panama" },
  "403": { code: "SA", name: "Saudi Arabia" },
  "408": { code: "BH", name: "Bahrain" },
  "412": { code: "CN", name: "China" },
  "413": { code: "CN", name: "China" },
  "416": { code: "TW", name: "Taiwan" },
  "419": { code: "IN", name: "India" },
  "422": { code: "IR", name: "Iran" },
  "425": { code: "IQ", name: "Iraq" },
  "428": { code: "IL", name: "Israel" },
  "431": { code: "JP", name: "Japan" },
  "438": { code: "JO", name: "Jordan" },
  "440": { code: "KR", name: "South Korea" },
  "441": { code: "KR", name: "South Korea" },
  "447": { code: "KW", name: "Kuwait" },
  "450": { code: "LB", name: "Lebanon" },
  "461": { code: "OM", name: "Oman" },
  "463": { code: "PK", name: "Pakistan" },
  "466": { code: "QA", name: "Qatar" },
  "468": { code: "SY", name: "Syria" },
  "470": { code: "AE", name: "UAE" },
  "471": { code: "AE", name: "UAE" },
  "473": { code: "YE", name: "Yemen" },
  "477": { code: "HK", name: "Hong Kong" },
  "503": { code: "AU", name: "Australia" },
  "512": { code: "NZ", name: "New Zealand" },
  "538": { code: "MH", name: "Marshall Islands" },
  "548": { code: "PH", name: "Philippines" },
  "563": { code: "SG", name: "Singapore" },
  "564": { code: "SG", name: "Singapore" },
  "601": { code: "ZA", name: "South Africa" },
  "605": { code: "DZ", name: "Algeria" },
  "612": { code: "DJ", name: "Djibouti" },
  "622": { code: "EG", name: "Egypt" },
  "636": { code: "LR", name: "Liberia" },
  "642": { code: "LY", name: "Libya" },
  "665": { code: "SO", name: "Somalia" },
  "667": { code: "SD", name: "Sudan" },
  "672": { code: "TN", name: "Tunisia" },
  "677": { code: "TZ", name: "Tanzania" },
  "710": { code: "BR", name: "Brazil" },
};

export function getCountryFromMMSI(mmsi: string): { code: string; name: string } | null {
  const mid = mmsi.substring(0, 3);
  return MID_COUNTRIES[mid] || null;
}

export function countryFlagFromCode(code: string): string {
  return code
    .toUpperCase()
    .split("")
    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
    .join("");
}

const NAV_STATUSES: Record<number, string> = {
  0: "Under way using engine",
  1: "At anchor",
  2: "Not under command",
  3: "Restricted manoeuvrability",
  4: "Constrained by draught",
  5: "Moored",
  6: "Aground",
  7: "Engaged in fishing",
  8: "Under way sailing",
  9: "Reserved for HSC",
  10: "Reserved for WIG",
  11: "Power-driven vessel towing astern",
  12: "Power-driven vessel pushing ahead",
  14: "AIS-SART",
  15: "Not defined",
};

export function getNavStatusName(code: number): string {
  return NAV_STATUSES[code] || "Unknown";
}
