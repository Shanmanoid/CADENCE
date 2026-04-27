import { Suspense } from "react";
import type { Metadata } from "next";
import type { IncidentSeverity } from "../../../lib/types";
import { incidents } from "../../../lib/mock-data";
import { IncidentAnalyticsBand } from "../../../components/incidents/IncidentAnalyticsBand";
import { ChartsRowLazy } from "../../../components/incidents/ChartsRowLazy";
import { IncidentLogTable } from "../../../components/incidents/IncidentLogTable";

export const metadata: Metadata = { title: "Incidents" };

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
        Log
      </h2>
      <div className="mt-4 h-[600px] border border-rule bg-bg-raised flex items-center justify-center">
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
          Loading incidents
        </span>
      </div>
    </section>
  );
}

export default function IncidentsPage() {
  const total = incidents.length;
  const sev: Record<IncidentSeverity, number> = { p1: 0, p2: 0, p3: 0, p4: 0 };
  for (const inc of incidents) sev[inc.severity]++;

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <header>
        <h1 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
          Incidents
        </h1>
        <p className="mt-2 font-mono text-[13px] text-text-primary">
          {total} total · {sev.p1} P1 · {sev.p2} P2 · {sev.p3} P3 · {sev.p4} P4
        </p>
      </header>

      <Suspense fallback={<BandFallback />}>
        <IncidentAnalyticsBand />
      </Suspense>

      <ChartsRowLazy />

      <Suspense fallback={<TableFallback />}>
        <IncidentLogTable />
      </Suspense>
    </div>
  );
}
