"use client";

import { useState, memo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MonitorEvent } from "../lib/types";
import { CATEGORY_COLORS } from "../lib/constants";
import type { EventCategory } from "../lib/types";
import { SEVERITY_TR, CATEGORY_TR, timeAgoTR, UI } from "../lib/translations";

interface NewsCardProps {
  event: MonitorEvent;
  isSelected: boolean;
  onClick: (event: MonitorEvent) => void;
  isNew?: boolean;
}

function getTier(event: MonitorEvent) {
  if (event.severity === "critical") return { label: "P1", cls: "text-red-700 border-red-200 bg-red-50" };
  if (event.severity === "high") return { label: "P2", cls: "text-orange-700 border-orange-200 bg-orange-50" };
  return { label: "P3", cls: "text-slate-500 border-slate-200 bg-slate-50" };
}

function countryFlag(code: string | null): string {
  if (!code || code.length !== 2) return "";
  const offset = 0x1f1e6 - 65;
  return Array.from(code.toUpperCase()).map((c) => String.fromCodePoint(c.charCodeAt(0) + offset)).join("");
}

function renderText(text: string): React.ReactNode[] {
  return [<span key={0}>{text}</span>];
}

function NewsCardInner({ event, isSelected, onClick, isNew }: NewsCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [mediaError, setMediaError] = useState(false);

  const catColor = CATEGORY_COLORS[event.category as EventCategory] || CATEGORY_COLORS.general;
  const catLabel = CATEGORY_TR[event.category as EventCategory] || event.category;
  const isUrgent = event.severity === "critical" || event.severity === "high";
  const isCritical = event.severity === "critical";
  const isVideo = event.media_type === "video" || event.media_type === "animated_gif";
  const hasMedia = (!!event.media_url || isVideo) && !mediaError;
  const videoThumbnail = isVideo
    ? (event.media_url && !/\.(mp4|m3u8|webm)(\?|$)/i.test(event.media_url) ? event.media_url : null)
    : null;
  const time = timeAgoTR(event.occurred_at || event.created_at);
  const tier = getTier(event);
  const flag = countryFlag(event.country_code);
  const sevLabel = SEVERITY_TR[event.severity] || event.severity;
  const hasGeo = !!(event.latitude && event.longitude);

  const handleClick = () => {
    if (expanded) {
      setExpanded(false);
    } else {
      setExpanded(true);
      onClick(event);
    }
  };

  const accent = isCritical ? "#ef4444" : event.severity === "high" ? "#f97316" : catColor;

  return (
    <div className={`px-3 py-1 ${isNew ? "animate-[fadeHighlight_2s_ease-out]" : ""}`}>
      <article
        className={`
          relative rounded-2xl overflow-hidden cursor-pointer transition-all duration-200
          ${isNew ? "ring-1 ring-blue-300" : ""}
          ${expanded
            ? "bg-white ring-1 ring-blue-200"
            : "bg-white ring-1 ring-slate-200 hover:bg-blue-50/40 hover:ring-blue-200 hover:-translate-y-[1px] hover:shadow-[0_12px_28px_rgba(15,23,42,0.10)]"
          }
        `}
        style={{
          contentVisibility: "auto",
          containIntrinsicSize: "auto 180px",
          ...(expanded ? { boxShadow: `0 0 0 1px ${accent}33, 0 16px 34px rgba(15,23,42,0.10)` } : {}),
        }}
        onClick={handleClick}
      >
        {/* ── Severity banner ── */}
        {isUrgent && (
          <div
            className="px-4 py-2 flex items-center gap-2"
            style={{
              background: `linear-gradient(90deg, ${isCritical ? "rgba(239,68,68,0.10)" : "rgba(249,115,22,0.10)"}, transparent)`,
              borderBottom: `1px solid ${isCritical ? "rgba(239,68,68,0.14)" : "rgba(249,115,22,0.14)"}`,
            }}
          >
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isCritical ? "bg-red-500 animate-pulse" : "bg-orange-500"}`} />
            <span className={`text-[12px] font-bold tracking-[0.08em] uppercase font-[var(--font-mono)] ${isCritical ? "text-red-700" : "text-orange-700"}`}>
              {sevLabel}
            </span>
            <span className={`ml-auto text-[12px] font-[var(--font-mono)] tabular-nums ${isCritical ? "text-red-400" : "text-orange-400"}`}>
              {time.relative}
            </span>
          </div>
        )}

        {/* ── Media (collapsed) ── */}
        {hasMedia && !expanded && (
          <div className="relative overflow-hidden">
            {isVideo ? (
              <div className="relative w-full h-32 sm:h-40">
                {videoThumbnail ? (
                  <>
                    <img src={videoThumbnail} alt="" className="w-full h-32 sm:h-40 object-cover opacity-80" loading="lazy" decoding="async" onError={() => setMediaError(true)} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
                  </>
                ) : (
                  <div className="w-full h-32 sm:h-40 bg-[#111] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.04)_0%,transparent_70%)]" />
                )}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white/[0.12] backdrop-blur-sm flex items-center justify-center ring-1 ring-white/20 shadow-[0_4px_12px_rgba(0,0,0,0.4)]">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="white" className="ml-0.5 opacity-80"><polygon points="6,3 20,12 6,21" /></svg>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <img src={event.media_url!} alt="" className="w-full h-36 sm:h-48 object-cover opacity-90" loading="lazy" decoding="async" onError={() => setMediaError(true)} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              </>
            )}
            <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider font-[var(--font-mono)] px-2 py-0.5 rounded-md" style={{ color: catColor, background: `${catColor}22` }}>
                {catLabel}
              </span>
              {!isUrgent && (
                <span className="text-[11px] text-white/50 font-[var(--font-mono)] tabular-nums ml-auto">{time.relative}</span>
              )}
            </div>
          </div>
        )}

        <div className="px-4 py-3">
          {/* ── Author row ── */}
          <div className="flex items-center gap-2.5 mb-2.5">
            {event.source_avatar ? (
              <img src={event.source_avatar} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-white/[0.10]" loading="lazy" decoding="async" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-white/[0.08] flex-shrink-0 flex items-center justify-center ring-1 ring-white/[0.10]">
                <span className="text-[13px] text-white/40 font-bold font-[var(--font-mono)]">{event.source_name[0]?.toUpperCase()}</span>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-semibold text-slate-900 font-[var(--font-mono)] truncate">{event.source_name}</span>
                <span className={`text-[9px] font-bold border rounded px-1.5 py-0.5 leading-none font-[var(--font-mono)] flex-shrink-0 ${tier.cls}`}>{tier.label}</span>
              </div>
              {!hasMedia && (
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="w-[6px] h-[6px] rounded-full flex-shrink-0" style={{ backgroundColor: catColor }} />
                  <span className="text-[11px] text-slate-500 uppercase tracking-wider font-[var(--font-mono)]">{catLabel}</span>
                  {!isUrgent && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="text-[11px] text-slate-400 font-[var(--font-mono)] tabular-nums">{time.relative}</span>
                    </>
                  )}
                  {flag && (
                    <>
                      <span className="text-slate-300">·</span>
                      <span className="text-[13px] leading-none">{flag}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── Event text ── */}
          <p className={`text-[14px] leading-[1.65] break-words transition-colors duration-150 ${
            expanded ? "text-slate-800" : "text-slate-600"
          } ${expanded ? "" : "line-clamp-3"}`}>
            {renderText(event.event_text_local || event.event_text)}
          </p>

          {/* ── Location tag ── */}
          {event.location_name && !expanded && (
            <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-2 py-1">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="opacity-40 flex-shrink-0">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
              </svg>
              <span className="truncate">{event.location_name}</span>
            </div>
          )}

          {/* ── Footer ── */}
          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100">
            {!hasGeo && (
              <span className="text-[10px] text-slate-300 font-[var(--font-mono)] italic">konum yok</span>
            )}
            {event.country_code && (
              <span className="text-[10px] text-slate-400 font-[var(--font-mono)] uppercase tracking-wider">{event.country_code}</span>
            )}
            <div className="ml-auto">
              {!expanded ? (
                <span className="text-[11px] font-[var(--font-mono)] font-medium text-slate-400 hover:text-blue-700 flex items-center gap-1 transition-colors">
                  {UI.more}
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
                </span>
              ) : (
                <span className="text-[11px] font-[var(--font-mono)] font-medium text-slate-400 flex items-center gap-1">
                  {UI.less}
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15" /></svg>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ── EXPANDED ── */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 space-y-3">
                {/* Media */}
                {hasMedia && (
                  <div className="block rounded-xl overflow-hidden group/media">
                    {isVideo ? (
                      <div className="relative w-full h-36 sm:h-48 rounded-xl border border-white/[0.06] overflow-hidden">
                        {videoThumbnail ? (
                          <>
                            <img src={videoThumbnail} alt="" className="w-full h-36 sm:h-48 object-cover opacity-80 transition-transform duration-300 group-hover/media:scale-[1.02]" loading="lazy" decoding="async" onError={() => setMediaError(true)} />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/5" />
                          </>
                        ) : (
                          <div className="w-full h-36 sm:h-48 bg-[#111] bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.04)_0%,transparent_70%)]" />
                        )}
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                          <div className="w-12 h-12 rounded-full bg-white/[0.12] backdrop-blur-sm flex items-center justify-center ring-1 ring-white/20 shadow-[0_4px_12px_rgba(0,0,0,0.4)] transition-colors group-hover/media:bg-white/[0.18]">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="white" className="ml-0.5 opacity-90"><polygon points="6,3 20,12 6,21" /></svg>
                          </div>
                          <span className="text-[11px] text-white/30 font-[var(--font-mono)]">Video — preview unavailable</span>
                        </div>
                      </div>
                    ) : (
                      <img src={event.media_url!} alt="" className="w-full max-h-[300px] object-cover rounded-xl transition-transform duration-300 group-hover/media:scale-[1.02]" loading="lazy" decoding="async" onError={() => setMediaError(true)} />
                    )}
                  </div>
                )}

                {/* Detail chips */}
                <div className="flex flex-wrap gap-2">
                  {event.location_name && (
                    <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200 flex items-center gap-2">
                      {flag && <span className="text-[13px]">{flag}</span>}
                      <span className="text-[12px] text-slate-600 font-[var(--font-mono)]">{event.location_name}</span>
                    </div>
                  )}
                  <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: isCritical ? "#ef4444" : event.severity === "high" ? "#f97316" : "rgba(100,116,139,0.45)" }} />
                    <span className="text-[12px] text-slate-600 font-[var(--font-mono)]">{sevLabel}</span>
                  </div>
                  {event.is_geocoded && event.latitude && (
                    <div className="bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200">
                      <span className="text-[11px] text-slate-500 font-[var(--font-mono)] tabular-nums">{event.latitude?.toFixed(2)}, {event.longitude?.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {/* Action footer */}
                <div className="flex items-center pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400 font-[var(--font-mono)]">{time.absolute}</span>
                  <span className="ml-auto inline-flex items-center gap-1.5 text-[12px] text-blue-700 font-semibold px-3 py-1.5 rounded-lg bg-blue-50 font-[var(--font-mono)]">
                    {UI.details}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </article>
    </div>
  );
}

const NewsCard = memo(NewsCardInner, (prev, next) => {
  return (
    prev.event.id === next.event.id &&
    prev.event.event_text_local === next.event.event_text_local &&
    prev.isSelected === next.isSelected &&
    prev.isNew === next.isNew
  );
});

export default NewsCard;
