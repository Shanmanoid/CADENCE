import { createRng, hashString, pick, range, weightedPick } from "../mock-data/seed";
import { engineersById } from "../mock-data/engineers";

export interface Commit {
  id: string;
  sha: string;
  message: string;
  minutesAgo: number;
}

export interface ReviewActivityEvent {
  id: string;
  actorName: string;
  verb: "approved" | "requested changes" | "commented" | "re-requested review";
  minutesAgo: number;
}

export interface IncidentUpdate {
  id: string;
  minutesAfterStart: number;
  actorName: string;
  message: string;
}

const COMMIT_MESSAGES = [
  "fix typo in validator",
  "add missing null check",
  "update test fixtures",
  "refactor query builder",
  "bump dependency versions",
  "tighten type constraints",
  "address review comments",
  "improve error message",
  "inline deprecated helper",
  "cover edge case in pagination",
  "drop dead branch",
  "rename config key",
] as const;

const REVIEW_VERBS: ReviewActivityEvent["verb"][] = [
  "approved",
  "requested changes",
  "commented",
  "re-requested review",
];
const REVIEW_WEIGHTS = [30, 20, 40, 10];

const INCIDENT_UPDATES = [
  "acknowledged",
  "paging secondary on-call",
  "rolling back last deploy",
  "service restarted, monitoring",
  "traffic shifted to healthy zone",
  "root cause identified: config drift",
  "RCA pending",
  "incident resolved",
] as const;

function sevenHexChars(seed: number): string {
  const rng = createRng(seed);
  let s = "";
  for (let i = 0; i < 7; i++) {
    const n = Math.floor(rng() * 16);
    s += n.toString(16);
  }
  return s;
}

export function generateCommits(prId: string, baseSeed = 0x03): Commit[] {
  const rng = createRng(hashString(prId) ^ baseSeed);
  const count = range(rng, 3, 5);
  const result: Commit[] = [];
  let cursorMinutes = 0;
  for (let i = 0; i < count; i++) {
    cursorMinutes += range(rng, 45, 6 * 60);
    result.push({
      id: `commit-${prId}-${i}`,
      sha: sevenHexChars(hashString(prId) ^ (i + 1) ^ baseSeed),
      message: pick(COMMIT_MESSAGES, rng),
      minutesAgo: cursorMinutes,
    });
  }
  // Oldest commit last visually (chronological bottom-up feel).
  return result.reverse();
}

export function generateReviewActivity(
  prId: string,
  reviewerIds: readonly string[],
): ReviewActivityEvent[] {
  if (reviewerIds.length === 0) return [];
  const rng = createRng(hashString(prId) ^ 0x04);
  const count = range(rng, 2, Math.min(4, reviewerIds.length + 1));
  const result: ReviewActivityEvent[] = [];
  let cursorMinutes = 0;
  for (let i = 0; i < count; i++) {
    cursorMinutes += range(rng, 30, 4 * 60);
    const reviewerId = reviewerIds[i % reviewerIds.length]!;
    const reviewer = engineersById[reviewerId];
    const verb = weightedPick(REVIEW_VERBS, REVIEW_WEIGHTS, rng);
    result.push({
      id: `review-${prId}-${i}`,
      actorName: reviewer?.name ?? reviewerId,
      verb,
      minutesAgo: cursorMinutes,
    });
  }
  return result;
}

export function generateIncidentUpdates(
  incidentId: string,
  onCallEngineerId: string,
  totalMinutes: number,
): IncidentUpdate[] {
  const rng = createRng(hashString(incidentId) ^ 0x05);
  const count = range(rng, 3, 5);
  const result: IncidentUpdate[] = [];
  const engineer = engineersById[onCallEngineerId];
  const engineerName = engineer?.name ?? onCallEngineerId;
  // Distribute updates across the [0, totalMinutes] span, monotonically.
  for (let i = 0; i < count; i++) {
    const frac = (i + 1) / (count + 1);
    const jitter = (rng() - 0.5) * 0.1;
    const minutesAfter = Math.max(
      0,
      Math.min(totalMinutes - 1, Math.round((frac + jitter) * totalMinutes)),
    );
    result.push({
      id: `update-${incidentId}-${i}`,
      minutesAfterStart: minutesAfter,
      actorName: engineerName,
      message: INCIDENT_UPDATES[i % INCIDENT_UPDATES.length]!,
    });
  }
  result.sort((a, b) => a.minutesAfterStart - b.minutesAfterStart);
  return result;
}
