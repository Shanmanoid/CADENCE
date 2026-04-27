"use client";

import { useSearchParams } from "next/navigation";
import { incidents } from "../../lib/mock-data";
import { parseRangeDays } from "../../lib/metrics/config";
import {
  buildIncidentContext,
  computeIncidentAnalytics,
} from "../../lib/incidents/compute";
import { StatCard } from "../ui/StatCard";

export function IncidentAnalyticsBand() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  const ctx = buildIncidentContext(rangeDays, incidents);
  const a = computeIncidentAnalytics(ctx);

  const rangeLabel = `last ${rangeDays}d`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard label={`Incidents · ${rangeLabel}`} value={String(a.total)} />
      <StatCard
        label={`Median MTTR · ${rangeLabel}`}
        value={a.mttrHours === null ? "—" : a.mttrHours.toFixed(1)}
        unit={a.mttrHours === null ? "" : "h"}
      />
      <StatCard
        label={`Median ack · ${rangeLabel}`}
        value={
          a.ackMinutes === null ? "—" : Math.round(a.ackMinutes).toString()
        }
        unit={a.ackMinutes === null ? "" : "m"}
      />
      <StatCard
        label={`P1+P2 share · ${rangeLabel}`}
        value={a.highSeveritySharePct.toFixed(0)}
        unit="%"
      />
    </div>
  );
}
