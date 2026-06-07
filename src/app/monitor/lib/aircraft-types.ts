export interface Aircraft {
  hex: string;
  callsign: string;
  lat: number;
  lon: number;
  alt: number;
  speed: number;
  track: number;
  type: string;
  registration: string;
  country: string;
  category: "military" | "cargo";
  squawk: string;
  // Enriched fields from API
  typeName?: string;
  typeFullName?: string;
  role?: string;
  roleLabel?: string;
  description?: string;
  roleColor?: string;
  countryName?: string;
  countryFlag?: string;
}

export const AIRCRAFT_COLORS = {
  military: "#ff6b35",
  cargo: "#60a5fa",
} as const;
