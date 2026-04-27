import {
  engineers,
  prs,
  incidents,
  onCallShifts,
  dailyMetrics,
  activity,
  SEED,
  HISTORY_START,
  TODAY,
} from "../lib/mock-data/index";

let failed = 0;
let passed = 0;

function assert(cond: boolean, msg: string): void {
  if (cond) {
    passed++;
    console.log(`  OK    ${msg}`);
  } else {
    failed++;
    console.error(`  FAIL  ${msg}`);
  }
}

function inRange(n: number, lo: number, hi: number): boolean {
  return n >= lo && n <= hi;
}

function timestampInWindow(iso: string): boolean {
  const t = Date.parse(iso);
  return t >= HISTORY_START.getTime() && t <= TODAY.getTime();
}

console.log("\n=== Cadence mock data validation ===\n");

console.log("[counts]");
assert(engineers.length === 12, `engineers.length === 12 (got ${engineers.length})`);
assert(inRange(prs.length, 550, 650), `prs.length in [550, 650] (got ${prs.length})`);
assert(
  inRange(incidents.length, 130, 170),
  `incidents.length in [130, 170] (got ${incidents.length})`,
);
assert(
  inRange(onCallShifts.length, 24, 30),
  `onCallShifts.length in [24, 30] (got ${onCallShifts.length})`,
);
assert(
  dailyMetrics.length === 12 * 180,
  `dailyMetrics.length === 2160 (got ${dailyMetrics.length})`,
);
assert(activity.length === 50, `activity.length === 50 (got ${activity.length})`);

console.log("\n[yunus]");
const yunus = engineers.find((e) => e.id === "yunus-h");
assert(yunus !== undefined, "yunus-h present in engineers");
assert(yunus?.role === "em", `yunus role === "em" (got ${yunus?.role})`);
assert(yunus?.team === "platform", `yunus team === "platform" (got ${yunus?.team})`);

console.log("\n[seed]");
assert(SEED === 0xcadece, `SEED === 0xCADECE (got 0x${SEED.toString(16)})`);

console.log("\n[timestamp windows]");
const prOutOfWindow = prs.filter((p) => !timestampInWindow(p.openedAt));
assert(
  prOutOfWindow.length === 0,
  `all PR openedAt in [${HISTORY_START.toISOString()}, ${TODAY.toISOString()}] (${prOutOfWindow.length} out)`,
);
const incOutOfWindow = incidents.filter((i) => !timestampInWindow(i.startedAt));
assert(
  incOutOfWindow.length === 0,
  `all incident startedAt in window (${incOutOfWindow.length} out)`,
);

console.log("\n[distribution sanity]");
const mergedPRs = prs.filter((p) => p.state === "merged");
const openPRs = prs.filter((p) => p.state === "open");
const closedPRs = prs.filter((p) => p.state === "closed");
console.log(
  `  info  PR states: merged=${mergedPRs.length} open=${openPRs.length} closed=${closedPRs.length}`,
);
assert(
  mergedPRs.length > openPRs.length && mergedPRs.length > closedPRs.length,
  "merged PRs dominate state distribution",
);

const sevCount: Record<string, number> = { p1: 0, p2: 0, p3: 0, p4: 0 };
for (const inc of incidents) sevCount[inc.severity]!++;
console.log(
  `  info  severities: p1=${sevCount.p1} p2=${sevCount.p2} p3=${sevCount.p3} p4=${sevCount.p4}`,
);
assert(
  sevCount.p3! > sevCount.p1! && sevCount.p4! > sevCount.p2!,
  "p3 dominates p1; p4 dominates p2 (skew per spec)",
);

console.log("\n[yunus signature]");
const yunusPRs = prs.filter((p) => p.authorId === "yunus-h");
const yunusReviews = prs.filter((p) => p.reviewerIds.includes("yunus-h"));
const otherAuthorAvg =
  prs.filter((p) => p.authorId !== "yunus-h").length / (engineers.length - 1);
console.log(
  `  info  yunus PRs authored=${yunusPRs.length} reviewed=${yunusReviews.length} (other-avg authored=${otherAuthorAvg.toFixed(1)})`,
);
assert(
  yunusPRs.length < otherAuthorAvg,
  "yunus authors fewer PRs than average engineer (EM signature)",
);

console.log("\n[incident ack/resolve ordering]");
const badOrder = incidents.filter(
  (i) =>
    Date.parse(i.acknowledgedAt) < Date.parse(i.startedAt) ||
    Date.parse(i.resolvedAt) <= Date.parse(i.acknowledgedAt),
);
assert(
  badOrder.length === 0,
  `all incidents: started <= acknowledged < resolved (${badOrder.length} bad)`,
);

console.log("\n[daily metrics coverage]");
const uniqueEngineerDays = new Set(
  dailyMetrics.map((d) => `${d.engineerId}|${d.date}`),
);
assert(
  uniqueEngineerDays.size === 12 * 180,
  `unique (engineer, date) pairs === 2160 (got ${uniqueEngineerDays.size})`,
);

console.log("\n[activity ordering]");
const sortedDesc = [...activity].every((e, idx, arr) =>
  idx === 0 ? true : Date.parse(e.timestamp) <= Date.parse(arr[idx - 1]!.timestamp),
);
assert(sortedDesc, "activity sorted by timestamp desc");

console.log(`\n=== ${passed} passed, ${failed} failed ===\n`);
process.exit(failed === 0 ? 0 : 1);
