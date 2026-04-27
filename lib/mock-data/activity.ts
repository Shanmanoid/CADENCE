import type { ActivityEvent } from "../types";
import { prs } from "./prs";
import { incidents } from "./incidents";
import { createRng, pick, weightedPick, SEED } from "./seed";
import { engineers } from "./engineers";
import { SERVICES, TODAY, DAY_MS } from "./constants";

const ACTIVITY_LIMIT = 50;
const DEPLOY_WINDOW_DAYS = 30;
const DEPLOYS_PER_WINDOW = 45;

const DEPLOY_AUTHOR_WEIGHTS = engineers.map((e) => {
  switch (e.role) {
    case "staff":
      return 1.5;
    case "senior":
      return 1.3;
    case "mid":
      return 1.0;
    case "junior":
      return 0.5;
    case "em":
      return 0.3;
  }
});

function generateActivity(): ActivityEvent[] {
  const events: ActivityEvent[] = [];

  for (const pr of prs) {
    events.push({
      kind: "pr-opened",
      id: `pr-opened-${pr.id}`,
      timestamp: pr.openedAt,
      actorId: pr.authorId,
      prId: pr.id,
      prNumber: pr.number,
      prTitle: pr.title,
    });

    if (pr.mergedAt !== null) {
      events.push({
        kind: "pr-merged",
        id: `pr-merged-${pr.id}`,
        timestamp: pr.mergedAt,
        actorId: pr.authorId,
        prId: pr.id,
        prNumber: pr.number,
        prTitle: pr.title,
      });
      // One synthetic review submission shortly before merge.
      const mergeMs = Date.parse(pr.mergedAt);
      const reviewMs = mergeMs - 60 * 60 * 1000;
      const firstReviewer = pr.reviewerIds[0];
      if (firstReviewer) {
        events.push({
          kind: "review-submitted",
          id: `review-${pr.id}`,
          timestamp: new Date(reviewMs).toISOString(),
          actorId: firstReviewer,
          prId: pr.id,
          prNumber: pr.number,
          prTitle: pr.title,
        });
      }
    }
  }

  for (const inc of incidents) {
    events.push({
      kind: "incident-started",
      id: `incident-started-${inc.id}`,
      timestamp: inc.startedAt,
      actorId: inc.onCallEngineerId,
      incidentId: inc.id,
      severity: inc.severity,
      service: inc.service,
    });
    events.push({
      kind: "incident-resolved",
      id: `incident-resolved-${inc.id}`,
      timestamp: inc.resolvedAt,
      actorId: inc.onCallEngineerId,
      incidentId: inc.id,
      service: inc.service,
    });
  }

  const rng = createRng(SEED ^ 0x03);
  const deployWindowMs = DEPLOY_WINDOW_DAYS * DAY_MS;
  for (let i = 0; i < DEPLOYS_PER_WINDOW; i++) {
    const service = pick(SERVICES, rng);
    const offsetMs = rng() * deployWindowMs;
    const ts = new Date(TODAY.getTime() - offsetMs).toISOString();
    const actor = weightedPick(engineers, DEPLOY_AUTHOR_WEIGHTS, rng);
    events.push({
      kind: "deploy",
      id: `deploy-${i}`,
      timestamp: ts,
      actorId: actor.id,
      service,
    });
  }

  events.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  return events.slice(0, ACTIVITY_LIMIT);
}

export const activity: ActivityEvent[] = generateActivity();
