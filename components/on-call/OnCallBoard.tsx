"use client";

import { useMemo } from "react";
import type { OnCallShift, Incident, IncidentSeverity } from "../../lib/types";
import {
  onCallShifts,
  incidents,
  engineersById,
} from "../../lib/mock-data";
import { TODAY, DAY_MS } from "../../lib/mock-data/constants";
import { MiniAvatar } from "../ui/MiniAvatar";
import { useDrawerStore } from "../../lib/drawer-store";
import { colorForEngineer, BG_TINT } from "../../lib/on-call/colors";

const WINDOW_DAYS = 14;

const SEV_BG: Record<IncidentSeverity, string> = {
  p1: "bg-critical",
  p2: "bg-warning",
  p3: "bg-info",
  p4: "bg-text-faint",
};

const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmtMonthDay(d: Date): string {
  return `${MONTH_ABBR[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function fmtShiftRange(startIso: string, endIso: string): string {
  const start = new Date(Date.parse(startIso));
  // End is exclusive (Mon→next Mon), so last on-call day is endMs - 1 day.
  const lastDay = new Date(Date.parse(endIso) - DAY_MS);
  return `${fmtMonthDay(start)} – ${fmtMonthDay(lastDay)}`;
}

function shiftForDay(dayMs: number): OnCallShift | null {
  for (const s of onCallShifts) {
    const start = Date.parse(s.startsAt);
    const end = Date.parse(s.endsAt);
    if (dayMs >= start && dayMs < end) return s;
  }
  return null;
}

function shiftIncidents(shift: OnCallShift): Incident[] {
  const start = Date.parse(shift.startsAt);
  const end = Date.parse(shift.endsAt);
  return incidents.filter(
    (i) =>
      i.onCallEngineerId === shift.engineerId &&
      Date.parse(i.startedAt) >= start &&
      Date.parse(i.startedAt) < end,
  );
}

function avgAckMinutes(list: Incident[]): number {
  if (list.length === 0) return 0;
  const totalMs = list.reduce(
    (sum, i) => sum + (Date.parse(i.acknowledgedAt) - Date.parse(i.startedAt)),
    0,
  );
  return totalMs / list.length / 60000;
}

export function OnCallBoard() {
  const days = useMemo(() => {
    const todayMs = TODAY.getTime();
    const arr: { date: string; ms: number; isToday: boolean }[] = [];
    for (let i = 0; i < WINDOW_DAYS; i++) {
      const ms = todayMs + i * DAY_MS;
      arr.push({
        date: new Date(ms).toISOString().slice(0, 10),
        ms,
        isToday: i === 0,
      });
    }
    return arr;
  }, []);

  const shiftsInWindow = useMemo(() => {
    const todayMs = TODAY.getTime();
    const windowEnd = todayMs + WINDOW_DAYS * DAY_MS;
    return onCallShifts.filter((s) => {
      const start = Date.parse(s.startsAt);
      const end = Date.parse(s.endsAt);
      return end > todayMs && start < windowEnd;
    });
  }, []);

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        On-call · <span className="text-text-primary">Next 14 days</span>
      </h2>

      <div className="mt-4 border border-rule bg-bg-raised p-3">
        <div
          className="grid gap-px bg-rule"
          style={{ gridTemplateColumns: `repeat(${WINDOW_DAYS}, minmax(0, 1fr))` }}
        >
          {days.map((d) => (
            <div
              key={`head-${d.date}`}
              className="bg-bg-raised py-1 text-center font-mono text-[9px] tabular-nums text-text-muted"
            >
              {d.date.slice(5)}
            </div>
          ))}
          {days.map((d) => {
            const shift = shiftForDay(d.ms);
            const engineer = shift ? engineersById[shift.engineerId] : null;
            const color = shift ? colorForEngineer(shift.engineerId) : "text-muted";
            return (
              <div
                key={`cell-${d.date}`}
                className={`${BG_TINT[color]} flex items-center justify-center font-mono text-[11px] tracking-[0.04em] text-text-primary ${
                  d.isToday ? "ring-2 ring-accent ring-inset" : ""
                }`}
                style={{ height: 40 }}
                title={engineer?.name ?? "—"}
              >
                {engineer?.initials ?? "—"}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {shiftsInWindow.map((shift) => (
          <ShiftCard key={shift.id} shift={shift} />
        ))}
      </div>
    </section>
  );
}

function ShiftCard({ shift }: { shift: OnCallShift }) {
  const engineer = engineersById[shift.engineerId];
  const todayMs = TODAY.getTime();
  const start = Date.parse(shift.startsAt);
  const end = Date.parse(shift.endsAt);
  const isActive = todayMs >= start && todayMs < end;
  const isFuture = start > todayMs;
  const openDrawer = useDrawerStore((s) => s.open);

  const shiftIncs = shiftIncidents(shift);
  const ackAvg = avgAckMinutes(shiftIncs);

  const statsLabel = isFuture
    ? "Scheduled"
    : `${shiftIncs.length} incidents · avg ack ${ackAvg.toFixed(1)}m`;

  return (
    <button
      type="button"
      onClick={() => openDrawer("engineer", shift.engineerId)}
      className="text-left bg-bg-raised border border-rule p-4 transition-colors hover:border-rule-strong focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
    >
      <div className="flex items-center gap-3">
        <MiniAvatar
          initials={engineer?.initials ?? "?"}
          size={24}
          title={engineer?.name}
        />
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[13px] text-text-primary truncate">
            {engineer?.name ?? shift.engineerId}
          </div>
          <div className="font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
            {fmtShiftRange(shift.startsAt, shift.endsAt)}
          </div>
        </div>
        {isActive && (
          <span className="font-mono text-[9px] tracking-[0.14em] uppercase text-accent whitespace-nowrap">
            Active now
          </span>
        )}
      </div>
      <div className="mt-3 font-mono text-[11px] tabular-nums text-text-muted">
        {statsLabel}
      </div>
      {shiftIncs.length > 0 && (
        <div className="mt-2 flex gap-0.5 flex-wrap">
          {shiftIncs.map((i) => (
            <span
              key={i.id}
              className={`block w-2 h-2 ${SEV_BG[i.severity]}`}
              title={`${i.severity.toUpperCase()} · ${i.summary}`}
            />
          ))}
        </div>
      )}
    </button>
  );
}
