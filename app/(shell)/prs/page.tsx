import { Suspense } from "react";
import type { Metadata } from "next";
import { prs } from "../../../lib/mock-data";
import { PRAnalyticsBand } from "../../../components/prs/PRAnalyticsBand";
import { ChartsRowLazy } from "../../../components/prs/ChartsRowLazy";
import { PRHistoryTable } from "../../../components/prs/PRHistoryTable";

export const metadata: Metadata = { title: "Pull Requests" };

function BandFallback() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="bg-bg-raised border border-rule p-5 h-[140px]">
          <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
            Loading
          </div>
        </div>
      ))}
    </div>
  );
}

function TableFallback() {
  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        History
      </h2>
      <div className="mt-4 h-[600px] border border-rule bg-bg-raised flex items-center justify-center">
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
          Loading PRs
        </span>
      </div>
    </section>
  );
}

export default function PRsPage() {
  const totalPRs = prs.length;
  const openCount = prs.filter((p) => p.state === "open").length;
  const mergedCount = prs.filter((p) => p.state === "merged").length;
  const closedCount = prs.filter((p) => p.state === "closed").length;

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <header>
        <h1 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
          Pull Requests
        </h1>
        <p className="mt-2 font-mono text-[13px] text-text-primary">
          {totalPRs} total · {openCount} open · {mergedCount} merged ·{" "}
          {closedCount} closed
        </p>
      </header>

      <Suspense fallback={<BandFallback />}>
        <PRAnalyticsBand />
      </Suspense>

      <ChartsRowLazy />

      <Suspense fallback={<TableFallback />}>
        <PRHistoryTable />
      </Suspense>
    </div>
  );
}
