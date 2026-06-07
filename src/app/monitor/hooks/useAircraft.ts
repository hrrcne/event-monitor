"use client";

import { useEffect, useState } from "react";
import type { Aircraft } from "../lib/aircraft-types";
import { sampleAircraft } from "../lib/sample-data";

export function useAircraft(enabled = true) {
  const [aircraft, setAircraft] = useState<Aircraft[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setAircraft([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setAircraft(sampleAircraft);
    setIsLoading(false);
  }, [enabled]);

  return { aircraft, isLoading };
}
