import type { OnCallShift } from "../types";
import { engineers } from "./engineers";
import { HISTORY_START, TODAY, DAY_MS } from "./constants";

function firstMondayOnOrAfter(d: Date): Date {
  const out = new Date(d.getTime());
  const day = out.getUTCDay();
  const diff = day === 0 ? 1 : day === 1 ? 0 : 8 - day;
  out.setUTCDate(out.getUTCDate() + diff);
  out.setUTCHours(0, 0, 0, 0);
  return out;
}

const FUTURE_WINDOW_DAYS = 14;

function generateShifts(): OnCallShift[] {
  const shifts: OnCallShift[] = [];
  const start = firstMondayOnOrAfter(HISTORY_START);
  const rotation = engineers.map((e) => e.id);
  const endBound = TODAY.getTime() + FUTURE_WINDOW_DAYS * DAY_MS;

  let cursor = start.getTime();
  let i = 0;
  while (cursor < endBound) {
    const endMs = cursor + 7 * DAY_MS;
    shifts.push({
      id: `shift-${String(i + 1).padStart(3, "0")}`,
      engineerId: rotation[i % rotation.length]!,
      startsAt: new Date(cursor).toISOString(),
      endsAt: new Date(endMs).toISOString(),
    });
    cursor = endMs;
    i++;
  }
  return shifts;
}

export const onCallShifts: OnCallShift[] = generateShifts();

export function findShiftAt(timestampMs: number): OnCallShift | null {
  for (const s of onCallShifts) {
    const start = Date.parse(s.startsAt);
    const end = Date.parse(s.endsAt);
    if (timestampMs >= start && timestampMs < end) return s;
  }
  return null;
}
