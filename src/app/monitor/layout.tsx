import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Event Monitor - Live Global News Map",
  description: "Global event monitoring UI with local sample data, map layers, and summary panels.",
};

export default function MonitorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#f4f7fb] text-slate-900"
      style={{ fontFamily: "var(--font-inter), var(--font-mono), system-ui, sans-serif" }}
    >
      {children}
    </div>
  );
}
