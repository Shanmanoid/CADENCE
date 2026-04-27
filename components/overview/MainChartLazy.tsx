"use client";

import dynamic from "next/dynamic";

function MainChartFallback() {
  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Main chart
      </h2>
      <div className="mt-4 h-[320px] border border-rule bg-bg-raised flex items-center justify-center">
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
          Loading chart
        </span>
      </div>
    </section>
  );
}

// ssr: false keeps Recharts (~50KB gz) out of the initial bundle.
// Chart renders only after hydration; MainChartFallback shows during load.
export const MainChartLazy = dynamic(
  () => import("./MainChart").then((m) => ({ default: m.MainChart })),
  { ssr: false, loading: MainChartFallback },
);
