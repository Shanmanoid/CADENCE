"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type {
  Incident,
  IncidentSeverity,
  ServiceName,
} from "../../lib/types";
import { incidents, engineersById } from "../../lib/mock-data";
import { TODAY, DAY_MS, SERVICES } from "../../lib/mock-data/constants";
import { parseRangeDays } from "../../lib/metrics/config";
import { useDrawerStore } from "../../lib/drawer-store";
import { Chip } from "../ui/Chip";
import { MiniAvatar } from "../ui/MiniAvatar";
import { EdgeShadow } from "../ui/EdgeShadow";

const PAGE_SIZE = 25;
const HOUR_MS = 60 * 60 * 1000;

type SeverityFilter = "all" | IncidentSeverity;
type ServiceFilter = "all" | ServiceName;
type SortKey = "started" | "severity" | "resolvedIn";
type SortDir = "asc" | "desc";

const SEVERITY_OPTIONS: { id: SeverityFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "p1", label: "P1" },
  { id: "p2", label: "P2" },
  { id: "p3", label: "P3" },
  { id: "p4", label: "P4" },
];

// Numeric ranking so "severity desc" sorts P1 first. Alphabetic compare
// would sort p4 first which is wrong (P1 = most critical).
const SEV_RANK: Record<IncidentSeverity, number> = {
  p1: 4,
  p2: 3,
  p3: 2,
  p4: 1,
};

const SEV_BADGE: Record<IncidentSeverity, string> = {
  p1: "border-critical text-critical",
  p2: "border-warning text-warning",
  p3: "border-info text-info",
  p4: "border-text-faint text-text-faint",
};

function formatRelative(iso: string): string {
  const ms = TODAY.getTime() - Date.parse(iso);
  const h = ms / HOUR_MS;
  if (h < 24) return `${Math.max(0, Math.floor(h))}h`;
  const d = h / 24;
  if (d < 14) return `${Math.floor(d)}d`;
  return `${Math.floor(d / 7)}w`;
}

function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  const h = minutes / 60;
  if (h < 24) return `${h.toFixed(1)}h`;
  return `${(h / 24).toFixed(1)}d`;
}

function ackMinutes(i: Incident): number {
  return (Date.parse(i.acknowledgedAt) - Date.parse(i.startedAt)) / 60000;
}

function resolvedDurationMs(i: Incident): number {
  return Date.parse(i.resolvedAt) - Date.parse(i.startedAt);
}

export function IncidentLogTable() {
  const searchParams = useSearchParams();
  const rangeDays = parseRangeDays(searchParams.get("range"));
  // key={rangeDays} forces remount → fresh state when window changes.
  return <IncidentLogTableInner key={rangeDays} rangeDays={rangeDays} />;
}

function IncidentLogTableInner({ rangeDays }: { rangeDays: number }) {
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("all");
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("started");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);

  const openDrawer = useDrawerStore((s) => s.open);

  const startMs = TODAY.getTime() - rangeDays * DAY_MS;
  const endMs = TODAY.getTime();

  const filtered = useMemo(() => {
    return incidents.filter((i) => {
      const t = Date.parse(i.startedAt);
      if (t < startMs || t >= endMs) return false;
      if (severityFilter !== "all" && i.severity !== severityFilter)
        return false;
      if (serviceFilter !== "all" && i.service !== serviceFilter) return false;
      return true;
    });
  }, [startMs, endMs, severityFilter, serviceFilter]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    const sign = sortDir === "asc" ? 1 : -1;
    arr.sort((a, b) => {
      switch (sortKey) {
        case "started":
          return (Date.parse(a.startedAt) - Date.parse(b.startedAt)) * sign;
        case "severity":
          return (SEV_RANK[a.severity] - SEV_RANK[b.severity]) * sign;
        case "resolvedIn":
          return (resolvedDurationMs(a) - resolvedDurationMs(b)) * sign;
      }
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const sliceStart = (safePage - 1) * PAGE_SIZE;
  const sliceEnd = sliceStart + PAGE_SIZE;
  const visible = sorted.slice(sliceStart, sliceEnd);

  function changeSeverity(s: SeverityFilter): void {
    setSeverityFilter(s);
    setPage(1);
  }
  function changeService(s: ServiceFilter): void {
    setServiceFilter(s);
    setPage(1);
  }
  function toggleSort(key: SortKey): void {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
    setPage(1);
  }

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Log ·{" "}
        <span className="text-text-primary">
          {filtered.length} incidents
        </span>
      </h2>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {SEVERITY_OPTIONS.map((opt) => (
            <Chip
              key={opt.id}
              label={opt.label}
              active={severityFilter === opt.id}
              onClick={() => changeSeverity(opt.id)}
            />
          ))}
        </div>
        <select
          value={serviceFilter}
          onChange={(e) => changeService(e.target.value as ServiceFilter)}
          aria-label="Filter by service"
          className="bg-bg-raised border border-rule font-mono text-[11px] tracking-[0.08em] uppercase text-text-primary px-3 py-1.5 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
        >
          <option value="all">All services</option>
          {SERVICES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 relative">
        <div className="overflow-x-auto">
          <table className="min-w-[760px] w-full border-collapse">
            <thead>
              <tr className="border-b border-rule">
                <HeaderCell label="ID" align="left" />
                <HeaderCell
                  label="Severity"
                  sortKey="severity"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="left"
                />
                <HeaderCell label="Service" align="left" />
                <HeaderCell
                  label="Started"
                  sortKey="started"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell label="Ack" align="right" />
                <HeaderCell
                  label="Resolved in"
                  sortKey="resolvedIn"
                  currentKey={sortKey}
                  dir={sortDir}
                  onSort={toggleSort}
                  align="right"
                />
                <HeaderCell label="On-call" align="left" />
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center font-mono text-[13px] text-text-muted"
                  >
                    No incidents match these filters.
                  </td>
                </tr>
              ) : (
                visible.map((inc) => (
                  <IncidentRow
                    key={inc.id}
                    incident={inc}
                    onOpen={() => openDrawer("incident", inc.id)}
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

function IncidentRow({
  incident,
  onOpen,
}: {
  incident: Incident;
  onOpen: () => void;
}) {
  const engineer = engineersById[incident.onCallEngineerId];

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
      <td className="py-[var(--row-padding-y)] px-3 font-mono text-[12px] tabular-nums text-text-primary">
        {incident.id}
      </td>
      <td className="py-[var(--row-padding-y)] px-3">
        <span
          className={`inline-block px-1.5 py-0.5 border font-mono text-[9px] tracking-[0.12em] uppercase ${SEV_BADGE[incident.severity]}`}
        >
          {incident.severity.toUpperCase()}
        </span>
      </td>
      <td className="py-[var(--row-padding-y)] px-3 font-mono text-[12px] text-text-primary">
        {incident.service}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[12px] tabular-nums text-text-muted">
        {formatRelative(incident.startedAt)}
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[12px] tabular-nums text-text-muted">
        {Math.round(ackMinutes(incident))}m
      </td>
      <td className="py-[var(--row-padding-y)] px-3 text-right font-mono text-[12px] tabular-nums text-text-primary">
        {formatDuration(resolvedDurationMs(incident))}
      </td>
      <td className="py-[var(--row-padding-y)] px-3">
        <div className="flex items-center gap-2">
          <MiniAvatar
            initials={engineer?.initials ?? "?"}
            size={20}
            title={engineer?.name}
          />
          <span className="font-mono text-[12px] text-text-primary">
            {engineer?.name.split(" ")[0] ?? "?"}
          </span>
        </div>
      </td>
    </tr>
  );
}
