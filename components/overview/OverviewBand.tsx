"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { OverviewCard } from "./OverviewCard";
import {
  METRICS,
  METRIC_ORDER,
  buildContext,
  buildSparkline,
  computeDelta,
  parseMetric,
  parseRangeDays,
  parseView,
  type MetricId,
} from "../../lib/metrics/config";
import {
  prs,
  incidents,
  engineers,
  dailyMetrics,
} from "../../lib/mock-data";

export function OverviewBand() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rangeDays = parseRangeDays(searchParams.get("range"));
  const view = parseView(searchParams.get("view"));
  const activeMetric = parseMetric(searchParams.get("metric"));

  const sources = { prs, incidents, engineers, dailyMetrics };
  const ctxCurrent = buildContext(sources, rangeDays, view, "current");
  const ctxPrevious = buildContext(sources, rangeDays, view, "previous");

  function selectMetric(id: MetricId): void {
    const params = new URLSearchParams(searchParams.toString());
    params.set("metric", id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Overview
      </h2>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {METRIC_ORDER.map((id) => {
          const metric = METRICS[id];
          const current = metric.compute(ctxCurrent);
          const previous = metric.compute(ctxPrevious);
          const delta = computeDelta(current, previous);
          const sparkline = buildSparkline(metric, sources, view, 14);
          const value = current === null ? "—" : metric.formatter(current);

          return (
            <OverviewCard
              key={id}
              label={metric.label}
              value={value}
              unit={metric.unit}
              delta={delta}
              sparkline={sparkline}
              isActive={activeMetric === id}
              onClick={() => selectMetric(id)}
              goodDirection={metric.goodDirection}
            />
          );
        })}
      </div>
    </section>
  );
}
