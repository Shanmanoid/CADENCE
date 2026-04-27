"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { onCallShifts } from "../../lib/mock-data";
import { TODAY } from "../../lib/mock-data/constants";

const MONTH_NAMES = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

function todayMonth(): string {
  return TODAY.toISOString().slice(0, 7);
}

function parseMonth(raw: string | null): string {
  if (raw && /^\d{4}-(0[1-9]|1[0-2])$/.test(raw)) return raw;
  return todayMonth();
}

function shiftMonthBy(yyyymm: string, delta: number): string {
  const [y, m] = yyyymm.split("-").map(Number);
  const d = new Date(Date.UTC(y!, m! - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function formatMonth(yyyymm: string): string {
  const [y, m] = yyyymm.split("-").map(Number);
  return `${MONTH_NAMES[m! - 1]} ${y}`;
}

const earliestShift = onCallShifts[0];
const latestShift = onCallShifts[onCallShifts.length - 1];
const MIN_MONTH = earliestShift
  ? earliestShift.startsAt.slice(0, 7)
  : todayMonth();
const MAX_MONTH = latestShift
  ? new Date(Date.parse(latestShift.endsAt) - 1).toISOString().slice(0, 7)
  : todayMonth();

export function MonthNavigator() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const month = parseMonth(searchParams.get("month"));

  const prevMonth = shiftMonthBy(month, -1);
  const nextMonth = shiftMonthBy(month, 1);
  const canPrev = prevMonth >= MIN_MONTH;
  const canNext = nextMonth <= MAX_MONTH;

  function navigate(target: string): void {
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", target);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="flex items-center gap-3">
      <NavArrow
        disabled={!canPrev}
        onClick={() => navigate(prevMonth)}
        label="Previous month"
      >
        <ChevronLeft size={16} aria-hidden />
      </NavArrow>
      <span className="font-mono text-[18px] tabular-nums tracking-[0.08em] uppercase text-text-primary">
        {formatMonth(month)}
      </span>
      <NavArrow
        disabled={!canNext}
        onClick={() => navigate(nextMonth)}
        label="Next month"
      >
        <ChevronRight size={16} aria-hidden />
      </NavArrow>
    </div>
  );
}

function NavArrow({
  disabled,
  onClick,
  label,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className="inline-flex items-center justify-center w-8 h-8 text-text-muted transition-colors enabled:hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
    >
      {children}
    </button>
  );
}
