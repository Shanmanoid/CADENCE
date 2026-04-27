import type { PR } from "../types";
import { TODAY, DAY_MS } from "../mock-data/constants";

export interface PRContext {
  prs: PR[];
  rangeStart: Date;
  rangeEnd: Date;
}

export function buildPRContext(rangeDays: number, allPrs: PR[]): PRContext {
  const endMs = TODAY.getTime();
  const startMs = endMs - rangeDays * DAY_MS;
  return {
    prs: allPrs,
    rangeStart: new Date(startMs),
    rangeEnd: new Date(endMs),
  };
}

export interface VelocityPoint {
  date: string;
  opened: number;
  merged: number;
}

export interface SizeBucket {
  bucket: string;
  count: number;
}

export interface PRAnalytics {
  prsOpened: number;
  prsMerged: number;
  avgPRSize: number | null;
  avgReviewTime: number | null;
  velocitySeries: VelocityPoint[];
  sizeDistribution: SizeBucket[];
}

const SIZE_BUCKETS: { label: string; max: number }[] = [
  { label: "<50", max: 50 },
  { label: "50-200", max: 200 },
  { label: "200-500", max: 500 },
  { label: "500-1500", max: 1500 },
  { label: "1500+", max: Number.POSITIVE_INFINITY },
];

function inRange(ms: number, start: Date, end: Date): boolean {
  return ms >= start.getTime() && ms < end.getTime();
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1]! + sorted[mid]!) / 2
    : sorted[mid]!;
}

function dateKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function computePRAnalytics(ctx: PRContext): PRAnalytics {
  const { prs, rangeStart, rangeEnd } = ctx;

  const opened = prs.filter((p) =>
    inRange(Date.parse(p.openedAt), rangeStart, rangeEnd),
  );
  const prsOpened = opened.length;

  const merged = prs.filter(
    (p) =>
      p.mergedAt !== null &&
      inRange(Date.parse(p.mergedAt), rangeStart, rangeEnd),
  );
  const prsMerged = merged.length;

  const sizes = opened.map((p) => p.additions + p.deletions);
  const avgPRSize = median(sizes);

  const durations = merged
    .map((p) => p.reviewDurationHours)
    .filter((n): n is number => n !== null && n > 0);
  const avgReviewTime = median(durations);

  const days: string[] = [];
  for (let ms = rangeStart.getTime(); ms < rangeEnd.getTime(); ms += DAY_MS) {
    days.push(dateKey(ms));
  }
  const openedByDay = new Map<string, number>();
  const mergedByDay = new Map<string, number>();
  for (const d of days) {
    openedByDay.set(d, 0);
    mergedByDay.set(d, 0);
  }
  for (const pr of opened) {
    const k = dateKey(Date.parse(pr.openedAt));
    openedByDay.set(k, (openedByDay.get(k) ?? 0) + 1);
  }
  for (const pr of merged) {
    const k = dateKey(Date.parse(pr.mergedAt!));
    mergedByDay.set(k, (mergedByDay.get(k) ?? 0) + 1);
  }
  const velocitySeries = days.map((d) => ({
    date: d.slice(5),
    opened: openedByDay.get(d) ?? 0,
    merged: mergedByDay.get(d) ?? 0,
  }));

  const counts = SIZE_BUCKETS.map(() => 0);
  for (const pr of opened) {
    const total = pr.additions + pr.deletions;
    for (let i = 0; i < SIZE_BUCKETS.length; i++) {
      if (total < SIZE_BUCKETS[i]!.max) {
        counts[i] = (counts[i] ?? 0) + 1;
        break;
      }
    }
  }
  const sizeDistribution = SIZE_BUCKETS.map((b, i) => ({
    bucket: b.label,
    count: counts[i] ?? 0,
  }));

  return {
    prsOpened,
    prsMerged,
    avgPRSize,
    avgReviewTime,
    velocitySeries,
    sizeDistribution,
  };
}
