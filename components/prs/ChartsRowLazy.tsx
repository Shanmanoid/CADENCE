"use client";

import dynamic from "next/dynamic";

function ChartsRowFallback() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {[
        { id: 0, label: "Velocity" },
        { id: 1, label: "Size distribution" },
      ].map((c) => (
        <section key={c.id}>
          <h3 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
            {c.label}
          </h3>
          <div className="mt-3 h-[280px] border border-rule bg-bg-raised flex items-center justify-center">
            <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
              Loading chart
            </span>
          </div>
        </section>
      ))}
    </div>
  );
}

// Single dynamic boundary for both charts. Recharts chunk shared with
// Overview's MainChartLazy — browser caches across pages.
export const ChartsRowLazy = dynamic(
  () => import("./ChartsRow").then((m) => ({ default: m.ChartsRow })),
  { ssr: false, loading: ChartsRowFallback },
);
