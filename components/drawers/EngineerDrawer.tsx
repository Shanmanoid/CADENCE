"use client";

import { useMemo } from "react";
import type { ActivityEvent, Engineer, PR } from "../../lib/types";
import {
  engineersById,
  dailyMetrics,
  prs,
  activity,
} from "../../lib/mock-data";
import { TODAY } from "../../lib/mock-data/constants";
import { MiniAvatar } from "../ui/MiniAvatar";
import { Sparkline } from "../overview/Sparkline";
import { DrawerSection } from "../ui/Drawer";
import { useDrawerStore } from "../../lib/drawer-store";

const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatJoined(iso: string): string {
  const d = new Date(iso);
  return `${MONTH_ABBR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function formatRelative(iso: string): string {
  const diff = TODAY.getTime() - Date.parse(iso);
  const h = diff / (60 * 60 * 1000);
  if (h < 1) return `${Math.max(1, Math.floor(diff / 60000))}m ago`;
  if (h < 24) return `${Math.floor(h)}h ago`;
  const d = h / 24;
  if (d < 14) return `${Math.floor(d)}d ago`;
  return `${Math.floor(d / 7)}w ago`;
}

const ROLE_LABEL: Record<Engineer["role"], string> = {
  em: "EM",
  staff: "STAFF",
  senior: "SENIOR",
  mid: "MID",
  junior: "JUNIOR",
};

const TEAM_LABEL: Record<Engineer["team"], string> = {
  platform: "PLATFORM",
  product: "PRODUCT",
};

interface Props {
  engineerId: string;
}

export function EngineerDrawer({ engineerId }: Props) {
  const engineer = engineersById[engineerId];
  const open = useDrawerStore((s) => s.open);

  const metrics = useMemo(() => {
    const daily = dailyMetrics
      .filter((m) => m.engineerId === engineerId)
      .sort((a, b) => a.date.localeCompare(b.date));
    const last14 = daily.slice(-14);
    const last30 = daily.slice(-30);
    const last90 = daily.slice(-90);

    const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

    return {
      prsAuthored30: sum(last30.map((m) => m.prsOpened)),
      prsReviewed30: sum(last30.map((m) => m.prsReviewed)),
      onCallHours90: sum(last90.map((m) => m.hoursOnCall)),
      incidentsHandled30: sum(last30.map((m) => m.incidentsHandled)),
      sparkAuthored: last14.map((m) => m.prsOpened),
      sparkReviewed: last14.map((m) => m.prsReviewed),
      sparkOnCall: last14.map((m) => m.hoursOnCall),
      sparkIncidents: last14.map((m) => m.incidentsHandled),
    };
  }, [engineerId]);

  const recentActivity = useMemo<ActivityEvent[]>(
    () => activity.filter((e) => e.actorId === engineerId).slice(0, 10),
    [engineerId],
  );

  const openPRs = useMemo<PR[]>(
    () =>
      prs
        .filter((p) => p.state === "open" && p.authorId === engineerId)
        .sort((a, b) => Date.parse(a.openedAt) - Date.parse(b.openedAt))
        .slice(0, 5),
    [engineerId],
  );

  if (!engineer) {
    return (
      <div className="p-4 font-mono text-[13px] text-text-muted">
        Engineer {engineerId} not found.
      </div>
    );
  }

  return (
    <div>
      <section className="px-4 py-5">
        <div className="flex items-center gap-3">
          <MiniAvatar initials={engineer.initials} size={24} />
          <div className="min-w-0">
            <div className="font-mono text-[16px] text-text-primary truncate">
              {engineer.name}
            </div>
            <div className="font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
              {ROLE_LABEL[engineer.role]} · {TEAM_LABEL[engineer.team]}
            </div>
          </div>
        </div>
        <div className="mt-3 font-mono text-[11px] text-text-faint">
          Joined {formatJoined(engineer.joinedAt)}
        </div>
      </section>

      <DrawerSection label="Last 30 days">
        <div className="grid grid-cols-2 gap-3">
          <MetricTile
            label="PRs authored"
            value={metrics.prsAuthored30}
            sparkline={metrics.sparkAuthored}
          />
          <MetricTile
            label="PRs reviewed"
            value={metrics.prsReviewed30}
            sparkline={metrics.sparkReviewed}
          />
          <MetricTile
            label="On-call hrs · 90d"
            value={metrics.onCallHours90}
            sparkline={metrics.sparkOnCall}
          />
          <MetricTile
            label="Incidents"
            value={metrics.incidentsHandled30}
            sparkline={metrics.sparkIncidents}
          />
        </div>
      </DrawerSection>

      <DrawerSection label="Recent activity">
        {recentActivity.length === 0 ? (
          <div className="font-mono text-[12px] text-text-muted">
            No recent activity.
          </div>
        ) : (
          <ol className="divide-y divide-rule border border-rule">
            {recentActivity.map((e) => (
              <li
                key={e.id}
                className="flex items-center gap-3 px-3 py-2 font-mono text-[11px]"
              >
                <span className="text-text-muted w-10 shrink-0 tabular-nums">
                  {formatRelative(e.timestamp)}
                </span>
                <span className="text-text-primary truncate flex-1">
                  {describeEvent(e)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </DrawerSection>

      <DrawerSection label="Open PRs">
        {openPRs.length === 0 ? (
          <div className="font-mono text-[12px] text-text-muted">
            No open PRs.
          </div>
        ) : (
          <ol className="divide-y divide-rule border border-rule">
            {openPRs.map((pr) => (
              <li key={pr.id}>
                <button
                  type="button"
                  onClick={() => open("pr", pr.id)}
                  className="w-full text-left px-3 py-2.5 transition-colors hover:bg-bg-elevated focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
                >
                  <div className="font-mono text-[12px] text-text-primary truncate">
                    {pr.title}
                  </div>
                  <div className="mt-1 font-mono text-[10px] tabular-nums text-text-muted">
                    #{pr.number} · {formatRelative(pr.openedAt)} ·{" "}
                    <span className="text-accent">+{pr.additions}</span>
                    {" / "}
                    <span className="text-critical">-{pr.deletions}</span>
                  </div>
                </button>
              </li>
            ))}
          </ol>
        )}
      </DrawerSection>
    </div>
  );
}

function MetricTile({
  label,
  value,
  sparkline,
}: {
  label: string;
  value: number;
  sparkline: number[];
}) {
  return (
    <div className="border border-rule p-3">
      <div className="font-mono text-[9px] tracking-[0.14em] uppercase text-text-muted">
        {label}
      </div>
      <div className="mt-2 font-mono text-[28px] tabular-nums text-text-primary leading-none">
        {value}
      </div>
      <div className="mt-2 text-text-faint">
        <Sparkline points={sparkline} height={24} />
      </div>
    </div>
  );
}

function describeEvent(e: ActivityEvent): string {
  switch (e.kind) {
    case "pr-merged":
      return `merged ${e.prTitle} #${e.prNumber}`;
    case "pr-opened":
      return `opened ${e.prTitle} #${e.prNumber}`;
    case "review-submitted":
      return `reviewed ${e.prTitle} #${e.prNumber}`;
    case "incident-started":
      return `started ${e.severity.toUpperCase()} incident ${e.incidentId}`;
    case "incident-resolved":
      return `resolved incident ${e.incidentId}`;
    case "deploy":
      return `deployed ${e.service}`;
  }
}
