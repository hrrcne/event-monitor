"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useMonitorEvents } from "./hooks/useMonitorEvents";
import { useMapInteraction } from "./hooks/useMapInteraction";
import NewsFeed from "./components/NewsFeed";
import LiveTicker from "./components/LiveTicker";
import StatsBar from "./components/StatsBar";
import PulsePanel from "./components/PulsePanel";
import InsightsBar from "./components/InsightsBar";
import DashboardPanels from "./components/DashboardPanels";
import { useInsights } from "./hooks/useInsights";
import { useAircraft } from "./hooks/useAircraft";
import { useShips } from "./hooks/useShips";
import { UI, THREAT_LEVEL_TR } from "./lib/translations";

const MonitorMap = dynamic(() => import("./components/MonitorMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#f7f9fb]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
        <span className="text-[13px] text-slate-500 tracking-[0.2em] uppercase font-[var(--font-mono)]">{UI.loadingMap}</span>
      </div>
    </div>
  ),
});

function Clock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{time}</span>;
}

export default function MonitorPage() {
  const {
    events,
    geocodedEvents,
    isLoading,
    lastUpdated,
    category,
    setCategory,
    turkishMode,
    setTurkishMode,
    newEventIds,
    timeRange,
    setTimeRange,
  } = useMonitorEvents();

  const {
    selectedEvent,
    flyToEvent,
    setOnFlyTo,
    onFlyTo,
  } = useMapInteraction();

  const { insight, breakingInsight, isNewBreaking } = useInsights();
  const [showAircraft, setShowAircraft] = useState(true);
  const { aircraft } = useAircraft(showAircraft);
  const [showShips, setShowShips] = useState(true);
  const { ships } = useShips(showShips);
  const [mobileTab, setMobileTab] = useState<"map" | "feed">("map");
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Category counts
  const counts: Record<string, number> = {};
  for (const e of events) {
    counts[e.category] = (counts[e.category] || 0) + 1;
  }

  // Severity breakdown
  const criticalCount = events.filter((e) => e.severity === "critical").length;
  const highCount = events.filter((e) => e.severity === "high").length;
  const urgentTotal = criticalCount + highCount;
  const threatPct = Math.min((urgentTotal / Math.max(events.length, 1)) * 100, 100);
  const threatLevelEN = threatPct > 40 ? "CRITICAL" : threatPct > 20 ? "HIGH" : threatPct > 10 ? "ELEVATED" : "NORMAL";
  const threatLevel = THREAT_LEVEL_TR[threatLevelEN] || threatLevelEN;
  const threatColor = threatPct > 40 ? "#ef4444" : threatPct > 20 ? "#f97316" : threatPct > 10 ? "#eab308" : "#2563eb";

  /* ── Sidebar content (shared desktop + mobile) ── */
  const sidebarContent = (mobile = false) => (
    <>
      {/* CTA Card for guests */}
      {!bannerDismissed && (
        <div className="mx-3 mt-3 mb-1.5 relative overflow-hidden rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white">
          <button onClick={() => setBannerDismissed(true)} className="absolute top-2 right-2 text-slate-300 hover:text-slate-600 transition-colors z-10 p-1">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
          <div className="px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-100 border border-blue-200 flex items-center justify-center flex-shrink-0">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round">
                <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
                <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
              </svg>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-bold text-slate-900 mb-0.5">Monitor</div>
              <div className="text-[10px] text-slate-500 leading-tight">Local global event intelligence</div>
            </div>
            <span className="text-[11px] font-bold text-white bg-blue-600 px-3 py-1.5 rounded-lg flex-shrink-0 shadow-[0_8px_18px_rgba(37,99,235,0.18)]">
              Live
            </span>
          </div>
        </div>
      )}

      {/* Sidebar header */}
      <div className={`flex items-center gap-2 ${mobile ? "px-3 py-2" : "px-4 py-3"} border-b border-slate-200`}>
        <span className={`relative flex ${mobile ? "h-1.5 w-1.5" : "h-2 w-2"}`}>
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-40" />
          <span className={`relative inline-flex rounded-full ${mobile ? "h-1.5 w-1.5" : "h-2 w-2"} bg-blue-600`} />
        </span>
        <span className={`${mobile ? "text-[10px]" : "text-[12px]"} font-bold text-slate-700 tracking-[0.15em] font-[var(--font-mono)]`}>{UI.liveFeed}</span>

        {/* Time range toggle */}
        <div className="flex items-center bg-slate-100 rounded-lg border border-slate-200 overflow-hidden">
          {(["24h", "7d"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className={`${mobile ? "px-2 py-0.5 text-[9px]" : "px-2.5 py-1 text-[10px]"} font-bold font-[var(--font-mono)] tracking-wider transition-all ${
                timeRange === r
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {r === "24h" ? "24S" : "7G"}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <span className={`${mobile ? "text-[12px]" : "text-[14px]"} font-[var(--font-mono)] font-bold text-blue-700`}>{events.length}</span>
          <span className={`${mobile ? "text-[9px]" : "text-[11px]"} font-[var(--font-mono)] text-slate-400`}>{UI.events}</span>
        </div>
      </div>

      {/* Feed */}
      <div className="flex-1 min-h-0">
        <NewsFeed
          events={events}
          selectedEventId={selectedEvent?.id || null}
          onEventClick={(ev) => {
            flyToEvent(ev);
            if (mobile) setMobileTab("map");
          }}
          isLoading={isLoading}
          newEventIds={newEventIds}
          lastUpdated={lastUpdated}
        />
      </div>
    </>
  );

  return (
    <div className="monitor-light flex flex-col h-full bg-[#f4f7fb] text-slate-900">
      {/* ═══════ TOP BAR ═══════ */}
      <div className="flex items-center border-b border-slate-200 bg-white/90 backdrop-blur-sm z-10 shadow-[0_1px_0_rgba(15,23,42,0.04)]">
        {/* Logo / Live */}
        <div className="flex items-center gap-2 lg:gap-3 px-3 lg:px-5 py-2 lg:py-3 border-r border-slate-200 flex-shrink-0">
          <span className="relative flex h-2 w-2 lg:h-2.5 lg:w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-45" />
            <span className="relative inline-flex rounded-full h-2 w-2 lg:h-2.5 lg:w-2.5 bg-blue-600" />
          </span>
          <a href="/" className="text-[12px] lg:text-[14px] font-bold text-slate-900 tracking-[0.2em] hover:text-blue-700 transition-colors">MONITOR</a>
          <span className="hidden sm:inline text-[10px] lg:text-[12px] font-[var(--font-mono)] text-slate-400 tracking-wider">MONITOR</span>
        </div>

        {/* Ticker - desktop only */}
        <div className="hidden lg:block flex-1 overflow-hidden">
          <LiveTicker events={events} turkishMode={turkishMode} />
        </div>

        {/* Mobile: event count */}
        <div className="flex-1 lg:hidden flex items-center justify-center px-2">
          <span className="text-[11px] font-[var(--font-mono)] font-bold text-blue-700 tabular-nums">{events.length}</span>
          <span className="text-[10px] font-[var(--font-mono)] text-slate-400 ml-1.5">{UI.events}</span>
          {urgentTotal > 0 && (
            <>
              <span className="text-slate-300 mx-1.5">·</span>
              <span className="text-[10px] font-[var(--font-mono)] font-semibold text-red-600">{urgentTotal} {UI.urgent}</span>
            </>
          )}
        </div>

        {/* Right info */}
        <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-5 px-1.5 sm:px-2 lg:px-5 py-2 lg:py-3 border-l border-slate-200 flex-shrink-0">
          {/* TR Toggle */}
          <button
            onClick={() => setTurkishMode(!turkishMode)}
            className={`flex items-center gap-1.5 lg:gap-2.5 px-2 lg:px-4 py-1.5 lg:py-2 rounded-lg lg:rounded-xl border lg:border-2 transition-all text-[12px] lg:text-[14px] font-bold font-[var(--font-mono)] tracking-wide ${
              turkishMode
                ? "bg-blue-50 border-blue-200 text-blue-700 shadow-[0_8px_18px_rgba(37,99,235,0.12)]"
                : "bg-white border-slate-200 text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            <span className="text-[13px] lg:text-[16px] leading-none font-extrabold">TR</span>
            <div className={`w-7 lg:w-9 h-4 lg:h-5 rounded-full relative transition-colors ${turkishMode ? "bg-blue-200" : "bg-slate-200"}`}>
              <div className={`absolute top-0.5 w-3 lg:w-4 h-3 lg:h-4 rounded-full transition-all ${
                turkishMode ? "left-3.5 lg:left-[18px] bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.35)]" : "left-0.5 bg-slate-400"
              }`} />
            </div>
          </button>

          {/* Aircraft toggle */}
          <button
            onClick={() => setShowAircraft(!showAircraft)}
            className={`hidden sm:flex items-center gap-1.5 px-2 lg:px-3 py-1.5 rounded-lg border transition-all text-[11px] lg:text-[12px] font-bold font-[var(--font-mono)] tracking-wide ${
              showAircraft
                ? "bg-[#ff6b35]/10 border-[#ff6b35]/30 text-[#ff6b35]"
                : "bg-white border-slate-200 text-slate-400 hover:text-slate-600"
            }`}
            title="Toggle aircraft"
          >
            <span className="text-[12px] lg:text-[14px] leading-none">&#9992;</span>
            {aircraft.length > 0 && showAircraft && (
              <span className="text-[10px] lg:text-[11px] tabular-nums font-[var(--font-mono)]">{aircraft.length}</span>
            )}
          </button>

          {/* Ship toggle */}
          <button
            onClick={() => setShowShips(!showShips)}
            className={`hidden sm:flex items-center gap-1.5 px-2 lg:px-3 py-1.5 rounded-lg border transition-all text-[11px] lg:text-[12px] font-bold font-[var(--font-mono)] tracking-wide ${
              showShips
                ? "bg-[#ef4444]/10 border-[#ef4444]/30 text-[#ef4444]"
                : "bg-white border-slate-200 text-slate-400 hover:text-slate-600"
            }`}
            title="Toggle ships"
          >
            <span className="text-[12px] lg:text-[14px] leading-none">&#9875;</span>
            {ships.length > 0 && showShips && (
              <span className="text-[10px] lg:text-[11px] tabular-nums font-[var(--font-mono)]">{ships.length}</span>
            )}
          </button>

          {/* Threat level */}
          <div className="w-px h-4 lg:h-5 bg-slate-200" />
          <div className="flex items-center gap-1.5 lg:gap-2.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: threatColor, boxShadow: `0 0 8px ${threatColor}66` }} />
            <span className="text-[10px] lg:text-[13px] font-bold tracking-[0.08em] font-[var(--font-mono)]" style={{ color: threatColor }}>
              {threatLevel}
            </span>
          </div>

          {/* Clock - desktop only */}
          <div className="hidden lg:block w-px h-5 bg-slate-200" />
          <span className="hidden lg:block text-[14px] font-[var(--font-mono)] text-slate-500 tabular-nums">
            <Clock />
          </span>
        </div>
      </div>

      {/* ═══════ MAIN ═══════ */}
      <div className="flex flex-1 min-h-0 relative">
        {/* ─── MAP (always rendered, never hidden) ─── */}
        <div className="absolute inset-0 lg:relative lg:flex-1">
          <MonitorMap
            events={geocodedEvents}
            aircraft={aircraft}
            ships={ships}
            selectedEventId={selectedEvent?.id || null}
            onEventClick={flyToEvent}
            onMapReady={(fn) => setOnFlyTo(() => fn)}
            turkishMode={turkishMode}
            showAircraft={showAircraft}
            showShips={showShips}
          />

          {/* ═══ MAP OVERLAYS ═══ */}
          <div className="absolute top-3 left-3 lg:top-5 lg:left-5 pointer-events-none z-10">
            <div className="hidden lg:block">
              <PulsePanel
                events={events}
                geocodedEvents={geocodedEvents}
                category={category}
                setCategory={setCategory}
                counts={counts}
                onRegionClick={(lat, lng) => onFlyTo?.(lng, lat, 6)}
                onEventClick={flyToEvent}
                aircraftCount={showAircraft ? aircraft.length : 0}
                shipCount={showShips ? ships.length : 0}
              />
            </div>
            {/* Mobile: mini pulse badge */}
            <div className="lg:hidden pointer-events-auto">
              <div className="bg-white/90 backdrop-blur-xl rounded-xl border border-slate-200 px-3 py-2 shadow-[0_10px_30px_rgba(15,23,42,0.12)] flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                <span className="text-[12px] font-[var(--font-mono)] text-blue-700 font-bold tabular-nums">{events.length}</span>
                <span className="text-[10px] font-[var(--font-mono)] text-slate-500">{UI.live}</span>
                <div className="w-px h-3 bg-slate-200" />
                <span className="text-[10px] font-[var(--font-mono)] text-slate-400">{geocodedEvents.length} {UI.mapped}</span>
              </div>
            </div>
          </div>

          {/* AI Insights Bar - desktop only */}
          <div className="hidden lg:block">
            <InsightsBar
              insight={insight}
              breakingInsight={breakingInsight}
              isNewBreaking={isNewBreaking}
              threatLevel={threatLevel}
              threatColor={threatColor}
              urgentTotal={urgentTotal}
              totalEvents={events.length}
              lastUpdated={lastUpdated}
            />
          </div>

          {/* Mobile: compact insight bar */}
          {(breakingInsight || (insight && insight.bullets.length > 0)) && (
            <div className="lg:hidden absolute bottom-3 left-3 right-3 pointer-events-none z-10">
              <div className={"bg-white/90 backdrop-blur-xl rounded-xl px-3 py-2.5 border shadow-[0_10px_30px_rgba(15,23,42,0.12)] " + (isNewBreaking ? "border-red-300" : "border-slate-200")}>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: threatColor }} />
                  <span className="text-[10px] font-bold font-[var(--font-mono)] flex-shrink-0" style={{ color: threatColor }}>{(breakingInsight || insight)?.threat_level || threatLevel}</span>
                  <span className="text-slate-300 flex-shrink-0">·</span>
                  <span className="text-[11px] text-slate-600 font-[var(--font-mono)] truncate">{(breakingInsight || insight)?.summary || insight?.bullets[0] || ""}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ─── DESKTOP SIDEBAR (always visible, everyone sees feed) ─── */}
        <div className="hidden lg:flex w-[32vw] lg:min-w-[360px] xl:min-w-[420px] max-w-[580px] border-l border-slate-200 bg-white flex-shrink-0 flex-col z-10 shadow-[-8px_0_30px_rgba(15,23,42,0.04)]">
          {sidebarContent(false)}
        </div>

        {/* ─── MOBILE FEED VIEW (overlay on top of map) ─── */}
        {mobileTab === "feed" && (
          <div className="absolute inset-0 flex flex-col lg:hidden bg-white z-20">
            {sidebarContent(true)}
          </div>
        )}
      </div>

      {/* ═══════ DASHBOARD PANELS ═══════ */}
      <DashboardPanels />

      {/* ═══════ BOTTOM BAR ═══════ */}
      {/* Desktop: StatsBar */}
      <div className="hidden lg:block">
        <StatsBar
          events={events}
          geocodedCount={geocodedEvents.length}
          selectedCategory={category}
          onCategoryChange={setCategory}
          lastUpdated={lastUpdated}
        />
      </div>

      {/* Mobile: Tab bar (safe area aware) */}
      <div className="flex lg:hidden border-t border-slate-200 bg-white relative z-30 shadow-[0_-8px_24px_rgba(15,23,42,0.06)]" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)", paddingLeft: "env(safe-area-inset-left, 0px)", paddingRight: "env(safe-area-inset-right, 0px)" }}>
        <button
          onClick={() => setMobileTab("map")}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 transition-colors ${
            mobileTab === "map" ? "text-blue-700" : "text-slate-400"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span className="text-[13px] font-bold font-[var(--font-mono)] tracking-wide">{UI.map}</span>
        </button>
        <div className="w-px my-3 bg-slate-200" />
        <button
          onClick={() => setMobileTab("feed")}
          className={`flex-1 flex items-center justify-center gap-2 py-3.5 transition-colors ${
            mobileTab === "feed" ? "text-blue-700" : "text-slate-400"
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 11a9 9 0 0 1 9 9" /><path d="M4 4a16 16 0 0 1 16 16" /><circle cx="5" cy="19" r="1" />
          </svg>
          <span className="text-[13px] font-bold font-[var(--font-mono)] tracking-wide">{UI.feed}</span>
          {events.length > 0 && (
            <span className={`text-[10px] font-[var(--font-mono)] font-bold px-1.5 py-0.5 rounded-full ${
              mobileTab === "feed" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-500"
            }`}>{events.length}</span>
          )}
        </button>
      </div>
    </div>
  );
}
