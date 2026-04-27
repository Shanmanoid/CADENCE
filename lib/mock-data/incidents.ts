import type { Incident, IncidentSeverity, ServiceName } from "../types";
import { createRng, logNormal, pick, weightedPick, SEED } from "./seed";
import { SERVICES, HISTORY_START, TODAY } from "./constants";
import { findShiftAt, onCallShifts } from "./on-call-shifts";

const TOTAL_INCIDENTS = 150;

const SEVERITIES: IncidentSeverity[] = ["p1", "p2", "p3", "p4"];
const SEVERITY_WEIGHTS = [5, 15, 50, 30];

// minutes, for logNormal(mu, sigma); median = exp(mu)
const ACK_PARAMS: Record<IncidentSeverity, { mu: number; sigma: number }> = {
  p1: { mu: Math.log(5),   sigma: 0.5 },
  p2: { mu: Math.log(15),  sigma: 0.6 },
  p3: { mu: Math.log(45),  sigma: 0.7 },
  p4: { mu: Math.log(120), sigma: 0.8 },
};

const RESOLVE_PARAMS: Record<IncidentSeverity, { mu: number; sigma: number }> = {
  p1: { mu: Math.log(60),  sigma: 0.6 },
  p2: { mu: Math.log(90),  sigma: 0.7 },
  p3: { mu: Math.log(180), sigma: 0.8 },
  p4: { mu: Math.log(480), sigma: 0.9 },
};

const SUMMARIES: Record<ServiceName, string[]> = {
  gateway: [
    "gateway latency spike p99",
    "gateway 5xx surge from us-east",
    "gateway connection pool exhausted",
    "gateway TLS handshake failures",
  ],
  "auth-service": [
    "auth-service 500s on token refresh",
    "auth-service slow session lookup",
    "auth-service OAuth callback timeouts",
    "auth-service rate limiter misconfigured",
  ],
  "billing-api": [
    "billing-api webhook retries stuck",
    "billing-api Stripe sync lag",
    "billing-api invoice PDF generation failing",
    "billing-api currency conversion stale",
  ],
  "frontend-web": [
    "frontend-web bundle ship broken",
    "frontend-web CSP blocking analytics",
    "frontend-web CLS regression on /pricing",
    "frontend-web service worker cache poisoned",
  ],
  "mobile-api": [
    "mobile-api rate limit false positive",
    "mobile-api push delivery delays",
    "mobile-api deprecated endpoint still called",
    "mobile-api JWT signature mismatch",
  ],
  "data-pipeline": [
    "data-pipeline backfill stalled",
    "data-pipeline Kafka consumer lag",
    "data-pipeline schema drift in events table",
    "data-pipeline nightly job OOM",
  ],
};

function generateIncidents(): Incident[] {
  const rng = createRng(SEED ^ 0x02);
  const result: Incident[] = [];

  const windowMs = TODAY.getTime() - HISTORY_START.getTime();

  for (let i = 0; i < TOTAL_INCIDENTS; i++) {
    const severity = weightedPick(SEVERITIES, SEVERITY_WEIGHTS, rng);
    const service = pick(SERVICES, rng);

    const startedMs = HISTORY_START.getTime() + rng() * windowMs;

    const ack = ACK_PARAMS[severity];
    const ackMinutes = logNormal(rng, ack.mu, ack.sigma);
    const acknowledgedMs = startedMs + ackMinutes * 60 * 1000;

    const res = RESOLVE_PARAMS[severity];
    const resolveMinutes = logNormal(rng, res.mu, res.sigma);
    const resolvedMs = acknowledgedMs + resolveMinutes * 60 * 1000;

    // If resolvedMs falls past TODAY, clamp to TODAY-1min (still resolved for mock simplicity).
    const clampedResolvedMs = Math.min(resolvedMs, TODAY.getTime() - 60 * 1000);
    const clampedAcknowledgedMs = Math.min(
      acknowledgedMs,
      clampedResolvedMs - 60 * 1000,
    );

    const shift = findShiftAt(startedMs);
    const onCallEngineerId = shift
      ? shift.engineerId
      : onCallShifts[0]!.engineerId;

    const summaryPool = SUMMARIES[service];
    const summary = summaryPool[Math.floor(rng() * summaryPool.length)]!;

    result.push({
      id: `INC-${String(i + 1).padStart(4, "0")}`,
      severity,
      service,
      startedAt: new Date(startedMs).toISOString(),
      acknowledgedAt: new Date(clampedAcknowledgedMs).toISOString(),
      resolvedAt: new Date(clampedResolvedMs).toISOString(),
      onCallEngineerId,
      summary,
    });
  }

  result.sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  return result;
}

export const incidents: Incident[] = generateIncidents();
