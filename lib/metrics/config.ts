import type { PR, Incident, Engineer, DailyMetrics } from "../types";
import { TODAY, DAY_MS } from "../mock-data/constants";

export type MetricId =
  | "pr-review-time"
  | "fix-ratio"
  | "on-call-incidents"
  | "review-coverage";

export type View = "personal" | "team";
export type GoodDirection = "up" | "down";
export type DeltaDirection = "up" | "down" | "flat";

export const METRIC_ORDER: readonly MetricId[] = [
  "pr-review-time",
  "fix-ratio",
  "on-call-incidents",
  "review-coverage",
] as const;

export const RANGE_DAYS: Record<string, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "180d": 180,
};

export const DEFAULT_RANGE = "30d";
export const DEFAULT_VIEW: View = "team";
export const DEFAULT_METRIC: MetricId = "pr-review-time";

const YUNUS_ID = "yunus-h";

export interface DataSources {
  prs: PR[];
  incidents: Incident[];
  engineers: Engineer[];
  dailyMetrics: DailyMetrics[];
}

export interface MetricContext extends DataSources {
  rangeStart: Date;
  rangeEnd: Date;
  view: View;
}

export interface MetricDef {
  id: MetricId;
  label: string;
  unit: string;
  formatter: (n: number) => string;
  // Optional separate formatter for chart Y-axis ticks. Falls back to
  // formatter. Useful when display value (e.g. "12.5h") differs from
  // axis label (e.g. "12.5") or to drop trailing .0 on whole-number ticks.
  yAxisFormatter?: (n: number) => string;
  goodDirection: GoodDirection;
  compute: (ctx: MetricContext) => number | null;
  computeDaily: (ctx: MetricContext) => { date: string; value: number }[];
}

// Drops trailing .0 from whole numbers, preserves decimals on fractional.
// Example: 12 → "12", 12.5 → "12.5", 0 → "0".
function compactNum(n: number): string {
  return n === Math.floor(n) ? String(n) : n.toFixed(1);
}

export interface Delta {
  value: number;
  direction: DeltaDirection;
}

export function parseRange(raw: string | null): string {
  return raw && raw in RANGE_DAYS ? raw : DEFAULT_RANGE;
}

export function parseRangeDays(raw: string | null): number {
  return RANGE_DAYS[parseRange(raw)]!;
}

export function parseView(raw: string | null): View {
  return raw === "personal" ? "personal" : DEFAULT_VIEW;
}

export function parseMetric(raw: string | null): MetricId {
  return (METRIC_ORDER as readonly string[]).includes(raw ?? "")
    ? (raw as MetricId)
    : DEFAULT_METRIC;
}

export function buildContext(
  sources: DataSources,
  rangeDays: number,
  view: View,
  period: "current" | "previous",
): MetricContext {
  const endMs =
    period === "current" ? TODAY.getTime() : TODAY.getTime() - rangeDays * DAY_MS;
  const startMs = endMs - rangeDays * DAY_MS;
  return {
    ...sources,
    rangeStart: new Date(startMs),
    rangeEnd: new Date(endMs),
    view,
  };
}

export function computeDelta(current: number | null, previous: number | null): Delta {
  if (current === null || previous === null) {
    return { value: 0, direction: "flat" };
  }
  if (previous === 0) {
    return current > 0
      ? { value: 100, direction: "up" }
      : { value: 0, direction: "flat" };
  }
  const pct = ((current - previous) / previous) * 100;
  const direction: DeltaDirection =
    pct > 0.5 ? "up" : pct < -0.5 ? "down" : "flat";
  return { value: pct, direction };
}

export function buildSparkline(
  metric: MetricDef,
  sources: DataSources,
  view: View,
  points = 14,
): number[] {
  const endMs = TODAY.getTime();
  const startMs = endMs - points * DAY_MS;
  const ctx: MetricContext = {
    ...sources,
    rangeStart: new Date(startMs),
    rangeEnd: new Date(endMs),
    view,
  };
  return metric.computeDaily(ctx).map((d) => d.value);
}

function dateKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function dailyBuckets(start: Date, end: Date): string[] {
  const days: string[] = [];
  for (let ms = start.getTime(); ms < end.getTime(); ms += DAY_MS) {
    days.push(dateKey(ms));
  }
  return days;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1]! + sorted[mid]!) / 2
    : sorted[mid]!;
}

function filteredPRs(ctx: MetricContext): PR[] {
  return ctx.view === "personal"
    ? ctx.prs.filter((p) => p.authorId === YUNUS_ID)
    : ctx.prs;
}

function filteredIncidents(ctx: MetricContext): Incident[] {
  return ctx.view === "personal"
    ? ctx.incidents.filter((i) => i.onCallEngineerId === YUNUS_ID)
    : ctx.incidents;
}

function inRange(tsMs: number, start: Date, end: Date): boolean {
  return tsMs >= start.getTime() && tsMs < end.getTime();
}

export const METRICS: Record<MetricId, MetricDef> = {
  "pr-review-time": {
    id: "pr-review-time",
    label: "PR REVIEW TIME",
    unit: "h",
    formatter: (n) => n.toFixed(1),
    yAxisFormatter: compactNum,
    goodDirection: "down",
    compute: (ctx) => {
      const durations = filteredPRs(ctx)
        .filter(
          (p) =>
            p.mergedAt !== null &&
            p.reviewDurationHours !== null &&
            inRange(Date.parse(p.mergedAt), ctx.rangeStart, ctx.rangeEnd),
        )
        .map((p) => p.reviewDurationHours!)
        .filter((n) => n > 0);
      return median(durations);
    },
    computeDaily: (ctx) => {
      const buckets = dailyBuckets(ctx.rangeStart, ctx.rangeEnd);
      const byDay = new Map<string, number[]>();
      buckets.forEach((d) => byDay.set(d, []));
      for (const pr of filteredPRs(ctx)) {
        if (pr.mergedAt === null || pr.reviewDurationHours === null) continue;
        const day = dateKey(Date.parse(pr.mergedAt));
        byDay.get(day)?.push(pr.reviewDurationHours);
      }
      return buckets.map((date) => ({
        date,
        value: median(byDay.get(date) ?? []) ?? 0,
      }));
    },
  },

  // FIX RATIO — share of PRs titled "fix: ...". Proxy for bug escape rate.
  // Real metric requires production incident tracking which mock data
  // doesn't model.
  "fix-ratio": {
    id: "fix-ratio",
    label: "FIX RATIO",
    unit: "%",
    formatter: (n) => n.toFixed(1),
    yAxisFormatter: (n) => Math.round(n).toString(),
    goodDirection: "down",
    compute: (ctx) => {
      const prs = filteredPRs(ctx).filter((p) =>
        inRange(Date.parse(p.openedAt), ctx.rangeStart, ctx.rangeEnd),
      );
      if (prs.length === 0) return null;
      const fixes = prs.filter((p) => p.title.startsWith("fix:")).length;
      return (fixes / prs.length) * 100;
    },
    computeDaily: (ctx) => {
      const buckets = dailyBuckets(ctx.rangeStart, ctx.rangeEnd);
      const counts = new Map<string, { total: number; fixes: number }>();
      buckets.forEach((d) => counts.set(d, { total: 0, fixes: 0 }));
      for (const pr of filteredPRs(ctx)) {
        const day = dateKey(Date.parse(pr.openedAt));
        const bucket = counts.get(day);
        if (!bucket) continue;
        bucket.total += 1;
        if (pr.title.startsWith("fix:")) bucket.fixes += 1;
      }
      return buckets.map((date) => {
        const { total, fixes } = counts.get(date)!;
        return { date, value: total > 0 ? (fixes / total) * 100 : 0 };
      });
    },
  },

  "on-call-incidents": {
    id: "on-call-incidents",
    label: "ON-CALL INCIDENTS",
    unit: "",
    formatter: (n) => String(Math.round(n)),
    goodDirection: "down",
    compute: (ctx) => {
      return filteredIncidents(ctx).filter((i) =>
        inRange(Date.parse(i.startedAt), ctx.rangeStart, ctx.rangeEnd),
      ).length;
    },
    computeDaily: (ctx) => {
      const buckets = dailyBuckets(ctx.rangeStart, ctx.rangeEnd);
      const counts = new Map<string, number>();
      buckets.forEach((d) => counts.set(d, 0));
      for (const inc of filteredIncidents(ctx)) {
        const day = dateKey(Date.parse(inc.startedAt));
        if (counts.has(day)) counts.set(day, counts.get(day)! + 1);
      }
      return buckets.map((date) => ({ date, value: counts.get(date)! }));
    },
  },

  // REVIEW COVERAGE — average reviewers per PR. Proxy for code review
  // depth. Real depth requires comment/thread count which mock data
  // doesn't model.
  "review-coverage": {
    id: "review-coverage",
    label: "REVIEW COVERAGE",
    unit: "/PR",
    formatter: (n) => n.toFixed(1),
    yAxisFormatter: compactNum,
    goodDirection: "up",
    compute: (ctx) => {
      const prs = filteredPRs(ctx).filter((p) =>
        inRange(Date.parse(p.openedAt), ctx.rangeStart, ctx.rangeEnd),
      );
      if (prs.length === 0) return null;
      const total = prs.reduce((sum, p) => sum + p.reviewerIds.length, 0);
      return total / prs.length;
    },
    computeDaily: (ctx) => {
      const buckets = dailyBuckets(ctx.rangeStart, ctx.rangeEnd);
      const sums = new Map<string, { total: number; count: number }>();
      buckets.forEach((d) => sums.set(d, { total: 0, count: 0 }));
      for (const pr of filteredPRs(ctx)) {
        const day = dateKey(Date.parse(pr.openedAt));
        const bucket = sums.get(day);
        if (!bucket) continue;
        bucket.total += pr.reviewerIds.length;
        bucket.count += 1;
      }
      return buckets.map((date) => {
        const { total, count } = sums.get(date)!;
        return { date, value: count > 0 ? total / count : 0 };
      });
    },
  },
};
