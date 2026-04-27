import type {
  Engineer,
  PR,
  Incident,
  OnCallShift,
  DailyMetrics,
} from "../types";
import { TODAY, DAY_MS } from "../mock-data/constants";

export interface TeamContext {
  prs: PR[];
  incidents: Incident[];
  onCallShifts: OnCallShift[];
  dailyMetrics: DailyMetrics[];
  rangeStart: Date;
  rangeEnd: Date;
}

export function buildTeamContext(
  rangeDays: number,
  sources: Omit<TeamContext, "rangeStart" | "rangeEnd">,
): TeamContext {
  const endMs = TODAY.getTime();
  const startMs = endMs - rangeDays * DAY_MS;
  return {
    ...sources,
    rangeStart: new Date(startMs),
    rangeEnd: new Date(endMs),
  };
}

export interface EngineerStats {
  prsAuthored: number;
  prsReviewed: number;
  avgReviewTime: number | null;
  onCallHours: number;
  incidentsHandled: number;
  workloadSparkline: number[];
}

export interface TeamStats {
  prsShipped: number;
  avgReviewTimeHours: number | null;
  incidentsCount: number;
  onCallCoveragePct: number;
}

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

function overlapHours(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart)) / 3_600_000;
}

export function computeEngineerStats(
  engineer: Engineer,
  ctx: TeamContext,
): EngineerStats {
  const { prs, incidents, onCallShifts, dailyMetrics, rangeStart, rangeEnd } =
    ctx;

  const prsAuthored = prs.filter(
    (p) =>
      p.authorId === engineer.id &&
      inRange(Date.parse(p.openedAt), rangeStart, rangeEnd),
  ).length;

  const reviewedPRs = prs.filter((p) => {
    if (!p.reviewerIds.includes(engineer.id)) return false;
    const reviewMs = p.mergedAt
      ? Date.parse(p.mergedAt)
      : p.closedAt
        ? Date.parse(p.closedAt)
        : null;
    if (reviewMs === null) return false;
    return inRange(reviewMs, rangeStart, rangeEnd);
  });
  const prsReviewed = reviewedPRs.length;

  const reviewDurations = reviewedPRs
    .map((p) => p.reviewDurationHours)
    .filter((n): n is number => n !== null && n > 0);
  const avgReviewTime =
    reviewDurations.length === 0
      ? null
      : reviewDurations.reduce((a, b) => a + b, 0) / reviewDurations.length;

  const onCallHours = onCallShifts
    .filter((s) => s.engineerId === engineer.id)
    .reduce(
      (total, s) =>
        total +
        overlapHours(
          Date.parse(s.startsAt),
          Date.parse(s.endsAt),
          rangeStart.getTime(),
          rangeEnd.getTime(),
        ),
      0,
    );

  const incidentsHandled = incidents.filter(
    (i) =>
      i.onCallEngineerId === engineer.id &&
      inRange(Date.parse(i.startedAt), rangeStart, rangeEnd),
  ).length;

  const daily = dailyMetrics
    .filter((m) => m.engineerId === engineer.id)
    .sort((a, b) => a.date.localeCompare(b.date));
  const workloadSparkline = daily.slice(-7).map((m) => m.workloadScore);

  return {
    prsAuthored,
    prsReviewed,
    avgReviewTime,
    onCallHours,
    incidentsHandled,
    workloadSparkline,
  };
}

export function computeTeamStats(ctx: TeamContext): TeamStats {
  const { prs, incidents, onCallShifts, rangeStart, rangeEnd } = ctx;

  const prsShipped = prs.filter(
    (p) =>
      p.mergedAt !== null &&
      inRange(Date.parse(p.mergedAt), rangeStart, rangeEnd),
  ).length;

  const durations = prs
    .filter(
      (p) =>
        p.mergedAt !== null &&
        p.reviewDurationHours !== null &&
        inRange(Date.parse(p.mergedAt), rangeStart, rangeEnd),
    )
    .map((p) => p.reviewDurationHours!)
    .filter((n) => n > 0);
  const avgReviewTimeHours = median(durations);

  const incidentsCount = incidents.filter((i) =>
    inRange(Date.parse(i.startedAt), rangeStart, rangeEnd),
  ).length;

  const windowMs = rangeEnd.getTime() - rangeStart.getTime();
  const coveredHours = onCallShifts.reduce(
    (total, s) =>
      total +
      overlapHours(
        Date.parse(s.startsAt),
        Date.parse(s.endsAt),
        rangeStart.getTime(),
        rangeEnd.getTime(),
      ),
    0,
  );
  const onCallCoveragePct = Math.round(
    (coveredHours / (windowMs / 3_600_000)) * 100,
  );

  return { prsShipped, avgReviewTimeHours, incidentsCount, onCallCoveragePct };
}
