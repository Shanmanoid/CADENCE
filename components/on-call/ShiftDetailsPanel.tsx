"use client";

import { useMemo } from "react";
import type { OnCallShift, IncidentSeverity } from "../../lib/types";
import { engineersById, incidents } from "../../lib/mock-data";
import { TODAY, DAY_MS } from "../../lib/mock-data/constants";
import { useDrawerStore } from "../../lib/drawer-store";
import { MiniAvatar } from "../ui/MiniAvatar";

const SEV_BADGE: Record<IncidentSeverity, string> = {
  p1: "border-critical text-critical",
  p2: "border-warning text-warning",
  p3: "border-info text-info",
  p4: "border-text-faint text-text-faint",
};

const ROLE_LABEL: Record<string, string> = {
  em: "EM",
  staff: "STAFF",
  senior: "SENIOR",
  mid: "MID",
  junior: "JUNIOR",
};

const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmtMonthDay(d: Date): string {
  return `${MONTH_ABBR[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function median(arr: number[]): number | null {
  if (arr.length === 0) return null;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[m - 1]! + s[m]!) / 2 : s[m]!;
}

interface Props {
  shift: OnCallShift | null;
}

export function ShiftDetailsPanel({ shift }: Props) {
  const openDrawer = useDrawerStore((s) => s.open);

  const stats = useMemo(() => {
    if (!shift) return null;
    const start = Date.parse(shift.startsAt);
    const end = Date.parse(shift.endsAt);
    const incs = incidents.filter(
      (i) =>
        i.onCallEngineerId === shift.engineerId &&
        Date.parse(i.startedAt) >= start &&
        Date.parse(i.startedAt) < end,
    );
    const ackMins = incs.map(
      (i) =>
        (Date.parse(i.acknowledgedAt) - Date.parse(i.startedAt)) / 60000,
    );
    const mttrHrs = incs.map(
      (i) =>
        (Date.parse(i.resolvedAt) - Date.parse(i.startedAt)) / 3_600_000,
    );
    const highSev = incs.filter(
      (i) => i.severity === "p1" || i.severity === "p2",
    ).length;
    return {
      incs,
      ackMedian: median(ackMins),
      mttrMedian: median(mttrHrs),
      highSevPct: incs.length === 0 ? 0 : (highSev / incs.length) * 100,
    };
  }, [shift]);

  if (!shift || !stats) {
    return (
      <div className="border border-rule p-6 font-mono text-[13px] text-text-muted">
        Select a day to see shift details.
      </div>
    );
  }

  const engineer = engineersById[shift.engineerId];
  const todayMs = TODAY.getTime();
  const start = Date.parse(shift.startsAt);
  const end = Date.parse(shift.endsAt);

  let status: "Active" | "Upcoming" | "Past";
  let statusClass: string;
  if (todayMs >= start && todayMs < end) {
    status = "Active";
    statusClass = "text-accent";
  } else if (todayMs < start) {
    status = "Upcoming";
    statusClass = "text-info";
  } else {
    status = "Past";
    statusClass = "text-text-muted";
  }

  const startDate = new Date(start);
  const lastDate = new Date(end - DAY_MS);
  const durationDays = Math.round((end - start) / DAY_MS);
  const durationHours = durationDays * 24;

  return (
    <div className="border border-rule">
      <button
        type="button"
        onClick={() => openDrawer("engineer", shift.engineerId)}
        className="w-full flex items-center gap-3 p-4 text-left transition-colors hover:bg-bg-raised focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
      >
        <MiniAvatar
          initials={engineer?.initials ?? "?"}
          size={24}
          title={engineer?.name}
        />
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[14px] text-text-primary truncate">
            {engineer?.name ?? shift.engineerId}
          </div>
          <div className="font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
            {engineer ? `${ROLE_LABEL[engineer.role]} · ${engineer.team}` : ""}
          </div>
        </div>
      </button>

      <div className="border-t border-rule px-4 py-3 font-mono text-[12px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-text-primary tabular-nums">
            {fmtMonthDay(startDate)} – {fmtMonthDay(lastDate)}
          </span>
          <span
            className={`text-[10px] tracking-[0.14em] uppercase ${statusClass} whitespace-nowrap`}
          >
            {status}
          </span>
        </div>
        <div className="mt-1 text-text-faint tabular-nums">
          {durationDays} days · {durationHours} hours
        </div>
      </div>

      <div className="border-t border-rule grid grid-cols-2 gap-px bg-rule">
        <StatTile label="Incidents" value={String(stats.incs.length)} />
        <StatTile
          label="Median ack"
          value={
            stats.ackMedian === null
              ? "—"
              : Math.round(stats.ackMedian).toString()
          }
          unit={stats.ackMedian === null ? "" : "m"}
        />
        <StatTile
          label="Median MTTR"
          value={
            stats.mttrMedian === null ? "—" : stats.mttrMedian.toFixed(1)
          }
          unit={stats.mttrMedian === null ? "" : "h"}
        />
        <StatTile
          label="P1+P2 share"
          value={stats.highSevPct.toFixed(0)}
          unit="%"
        />
      </div>

      <div className="border-t border-rule px-4 py-3">
        <h3 className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-muted mb-2">
          Incidents during shift
        </h3>
        {stats.incs.length === 0 ? (
          <div className="font-mono text-[12px] text-text-muted">
            No incidents during this shift.
          </div>
        ) : (
          <ol className="border border-rule divide-y divide-rule">
            {stats.incs.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => openDrawer("incident", i.id)}
                  className="w-full flex items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-bg-raised focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
                >
                  <span className="font-mono text-[11px] tabular-nums text-text-primary">
                    {i.id}
                  </span>
                  <span
                    className={`inline-block px-1.5 py-0.5 border font-mono text-[9px] tracking-[0.12em] uppercase ${SEV_BADGE[i.severity]}`}
                  >
                    {i.severity.toUpperCase()}
                  </span>
                  <span className="font-mono text-[11px] text-text-muted truncate flex-1">
                    {i.service}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit?: string;
}) {
  return (
    <div className="bg-bg-raised p-3">
      <div className="font-mono text-[9px] tracking-[0.14em] uppercase text-text-muted">
        {label}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="font-mono text-[20px] tabular-nums text-text-primary leading-none">
          {value}
        </span>
        {unit && (
          <span className="font-mono text-[12px] text-text-muted">{unit}</span>
        )}
      </div>
    </div>
  );
}
