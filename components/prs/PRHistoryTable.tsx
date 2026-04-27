"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Engineer, PR, PRState } from "../../lib/types";
import { prs, engineers, engineersById } from "../../lib/mock-data";
import { parseRangeDays } from "../../lib/metrics/config";
import { TODAY, DAY_MS } from "../../lib/mock-data/constants";
import { useDrawerStore } from "../../lib/drawer-store";
import { Chip } from "../ui/Chip";
import { MiniAvatar } from "../ui/MiniAvatar";
import { EdgeShadow } from "../ui/EdgeShadow";

const PAGE_SIZE = 25;
const HOUR_MS = 60 * 60 * 1000;

type StateFilter = "all" | PRState;
type SizeFilter = "all" | "small" | "medium" | "large";
type SortKey = "title" | "opened" | "reviewTime" | "size";
type SortDir = "asc" | "desc";

const STATE_OPTIONS: { id: StateFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "open", label: "Open" },
  { id: "merged", label: "Merged" },
  { id: "closed", label: "Closed" },
];

const SIZE_OPTIONS: { id: SizeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "small", label: "<100" },
  { id: "medium", label: "100-500" },
  { id: "large", label: "500+" },
];

const STATE_BADGE: Record<PRState, string> = {
  open: "border-info text-info",
  merged: "border-accent text-accent",
  closed: "border-text-muted text-text-muted",
};

function formatRelative(iso: string): string {
  const ms = TODAY.getTime() - Date.parse(iso);
  const h = ms / HOUR_MS;
  if (h < 24) return `${Math.max(0, Math.floor(h))}h`;
  const d = h / 24;
  if (d < 14) return `${Math.floor(d)}d`;
  return `${Math.floor(d / 7)}w`;
}

function passesSize(pr: PR, filter: SizeFilter): boolean {
  const total = pr.additions + pr.deletions;
  switch (filter) {
    case "all":
      return true;
    case "small":
      return total < 100;
    case "medium":
      return total >= 100 && total < 500;
    case "large":
      return total >= 500;
  }
}

function compareNullable(
  a: number | null,
  b: number | null,
  sign: number,
): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * sign;
}

export function PRHistoryTable() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  // key={rangeDays} on the inner component forces a remount when the URL
  // window changes, which resets all internal state (filters + sort +
  // page) to defaults. Cleaner than syncing via useEffect.
  return <PRHistoryTableInner key={rangeDays} rangeDays={rangeDays} />;
}

function PRHistoryTableInner({ rangeDays }: { rangeDays: number }) {
  const [stateFilter, setStateFilter] = useState<StateFilter>("all");
  const [authorFilter, setAuthorFilter] = useState<string>("all");
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("opened");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);

  const openDrawer = useDrawerStore((s) => s.open);

  const startMs = TODAY.getTime() - rangeDays * DAY_MS;
  const endMs = TODAY.getTime();

  const sortedAuthors = useMemo(
    () => [...engineers].sort((a, b) => a.name.localeCompare(b.name)),
    [],
  );

  const filtered = useMemo(() => {
    return prs.filter((p) => {
      const opened = Date.parse(p.openedAt);
      if (opened < startMs || opened >= endMs) return false;
      if (stateFilter !== "all" && p.state !== stateFilter) return false;
      if (authorFilter !== "all" && p.authorId !== authorFilter) return false;
      if (!passesSize(p, sizeFilter)) return false;
      return true;
    });
  }, [startMs, endMs, stateFilter, authorFilter, sizeFilter]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    const sign = sortDir === "asc" ? 1 : -1;
    arr.sort((a, b) => {
      switch (sortKey) {
        case "title":
          return a.title.localeCompare(b.title) * sign;
        case "opened":
          return (Date.parse(a.openedAt) - Date.parse(b.openedAt)) * sign;
        case "reviewTime":
          return compareNullable(
            a.reviewDurationHours,
            b.reviewDurationHours,
            sign,
          );
        case "size":
          return (
            (a.additions + a.deletions - (b.additions + b.deletions)) * sign
          );
      }
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const sliceStart = (safePage - 1) * PAGE_SIZE;
  const sliceEnd = sliceStart + PAGE_SIZE;
  const visible = sorted.slice(sliceStart, sliceEnd);

  function changeState(s: StateFilter): void {
    setStateFilter(s);
    setPage(1);
  }
  function changeAuthor(a: string): void {
    setAuthorFilter(a);
    setPage(1);
  }
  function changeSize(s: SizeFilter): void {
    setSizeFilter(s);
    setPage(1);
  }

  function toggleSort(key: SortKey): void {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "title" ? "asc" : "desc");
    }
    setPage(1);
  }

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        History ·{" "}
        <span className="text-text-primary">{filtered.length} prs</span>
      </h2>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {STATE_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={opt.label}
              active={stateFilter === opt.id}
              onClick={() => changeState(opt.id)}
            />
          ))}
        </div>
        <select
          value={authorFilter}
          onChange={(e) => changeAuthor(e.target.value)}
          aria-label="Filter by author"
          className="bg-bg-raised border border-rule font-mono text-[11px] tracking-[0.08em] uppercase text-text-primary px-3 py-1.5 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
        >
          <option value="all">All authors</option>
          {sortedAuthors.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2">
          {SIZE_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={opt.label}
              active={sizeFilter === opt.id}
              onClick={() => changeSize(opt.id)}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 relative">
        <div className="overflow-x-auto">
          <table className="min-w-[760px] w-full border-collapse">
            <thead>
              <tr className="border-b border-rule">
                <HeaderCell label="State" align="left" />
                <HeaderCell
                  label="Title"
                  sortKey="title"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="left"
                />
                <HeaderCell label="Author" align="left" />
                <HeaderCell label="Reviewers" align="left" />
                <HeaderCell
                  label="Opened"
                  sortKey="opened"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell
                  label="Review"
                  sortKey="reviewTime"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell
                  label="Size"
                  sortKey="size"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-mono text-[13px] text-text-muted"
                  >
                    No PRs match these filters.
                  </td>
                </tr>
              ) : (
                visible.map((pr) => (
                  <PRRow
                    key={pr.id}
                    pr={pr}
                    onOpen={() => openDrawer("pr", pr.id)}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
        <EdgeShadow />
      </div>

      {sorted.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] tabular-nums text-text-muted">
          <span>
            Showing {sliceStart + 1}–{Math.min(sliceEnd, sorted.length)} of{" "}
            {sorted.length}
          </span>
          <div className="flex items-center gap-2">
            <PagerButton
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              label="← Prev"
            />
            <span>
              Page {safePage} of {totalPages}
            </span>
            <PagerButton
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              label="Next →"
            />
          </div>
        </div>
      )}
    </section>
  );
}

function PagerButton({
  disabled,
  onClick,
  label,
}: {
  disabled: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="px-3 py-1.5 border border-rule transition-colors enabled:hover:text-text-primary disabled:text-text-faint disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
    >
      {label}
    </button>
  );
}

function HeaderCell({
  label,
  sortKey,
  currentKey,
  dir,
  onSort,
  align,
}: {
  label: string;
  sortKey?: SortKey;
  currentKey?: SortKey;
  dir?: SortDir;
  onSort?: (key: SortKey) => void;
  align: "left" | "right";
}) {
  const isActive = sortKey !== undefined && sortKey === currentKey;
  const arrow = isActive ? (dir === "asc" ? " ↑" : " ↓") : "";
  const ariaSort = sortKey
    ? isActive
      ? dir === "asc"
        ? "ascending"
        : "descending"
      : "none"
    : undefined;
  const inner = (
    <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-muted">
      {label}
      {arrow}
    </span>
  );
  return (
    <th
      aria-sort={ariaSort}
      className={`py-2 px-3 font-normal ${align === "right" ? "text-right" : "text-left"}`}
    >
      {sortKey && onSort ? (
        <button
          type="button"
          onClick={() => onSort(sortKey)}
          className="transition-colors hover:[&>span]:text-text-primary focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
        >
          {inner}
        </button>
      ) : (
        inner
      )}
    </th>
  );
}

function PRRow({ pr, onOpen }: { pr: PR; onOpen: () => void }) {
  const author = engineersById[pr.authorId];
  const reviewers = pr.reviewerIds
    .slice(0, 3)
    .map((id) => engineersById[id])
    .filter((e): e is Engineer => e !== undefined);
  const extraReviewers = pr.reviewerIds.length - reviewers.length;

  function handleKeyDown(e: React.KeyboardEvent<HTMLTableRowElement>): void {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen();
    }
  }

  return (
    <tr
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
      className="border-b border-rule hover:bg-bg-raised transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
    >
      <td className="py-[var(--row-padding-y)] px-3">
        <span
          className={`inline-block px-1.5 py-0.5 border font-mono text-[9px] tracking-[0.12em] uppercase ${STATE_BADGE[pr.state]}`}
        >
          {pr.state}
        </span>
      </td>
      <td className="py-[var(--row-padding-y)] px-3 max-w-[260px]">
        <div className="font-mono text-[12px] text-text-primary truncate">
          {pr.title}
        </div>
        <div className="font-mono text-[10px] tracking-[0.08em] uppercase text-text-faint">
          #{pr.number}
        </div>
      </td>
      <td className="py-[var(--row-padding-y)] px-3">
        <div className="flex items-center gap-2">
          <MiniAvatar
            initials={author?.initials ?? "?"}
            size={20}
            title={author?.name}
          />
          <span className="font-mono text-[12px] text-text-primary">
            {author?.name.split(" ")[0] ?? "?"}
          </span>
        </div>
      </td>
      <td className="py-[var(--row-padding-y)] px-3">
        <div className="flex items-center -space-x-1">
          {reviewers.map((r) => (
            <span key={r.id} className="ring-1 ring-bg-base">
              <MiniAvatar initials={r.initials} size={16} title={r.name} />
            </span>
          ))}
          {extraReviewers > 0 && (
            <span className="pl-2 font-mono text-[11px] text-text-muted">
              +{extraReviewers}
            </span>
          )}
        </div>
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[12px] tabular-nums text-text-muted">
        {formatRelative(pr.openedAt)}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[12px] tabular-nums">
        {pr.reviewDurationHours === null ? (
          <span className="text-text-faint">—</span>
        ) : (
          <span className="text-text-primary">
            {pr.reviewDurationHours.toFixed(1)}h
          </span>
        )}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[11px] tabular-nums whitespace-nowrap">
        <span className="text-accent">+{pr.additions}</span>{" "}
        <span className="text-critical">−{pr.deletions}</span>
      </td>
    </tr>
  );
}
