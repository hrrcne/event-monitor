"use client";

import { useState, useEffect, useRef } from "react";
import type { MonitorInsight } from "../lib/types";

interface InsightsBarProps {
  insight: MonitorInsight | null;
  breakingInsight: MonitorInsight | null;
  isNewBreaking: boolean;
  // Fallback props
  threatLevel: string;
  threatColor: string;
  urgentTotal: number;
  totalEvents: number;
  lastUpdated: Date | null;
}

const TREND_ARROWS: Record<string, string> = {
  rising: "\u2197",
  falling: "\u2198",
  stable: "\u2192",
};

const LEVEL_COLORS: Record<string, string> = {
  CRITICAL: "#ef4444",
  HIGH: "#f97316",
  ELEVATED: "#eab308",
  NORMAL: "#2563eb",
};

const BULLET_CYCLE_MS = 6000;
const TYPEWRITER_CHAR_MS = 18;

function useTypewriter(text: string | null) {
  const [displayed, setDisplayed] = useState("");
  const [isDone, setIsDone] = useState(true);
  const cancelRef = useRef(false);

  useEffect(() => {
    if (!text) {
      setDisplayed("");
      setIsDone(true);
      return;
    }

    cancelRef.current = false;
    setIsDone(false);
    setDisplayed("");

    let i = 0;
    const intervalId = setInterval(() => {
      if (cancelRef.current) {
        clearInterval(intervalId);
        return;
      }
      i++;
      if (i <= text.length) {
        setDisplayed(text.slice(0, i));
      } else {
        setIsDone(true);
        clearInterval(intervalId);
      }
    }, TYPEWRITER_CHAR_MS);

    return () => {
      cancelRef.current = true;
      clearInterval(intervalId);
      setDisplayed(text);
      setIsDone(true);
    };
  }, [text]);

  return { displayed, isDone };
}

export default function InsightsBar({
  insight,
  breakingInsight,
  isNewBreaking,
  threatLevel,
  threatColor,
  urgentTotal,
  totalEvents,
  lastUpdated,
}: InsightsBarProps) {
  const [bulletIndex, setBulletIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const lastSeenId = useRef<string | null>(null);

  // Pick active insight: breaking > periodic
  const active = breakingInsight || insight;

  // Auto-show when new insight arrives
  useEffect(() => {
    if (active?.id && active.id !== lastSeenId.current) {
      lastSeenId.current = active.id;
      setDismissed(false);
    }
  }, [active?.id]);

  const hasAI = active && active.bullets.length > 0;
  const displayLevel = hasAI ? active.threat_level : threatLevel;
  const displayColor = hasAI ? LEVEL_COLORS[active.threat_level] || "#2563eb" : threatColor;
  const trendArrow = hasAI ? TREND_ARROWS[active.trend_direction] || "\u2192" : null;

  // Typewriter for summary
  const { displayed: typedSummary, isDone: summaryDone } = useTypewriter(
    dismissed ? null : active?.summary || null
  );

  // Auto-cycle bullets every 6s
  useEffect(() => {
    if (!hasAI || active.bullets.length <= 1) return;
    const id = setInterval(() => {
      setBulletIndex((prev) => (prev + 1) % active.bullets.length);
    }, BULLET_CYCLE_MS);
    return () => clearInterval(id);
  }, [hasAI, active]);

  // Reset index when insight changes
  useEffect(() => {
    setBulletIndex(0);
  }, [active?.id]);

  const insightTime = hasAI
    ? new Date(active.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    : null;

  const sources = active?.sources_cited || [];

  // Dismissed: show minimal collapsed bar
  if (dismissed) {
    return (
      <div className="absolute bottom-3 left-3 right-3 lg:bottom-5 lg:left-5 lg:right-5 pointer-events-none z-10">
        <div className="flex justify-end">
          <button
            onClick={() => setDismissed(false)}
            className="pointer-events-auto bg-white/90 backdrop-blur-xl rounded-full border border-slate-200 px-3 py-1.5 flex items-center gap-2 hover:bg-white transition-all shadow-[0_10px_28px_rgba(15,23,42,0.12)]"
          >
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{
                backgroundColor: displayColor,
                boxShadow: `0 0 8px ${displayColor}66`,
              }}
            />
            <span className="text-[11px] font-bold font-[var(--font-mono)] tracking-wider" style={{ color: displayColor }}>
              {displayLevel}
            </span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-400">
              <polyline points="18 15 12 9 6 15" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute bottom-3 left-3 right-3 lg:bottom-5 lg:left-5 lg:right-5 pointer-events-none z-10">
      <div
        className={`pointer-events-auto bg-white/95 backdrop-blur-2xl rounded-2xl border shadow-[0_18px_50px_rgba(15,23,42,0.14)] transition-all duration-500 ${
          isNewBreaking
            ? "border-red-500/50 shadow-[0_0_30px_rgba(239,68,68,0.3)]"
            : "border-slate-200"
        }`}
        style={
          isNewBreaking
            ? { animation: "insightFlash 0.5s ease-out" }
            : undefined
        }
      >
        {/* Dismiss button */}
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-2 right-2 z-10 w-6 h-6 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 transition-colors"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-slate-400 hover:text-slate-700">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="flex">
          {/* Left panel: badge + meta */}
          <div className="flex flex-col items-center justify-center gap-1.5 px-4 py-3 border-r border-slate-200 flex-shrink-0 min-w-[100px]">
            {/* Threat dot + level */}
            <div className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{
                  backgroundColor: displayColor,
                  boxShadow: `0 0 10px ${displayColor}66`,
                  animation: displayLevel === "CRITICAL" ? "pulse 2s infinite" : undefined,
                }}
              />
              <span
                className="text-[12px] font-bold tracking-[0.08em] font-[var(--font-mono)]"
                style={{ color: displayColor }}
              >
                {displayLevel}
              </span>
              {trendArrow && (
                <span className="text-[13px] text-slate-400">{trendArrow}</span>
              )}
            </div>

            {/* Key focus */}
            {hasAI && active.key_focus && (
              <span className="text-[10px] font-[var(--font-mono)] text-slate-500 bg-slate-100 px-2 py-0.5 rounded text-center truncate max-w-[90px]">
                {active.key_focus}
              </span>
            )}

            {/* Time */}
            <span className="text-[10px] font-[var(--font-mono)] text-slate-400 tabular-nums">
              {insightTime
                ? `${insightTime} GMT`
                : lastUpdated
                  ? lastUpdated.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
                  : ""}
            </span>
          </div>

          {/* Right panel: summary + sources + bullets */}
          <div className="flex-1 min-w-0 px-4 py-3 pr-8 flex flex-col gap-1.5">
            {/* Summary with typewriter */}
            {active?.summary && (
              <div className="min-h-[20px]">
                <span className="text-[15px] text-slate-700 font-[var(--font-mono)] leading-snug">
                  {typedSummary}
                  {!summaryDone && (
                    <span className="inline-block w-[2px] h-[14px] bg-slate-500 ml-0.5 animate-pulse align-middle" />
                  )}
                </span>
              </div>
            )}

            {/* Sources line */}
            {sources.length > 0 && summaryDone && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-[var(--font-mono)] text-slate-400">kaynak:</span>
                <span className="text-[10px] font-[var(--font-mono)] text-cyan-700/70">
                  {sources.join(" \u00b7 ")}
                </span>
              </div>
            )}

            {/* Separator */}
            {hasAI && (
              <div className="w-12 h-px bg-slate-200" />
            )}

            {/* Bullets */}
            {hasAI ? (
              <div className="flex items-center gap-2">
                <span className="text-slate-300 text-[12px] flex-shrink-0">&bull;</span>
                <span
                  className="text-[13px] text-slate-600 font-[var(--font-mono)] truncate transition-opacity duration-500"
                  key={bulletIndex}
                >
                  {active.bullets[bulletIndex]}
                </span>
                {active.bullets.length > 1 && (
                  <div className="flex gap-1 ml-2 flex-shrink-0">
                    {active.bullets.map((_: string, i: number) => (
                      <button
                        key={i}
                        onClick={() => setBulletIndex(i)}
                        className={`w-1 h-1 rounded-full transition-colors ${
                          i === bulletIndex ? "bg-slate-500" : "bg-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <span className="text-[13px] text-slate-500 font-[var(--font-mono)]">
                {urgentTotal} urgent of {totalEvents} events
              </span>
            )}
          </div>
        </div>
      </div>

      {/* CSS animations */}
      <style jsx>{`
        @keyframes insightFlash {
          0% { box-shadow: 0 0 0 rgba(239, 68, 68, 0); }
          50% { box-shadow: 0 0 40px rgba(239, 68, 68, 0.4); }
          100% { box-shadow: 0 0 30px rgba(239, 68, 68, 0.3); }
        }
      `}</style>
    </div>
  );
}
