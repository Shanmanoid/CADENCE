"use client";

import { useSearchParams } from "next/navigation";
import { prs } from "../../lib/mock-data";
import { parseRangeDays } from "../../lib/metrics/config";
import { buildPRContext, computePRAnalytics } from "../../lib/prs/compute";
import { StatCard } from "../ui/StatCard";

export function PRAnalyticsBand() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  const ctx = buildPRContext(rangeDays, prs);
  const a = computePRAnalytics(ctx);

  const rangeLabel = `last ${rangeDays}d`;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label={`PRs opened · ${rangeLabel}`}
        value={String(a.prsOpened)}
      />
      <StatCard
        label={`PRs merged · ${rangeLabel}`}
        value={String(a.prsMerged)}
      />
      <StatCard
        label={`Avg PR size · ${rangeLabel}`}
        value={a.avgPRSize === null ? "—" : Math.round(a.avgPRSize).toString()}
        unit={a.avgPRSize === null ? "" : "lines"}
      />
      <StatCard
        label={`Avg review · ${rangeLabel}`}
        value={
          a.avgReviewTime === null ? "—" : a.avgReviewTime.toFixed(1)
        }
        unit={a.avgReviewTime === null ? "" : "h"}
      />
    </div>
  );
}
