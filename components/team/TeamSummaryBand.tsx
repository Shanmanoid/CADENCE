"use client";

import { useSearchParams } from "next/navigation";
import {
  prs,
  incidents,
  onCallShifts,
  dailyMetrics,
} from "../../lib/mock-data";
import { parseRangeDays } from "../../lib/metrics/config";
import { buildTeamContext, computeTeamStats } from "../../lib/team/compute";
import { StatCard } from "../ui/StatCard";

export function TeamSummaryBand() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));

  const ctx = buildTeamContext(rangeDays, {
    prs,
    incidents,
    onCallShifts,
    dailyMetrics,
  });
  const stats = computeTeamStats(ctx);

  const rangeLabel = `last ${rangeDays}d`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label={`PRs shipped · ${rangeLabel}`}
        value={String(stats.prsShipped)}
      />
      <StatCard
        label={`Avg PR review · ${rangeLabel}`}
        value={
          stats.avgReviewTimeHours === null
            ? "—"
            : stats.avgReviewTimeHours.toFixed(1)
        }
        unit={stats.avgReviewTimeHours === null ? "" : "h"}
      />
      <StatCard
        label={`Incidents · ${rangeLabel}`}
        value={String(stats.incidentsCount)}
      />
      <StatCard
        label="On-call coverage"
        value={String(stats.onCallCoveragePct)}
        unit="%"
      />
    </div>
  );
}
