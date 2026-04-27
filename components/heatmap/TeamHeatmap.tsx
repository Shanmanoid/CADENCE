"use client";

import { Fragment, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Engineer, DailyMetrics } from "../../lib/types";
import {
  engineers,
  dailyMetrics,
  engineersById,
} from "../../lib/mock-data";
import { TODAY, DAY_MS } from "../../lib/mock-data/constants";
import { parseRangeDays, parseView } from "../../lib/metrics/config";
import { EdgeShadow } from "../ui/EdgeShadow";
import { useDrawerStore } from "../../lib/drawer-store";

const YUNUS_ID = "yunus-h";

function cellSize(days: number): number {
  if (days <= 7) return 32;
  if (days <= 30) return 20;
  if (days <= 90) return 10;
  return 6;
}

// Tuned against boosted workloadScore (baseline 20 + boosted event weights):
// baseline-only (no events) lands in <= 30 light bucket; one event clears
// to medium (30-60); multiple events / heavy day pushes into critical (60+).
function bucketClass(score: number | null | undefined): string {
  if (score === null || score === undefined || score < 15) return "bg-bg-raised";
  if (score <= 30) return "bg-accent/20";
  if (score <= 60) return "bg-accent/50";
  return "bg-critical/60";
}

interface HoverState {
  x: number;
  y: number;
  engineer: Engineer;
  date: string;
  metrics: DailyMetrics | null;
}

export function TeamHeatmap() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  const view = parseView(searchParams.get("view"));

  const [hover, setHover] = useState<HoverState | null>(null);
  const openDrawer = useDrawerStore((s) => s.open);

  const rows = useMemo(
    () =>
      view === "personal"
        ? engineers.filter((e) => e.team === "platform")
        : engineers,
    [view],
  );

  const days = useMemo(() => {
    const arr: string[] = [];
    for (let i = rangeDays - 1; i >= 0; i--) {
      const ms = TODAY.getTime() - i * DAY_MS;
      arr.push(new Date(ms).toISOString().slice(0, 10));
    }
    return arr;
  }, [rangeDays]);

  const metricLookup = useMemo(() => {
    const map = new Map<string, Map<string, DailyMetrics>>();
    for (const m of dailyMetrics) {
      if (!map.has(m.engineerId)) map.set(m.engineerId, new Map());
      map.get(m.engineerId)!.set(m.date, m);
    }
    return map;
  }, []);

  const cellW = cellSize(rangeDays);
  const rowH = Math.max(cellW, 16);
  const labelColPx = 140;

  function handleOver(e: React.MouseEvent<HTMLDivElement>): void {
    const target = e.target as HTMLElement;
    const engId = target.dataset?.engId;
    const date = target.dataset?.date;
    if (!engId || !date) return;
    const engineer = engineersById[engId];
    if (!engineer) return;
    const metrics = metricLookup.get(engId)?.get(date) ?? null;
    setHover({ x: e.clientX, y: e.clientY, engineer, date, metrics });
  }

  function handleLeave(): void {
    setHover(null);
  }

  const dayHeaderLabel = (day: string): string => {
    if (rangeDays <= 7) return day.slice(5);
    if (cellW >= 6) return day.slice(8, 10);
    return "";
  };

  // Detect if a cell is the first of a new month (compared to previous day).
  // Used to render a heavier left border as month-boundary marker.
  const isMonthBoundary = (day: string, idx: number): boolean => {
    if (idx === 0) return false;
    const prev = days[idx - 1];
    if (!prev) return false;
    return day.slice(5, 7) !== prev.slice(5, 7);
  };

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Team Health ·{" "}
        <span className="text-text-primary">Last {rangeDays} days</span>
      </h2>

      <div className="mt-4 relative">
        <div className="overflow-x-auto">
          <div
            onMouseOver={handleOver}
            onMouseLeave={handleLeave}
            role="img"
            aria-label={`Team workload heatmap, ${rows.length} engineers across ${rangeDays} days. Hover cells for per-day breakdown.`}
            className="inline-grid bg-rule"
            style={{
              gridTemplateColumns: `${labelColPx}px repeat(${rangeDays}, ${cellW}px)`,
              gap: "1px",
            }}
          >
            <div className="bg-bg-base h-5" aria-hidden />
            {days.map((day, i) => {
              const monthBound = isMonthBoundary(day, i);
              return (
                <div
                  key={`head-${day}`}
                  className={`bg-bg-base flex items-center justify-center font-mono text-[9px] tabular-nums text-text-faint ${monthBound ? "border-l-2 border-rule-strong" : ""}`}
                  style={{ height: 20 }}
                >
                  {dayHeaderLabel(day)}
                </div>
              );
            })}

            {rows.map((eng) => (
              <Fragment key={eng.id}>
                <button
                  type="button"
                  onClick={() => openDrawer("engineer", eng.id)}
                  className={`bg-bg-base flex items-center gap-2 pl-2 pr-3 font-mono text-[11px] text-left transition-colors hover:bg-bg-raised focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong ${
                    eng.id === YUNUS_ID && view === "team"
                      ? "text-accent"
                      : "text-text-primary"
                  }`}
                  style={{ height: rowH }}
                >
                  <span className="inline-flex items-center justify-center bg-bg-elevated border border-rule font-mono text-[9px] tracking-[0.04em] px-1 h-4 shrink-0">
                    {eng.initials}
                  </span>
                  <span className="truncate">{eng.name.split(" ")[0]}</span>
                </button>
                {days.map((day, i) => {
                  const m = metricLookup.get(eng.id)?.get(day);
                  const monthBound = isMonthBoundary(day, i);
                  return (
                    <div
                      key={`c-${eng.id}-${day}`}
                      data-eng-id={eng.id}
                      data-date={day}
                      className={`${bucketClass(m?.workloadScore)} ${monthBound ? "border-l-2 border-rule-strong" : ""}`}
                      style={{ height: rowH, width: cellW }}
                    />
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
        <EdgeShadow />
      </div>

      {hover && <HeatmapTooltip hover={hover} />}
    </section>
  );
}

function HeatmapTooltip({ hover }: { hover: HoverState }) {
  const viewportW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const TOOLTIP_W = 240;
  const left =
    hover.x + 12 + TOOLTIP_W > viewportW
      ? Math.max(8, hover.x - TOOLTIP_W - 12)
      : hover.x + 12;
  const top = Math.max(8, hover.y - 70);
  const m = hover.metrics;

  return (
    <div
      role="tooltip"
      className="fixed pointer-events-none z-50 bg-bg-elevated border border-rule px-3 py-2 font-mono text-[11px] tabular-nums"
      style={{ left, top, minWidth: TOOLTIP_W - 40 }}
    >
      <div className="text-text-primary">{hover.engineer.name}</div>
      <div className="text-text-muted">{hover.date}</div>
      <div className="mt-2 text-text-primary">
        Score:{" "}
        <span className="text-accent">{m?.workloadScore ?? 0}</span>
        <span className="text-text-faint">/100</span>
      </div>
      {m && (
        <div className="text-text-muted mt-1">
          {m.prsOpened} PRs · {m.prsReviewed} reviews · {m.incidentsHandled} inc
          {" · "}
          {m.hoursOnCall}h on-call
        </div>
      )}
    </div>
  );
}
