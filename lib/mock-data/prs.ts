import type { PR, EngineerRole, PRState } from "../types";
import { createRng, logNormal, range, rangeFloat, weightedPick, SEED } from "./seed";
import { engineers } from "./engineers";
import { TODAY, HISTORY_START, DAY_MS } from "./constants";

const TOTAL_PRS = 600;
const FIRST_PR_NUMBER = 4001;

const AUTHOR_WEIGHT: Record<EngineerRole, number> = {
  junior: 0.7,
  mid: 1.0,
  senior: 1.2,
  staff: 1.5,
  em: 0.3,
};

const REVIEW_WEIGHT: Record<EngineerRole, number> = {
  junior: 0.5,
  mid: 0.9,
  senior: 1.1,
  staff: 1.3,
  em: 1.8,
};

const FIX = [
  "race condition in checkout",
  "null pointer in user lookup",
  "flaky e2e auth test",
  "memory leak in websocket handler",
  "off-by-one in pagination cursor",
  "timezone drift in report generator",
  "crash on empty search query",
  "stale cache after profile update",
  "broken redirect after SSO callback",
  "double-charge in retry path",
  "incorrect error code for rate-limited requests",
  "wrong timezone in digest email",
  "nullable avatar URL crashes settings page",
  "slow query on audit log page",
  "duplicate webhook delivery",
];
const FEAT = [
  "paginate user list",
  "add retry middleware",
  "export CSV endpoint",
  "soft-delete accounts",
  "bulk import via signed URL",
  "dark mode toggle",
  "2FA enrollment flow",
  "audit log viewer",
  "rate-limited webhook receiver",
  "per-team dashboard filters",
  "command palette",
  "bulk edit for admin users",
  "PR status badge in user profile",
  "service health widget",
  "on-call handoff summary",
];
const CHORE = [
  "bump deps",
  "update typescript to 5.6",
  "consolidate logging",
  "remove dead code paths",
  "enable stricter lint rules",
  "split monolithic config",
  "remove unused feature flags",
  "bump node to 22",
];
const REFACTOR = [
  "extract auth validation",
  "simplify rate limiter",
  "dedupe error formatters",
  "replace moment with date-fns",
  "consolidate http client usage",
  "flatten nested reducers",
];
const DOCS = [
  "update api.md",
  "fix typo in README",
  "add architecture diagram",
  "document feature flags",
  "expand on-call runbook",
];

type Prefix = "fix" | "feat" | "chore" | "refactor" | "docs";
const PREFIX_POOL: { prefix: Prefix; bodies: string[]; weight: number }[] = [
  { prefix: "fix",      bodies: FIX,      weight: 35 },
  { prefix: "feat",     bodies: FEAT,     weight: 30 },
  { prefix: "chore",    bodies: CHORE,    weight: 15 },
  { prefix: "refactor", bodies: REFACTOR, weight: 10 },
  { prefix: "docs",     bodies: DOCS,     weight: 10 },
];

function generatePRs(): PR[] {
  const rng = createRng(SEED ^ 0x01);
  const result: PR[] = [];
  const totalWindowMs = TODAY.getTime() - HISTORY_START.getTime();
  const authorWeights = engineers.map((e) => AUTHOR_WEIGHT[e.role]);
  const prefixItems = PREFIX_POOL;
  const prefixWeights = PREFIX_POOL.map((p) => p.weight);

  for (let i = 0; i < TOTAL_PRS; i++) {
    const author = weightedPick(engineers, authorWeights, rng);

    // Two-stage sampling: pick state by age-independent weighted roll, then
    // for state=open sample openedMs from a tiered age distribution (recent
    // PRs dominate open queue). Merged/closed PRs uniform over 180d.
    const stateRoll = rng();
    let state: PRState;
    if (stateRoll < 0.11) state = "open";
    else if (stateRoll < 0.85) state = "merged";
    else state = "closed";

    let openedMs: number;
    if (state === "open") {
      const tier = rng();
      let minAgeMs: number;
      let maxAgeMs: number;
      if (tier < 0.30) {
        minAgeMs = 0;
        maxAgeMs = 7 * DAY_MS;
      } else if (tier < 0.70) {
        minAgeMs = 7 * DAY_MS;
        maxAgeMs = 30 * DAY_MS;
      } else if (tier < 0.90) {
        minAgeMs = 30 * DAY_MS;
        maxAgeMs = 90 * DAY_MS;
      } else {
        minAgeMs = 90 * DAY_MS;
        maxAgeMs = 180 * DAY_MS;
      }
      const ageMs = minAgeMs + rng() * (maxAgeMs - minAgeMs);
      openedMs = TODAY.getTime() - ageMs;
    } else {
      openedMs = HISTORY_START.getTime() + rng() * totalWindowMs;
    }
    const openedAt = new Date(openedMs).toISOString();

    const sameTeamPool = engineers.filter(
      (e) => e.team === author.team && e.id !== author.id,
    );
    const otherTeamPool = engineers.filter((e) => e.team !== author.team);

    const reviewerCount = range(rng, 1, 3);
    const reviewerIds: string[] = [];
    for (let r = 0; r < reviewerCount; r++) {
      const sameTeamPreferred = rng() < 0.75;
      const pool = (sameTeamPreferred ? sameTeamPool : otherTeamPool).filter(
        (e) => !reviewerIds.includes(e.id),
      );
      const fallback = (sameTeamPreferred ? otherTeamPool : sameTeamPool).filter(
        (e) => !reviewerIds.includes(e.id),
      );
      const candidates = pool.length > 0 ? pool : fallback;
      if (candidates.length === 0) break;
      const picked = weightedPick(
        candidates,
        candidates.map((e) => REVIEW_WEIGHT[e.role]),
        rng,
      );
      reviewerIds.push(picked.id);
    }

    const additions = Math.max(1, Math.round(logNormal(rng, 4.0, 1.2)));
    const deletions = Math.max(0, Math.round(logNormal(rng, 3.2, 1.2)));

    const reviewDurationHoursRaw = logNormal(rng, 2.5, 1.0);
    const reviewDurationHours = Math.round(reviewDurationHoursRaw * 10) / 10;

    let mergedAt: string | null = null;
    let closedAt: string | null = null;
    let finalReviewDuration: number | null = reviewDurationHours;

    if (state === "merged") {
      const mergedMs = openedMs + reviewDurationHours * 60 * 60 * 1000;
      if (mergedMs > TODAY.getTime()) {
        state = "open";
        finalReviewDuration = null;
      } else {
        mergedAt = new Date(mergedMs).toISOString();
      }
    } else if (state === "closed") {
      const closeHours = reviewDurationHours + rangeFloat(rng, 2, 48);
      const closedMs = openedMs + closeHours * 60 * 60 * 1000;
      if (closedMs > TODAY.getTime()) {
        state = "open";
        finalReviewDuration = null;
      } else {
        closedAt = new Date(closedMs).toISOString();
      }
    } else {
      finalReviewDuration = null;
    }

    const prefix = weightedPick(prefixItems, prefixWeights, rng);
    const body = prefix.bodies[range(rng, 0, prefix.bodies.length - 1)]!;
    const title = `${prefix.prefix}: ${body}`;

    const number = FIRST_PR_NUMBER + i;
    result.push({
      id: `PR-${number}`,
      number,
      title,
      authorId: author.id,
      reviewerIds,
      openedAt,
      mergedAt,
      closedAt,
      additions,
      deletions,
      reviewDurationHours: finalReviewDuration,
      state,
    });
  }

  result.sort((a, b) => Date.parse(a.openedAt) - Date.parse(b.openedAt));
  return result;
}

export const prs: PR[] = generatePRs();
