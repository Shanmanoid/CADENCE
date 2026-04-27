export type TeamId = "platform" | "product";

export type EngineerRole = "junior" | "mid" | "senior" | "staff" | "em";

export type ServiceName =
  | "gateway"
  | "auth-service"
  | "billing-api"
  | "frontend-web"
  | "mobile-api"
  | "data-pipeline";

export type PRState = "open" | "merged" | "closed";

export type IncidentSeverity = "p1" | "p2" | "p3" | "p4";

export interface Engineer {
  id: string;
  name: string;
  initials: string;
  role: EngineerRole;
  team: TeamId;
  joinedAt: string;
}

export interface PR {
  id: string;
  number: number;
  title: string;
  authorId: string;
  reviewerIds: string[];
  openedAt: string;
  mergedAt: string | null;
  closedAt: string | null;
  additions: number;
  deletions: number;
  reviewDurationHours: number | null;
  state: PRState;
}

export interface Incident {
  id: string;
  severity: IncidentSeverity;
  service: ServiceName;
  startedAt: string;
  acknowledgedAt: string;
  resolvedAt: string;
  onCallEngineerId: string;
  summary: string;
}

export interface OnCallShift {
  id: string;
  engineerId: string;
  startsAt: string;
  endsAt: string;
}

export interface DailyMetrics {
  engineerId: string;
  date: string;
  prsOpened: number;
  prsReviewed: number;
  incidentsHandled: number;
  hoursOnCall: number;
  workloadScore: number;
}

export type ActivityEvent =
  | {
      kind: "pr-merged";
      id: string;
      timestamp: string;
      actorId: string;
      prId: string;
      prNumber: number;
      prTitle: string;
    }
  | {
      kind: "pr-opened";
      id: string;
      timestamp: string;
      actorId: string;
      prId: string;
      prNumber: number;
      prTitle: string;
    }
  | {
      kind: "incident-started";
      id: string;
      timestamp: string;
      actorId: string;
      incidentId: string;
      severity: IncidentSeverity;
      service: ServiceName;
    }
  | {
      kind: "incident-resolved";
      id: string;
      timestamp: string;
      actorId: string;
      incidentId: string;
      service: ServiceName;
    }
  | {
      kind: "review-submitted";
      id: string;
      timestamp: string;
      actorId: string;
      prId: string;
      prNumber: number;
      prTitle: string;
    }
  | {
      kind: "deploy";
      id: string;
      timestamp: string;
      actorId: string;
      service: ServiceName;
    };
