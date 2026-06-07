"use client";

import { useState } from "react";
import { buildYouTubeLiveEmbedUrl, NEWS_CHANNELS } from "../lib/media-sources";

export default function LiveNewsPanel() {
  const [activeId, setActiveId] = useState(NEWS_CHANNELS[0].id);
  const active = NEWS_CHANNELS.find((c) => c.id === activeId) ?? NEWS_CHANNELS[0];
  const embedUrl = buildYouTubeLiveEmbedUrl(active.videoId);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-200 bg-white">
        <span className="text-[11px] font-[var(--font-mono)] tracking-[0.15em] text-slate-500 mr-2">SIGNALS</span>
        {NEWS_CHANNELS.map((ch) => (
          <button
            key={ch.id}
            onClick={() => setActiveId(ch.id)}
            className={`px-2 py-1 text-[10px] font-[var(--font-mono)] font-bold tracking-wide rounded transition-all ${
              activeId === ch.id
                ? "text-blue-700 bg-blue-50 border-b-2 border-blue-600"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            {ch.icon}
          </button>
        ))}
      </div>
      <div className="relative flex-1 min-h-0 bg-black overflow-hidden">
        <iframe
          key={active.videoId}
          src={embedUrl}
          title={`${active.name} live`}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
        <div className="monitor-video-overlay pointer-events-none absolute left-0 right-0 top-0 flex items-center justify-between bg-gradient-to-b from-white/90 to-white/10 px-4 py-3">
          <div className="min-w-0">
            <div className="text-[10px] font-[var(--font-mono)] text-blue-700 tracking-[0.2em]">LIVE NEWS</div>
            <div className="truncate text-[14px] font-bold text-slate-900">{active.name}</div>
          </div>
          <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-bold tracking-[0.14em] text-blue-700">
            LIVE
          </span>
        </div>
        <div className="absolute bottom-3 left-3 right-3 grid grid-cols-4 gap-2">
          {NEWS_CHANNELS.map((ch) => (
            <div
              key={ch.id}
              className={`h-1.5 rounded-full ${activeId === ch.id ? "bg-blue-600" : "bg-white/60"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
