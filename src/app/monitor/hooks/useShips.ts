"use client";

import { useEffect, useState } from "react";
import type { Ship } from "../lib/ship-types";
import { sampleShips } from "../lib/sample-data";

export function useShips(enabled = true) {
  const [ships, setShips] = useState<Ship[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setShips([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setShips(sampleShips);
    setIsLoading(false);
  }, [enabled]);

  return { ships, isLoading };
}
