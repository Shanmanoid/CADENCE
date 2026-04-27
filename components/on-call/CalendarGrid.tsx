"use client";

import type { OnCallShift } from "../../lib/types";
import { engineersById, onCallShifts } from "../../lib/mock-data";
import { TODAY, DAY_MS } from "../../lib/mock-data/constants";
import { colorForEngineer, BG_TINT } from "../../lib/on-call/colors";

const WEEK_DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

interface DayCellData {
  ms: number;
  date: string;
  dayNum: number;
  inMonth: boolean;
  isToday: boolean;
  isPast: boolean;
}

function firstMondayOnOrBefore(d: Date): Date {
  const out = new Date(d.getTime());
  const day = out.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  out.setUTCDate(out.getUTCDate() + diff);
  out.setUTCHours(0, 0, 0, 0);
  return out;
}

function shiftsForDay(dayMs: number): OnCallShift[] {
  return onCallShifts.filter((s) => {
    const start = Date.parse(s.startsAt);
    const end = Date.parse(s.endsAt);
    return dayMs >= start && dayMs < end;
  });
}

interface Props {
  month: string;
  selectedShiftId: string | null;
  onSelect: (shiftId: string | null) => void;
}

export function CalendarGrid({ month, selectedShiftId, onSelect }: Props) {
  const [yStr, mStr] = month.split("-");
  const y = Number(yStr);
  const mIdx = Number(mStr) - 1;
  const monthStart = new Date(Date.UTC(y, mIdx, 1));
  const monthEnd = new Date(Date.UTC(y, mIdx + 1, 1));
  const todayMs = TODAY.getTime();
  const todayKey = TODAY.toISOString().slice(0, 10);

  const firstCell = firstMondayOnOrBefore(monthStart);

  const cells: DayCellData[] = [];
  for (let i = 0; i < 42; i++) {
    const ms = firstCell.getTime() + i * DAY_MS;
    const d = new Date(ms);
    const dateKey = d.toISOString().slice(0, 10);
    cells.push({
      ms,
      date: dateKey,
      dayNum: d.getUTCDate(),
      inMonth: ms >= monthStart.getTime() && ms < monthEnd.getTime(),
      isToday: dateKey === todayKey,
      isPast: ms < todayMs && dateKey !== todayKey,
    });
  }

  return (
    <div>
      <div className="grid grid-cols-7 border-b border-rule">
        {WEEK_DAY_LABELS.map((label, i) => (
          <div
            key={i}
            className="px-2 py-2 font-mono text-[10px] tracking-[0.14em] uppercase text-text-muted"
          >
            {label}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 border-l border-t border-rule">
        {cells.map((cell) => {
          const dayShifts = cell.inMonth ? shiftsForDay(cell.ms) : [];
          const isSelected = dayShifts.some((s) => s.id === selectedShiftId);
          const targetShift = dayShifts[0] ?? null;
          return (
            <DayCell
              key={cell.date}
              cell={cell}
              shifts={dayShifts}
              isSelected={isSelected}
              onClick={() => onSelect(targetShift?.id ?? null)}
            />
          );
        })}
      </div>
    </div>
  );
}

function DayCell({
  cell,
  shifts,
  isSelected,
  onClick,
}: {
  cell: DayCellData;
  shifts: OnCallShift[];
  isSelected: boolean;
  onClick: () => void;
}) {
  const interactive = cell.inMonth;

  const stateClasses: string[] = [];
  if (!cell.inMonth) {
    stateClasses.push("opacity-30");
  } else {
    if (cell.isToday) stateClasses.push("ring-2 ring-accent ring-inset");
    else if (isSelected) stateClasses.push("ring-2 ring-rule-strong ring-inset");
    if (cell.isPast) stateClasses.push("opacity-60");
    if (cell.isToday && isSelected) stateClasses.push("bg-bg-raised");
  }

  const hoverClasses = interactive
    ? "hover:bg-bg-raised cursor-pointer"
    : "";

  // Compose aria-label so SR users hear "April 24, Maya Chen on call" rather
  // than just "button". Skips for non-interactive (out-of-month) cells.
  const ariaLabel = interactive
    ? shifts.length > 0
      ? `${cell.date}, ${shifts
          .map((s) => engineersById[s.engineerId]?.name ?? s.engineerId)
          .join(", ")} on call`
      : `${cell.date}, no shift`
    : undefined;

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>): void {
    if (!interactive) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  }

  return (
    <div
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={ariaLabel}
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
      className={`min-h-[var(--calendar-cell-min-h)] lg:min-h-[var(--calendar-cell-min-h-lg)] border-r border-b border-rule p-1.5 flex flex-col gap-1 transition-colors ${stateClasses.join(" ")} ${hoverClasses} focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong`}
    >
      <div className="font-mono text-[11px] tabular-nums text-text-muted">
        {cell.dayNum}
      </div>
      {shifts.map((s) => {
        const eng = engineersById[s.engineerId];
        const tint = BG_TINT[colorForEngineer(s.engineerId)];
        return (
          <div
            key={s.id}
            className={`${tint} px-1 py-0.5 font-mono text-[9px] tracking-[0.04em] text-text-primary truncate`}
            title={eng?.name}
          >
            <span className="lg:hidden">{eng?.initials ?? "?"}</span>
            <span className="hidden lg:inline">
              {eng?.name?.split(" ")[0] ?? "?"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
