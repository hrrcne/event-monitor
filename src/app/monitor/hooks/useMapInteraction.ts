"use client";

import { useState, useCallback } from "react";
import type { MonitorEvent } from "../lib/types";

interface UseMapInteractionReturn {
  selectedEvent: MonitorEvent | null;
  setSelectedEvent: (e: MonitorEvent | null) => void;
  hoveredEventId: string | null;
  setHoveredEventId: (id: string | null) => void;
  flyToEvent: (event: MonitorEvent) => void;
  onFlyTo: ((lng: number, lat: number, zoom?: number) => void) | null;
  setOnFlyTo: (fn: ((lng: number, lat: number, zoom?: number) => void) | null) => void;
}

export function useMapInteraction(): UseMapInteractionReturn {
  const [selectedEvent, setSelectedEvent] = useState<MonitorEvent | null>(null);
  const [hoveredEventId, setHoveredEventId] = useState<string | null>(null);
  const [onFlyTo, setOnFlyTo] = useState<((lng: number, lat: number, zoom?: number) => void) | null>(null);

  const flyToEvent = useCallback(
    (event: MonitorEvent) => {
      setSelectedEvent(event);
      if (event.latitude && event.longitude && onFlyTo) {
        onFlyTo(event.longitude, event.latitude, 10);
      }
    },
    [onFlyTo]
  );

  return {
    selectedEvent,
    setSelectedEvent,
    hoveredEventId,
    setHoveredEventId,
    flyToEvent,
    onFlyTo,
    setOnFlyTo,
  };
}
