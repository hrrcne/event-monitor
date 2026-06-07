"use client";

import LiveNewsPanel from "./LiveNewsPanel";
import LiveWebcamPanel from "./LiveWebcamPanel";
import MarketsPanel from "./MarketsPanel";
import SourceSetupPanel from "./SourceSetupPanel";

export default function DashboardPanels() {
  return (
    <div className="hidden lg:flex lg:h-[320px] xl:h-[370px] 2xl:h-[420px] border-t border-slate-200 bg-white flex-shrink-0 shadow-[0_-8px_30px_rgba(15,23,42,0.04)]">
      <div className="flex-1 border-r border-slate-200">
        <LiveNewsPanel />
      </div>
      <div className="flex-1 border-r border-slate-200">
        <LiveWebcamPanel />
      </div>
      <div className="flex-1 border-r border-slate-200">
        <SourceSetupPanel />
      </div>
      <div className="flex-1">
        <MarketsPanel />
      </div>
    </div>
  );
}
