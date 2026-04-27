import { Suspense } from "react";
import type { Metadata } from "next";
import { OverviewBand } from "../../../components/overview/OverviewBand";
import { MainChartLazy } from "../../../components/overview/MainChartLazy";
import { PRQueue } from "../../../components/pr-queue/PRQueue";
import { ActivityTimeline } from "../../../components/activity/ActivityTimeline";
import { TeamHeatmap } from "../../../components/heatmap/TeamHeatmap";
import { OnCallBoard } from "../../../components/on-call/OnCallBoard";

export const metadata: Metadata = { title: "Overview" };

function OverviewBandFallback() {
  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Overview
      </h2>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-bg-raised border border-rule p-5 h-[180px]"
          >
            <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
              Loading
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function WidgetFallback({ label }: { label: string }) {
  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        {label}
      </h2>
      <div className="mt-4 h-[320px] border border-rule bg-bg-raised flex items-center justify-center">
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
          Loading
        </span>
      </div>
    </section>
  );
}

export default function DashboardPage() {
  return (
    <div className="p-6 lg:p-8 space-y-8">
      <Suspense fallback={<OverviewBandFallback />}>
        <OverviewBand />
      </Suspense>
      <MainChartLazy />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        <Suspense fallback={<WidgetFallback label="PR Queue" />}>
          <PRQueue />
        </Suspense>
        <Suspense fallback={<WidgetFallback label="Activity" />}>
          <ActivityTimeline />
        </Suspense>
      </div>
      <Suspense fallback={<WidgetFallback label="Team Health" />}>
        <TeamHeatmap />
      </Suspense>
      <Suspense fallback={<WidgetFallback label="On-call" />}>
        <OnCallBoard />
      </Suspense>
    </div>
  );
}
