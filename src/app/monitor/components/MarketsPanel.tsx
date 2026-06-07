"use client";

import { useEffect, useState } from "react";
import { sampleMarkets, type SampleMarketItem as MarketItem } from "../lib/sample-data";

type Tab = "all" | "indices" | "forex" | "commodities" | "crypto";

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "forex", label: "Döviz" },
  { id: "indices", label: "Endeks" },
  { id: "commodities", label: "Emtia" },
  { id: "crypto", label: "Kripto" },
];

function fmt(price: number, name: string): string {
  if (price === 0) return "—";
  if (name.includes("/")) return price.toFixed(4);
  if (price > 10000) return price.toLocaleString("tr-TR", { maximumFractionDigits: 0 });
  if (price > 100) return price.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return price.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function timeAgo(ts: number): string {
  if (!ts) return "";
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function MarketsPanel() {
  const [tab, setTab] = useState<Tab>("all");
  const [items, setItems] = useState<MarketItem[]>([]);
  const [fetchedAt, setFetchedAt] = useState(0);
  const filtered = tab === "all" ? items : items.filter((i) => i.group === tab);

  useEffect(() => {
    setItems(sampleMarkets);
    setFetchedAt(Date.now());
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-200 bg-white">
        <span className="relative flex h-1.5 w-1.5 mr-1">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-35" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-600" />
        </span>
        <span className="text-[11px] font-[var(--font-mono)] tracking-[0.15em] text-slate-500 mr-2">MARKETS</span>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-1.5 py-0.5 text-[9px] font-[var(--font-mono)] font-bold tracking-wide rounded transition-all ${
              tab === t.id
                ? "text-blue-700 bg-blue-50"
                : "text-slate-400 hover:text-slate-600"
            }`}
          >
            {t.label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-[8px] font-[var(--font-mono)] text-slate-400 tabular-nums">sample</span>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full text-[11px] text-slate-400 font-[var(--font-mono)]">No data</div>
        ) : (
          <div className="grid grid-cols-2 gap-px bg-slate-200">
            {filtered.map((item) => {
              const up = item.change >= 0;
              const accent = item.price === 0 ? "#94a3b8" : up ? "#16a34a" : "#ef4444";
              return (
                <div key={item.name} className="bg-white px-3 py-2 hover:bg-blue-50/40 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-[var(--font-mono)] font-bold text-slate-600">{item.name}</span>
                    <span className="text-[8px] font-[var(--font-mono)] text-slate-400">{timeAgo(item.updatedAt)}</span>
                  </div>
                  <div className="flex items-end justify-between">
                    <span className="text-[15px] font-[var(--font-mono)] font-bold text-slate-900 tabular-nums leading-none">
                      {fmt(item.price, item.name)}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] font-[var(--font-mono)] tabular-nums" style={{ color: accent }}>
                        {item.price === 0 ? "" : `${up ? "▲" : "▼"} ${Math.abs(item.change).toFixed(2)}`}
                      </span>
                      {item.price !== 0 && (
                        <span
                          className="text-[9px] font-[var(--font-mono)] font-bold px-1 py-0.5 rounded tabular-nums"
                          style={{ color: accent, backgroundColor: up ? "rgba(22,163,74,0.10)" : "rgba(239,68,68,0.10)" }}
                        >
                          {up ? "+" : ""}{item.changePercent.toFixed(2)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {fetchedAt > 0 && (
        <div className="px-3 py-1 border-t border-slate-200 flex items-center justify-between bg-white">
          <span className="text-[8px] font-[var(--font-mono)] text-slate-400">Local sample</span>
          <span className="text-[8px] font-[var(--font-mono)] text-slate-400">
            {new Date(fetchedAt).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        </div>
      )}
    </div>
  );
}
