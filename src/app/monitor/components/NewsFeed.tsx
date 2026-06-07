"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { MonitorEvent } from "../lib/types";
import NewsCard from "./NewsCard";
import { UI } from "../lib/translations";

const INITIAL_BATCH = 30;
const LOAD_MORE = 20;

interface NewsFeedProps {
  events: MonitorEvent[];
  selectedEventId: string | null;
  onEventClick: (event: MonitorEvent) => void;
  isLoading: boolean;
  newEventIds?: Set<string>;
  lastUpdated?: Date | null;
}

export default function NewsFeed({ events, selectedEventId, onEventClick, isLoading, newEventIds, lastUpdated }: NewsFeedProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [scrolledDown, setScrolledDown] = useState(false);
  const [unseenCount, setUnseenCount] = useState(0);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const prevCountRef = useRef(0);

  // Reset visible count when events change substantially (e.g., category/timeRange change)
  useEffect(() => {
    setVisibleCount(INITIAL_BATCH);
  }, [events.length === 0]);

  // Progressive loading via IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + LOAD_MORE, events.length));
        }
      },
      { rootMargin: "400px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [events.length]);

  // Track scroll position
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const isDown = el.scrollTop > 150;
      setScrolledDown(isDown);
      if (el.scrollTop < 30) setUnseenCount(0);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Auto-scroll to top when new events arrive and user is near top
  useEffect(() => {
    if (!newEventIds || newEventIds.size === 0) return;

    if (!scrolledDown && scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setUnseenCount(newEventIds.size);
    }
  }, [newEventIds, scrolledDown]);

  // Track event count changes
  useEffect(() => {
    if (events.length > prevCountRef.current && prevCountRef.current > 0) {
      const diff = events.length - prevCountRef.current;
      if (scrolledDown) {
        setUnseenCount((prev) => prev + diff);
      }
    }
    prevCountRef.current = events.length;
  }, [events.length, scrolledDown]);

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    setUnseenCount(0);
  }, []);

  const visibleEvents = events.slice(0, visibleCount);
  const hasMore = visibleCount < events.length;

  return (
    <div className="flex flex-col h-full relative">
      {/* New item badge */}
      {unseenCount > 0 && scrolledDown && (
        <button
          onClick={scrollToTop}
          className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-blue-600 text-white text-[11px] font-bold font-[var(--font-mono)] shadow-[0_10px_24px_rgba(37,99,235,0.22)] hover:bg-blue-700 transition-all"
          style={{ animation: "bounce 1s ease-in-out 3" }}
        >
          {UI.newEvents(unseenCount)}
        </button>
      )}

      {/* Last update indicator */}
      {lastUpdated && (
        <div className="px-3 py-1.5 border-b border-slate-200 flex items-center gap-2 bg-slate-50/70">
          <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
          <span className="text-[10px] text-slate-400 font-[var(--font-mono)] tabular-nums">
            {UI.lastUpdate}: {lastUpdated.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin scroll-smooth">
        {isLoading && events.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 gap-4">
            <div className="w-6 h-6 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
            <span className="text-[13px] text-slate-500 tracking-wide font-[var(--font-mono)]">{UI.scanningFeeds}</span>
          </div>
        ) : events.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-[14px] text-slate-400 tracking-wide font-[var(--font-mono)]">
            {UI.noEvents}
          </div>
        ) : (
          <>
            {visibleEvents.map((event) => (
              <NewsCard
                key={event.id}
                event={event}
                isSelected={event.id === selectedEventId}
                onClick={onEventClick}
                isNew={newEventIds?.has(event.id)}
              />
            ))}
            {/* Sentinel for infinite scroll */}
            {hasMore && (
              <div ref={sentinelRef} className="flex items-center justify-center py-4">
                <span className="text-[11px] text-slate-400 font-[var(--font-mono)]">
                  {visibleCount} / {events.length}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
