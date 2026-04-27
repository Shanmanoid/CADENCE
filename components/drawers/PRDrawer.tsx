"use client";

import { useMemo } from "react";
import type { PR } from "../../lib/types";
import { prs, engineersById } from "../../lib/mock-data";
import { TODAY } from "../../lib/mock-data/constants";
import { MiniAvatar } from "../ui/MiniAvatar";
import { DrawerSection } from "../ui/Drawer";
import { useDrawerStore } from "../../lib/drawer-store";
import {
  generateCommits,
  generateReviewActivity,
} from "../../lib/drawers/mock-generators";
import { createRng, hashString } from "../../lib/mock-data/seed";

const SERVICE_TOKENS = [
  "auth",
  "gateway",
  "billing",
  "frontend",
  "mobile",
  "data",
  "checkout",
  "webhook",
  "pagination",
  "rate",
  "report",
];

function inferService(title: string): string | null {
  const lower = title.toLowerCase();
  for (const tok of SERVICE_TOKENS) {
    if (lower.includes(tok)) return tok;
  }
  return null;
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

function formatMinutesAgo(min: number): string {
  if (min < 60) return `${min}m ago`;
  const h = min / 60;
  if (h < 24) return `${Math.floor(h)}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

type ReviewerStatus = "Approved" | "Requested changes" | "Pending";

function reviewerStatus(prId: string, reviewerId: string): ReviewerStatus {
  const rng = createRng(hashString(`${prId}:${reviewerId}`) ^ 0x07);
  const r = rng();
  if (r < 0.55) return "Approved";
  if (r < 0.8) return "Requested changes";
  return "Pending";
}

const STATE_STYLES: Record<PR["state"], { label: string; className: string }> =
  {
    open: {
      label: "Open",
      className: "border-info text-info",
    },
    merged: {
      label: "Merged",
      className: "border-accent text-accent",
    },
    closed: {
      label: "Closed",
      className: "border-text-muted text-text-muted",
    },
  };

const STATUS_COLOR: Record<ReviewerStatus, string> = {
  Approved: "text-accent",
  "Requested changes": "text-critical",
  Pending: "text-text-muted",
};

interface Props {
  prId: string;
}

export function PRDrawer({ prId }: Props) {
  const pr = prs.find((p) => p.id === prId);
  const open = useDrawerStore((s) => s.open);

  const commits = useMemo(() => (pr ? generateCommits(pr.id) : []), [pr]);
  const reviewEvents = useMemo(
    () => (pr ? generateReviewActivity(pr.id, pr.reviewerIds) : []),
    [pr],
  );

  if (!pr) {
    return (
      <div className="p-4 font-mono text-[13px] text-text-muted">
        PR {prId} not found.
      </div>
    );
  }

  const author = engineersById[pr.authorId];
  const state = STATE_STYLES[pr.state];
  const service = inferService(pr.title);

  return (
    <div>
      <section className="px-4 py-5">
        <div className="font-mono text-[14px] text-text-primary leading-snug">
          {pr.title}
        </div>
        <div className="mt-2 flex items-center gap-3 font-mono text-[11px] tabular-nums">
          <span className="text-text-faint">#{pr.number}</span>
          <span
            className={`inline-block px-2 py-0.5 border tracking-[0.12em] uppercase text-[10px] ${state.className}`}
          >
            {state.label}
          </span>
          <span className="text-text-muted">
            <span className="text-accent">+{pr.additions}</span>
            {" / "}
            <span className="text-critical">−{pr.deletions}</span>
          </span>
        </div>
      </section>

      <DrawerSection label="Meta">
        <dl className="font-mono text-[12px] grid grid-cols-[100px_1fr] gap-y-2">
          <dt className="text-text-muted">Author</dt>
          <dd>
            <button
              type="button"
              onClick={() => open("engineer", pr.authorId)}
              className="inline-flex items-center gap-2 text-text-primary hover:text-accent transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
            >
              <MiniAvatar initials={author?.initials ?? "?"} size={16} />
              {author?.name ?? pr.authorId}
            </button>
          </dd>

          <dt className="text-text-muted">Opened</dt>
          <dd className="text-text-primary tabular-nums">
            {formatRelative(pr.openedAt)}
          </dd>

          {pr.mergedAt && (
            <>
              <dt className="text-text-muted">Merged</dt>
              <dd className="text-text-primary tabular-nums">
                {formatRelative(pr.mergedAt)}
              </dd>
            </>
          )}

          {service && (
            <>
              <dt className="text-text-muted">Area</dt>
              <dd className="text-text-primary">{service}</dd>
            </>
          )}

          {pr.reviewDurationHours !== null && (
            <>
              <dt className="text-text-muted">Review time</dt>
              <dd className="text-text-primary tabular-nums">
                {pr.reviewDurationHours.toFixed(1)}h
              </dd>
            </>
          )}
        </dl>
      </DrawerSection>

      <DrawerSection label="Reviewers">
        {pr.reviewerIds.length === 0 ? (
          <div className="font-mono text-[12px] text-text-muted">
            No reviewers assigned.
          </div>
        ) : (
          <ol className="divide-y divide-rule border border-rule">
            {pr.reviewerIds.map((rid) => {
              const reviewer = engineersById[rid];
              const status = reviewerStatus(pr.id, rid);
              return (
                <li key={rid}>
                  <button
                    type="button"
                    onClick={() => open("engineer", rid)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-bg-elevated focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
                  >
                    <MiniAvatar initials={reviewer?.initials ?? "?"} size={16} />
                    <span className="font-mono text-[12px] text-text-primary flex-1 truncate">
                      {reviewer?.name ?? rid}
                    </span>
                    <span
                      className={`font-mono text-[10px] tracking-[0.12em] uppercase ${STATUS_COLOR[status]}`}
                    >
                      {status}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </DrawerSection>

      <DrawerSection label="Commits">
        {commits.length === 0 ? (
          <div className="font-mono text-[12px] text-text-muted">
            No commits.
          </div>
        ) : (
          <ol className="divide-y divide-rule border border-rule">
            {commits.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 px-3 py-2 font-mono text-[11px]"
              >
                <span className="text-text-faint tabular-nums">{c.sha}</span>
                <span className="text-text-primary truncate flex-1">
                  {c.message}
                </span>
                <span className="text-text-muted tabular-nums">
                  {formatMinutesAgo(c.minutesAgo)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </DrawerSection>

      <DrawerSection label="Review activity">
        {reviewEvents.length === 0 ? (
          <div className="font-mono text-[12px] text-text-muted">
            No reviews yet.
          </div>
        ) : (
          <ol className="divide-y divide-rule border border-rule">
            {reviewEvents.map((e) => (
              <li
                key={e.id}
                className="flex items-center gap-3 px-3 py-2 font-mono text-[11px]"
              >
                <span className="text-text-muted tabular-nums w-16 shrink-0">
                  {formatMinutesAgo(e.minutesAgo)}
                </span>
                <span className="text-text-primary">{e.actorName}</span>
                <span className="text-text-muted">{e.verb}</span>
              </li>
            ))}
          </ol>
        )}
      </DrawerSection>
    </div>
  );
}
