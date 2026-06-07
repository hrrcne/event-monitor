import type { EventCategory } from "./types";

export type OfficialXSourceStatus = "ready" | "paused";

export interface OfficialXAccount {
  id: string;
  handle: string;
  label: string;
  category: EventCategory;
  enabled: boolean;
  priority: number;
  status: OfficialXSourceStatus;
}

export interface OfficialXPlan {
  activeHandles: string[];
  endpoints: string[];
  pollingHint: string;
  isReady: boolean;
}

export const DEFAULT_X_ACCOUNTS: OfficialXAccount[] = [
  {
    id: "sample-crisis-desk",
    handle: "crisis_desk",
    label: "Crisis Desk",
    category: "breaking",
    enabled: true,
    priority: 1,
    status: "ready",
  },
  {
    id: "sample-market-desk",
    handle: "market_desk",
    label: "Market Desk",
    category: "economy",
    enabled: true,
    priority: 2,
    status: "ready",
  },
  {
    id: "sample-weather-desk",
    handle: "weather_desk",
    label: "Weather Desk",
    category: "disaster",
    enabled: false,
    priority: 3,
    status: "paused",
  },
];

export function normalizeXHandle(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\/(www\.)?x\.com\//i, "")
    .replace(/^@/, "")
    .split(/[/?#]/)[0]
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 15)
    .toLowerCase();
}

export function createOfficialXPlan(accounts: OfficialXAccount[]): OfficialXPlan {
  const activeHandles = accounts
    .filter((account) => account.enabled)
    .map((account) => normalizeXHandle(account.handle))
    .filter(Boolean);

  const endpoints = activeHandles.length
    ? [
        `GET /2/users/by?usernames=${activeHandles.join(",")}&user.fields=verified,verified_type,location,public_metrics`,
        "GET /2/users/:id/tweets?tweet.fields=created_at,geo,public_metrics,context_annotations&expansions=geo.place_id",
      ]
    : [];

  return {
    activeHandles,
    endpoints,
    pollingHint: activeHandles.length ? "30s sample cadence" : "Add an account to stage polling",
    isReady: activeHandles.length > 0,
  };
}
