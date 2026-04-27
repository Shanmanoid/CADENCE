import type { Incident, ServiceName } from "../types";
import { TODAY, DAY_MS, SERVICES } from "../mock-data/constants";

export interface IncidentContext {
  incidents: Incident[];
  rangeStart: Date;
  rangeEnd: Date;
}

export function buildIncidentContext(
  rangeDays: number,
  all: Incident[],
): IncidentContext {
  const endMs = TODAY.getTime();
  const startMs = endMs - rangeDays * DAY_MS;
  return {
    incidents: all,
    rangeStart: new Date(startMs),
    rangeEnd: new Date(endMs),
  };
}

export interface FrequencyPoint {
  date: string;
  p1: number;
  p2: number;
  p3: number;
  p4: number;
}

export interface ServiceCount {
  service: ServiceName;
  count: number;
}

export interface IncidentAnalytics {
  total: number;
  mttrHours: number | null;
  ackMinutes: number | null;
  highSeveritySharePct: number;
  frequencySeries: FrequencyPoint[];
  perService: ServiceCount[];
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

function dateKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function computeIncidentAnalytics(
  ctx: IncidentContext,
): IncidentAnalytics {
  const { incidents, rangeStart, rangeEnd } = ctx;

  const inWindow = incidents.filter((i) =>
    inRange(Date.parse(i.startedAt), rangeStart, rangeEnd),
  );
  const total = inWindow.length;

  const mttrValues = inWindow.map(
    (i) => (Date.parse(i.resolvedAt) - Date.parse(i.startedAt)) / 3_600_000,
  );
  const mttrHours = median(mttrValues);

  const ackValues = inWindow.map(
    (i) => (Date.parse(i.acknowledgedAt) - Date.parse(i.startedAt)) / 60_000,
  );
  const ackMinutes = median(ackValues);

  const highSev = inWindow.filter(
    (i) => i.severity === "p1" || i.severity === "p2",
  ).length;
  const highSeveritySharePct =
    total === 0 ? 0 : (highSev / total) * 100;

  const days: string[] = [];
  for (let ms = rangeStart.getTime(); ms < rangeEnd.getTime(); ms += DAY_MS) {
    days.push(dateKey(ms));
  }
  const buckets = new Map<string, FrequencyPoint>();
  for (const d of days) {
    buckets.set(d, { date: d.slice(5), p1: 0, p2: 0, p3: 0, p4: 0 });
  }
  for (const inc of inWindow) {
    const k = dateKey(Date.parse(inc.startedAt));
    const b = buckets.get(k);
    if (!b) continue;
    b[inc.severity] += 1;
  }
  const frequencySeries = days.map((d) => buckets.get(d)!);

  const serviceCounts = new Map<ServiceName, number>();
  for (const s of SERVICES) serviceCounts.set(s, 0);
  for (const inc of inWindow) {
    serviceCounts.set(inc.service, (serviceCounts.get(inc.service) ?? 0) + 1);
  }
  const perService: ServiceCount[] = [...serviceCounts.entries()]
    .map(([service, count]) => ({ service, count }))
    .sort((a, b) => b.count - a.count);

  return {
    total,
    mttrHours,
    ackMinutes,
    highSeveritySharePct,
    frequencySeries,
    perService,
  };
}
