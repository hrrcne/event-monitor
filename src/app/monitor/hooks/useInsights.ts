"use client";

import { useEffect, useState } from "react";
import { sampleBreakingInsight, sampleInsight } from "../lib/sample-data";
import type { MonitorInsight } from "../lib/types";

export function useInsights() {
  const [insight, setInsight] = useState<MonitorInsight | null>(null);
  const [breakingInsight, setBreakingInsight] = useState<MonitorInsight | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isNewInsight, setIsNewInsight] = useState(false);
  const [isNewBreaking, setIsNewBreaking] = useState(false);

  useEffect(() => {
    setInsight(sampleInsight);
    setBreakingInsight(sampleBreakingInsight);
    setIsNewInsight(false);
    setIsNewBreaking(false);
    setIsLoading(false);
  }, []);

  return { insight, breakingInsight, isLoading, isNewInsight, isNewBreaking };
}
