import type { Engineer, Incident, PR } from "../types";

export type RecentType = "engineer" | "pr" | "incident";

export interface RecentItem {
  type: RecentType;
  id: string;
  openedAt: number;
}

const KEY = "cadence-recent";
const MAX = 5;

function isValidItem(x: unknown): x is RecentItem {
  if (!x || typeof x !== "object") return false;
  const item = x as Record<string, unknown>;
  return (
    (item.type === "engineer" ||
      item.type === "pr" ||
      item.type === "incident") &&
    typeof item.id === "string" &&
    typeof item.openedAt === "number"
  );
}

export function getRecent(): RecentItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidItem).slice(0, MAX);
  } catch {
    return [];
  }
}

// Adds an item to the front of the recent list, dedupes by type+id (same
// entity opened multiple times moves to top, not duplicated), slices to MAX.
export function addRecent(item: { type: RecentType; id: string }): void {
  if (typeof window === "undefined") return;
  try {
    const list = getRecent();
    const filtered = list.filter(
      (r) => !(r.type === item.type && r.id === item.id),
    );
    const updated: RecentItem[] = [
      { type: item.type, id: item.id, openedAt: Date.now() },
      ...filtered,
    ].slice(0, MAX);
    window.localStorage.setItem(KEY, JSON.stringify(updated));
  } catch {
    /* swallow */
  }
}

// Filters out recent items that no longer reference live entities — survives
// data shape changes / mock regeneration without rendering broken rows.
export function getValidRecent(
  prs: PR[],
  engineers: Engineer[],
  incidents: Incident[],
): RecentItem[] {
  return getRecent().filter((item) => {
    if (item.type === "engineer") {
      return engineers.some((e) => e.id === item.id);
    }
    if (item.type === "pr") {
      return prs.some((p) => p.id === item.id);
    }
    if (item.type === "incident") {
      return incidents.some((i) => i.id === item.id);
    }
    return false;
  });
}

export function clearRecent(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(KEY);
}
