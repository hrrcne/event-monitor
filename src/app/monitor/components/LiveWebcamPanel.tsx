"use client";

import { useState } from "react";
import { buildYouTubeLiveEmbedUrl, WEBCAMS } from "../lib/media-sources";

export default function LiveWebcamPanel() {
  const [activeId, setActiveId] = useState(WEBCAMS[0].id);
  const active = WEBCAMS.find((w) => w.id === activeId) ?? WEBCAMS[0];
  const embedUrl = buildYouTubeLiveEmbedUrl(active.videoId);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-200 bg-white">
        <span className="text-[11px] font-[var(--font-mono)] tracking-[0.15em] text-slate-500 mr-2">REGIONS</span>
        {WEBCAMS.map((wc) => (
          <button
            key={wc.id}
            onClick={() => setActiveId(wc.id)}
            className={`px-2 py-1 text-[10px] font-[var(--font-mono)] font-bold tracking-wide rounded transition-all ${
              activeId === wc.id
                ? "text-blue-700 bg-blue-50 border-b-2 border-blue-600"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            {wc.label}
          </button>
        ))}
      </div>
      <div className="relative flex-1 min-h-0 bg-black overflow-hidden">
        <iframe
          key={active.videoId}
          src={embedUrl}
          title={`${active.location} live feed`}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
        <div className="monitor-video-overlay pointer-events-none absolute left-0 right-0 top-0 flex items-start justify-between bg-gradient-to-b from-white/90 to-white/10 px-4 py-3">
          <div className="min-w-0">
            <div className="text-[10px] font-[var(--font-mono)] text-blue-700 tracking-[0.2em]">LIVE FEED</div>
            <div className="truncate text-[14px] font-bold text-slate-900">{active.location}</div>
          </div>
          <span className="rounded-md border border-slate-200 bg-white/70 px-2 py-1 text-[10px] font-bold tracking-[0.14em] text-slate-700">
            {active.label}
          </span>
        </div>
        <div className="absolute bottom-3 left-3 right-3 grid grid-cols-2 gap-2">
          {WEBCAMS.map((wc) => (
            <button
              key={wc.id}
              onClick={() => setActiveId(wc.id)}
              className={`text-left px-3 py-2 rounded-lg border text-[10px] font-[var(--font-mono)] backdrop-blur-sm transition-all ${
                activeId === wc.id
                  ? "border-blue-300 bg-white/90 text-blue-700"
                  : "border-slate-200 bg-white/70 text-slate-600 hover:text-slate-900"
              }`}
            >
              {wc.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
