import type { DailyMetrics } from "../types";
import { engineers } from "./engineers";
import { prs } from "./prs";
import { incidents } from "./incidents";
import { onCallShifts } from "./on-call-shifts";
import { HISTORY_START, DAYS_HISTORY, DAY_MS } from "./constants";

function dateKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

type Bucket = {
  prsOpened: number;
  prsReviewed: number;
  incidentsHandled: number;
  hoursOnCall: number;
};

function emptyBucket(): Bucket {
  return { prsOpened: 0, prsReviewed: 0, incidentsHandled: 0, hoursOnCall: 0 };
}

function generateDailyMetrics(): DailyMetrics[] {
  const byEngineerDay = new Map<string, Bucket>();
  const key = (engineerId: string, day: string) => `${engineerId}|${day}`;

  for (const e of engineers) {
    for (let d = 0; d < DAYS_HISTORY; d++) {
      const ms = HISTORY_START.getTime() + d * DAY_MS;
      byEngineerDay.set(key(e.id, dateKey(ms)), emptyBucket());
    }
  }

  for (const pr of prs) {
    const openedDay = dateKey(Date.parse(pr.openedAt));
    const openedBucket = byEngineerDay.get(key(pr.authorId, openedDay));
    if (openedBucket) openedBucket.prsOpened += 1;

    // Reviews credited at merge time (best approximation for static mock).
    const reviewMs = pr.mergedAt
      ? Date.parse(pr.mergedAt)
      : pr.closedAt
        ? Date.parse(pr.closedAt)
        : null;
    if (reviewMs !== null) {
      const reviewDay = dateKey(reviewMs);
      for (const reviewerId of pr.reviewerIds) {
        const bucket = byEngineerDay.get(key(reviewerId, reviewDay));
        if (bucket) bucket.prsReviewed += 1;
      }
    }
  }

  for (const inc of incidents) {
    const day = dateKey(Date.parse(inc.startedAt));
    const bucket = byEngineerDay.get(key(inc.onCallEngineerId, day));
    if (bucket) bucket.incidentsHandled += 1;
  }

  for (const shift of onCallShifts) {
    const startMs = Date.parse(shift.startsAt);
    const endMs = Date.parse(shift.endsAt);
    for (let ms = startMs; ms < endMs; ms += DAY_MS) {
      const bucket = byEngineerDay.get(key(shift.engineerId, dateKey(ms)));
      if (bucket) bucket.hoursOnCall = 24;
    }
  }

  const result: DailyMetrics[] = [];
  for (const e of engineers) {
    for (let d = 0; d < DAYS_HISTORY; d++) {
      const ms = HISTORY_START.getTime() + d * DAY_MS;
      const day = dateKey(ms);
      const b = byEngineerDay.get(key(e.id, day))!;
      // Baseline floor of 20 + boosted per-event weights so a single
      // measurable event (PR opened, incident handled, on-call shift)
      // pushes the day above the baseline-only "light" bucket. Otherwise
      // sparse mock activity keeps 90%+ of cells uniformly light.
      const score = clamp(
        Math.max(
          20,
          b.prsOpened * 25 +
            b.prsReviewed * 12 +
            b.incidentsHandled * 30 +
            (b.hoursOnCall > 0 ? 20 : 0),
        ),
        0,
        100,
      );
      result.push({
        engineerId: e.id,
        date: day,
        prsOpened: b.prsOpened,
        prsReviewed: b.prsReviewed,
        incidentsHandled: b.incidentsHandled,
        hoursOnCall: b.hoursOnCall,
        workloadScore: score,
      });
    }
  }
  return result;
}

export const dailyMetrics: DailyMetrics[] = generateDailyMetrics();
