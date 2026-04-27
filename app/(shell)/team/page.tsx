import { Suspense } from "react";
import type { Metadata } from "next";
import { engineers } from "../../../lib/mock-data";
import { TeamSummaryBand } from "../../../components/team/TeamSummaryBand";
import { RosterTable } from "../../../components/team/RosterTable";

export const metadata: Metadata = { title: "Team" };

function SummaryFallback() {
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
        Roster
      </h2>
      <div className="mt-4 h-[480px] border border-rule bg-bg-raised flex items-center justify-center">
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
          Loading roster
        </span>
      </div>
    </section>
  );
}

export default function TeamPage() {
  const teamCount = new Set(engineers.map((e) => e.team)).size;

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <header>
        <h1 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
          Team
        </h1>
        <p className="mt-2 font-mono text-[13px] text-text-primary">
          {engineers.length} engineers · {teamCount} teams
        </p>
      </header>

      <Suspense fallback={<SummaryFallback />}>
        <TeamSummaryBand />
      </Suspense>

      <Suspense fallback={<TableFallback />}>
        <RosterTable />
      </Suspense>
    </div>
  );
}
