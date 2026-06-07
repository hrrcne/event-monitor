// ICAO hex prefix → country mapping
// Based on ICAO address allocation blocks
const HEX_COUNTRY_MAP: Array<[number, number, string, string]> = [
  // [start, end, country_code, country_name]
  [0xA00000, 0xAFFFFF, "US", "United States"],
  [0x3C0000, 0x3FFFFF, "DE", "Germany"],
  [0x400000, 0x43FFFF, "GB", "United Kingdom"],
  [0x440000, 0x447FFF, "AT", "Austria"],
  [0x448000, 0x44FFFF, "BE", "Belgium"],
  [0x450000, 0x457FFF, "BG", "Bulgaria"],
  [0x458000, 0x45FFFF, "DK", "Denmark"],
  [0x460000, 0x467FFF, "FI", "Finland"],
  [0x380000, 0x3BFFFF, "FR", "France"],
  [0x468000, 0x46FFFF, "GR", "Greece"],
  [0x470000, 0x477FFF, "HU", "Hungary"],
  [0x4A0000, 0x4A7FFF, "IE", "Ireland"],
  [0x300000, 0x33FFFF, "IT", "Italy"],
  [0x478000, 0x47FFFF, "HR", "Croatia"],
  [0x480000, 0x487FFF, "LU", "Luxembourg"],
  [0x490000, 0x497FFF, "NL", "Netherlands"],
  [0x498000, 0x49FFFF, "NO", "Norway"],
  [0x4A8000, 0x4AFFFF, "PL", "Poland"],
  [0x4B0000, 0x4B7FFF, "PT", "Portugal"],
  [0x4B8000, 0x4BFFFF, "CZ", "Czech Republic"],
  [0x4C0000, 0x4C7FFF, "RO", "Romania"],
  [0x500000, 0x5003FF, "SE", "Sweden"],
  [0x508000, 0x50FFFF, "CH", "Switzerland"],
  [0x4C8000, 0x4CFFFF, "SK", "Slovakia"],
  [0x4D0000, 0x4D03FF, "SI", "Slovenia"],
  [0x340000, 0x37FFFF, "ES", "Spain"],
  [0x710000, 0x717FFF, "TR", "Turkey"],
  [0x100000, 0x1FFFFF, "RU", "Russia"],
  [0x780000, 0x7BFFFF, "CN", "China"],
  [0x840000, 0x87FFFF, "JP", "Japan"],
  [0x680000, 0x6FFFFF, "AU", "Australia"],
  [0xC00000, 0xC3FFFF, "CA", "Canada"],
  [0xE00000, 0xE3FFFF, "BR", "Brazil"],
  [0x7C0000, 0x7FFFFF, "KR", "South Korea"],
  [0x700000, 0x700FFF, "AF", "Afghanistan"],
  [0x894000, 0x894FFF, "IL", "Israel"],
  [0x738000, 0x73FFFF, "IR", "Iran"],
  [0x718000, 0x71FFFF, "IQ", "Iraq"],
  [0x740000, 0x747FFF, "JO", "Jordan"],
  [0x748000, 0x74FFFF, "LB", "Lebanon"],
  [0x750000, 0x757FFF, "MY", "Malaysia"],
  [0x760000, 0x767FFF, "PK", "Pakistan"],
  [0x768000, 0x76FFFF, "SA", "Saudi Arabia"],
  [0x770000, 0x777FFF, "SY", "Syria"],
  [0x896000, 0x896FFF, "AE", "UAE"],
  [0x720000, 0x727FFF, "EG", "Egypt"],
  [0x200000, 0x27FFFF, "UA", "Ukraine"],
  [0x508200, 0x5082FF, "IN", "India"],
  [0x0A0000, 0x0A7FFF, "QA", "Qatar"],
  [0x895000, 0x895FFF, "KW", "Kuwait"],
  [0x898000, 0x898FFF, "BH", "Bahrain"],
  [0x899000, 0x899FFF, "OM", "Oman"],
  [0x89A000, 0x89AFFF, "YE", "Yemen"],
];

export function getCountryFromHex(hex: string): { code: string; name: string } | null {
  const num = parseInt(hex, 16);
  if (isNaN(num)) return null;
  for (const [start, end, code, name] of HEX_COUNTRY_MAP) {
    if (num >= start && num <= end) return { code, name };
  }
  return null;
}

export function countryFlag(code: string): string {
  if (code.length !== 2) return "";
  const offset = 0x1f1e6 - 65;
  return Array.from(code.toUpperCase())
    .map((c) => String.fromCodePoint(c.charCodeAt(0) + offset))
    .join("");
}

// Aircraft type → role category
type AircraftRole = "fighter" | "bomber" | "transport" | "tanker" | "surveillance" | "helicopter" | "trainer" | "patrol" | "uav" | "vip" | "awacs" | "other";

interface AircraftTypeInfo {
  name: string;
  fullName: string;
  role: AircraftRole;
  roleLabel: string;
  description: string;
}

const ROLE_COLORS: Record<AircraftRole, string> = {
  fighter: "#ef4444",
  bomber: "#dc2626",
  transport: "#3b82f6",
  tanker: "#8b5cf6",
  surveillance: "#f59e0b",
  helicopter: "#10b981",
  trainer: "#6b7280",
  patrol: "#06b6d4",
  uav: "#ec4899",
  vip: "#fbbf24",
  awacs: "#f97316",
  other: "#6b7280",
};

const ROLE_LABELS: Record<AircraftRole, string> = {
  fighter: "FIGHTER",
  bomber: "BOMBER",
  transport: "TRANSPORT",
  tanker: "TANKER",
  surveillance: "ISR",
  helicopter: "HELICOPTER",
  trainer: "TRAINER",
  patrol: "PATROL",
  uav: "UAV",
  vip: "VIP",
  awacs: "AWACS",
  other: "MILITARY",
};

const AIRCRAFT_TYPES: Record<string, AircraftTypeInfo> = {
  // === FIGHTERS ===
  F16: { name: "F-16", fullName: "F-16 Fighting Falcon", role: "fighter", roleLabel: "Multirole Fighter", description: "4th gen multirole combat aircraft. Used by 25+ nations." },
  F15: { name: "F-15", fullName: "F-15 Eagle", role: "fighter", roleLabel: "Air Superiority", description: "Twin-engine, all-weather tactical fighter. Undefeated in air combat." },
  F15E: { name: "F-15E", fullName: "F-15E Strike Eagle", role: "fighter", roleLabel: "Strike Fighter", description: "All-weather multirole strike fighter." },
  FA18: { name: "F/A-18", fullName: "F/A-18 Super Hornet", role: "fighter", roleLabel: "Strike Fighter", description: "Carrier-based multirole fighter." },
  F18S: { name: "F/A-18E/F", fullName: "F/A-18E/F Super Hornet", role: "fighter", roleLabel: "Strike Fighter", description: "Advanced carrier-based multirole fighter." },
  F22: { name: "F-22", fullName: "F-22 Raptor", role: "fighter", roleLabel: "Air Dominance", description: "5th gen stealth air superiority fighter. Most advanced fighter in service." },
  F35: { name: "F-35", fullName: "F-35 Lightning II", role: "fighter", roleLabel: "Stealth Multirole", description: "5th gen stealth multirole combat aircraft." },
  F35A: { name: "F-35A", fullName: "F-35A Lightning II", role: "fighter", roleLabel: "CTOL Stealth", description: "Conventional takeoff variant. Used by USAF and allies." },
  F35B: { name: "F-35B", fullName: "F-35B Lightning II", role: "fighter", roleLabel: "STOVL Stealth", description: "Short takeoff/vertical landing variant. USMC." },
  F35C: { name: "F-35C", fullName: "F-35C Lightning II", role: "fighter", roleLabel: "Carrier Stealth", description: "Carrier variant. US Navy." },
  EUFI: { name: "Eurofighter", fullName: "Eurofighter Typhoon", role: "fighter", roleLabel: "Multirole Fighter", description: "European twin-engine canard-delta wing fighter." },
  EF2K: { name: "Eurofighter", fullName: "Eurofighter Typhoon", role: "fighter", roleLabel: "Multirole Fighter", description: "European twin-engine canard-delta wing fighter." },
  RFAL: { name: "Rafale", fullName: "Dassault Rafale", role: "fighter", roleLabel: "Omnirole Fighter", description: "French twin-engine canard delta wing fighter." },
  GRIF: { name: "Gripen", fullName: "JAS 39 Gripen", role: "fighter", roleLabel: "Light Fighter", description: "Swedish light single-engine multirole fighter." },
  TOR: { name: "Tornado", fullName: "Panavia Tornado", role: "fighter", roleLabel: "Strike/IDS", description: "European twin-engine variable-sweep wing combat aircraft." },
  A10: { name: "A-10", fullName: "A-10 Thunderbolt II", role: "fighter", roleLabel: "Close Air Support", description: "Single-seat attack aircraft. The legendary 'Warthog'." },
  SU27: { name: "Su-27", fullName: "Sukhoi Su-27 Flanker", role: "fighter", roleLabel: "Air Superiority", description: "Russian twin-engine supermaneuverable fighter." },
  SU30: { name: "Su-30", fullName: "Sukhoi Su-30", role: "fighter", roleLabel: "Multirole Fighter", description: "Russian twin-engine supermaneuverable fighter." },
  SU35: { name: "Su-35", fullName: "Sukhoi Su-35 Flanker-E", role: "fighter", roleLabel: "Air Superiority", description: "Russian 4++ gen supermaneuverable fighter." },
  M29: { name: "MiG-29", fullName: "Mikoyan MiG-29 Fulcrum", role: "fighter", roleLabel: "Multirole Fighter", description: "Russian twin-engine jet fighter." },

  // === BOMBERS ===
  B52: { name: "B-52", fullName: "B-52 Stratofortress", role: "bomber", roleLabel: "Strategic Bomber", description: "Long-range subsonic jet-powered strategic bomber. In service since 1955." },
  B1: { name: "B-1B", fullName: "B-1B Lancer", role: "bomber", roleLabel: "Strategic Bomber", description: "Supersonic variable-sweep wing heavy bomber." },
  B2: { name: "B-2", fullName: "B-2 Spirit", role: "bomber", roleLabel: "Stealth Bomber", description: "Flying wing stealth strategic bomber. Most expensive aircraft ever built." },
  B21: { name: "B-21", fullName: "B-21 Raider", role: "bomber", roleLabel: "Stealth Bomber", description: "Next-gen strategic stealth bomber." },

  // === TRANSPORTS ===
  C17: { name: "C-17", fullName: "C-17 Globemaster III", role: "transport", roleLabel: "Strategic Airlifter", description: "Large military transport. Can carry 77 tons, land on short/rough runways." },
  C130: { name: "C-130", fullName: "C-130 Hercules", role: "transport", roleLabel: "Tactical Airlifter", description: "Four-engine turboprop military transport. Most widely used military transport." },
  C5: { name: "C-5", fullName: "C-5 Galaxy", role: "transport", roleLabel: "Strategic Airlifter", description: "Largest USAF transport. Can carry 2 M1 Abrams tanks." },
  C5M: { name: "C-5M", fullName: "C-5M Super Galaxy", role: "transport", roleLabel: "Strategic Airlifter", description: "Modernized C-5 with new engines and avionics." },
  C2: { name: "C-2", fullName: "C-2 Greyhound", role: "transport", roleLabel: "Carrier Onboard", description: "Carrier onboard delivery aircraft." },
  C40: { name: "C-40", fullName: "C-40 Clipper", role: "transport", roleLabel: "Transport", description: "Military variant of Boeing 737." },
  C12: { name: "C-12", fullName: "C-12 Huron", role: "transport", roleLabel: "Utility Transport", description: "Military version of Beechcraft King Air." },
  C27J: { name: "C-27J", fullName: "C-27J Spartan", role: "transport", roleLabel: "Tactical Transport", description: "Medium-size military transport aircraft." },
  C295: { name: "C-295", fullName: "Airbus C-295", role: "transport", roleLabel: "Tactical Transport", description: "Medium tactical transport/maritime patrol aircraft." },
  A400: { name: "A400M", fullName: "Airbus A400M Atlas", role: "transport", roleLabel: "Strategic/Tactical", description: "European four-engine turboprop military transport." },
  C160: { name: "C-160", fullName: "Transall C-160", role: "transport", roleLabel: "Tactical Transport", description: "Franco-German tactical transport aircraft." },
  CN35: { name: "CN-235", fullName: "CASA CN-235", role: "transport", roleLabel: "Light Transport", description: "Medium-range twin-engine transport." },
  B736: { name: "737", fullName: "Boeing 737 (Military)", role: "vip", roleLabel: "VIP/Government", description: "Military/government variant of Boeing 737." },
  A319: { name: "A319", fullName: "Airbus A319 (Military)", role: "vip", roleLabel: "VIP/Government", description: "Military/government variant of Airbus A319." },
  A320: { name: "A320", fullName: "Airbus A320 (Military)", role: "vip", roleLabel: "Government", description: "Government transport variant." },
  GLF5: { name: "G-V", fullName: "Gulfstream V", role: "vip", roleLabel: "VIP/ISR", description: "Business jet used for VIP transport and special missions." },
  C650: { name: "Citation", fullName: "Cessna Citation VII", role: "vip", roleLabel: "VIP/Utility", description: "Military utility/VIP transport jet." },
  LJ35: { name: "Learjet 35", fullName: "Learjet 35/36", role: "vip", roleLabel: "Utility", description: "Light utility jet used for transport and target towing." },

  // === TANKERS ===
  K35R: { name: "KC-135", fullName: "KC-135 Stratotanker", role: "tanker", roleLabel: "Aerial Refueling", description: "Primary USAF aerial refueling aircraft. Can transfer 200,000 lbs of fuel." },
  KC135: { name: "KC-135", fullName: "KC-135 Stratotanker", role: "tanker", roleLabel: "Aerial Refueling", description: "Primary USAF aerial refueling aircraft." },
  C135: { name: "KC/RC-135", fullName: "Boeing C-135 Series", role: "tanker", roleLabel: "Tanker/Recon", description: "Military variant of Boeing 707. Tanker or reconnaissance." },
  KC10: { name: "KC-10", fullName: "KC-10 Extender", role: "tanker", roleLabel: "Aerial Refueling", description: "Advanced tanker/cargo aircraft based on DC-10." },
  KC46: { name: "KC-46", fullName: "KC-46 Pegasus", role: "tanker", roleLabel: "Aerial Refueling", description: "Next-gen aerial refueling aircraft based on 767." },
  A330: { name: "A330 MRTT", fullName: "Airbus A330 MRTT", role: "tanker", roleLabel: "Multi-Role Tanker", description: "European multi-role tanker transport." },
  MRTT: { name: "A330 MRTT", fullName: "Airbus A330 MRTT", role: "tanker", roleLabel: "Multi-Role Tanker", description: "European multi-role tanker transport." },

  // === SURVEILLANCE / ISR ===
  RC135: { name: "RC-135", fullName: "RC-135 Rivet Joint", role: "surveillance", roleLabel: "SIGINT", description: "Signals intelligence (SIGINT) reconnaissance. Monitors electronic emissions." },
  E8: { name: "E-8", fullName: "E-8 JSTARS", role: "surveillance", roleLabel: "Ground Surveillance", description: "Joint Surveillance Target Attack Radar System." },
  U2: { name: "U-2", fullName: "U-2 Dragon Lady", role: "surveillance", roleLabel: "High-Altitude Recon", description: "High-altitude reconnaissance aircraft. Flies at 70,000+ ft." },
  EP3: { name: "EP-3", fullName: "EP-3 Aries", role: "surveillance", roleLabel: "SIGINT", description: "Signals intelligence reconnaissance aircraft." },
  MC12: { name: "MC-12", fullName: "MC-12W Liberty", role: "surveillance", roleLabel: "ISR", description: "Medium-altitude ISR aircraft." },
  BEECH: { name: "Beechcraft", fullName: "Beechcraft King Air (ISR)", role: "surveillance", roleLabel: "ISR", description: "Surveillance variant of King Air." },
  GLEX: { name: "Global Express", fullName: "Bombardier Global Express", role: "surveillance", roleLabel: "ISR/SIGINT", description: "Long-range ISR platform." },

  // === AWACS ===
  E3: { name: "E-3", fullName: "E-3 Sentry (AWACS)", role: "awacs", roleLabel: "Airborne Warning", description: "Airborne Warning and Control System. Flying radar station." },
  E3CF: { name: "E-3F", fullName: "E-3F Sentry", role: "awacs", roleLabel: "AWACS", description: "French AWACS variant." },
  E7: { name: "E-7", fullName: "E-7 Wedgetail", role: "awacs", roleLabel: "AEW&C", description: "Airborne early warning & control based on 737." },
  E2: { name: "E-2", fullName: "E-2 Hawkeye", role: "awacs", roleLabel: "Carrier AEW", description: "Carrier-based airborne early warning." },

  // === PATROL / MARITIME ===
  P8: { name: "P-8", fullName: "P-8 Poseidon", role: "patrol", roleLabel: "Maritime Patrol", description: "Maritime patrol/anti-submarine aircraft based on 737." },
  P8A: { name: "P-8A", fullName: "P-8A Poseidon", role: "patrol", roleLabel: "Maritime Patrol", description: "US Navy maritime patrol and anti-submarine warfare." },
  P3: { name: "P-3", fullName: "P-3 Orion", role: "patrol", roleLabel: "Maritime Patrol", description: "Four-engine turboprop anti-submarine and maritime patrol." },
  CP140: { name: "CP-140", fullName: "CP-140 Aurora", role: "patrol", roleLabel: "Maritime Patrol", description: "Canadian maritime patrol aircraft." },

  // === HELICOPTERS ===
  H60: { name: "H-60", fullName: "Sikorsky H-60 Black Hawk", role: "helicopter", roleLabel: "Utility Helicopter", description: "Medium-lift utility helicopter. Backbone of US Army aviation." },
  UH60: { name: "UH-60", fullName: "UH-60 Black Hawk", role: "helicopter", roleLabel: "Utility Helicopter", description: "Utility transport helicopter." },
  AH64: { name: "AH-64", fullName: "AH-64 Apache", role: "helicopter", roleLabel: "Attack Helicopter", description: "Twin-engine attack helicopter with Hellfire missiles." },
  CH47: { name: "CH-47", fullName: "CH-47 Chinook", role: "helicopter", roleLabel: "Heavy Lift", description: "Tandem rotor heavy-lift helicopter. Can carry 12 tons." },
  V22: { name: "V-22", fullName: "V-22 Osprey", role: "helicopter", roleLabel: "Tiltrotor", description: "Multi-mission tiltrotor aircraft. Helicopter+plane hybrid." },
  NH90: { name: "NH90", fullName: "NH Industries NH90", role: "helicopter", roleLabel: "Medium Helicopter", description: "European medium-sized military helicopter." },
  EC35: { name: "EC135", fullName: "Airbus EC135", role: "helicopter", roleLabel: "Light Helicopter", description: "Light utility helicopter." },

  // === UAVs ===
  RQ4: { name: "RQ-4", fullName: "RQ-4 Global Hawk", role: "uav", roleLabel: "HALE UAV", description: "High-altitude, long-endurance UAV. Flies 60,000+ ft for 30+ hours." },
  MQ9: { name: "MQ-9", fullName: "MQ-9 Reaper", role: "uav", roleLabel: "Hunter-Killer UAV", description: "Armed, remotely piloted aircraft. Primary USAF hunter-killer UAV." },
  MQ1: { name: "MQ-1", fullName: "MQ-1 Predator", role: "uav", roleLabel: "Armed UAV", description: "Medium-altitude armed reconnaissance UAV." },
  HRON: { name: "Heron", fullName: "IAI Heron", role: "uav", roleLabel: "MALE UAV", description: "Israeli medium-altitude long-endurance UAV." },

  // === TRAINERS ===
  T6: { name: "T-6", fullName: "T-6 Texan II", role: "trainer", roleLabel: "Primary Trainer", description: "Single-engine turboprop trainer aircraft." },
  T38: { name: "T-38", fullName: "T-38 Talon", role: "trainer", roleLabel: "Advanced Trainer", description: "Supersonic jet trainer." },
  PC12: { name: "PC-12", fullName: "Pilatus PC-12", role: "trainer", roleLabel: "Utility/Trainer", description: "Single-engine turboprop utility aircraft." },
  PC21: { name: "PC-21", fullName: "Pilatus PC-21", role: "trainer", roleLabel: "Advanced Trainer", description: "Turboprop trainer aircraft." },
  T45: { name: "T-45", fullName: "T-45 Goshawk", role: "trainer", roleLabel: "Carrier Trainer", description: "Carrier-capable trainer based on BAE Hawk." },
};

export function getAircraftTypeInfo(typeCode: string): AircraftTypeInfo | null {
  if (!typeCode) return null;
  const upper = typeCode.toUpperCase().replace(/[-\s]/g, "");
  return AIRCRAFT_TYPES[upper] || AIRCRAFT_TYPES[typeCode] || null;
}

export function getRoleColor(role: AircraftRole): string {
  return ROLE_COLORS[role] || ROLE_COLORS.other;
}

export function getRoleLabel(role: AircraftRole): string {
  return ROLE_LABELS[role] || ROLE_LABELS.other;
}

export type { AircraftRole, AircraftTypeInfo };
