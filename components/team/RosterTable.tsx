"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Engineer } from "../../lib/types";
import {
  engineers,
  prs,
  incidents,
  onCallShifts,
  dailyMetrics,
} from "../../lib/mock-data";
import { parseRangeDays } from "../../lib/metrics/config";
import {
  buildTeamContext,
  computeEngineerStats,
  type EngineerStats,
} from "../../lib/team/compute";
import { useDrawerStore } from "../../lib/drawer-store";
import { MiniAvatar } from "../ui/MiniAvatar";
import { Sparkline } from "../overview/Sparkline";
import { EdgeShadow } from "../ui/EdgeShadow";

const YUNUS_ID = "yunus-h";

type SortKey =
  | "name"
  | "prsAuthored"
  | "prsReviewed"
  | "avgReviewTime"
  | "onCallHours"
  | "incidentsHandled";
type SortDir = "asc" | "desc";

const ROLE_LABEL: Record<Engineer["role"], string> = {
  em: "EM",
  staff: "STAFF",
  senior: "SENIOR",
  mid: "MID",
  junior: "JUNIOR",
};

interface Row {
  engineer: Engineer;
  stats: EngineerStats;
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

export function RosterTable() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const openDrawer = useDrawerStore((s) => s.open);

  const rows = useMemo<Row[]>(() => {
    const ctx = buildTeamContext(rangeDays, {
      prs,
      incidents,
      onCallShifts,
      dailyMetrics,
    });
    return engineers.map((engineer) => ({
      engineer,
      stats: computeEngineerStats(engineer, ctx),
    }));
  }, [rangeDays]);

  const sorted = useMemo(() => {
    const arr = [...rows];
    const sign = sortDir === "asc" ? 1 : -1;
    arr.sort((a, b) => {
      switch (sortKey) {
        case "name":
          return a.engineer.name.localeCompare(b.engineer.name) * sign;
        case "prsAuthored":
          return (a.stats.prsAuthored - b.stats.prsAuthored) * sign;
        case "prsReviewed":
          return (a.stats.prsReviewed - b.stats.prsReviewed) * sign;
        case "avgReviewTime":
          return compareNullable(
            a.stats.avgReviewTime,
            b.stats.avgReviewTime,
            sign,
          );
        case "onCallHours":
          return (a.stats.onCallHours - b.stats.onCallHours) * sign;
        case "incidentsHandled":
          return (a.stats.incidentsHandled - b.stats.incidentsHandled) * sign;
      }
    });
    return arr;
  }, [rows, sortKey, sortDir]);

  function toggleSort(key: SortKey): void {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Roster ·{" "}
        <span className="text-text-primary">last {rangeDays}d</span>
      </h2>
      <div className="mt-4 relative">
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full border-collapse">
            <thead>
              <tr className="border-b border-rule">
                <HeaderCell
                  label="Engineer"
                  sortKey="name"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="left"
                />
                <HeaderCell
                  label="PRs authored"
                  sortKey="prsAuthored"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell
                  label="PRs reviewed"
                  sortKey="prsReviewed"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell
                  label="Avg review"
                  sortKey="avgReviewTime"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell
                  label="On-call hrs"
                  sortKey="onCallHours"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell
                  label="Incidents"
                  sortKey="incidentsHandled"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell label="Workload" align="left" />
              </tr>
            </thead>
            <tbody>
              {sorted.map(({ engineer, stats }) => (
                <RosterRow
                  key={engineer.id}
                  engineer={engineer}
                  stats={stats}
                  isYunus={engineer.id === YUNUS_ID}
                  onOpen={() => openDrawer("engineer", engineer.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
        <EdgeShadow />
      </div>
    </section>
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
  const alignClass = align === "right" ? "text-right" : "text-left";
  return (
    <th
      aria-sort={ariaSort}
      className={`py-2 px-3 font-normal ${alignClass}`}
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

function RosterRow({
  engineer,
  stats,
  isYunus,
  onOpen,
}: {
  engineer: Engineer;
  stats: EngineerStats;
  isYunus: boolean;
  onOpen: () => void;
}) {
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
        <div className="flex items-center gap-3">
          <MiniAvatar
            initials={engineer.initials}
            size={24}
            title={engineer.name}
          />
          <div className="min-w-0">
            <div
              className={`font-mono text-[13px] truncate ${
                isYunus ? "text-accent" : "text-text-primary"
              }`}
            >
              {engineer.name}
            </div>
            <div className="font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
              {ROLE_LABEL[engineer.role]} · {engineer.team}
            </div>
          </div>
        </div>
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[13px] tabular-nums text-text-primary">
        {stats.prsAuthored}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[13px] tabular-nums text-text-primary">
        {stats.prsReviewed}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[13px] tabular-nums">
        {stats.avgReviewTime === null ? (
          <span className="text-text-faint">—</span>
        ) : (
          <span className="text-text-primary">
            {stats.avgReviewTime.toFixed(1)}h
          </span>
        )}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[13px] tabular-nums text-text-primary">
        {Math.round(stats.onCallHours)}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[13px] tabular-nums text-text-primary">
        {stats.incidentsHandled}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 w-[100px]">
        <div className="text-text-faint">
          <Sparkline points={stats.workloadSparkline} height={24} />
        </div>
      </td>
    </tr>
  );
}
