import { Suspense } from "react";
import type { Metadata } from "next";
import { onCallShifts } from "../../../lib/mock-data";
import { MonthNavigator } from "../../../components/on-call/MonthNavigator";
import { CalendarView } from "../../../components/on-call/CalendarView";

export const metadata: Metadata = { title: "On-call" };

function MonthNavFallback() {
  return (
    <div className="h-8 w-48 bg-bg-raised border border-rule" aria-hidden />
  );
}

function CalendarFallback() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 h-[500px] border border-rule bg-bg-raised flex items-center justify-center">
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
          Loading calendar
        </span>
      </div>
      <div className="lg:col-span-1 h-[300px] border border-rule bg-bg-raised flex items-center justify-center">
        <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-faint">
          Loading details
        </span>
      </div>
    </div>
  );
}

export default function OnCallPage() {
  const totalShifts = onCallShifts.length;
  const uniqueEngineers = new Set(onCallShifts.map((s) => s.engineerId)).size;

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <header className="space-y-2">
        <h1 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
          On-call
        </h1>
        <Suspense fallback={<MonthNavFallback />}>
          <MonthNavigator />
        </Suspense>
        <p className="font-mono text-[13px] text-text-primary">
          {totalShifts} shifts · {uniqueEngineers} engineers on rotation
        </p>
      </header>

      <Suspense fallback={<CalendarFallback />}>
        <CalendarView />
      </Suspense>
    </div>
  );
}
