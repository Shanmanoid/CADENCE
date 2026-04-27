"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { OnCallShift } from "../../lib/types";
import { onCallShifts } from "../../lib/mock-data";
import { TODAY } from "../../lib/mock-data/constants";
import { CalendarGrid } from "./CalendarGrid";
import { ShiftDetailsPanel } from "./ShiftDetailsPanel";

function todayMonth(): string {
  return TODAY.toISOString().slice(0, 7);
}

function parseMonth(raw: string | null): string {
  if (raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) return raw;
  return todayMonth();
}

function findInitialShift(month: string): OnCallShift | null {
  const todayMs = TODAY.getTime();
  if (month === todayMonth()) {
    for (const s of onCallShifts) {
      const start = Date.parse(s.startsAt);
      const end = Date.parse(s.endsAt);
      if (todayMs >= start && todayMs < end) return s;
    }
  }
  const [yStr, mStr] = month.split("-");
  const y = Number(yStr);
  const mIdx = Number(mStr) - 1;
  const monthStartMs = Date.UTC(y, mIdx, 1);
  const monthEndMs = Date.UTC(y, mIdx + 1, 1);
  for (const s of onCallShifts) {
    const start = Date.parse(s.startsAt);
    const end = Date.parse(s.endsAt);
    if (end > monthStartMs && start < monthEndMs) return s;
  }
  return null;
}

export function CalendarView() {
  const searchParams = useSearchParams();
  const month = parseMonth(searchParams.get("month"));
  // key={month} forces inner remount on month change → fresh selectedShiftId
  // derived from new month (active shift for current month, first overlap
  // shift for others).
  return <CalendarViewInner key={month} month={month} />;
}

function CalendarViewInner({ month }: { month: string }) {
  const initial = useMemo(() => findInitialShift(month), [month]);
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(
    initial?.id ?? null,
  );

  const selectedShift = useMemo(
    () => onCallShifts.find((s) => s.id === selectedShiftId) ?? null,
    [selectedShiftId],
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <CalendarGrid
          month={month}
          selectedShiftId={selectedShiftId}
          onSelect={setSelectedShiftId}
        />
      </div>
      <div className="lg:col-span-1">
        <div className="lg:sticky lg:top-20">
          <ShiftDetailsPanel shift={selectedShift} />
        </div>
      </div>
    </div>
  );
}
