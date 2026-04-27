"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  GitMerge,
  GitPullRequest,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  Rocket,
  type LucideIcon,
} from "lucide-react";
import type { ActivityEvent } from "../../lib/types";
import { activity, engineersById } from "../../lib/mock-data";
import { TODAY, DAY_MS } from "../../lib/mock-data/constants";
import { parseView } from "../../lib/metrics/config";
import { Chip } from "../ui/Chip";
import { useDrawerStore, type DrawerType } from "../../lib/drawer-store";

const YUNUS_ID = "yunus-h";

type KindFilter = "all" | "prs" | "incidents" | "reviews" | "deploys";

const KIND_OPTIONS: { id: KindFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "prs", label: "PRs" },
  { id: "incidents", label: "Incidents" },
  { id: "reviews", label: "Reviews" },
  { id: "deploys", label: "Deploys" },
];

function matchesKind(e: ActivityEvent, filter: KindFilter): boolean {
  switch (filter) {
    case "all":
      return true;
    case "prs":
      return e.kind === "pr-merged" || e.kind === "pr-opened";
    case "incidents":
      return e.kind === "incident-started" || e.kind === "incident-resolved";
    case "reviews":
      return e.kind === "review-submitted";
    case "deploys":
      return e.kind === "deploy";
  }
}

function formatEventTime(iso: string): string {
  const eventMs = Date.parse(iso);
  const diff = TODAY.getTime() - eventMs;
  if (diff < DAY_MS) {
    return new Date(eventMs).toISOString().slice(11, 16);
  }
  return new Date(eventMs).toISOString().slice(5, 10);
}

interface EventVisual {
  icon: LucideIcon;
  iconColor: string;
  verb: string;
  object: string;
}

function visualFor(e: ActivityEvent): EventVisual {
  switch (e.kind) {
    case "pr-merged":
      return {
        icon: GitMerge,
        iconColor: "text-text-muted",
        verb: "merged",
        object: `${e.prTitle} #${e.prNumber}`,
      };
    case "pr-opened":
      return {
        icon: GitPullRequest,
        iconColor: "text-text-muted",
        verb: "opened",
        object: `${e.prTitle} #${e.prNumber}`,
      };
    case "review-submitted":
      return {
        icon: MessageSquare,
        iconColor: "text-text-muted",
        verb: "reviewed",
        object: `${e.prTitle} #${e.prNumber}`,
      };
    case "incident-started":
      return {
        icon: AlertTriangle,
        iconColor: "text-critical",
        verb: `started ${e.severity}`,
        object: `${e.service} · ${e.incidentId}`,
      };
    case "incident-resolved":
      return {
        icon: CheckCircle2,
        iconColor: "text-accent",
        verb: "resolved",
        object: `${e.service} · ${e.incidentId}`,
      };
    case "deploy":
      return {
        icon: Rocket,
        iconColor: "text-info",
        verb: "deployed",
        object: e.service,
      };
  }
}

export function ActivityTimeline() {
  const searchParams = useSearchParams();
  const view = parseView(searchParams.get("view"));

  const [kindFilter, setKindFilter] = useState<KindFilter>("all");

  const scoped = useMemo(
    () =>
      view === "personal"
        ? activity.filter((e) => e.actorId === YUNUS_ID)
        : activity,
    [view],
  );

  const filtered = useMemo(
    () => scoped.filter((e) => matchesKind(e, kindFilter)),
    [scoped, kindFilter],
  );

  return (
    <section>
      <h2 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
        Activity ·{" "}
        <span className="text-text-primary">{filtered.length} events</span>
      </h2>

      <div className="mt-4 flex flex-wrap gap-2">
        {KIND_OPTIONS.map((opt) => (
          <Chip
            key={opt.id}
            label={opt.label}
            active={kindFilter === opt.id}
            onClick={() => setKindFilter(opt.id)}
          />
        ))}
      </div>

      <div className="mt-4 border border-rule max-h-[640px] overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="py-12 text-center font-mono text-[13px] text-text-muted">
            No activity in this period.
          </div>
        ) : (
          <ol className="divide-y divide-rule">
            {filtered.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

// Maps an event kind to a drawer target. Returns null for kinds without a
// drawer (deploy) — those rows render non-interactively per spec.
function drawerTargetFor(
  event: ActivityEvent,
): { type: DrawerType; id: string } | null {
  switch (event.kind) {
    case "pr-merged":
    case "pr-opened":
    case "review-submitted":
      return { type: "pr", id: event.prId };
    case "incident-started":
    case "incident-resolved":
      return { type: "incident", id: event.incidentId };
    case "deploy":
      return null;
  }
}

function EventRow({ event }: { event: ActivityEvent }) {
  const actor = engineersById[event.actorId];
  const actorName = actor?.name ?? event.actorId;
  const v = visualFor(event);
  const Icon = v.icon;
  const openDrawer = useDrawerStore((s) => s.open);

  const target = drawerTargetFor(event);
  const interactive = target !== null;

  const rowClass = interactive
    ? "flex items-center gap-3 px-3 py-2.5 hover:bg-bg-raised transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
    : "flex items-center gap-3 px-3 py-2.5";

  // Deploy rows use text-text-faint to visually signal "informational, not
  // interactive" — no drawer target exists for deploys.
  const actorClass = interactive ? "text-text-primary" : "text-text-faint";
  const verbClass = interactive ? "text-text-muted" : "text-text-faint";
  const objectClass = interactive ? "text-text-primary" : "text-text-faint";

  function handleActivate(): void {
    if (target) openDrawer(target.type, target.id);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLLIElement>): void {
    if (!interactive) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleActivate();
    }
  }

  return (
    <li
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? handleActivate : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
      className={rowClass}
    >
      <time
        className="font-mono text-[11px] tabular-nums text-text-muted w-12 shrink-0"
        dateTime={event.timestamp}
      >
        {formatEventTime(event.timestamp)}
      </time>
      <Icon size={14} aria-hidden className={`shrink-0 ${v.iconColor}`} />
      <div className="min-w-0 flex-1 font-mono text-[12px]">
        <span className={actorClass}>{actorName}</span>{" "}
        <span className={verbClass}>{v.verb}</span>{" "}
        <span className={`${objectClass} truncate`}>{v.object}</span>
      </div>
    </li>
  );
}
