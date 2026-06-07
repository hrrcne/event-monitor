"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import type { MonitorEvent, EventCategory } from "../lib/types";
import { sampleEvents } from "../lib/sample-data";

export type TimeRange = "24h" | "7d";

const TIME_RANGE_MS: Record<TimeRange, number> = {
  "24h": 86_400_000,
  "7d": 604_800_000,
};

interface UseMonitorEventsReturn {
  events: MonitorEvent[];
  geocodedEvents: MonitorEvent[];
  isLoading: boolean;
  error: string | null;
  totalCount: number;
  lastUpdated: Date | null;
  category: EventCategory | "all";
  setCategory: (c: EventCategory | "all") => void;
  turkishMode: boolean;
  setTurkishMode: (v: boolean) => void;
  newEventIds: Set<string>;
  timeRange: TimeRange;
  setTimeRange: (r: TimeRange) => void;
}

function sortByEventTime(a: MonitorEvent, b: MonitorEvent) {
  const ta = new Date(a.occurred_at || a.created_at).getTime();
  const tb = new Date(b.occurred_at || b.created_at).getTime();
  return tb - ta;
}

export function useMonitorEvents(): UseMonitorEventsReturn {
  const [events, setEvents] = useState<MonitorEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [category, setCategory] = useState<EventCategory | "all">("all");
  const [turkishMode, setTurkishMode] = useState(true);
  const [newEventIds, setNewEventIds] = useState<Set<string>>(new Set());
  const [timeRange, setTimeRangeState] = useState<TimeRange>("24h");

  const setTimeRange = useCallback((r: TimeRange) => {
    setTimeRangeState(r);
    setIsLoading(true);
  }, []);

  useEffect(() => {
    setIsLoading(true);
    const since = Date.now() - TIME_RANGE_MS[timeRange];
    const filtered = sampleEvents
      .filter((event) => category === "all" || event.category === category)
      .filter((event) => new Date(event.occurred_at || event.created_at).getTime() >= since)
      .sort(sortByEventTime);
    setEvents(filtered);
    setNewEventIds(new Set());
    setLastUpdated(new Date());
    setError(null);
    setIsLoading(false);
  }, [category, timeRange]);

  const geocodedEvents = useMemo(
    () => events.filter((e) => e.is_geocoded && e.latitude !== null && e.longitude !== null),
    [events]
  );

  return {
    events,
    geocodedEvents,
    isLoading,
    error,
    totalCount: events.length,
    lastUpdated,
    category,
    setCategory,
    turkishMode,
    setTurkishMode,
    newEventIds,
    timeRange,
    setTimeRange,
  };
}
