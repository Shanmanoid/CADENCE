"use client";

import { useMemo } from "react";
import type { IncidentSeverity } from "../../lib/types";
import { incidents, engineersById } from "../../lib/mock-data";
import { MiniAvatar } from "../ui/MiniAvatar";
import { DrawerSection } from "../ui/Drawer";
import { useDrawerStore } from "../../lib/drawer-store";
import { generateIncidentUpdates } from "../../lib/drawers/mock-generators";

const SEV_STYLES: Record<IncidentSeverity, string> = {
  p1: "border-critical text-critical",
  p2: "border-warning text-warning",
  p3: "border-info text-info",
  p4: "border-text-faint text-text-faint",
};

const SEV_DOT: Record<IncidentSeverity, string> = {
  p1: "bg-critical",
  p2: "bg-warning",
  p3: "bg-info",
  p4: "bg-text-faint",
};

function formatHHMM(iso: string): string {
  return new Date(iso).toISOString().slice(11, 16);
}

function formatDate(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

interface Props {
  incidentId: string;
}

export function IncidentDrawer({ incidentId }: Props) {
  const incident = incidents.find((i) => i.id === incidentId);
  const open = useDrawerStore((s) => s.open);

  const updates = useMemo(() => {
    if (!incident) return [];
    const totalMinutes = Math.round(
      (Date.parse(incident.resolvedAt) - Date.parse(incident.startedAt)) /
        60000,
    );
    return generateIncidentUpdates(
      incident.id,
      incident.onCallEngineerId,
      Math.max(1, totalMinutes),
    );
  }, [incident]);

  if (!incident) {
    return (
      <div className="p-4 font-mono text-[13px] text-text-muted">
        Incident {incidentId} not found.
      </div>
    );
  }

  const engineer = engineersById[incident.onCallEngineerId];
  const startedMs = Date.parse(incident.startedAt);
  const ackMs = Date.parse(incident.acknowledgedAt);
  const resolvedMs = Date.parse(incident.resolvedAt);
  const ackDelay = ackMs - startedMs;
  const totalDuration = resolvedMs - startedMs;

  return (
    <div>
      <section className="px-4 py-5">
        <div className="font-mono text-[20px] tabular-nums text-text-primary">
          {incident.id}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
          <span
            className={`inline-block px-2 py-0.5 border tracking-[0.12em] uppercase text-[10px] ${SEV_STYLES[incident.severity]}`}
          >
            {incident.severity.toUpperCase()}
          </span>
          <span className="text-text-primary">{incident.service}</span>
          <span className="text-accent tracking-[0.12em] uppercase text-[10px]">
            Resolved
          </span>
        </div>
        <div className="mt-3 font-mono text-[12px] text-text-primary">
          {incident.summary}
        </div>
      </section>

      <DrawerSection label="Timeline">
        <ol className="relative pl-5 font-mono text-[12px]">
          <span
            aria-hidden
            className="absolute left-1 top-1.5 bottom-1.5 w-px bg-rule"
          />
          <TimelineMark
            color={SEV_DOT[incident.severity]}
            time={formatHHMM(incident.startedAt)}
            date={formatDate(incident.startedAt)}
            label="Started"
            sub={incident.summary}
          />
          <TimelineMark
            color="bg-warning"
            time={formatHHMM(incident.acknowledgedAt)}
            label="Acknowledged"
            sub={`+${formatDuration(ackDelay)}`}
          />
          <TimelineMark
            color="bg-accent"
            time={formatHHMM(incident.resolvedAt)}
            label="Resolved"
            sub={`total ${formatDuration(totalDuration)}`}
          />
        </ol>
      </DrawerSection>

      <DrawerSection label="On-call">
        <button
          type="button"
          onClick={() => open("engineer", incident.onCallEngineerId)}
          className="w-full flex items-center gap-3 border border-rule px-3 py-2.5 text-left transition-colors hover:bg-bg-elevated focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
        >
          <MiniAvatar initials={engineer?.initials ?? "?"} size={20} />
          <div className="min-w-0 flex-1">
            <div className="font-mono text-[12px] text-text-primary truncate">
              {engineer?.name ?? incident.onCallEngineerId}
            </div>
            <div className="font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
              {engineer
                ? `${engineer.role} · ${engineer.team}`
                : "unknown"}
            </div>
          </div>
        </button>
      </DrawerSection>

      <DrawerSection label="Updates">
        {updates.length === 0 ? (
          <div className="font-mono text-[12px] text-text-muted">
            No updates.
          </div>
        ) : (
          <ol className="divide-y divide-rule border border-rule">
            {updates.map((u) => (
              <li
                key={u.id}
                className="flex items-center gap-3 px-3 py-2 font-mono text-[11px]"
              >
                <span className="text-text-muted tabular-nums w-12 shrink-0">
                  +{formatDuration(u.minutesAfterStart * 60000)}
                </span>
                <span className="text-text-primary">{u.actorName}</span>
                <span className="text-text-muted truncate flex-1">
                  {u.message}
                </span>
              </li>
            ))}
          </ol>
        )}
      </DrawerSection>
    </div>
  );
}

function TimelineMark({
  color,
  time,
  date,
  label,
  sub,
}: {
  color: string;
  time: string;
  date?: string;
  label: string;
  sub: string;
}) {
  return (
    <li className="relative pb-4 last:pb-0">
      <span
        aria-hidden
        className={`absolute -left-[1.125rem] top-1 w-2 h-2 ${color}`}
      />
      <div className="flex items-center gap-2 tabular-nums">
        <span className="text-text-primary">{time}</span>
        {date && <span className="text-text-faint text-[10px]">{date}</span>}
      </div>
      <div className="text-text-primary">{label}</div>
      <div className="text-text-muted text-[11px]">{sub}</div>
    </li>
  );
}
