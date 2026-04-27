"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { PR, Engineer } from "../../lib/types";
import { prs, engineersById } from "../../lib/mock-data";
import { TODAY } from "../../lib/mock-data/constants";
import { parseView } from "../../lib/metrics/config";
import { Chip } from "../ui/Chip";
import { MiniAvatar } from "../ui/MiniAvatar";
import { EdgeShadow } from "../ui/EdgeShadow";
import { useDrawerStore } from "../../lib/drawer-store";

const YUNUS_ID = "yunus-h";
const MAX_ROWS = 12;
const HOUR_MS = 60 * 60 * 1000;

type AgeFilter = "all" | "lt24" | "24h-7d" | "gt7d";
type SortKey = "title" | "age" | "size";
type SortDir = "asc" | "desc";

const AGE_OPTIONS: { id: AgeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "lt24", label: "< 24h" },
  { id: "24h-7d", label: "24h-7d" },
  { id: "gt7d", label: "> 7d" },
];

const WEEK_HOURS = 24 * 7; // 168

function ageHours(pr: PR): number {
  return (TODAY.getTime() - Date.parse(pr.openedAt)) / HOUR_MS;
}

function formatAge(pr: PR): string {
  const h = ageHours(pr);
  if (h < 24) return `${Math.floor(h)}h`;
  const d = h / 24;
  if (d < 14) return `${Math.floor(d)}d`;
  return `${Math.floor(d / 7)}w`;
}

type Bucket = "fresh" | "warning" | "critical";
// Industry-standard PR review SLA: <24h fresh, <7d warning, 7d+ critical
// (truly stale, likely abandoned). 2-day-old PRs are not "critical" — they're
// a healthy review queue.
function ageBucket(pr: PR): Bucket {
  const h = ageHours(pr);
  if (h >= WEEK_HOURS) return "critical";
  if (h >= 24) return "warning";
  return "fresh";
}

function passesAgeFilter(pr: PR, filter: AgeFilter): boolean {
  const h = ageHours(pr);
  switch (filter) {
    case "all":
      return true;
    case "lt24":
      return h < 24;
    case "24h-7d":
      return h >= 24 && h < WEEK_HOURS;
    case "gt7d":
      return h >= WEEK_HOURS;
  }
}

function firstName(engineer: Engineer | undefined): string {
  if (!engineer) return "?";
  return engineer.name.split(" ")[0]!;
}

export function PRQueue() {
  const searchParams = useSearchParams();
  const view = parseView(searchParams.get("view"));

  const [ageFilter, setAgeFilter] = useState<AgeFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("age");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const scoped = useMemo(() => {
    const open = prs.filter((p) => p.state === "open");
    return view === "personal"
      ? open.filter(
          (p) => p.authorId === YUNUS_ID || p.reviewerIds.includes(YUNUS_ID),
        )
      : open;
  }, [view]);

  const filtered = useMemo(
    () => scoped.filter((p) => passesAgeFilter(p, ageFilter)),
    [scoped, ageFilter],
  );

  const sorted = useMemo(() => {
    const arr = [...filtered];
    const sign = sortDir === "asc" ? 1 : -1;
    arr.sort((a, b) => {
      switch (sortKey) {
        case "title":
          return a.title.localeCompare(b.title) * sign;
        case "age": {
          const ageA = TODAY.getTime() - Date.parse(a.openedAt);
          const ageB = TODAY.getTime() - Date.parse(b.openedAt);
          return (ageA - ageB) * sign;
        }
        case "size":
          return (
            (a.additions + a.deletions - (b.additions + b.deletions)) * sign
          );
      }
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  function toggleSort(key: SortKey): void {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "title" ? "asc" : "desc");
    }
  }

  const visible = sorted.slice(0, MAX_ROWS);
  const overflow = sorted.length - visible.length;

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        PR Queue · <span className="text-text-primary">{filtered.length} OPEN</span>
      </h2>

      <div className="mt-4 flex flex-wrap gap-2">
        {AGE_OPTIONS.map((opt) => (
          <Chip
            key={opt.id}
            label={opt.label}
            active={ageFilter === opt.id}
            onClick={() => setAgeFilter(opt.id)}
          />
        ))}
      </div>

      <div className="mt-4 relative">
        <div className="overflow-x-auto">
          <table className="min-w-[560px] w-full border-collapse">
            <thead>
              <tr className="border-b border-rule">
                <HeaderCell
                  label="Title"
                  sortKey="title"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  className="text-left"
                />
                <HeaderCell label="Author" className="text-left" />
                <HeaderCell label="Reviewers" className="text-left" />
                <HeaderCell
                  label="Age"
                  sortKey="age"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  className="text-right"
                />
                <HeaderCell
                  label="Size"
                  sortKey="size"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  className="text-right"
                />
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center font-mono text-[13px] text-text-muted">
                    No PRs match this filter.
                  </td>
                </tr>
              ) : (
                visible.map((pr) => <PRRow key={pr.id} pr={pr} />)
              )}
            </tbody>
          </table>
        </div>
        <EdgeShadow />
      </div>

      {overflow > 0 && (
        <div className="mt-3 font-mono text-[11px] tracking-[0.08em] uppercase text-text-faint">
          + {overflow} more in queue
        </div>
      )}
    </section>
  );
}

function HeaderCell({
  label,
  sortKey,
  currentKey,
  dir,
  onSort,
  className,
}: {
  label: string;
  sortKey?: SortKey;
  currentKey?: SortKey;
  dir?: SortDir;
  onSort?: (key: SortKey) => void;
  className?: string;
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
      className={`py-2 px-3 font-normal ${className ?? ""}`}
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

const BUCKET_BORDER: Record<Bucket, string> = {
  fresh: "border-l-transparent",
  warning: "border-l-warning",
  critical: "border-l-critical",
};

function PRRow({ pr }: { pr: PR }) {
  const author = engineersById[pr.authorId];
  const bucket = ageBucket(pr);
  const reviewers = pr.reviewerIds
    .slice(0, 3)
    .map((id) => engineersById[id])
    .filter((e): e is Engineer => e !== undefined);
  const extraReviewers = pr.reviewerIds.length - reviewers.length;
  const open = useDrawerStore((s) => s.open);

  function handleActivate(): void {
    open("pr", pr.id);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTableRowElement>): void {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleActivate();
    }
  }

  return (
    <tr
      role="button"
      tabIndex={0}
      onClick={handleActivate}
      onKeyDown={handleKeyDown}
      className={`border-b border-rule border-l-2 ${BUCKET_BORDER[bucket]} hover:bg-bg-raised transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong`}
    >
      <td className="py-[var(--row-padding-y)] px-3 font-mono text-[13px] text-text-primary max-w-[260px]">
        <div className="truncate">{pr.title}</div>
        <div className="font-mono text-[10px] tracking-[0.08em] uppercase text-text-faint">
          #{pr.number}
        </div>
      </td>
      <td className="py-[var(--row-padding-y)] px-3">
        <div className="flex items-center gap-2">
          <MiniAvatar initials={author?.initials ?? "?"} size={20} title={author?.name} />
          <span className="font-mono text-[12px] text-text-primary">
            {firstName(author)}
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
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[13px] tabular-nums text-text-muted">
        {formatAge(pr)}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[12px] tabular-nums text-text-muted whitespace-nowrap">
        <span className="text-accent">+{pr.additions}</span>{" "}
        <span className="text-critical">-{pr.deletions}</span>
      </td>
    </tr>
  );
}

