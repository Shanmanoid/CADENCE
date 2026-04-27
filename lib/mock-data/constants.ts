import type { ServiceName } from "../types";

export const TODAY_ISO = "2026-04-24T00:00:00.000Z";
export const DAYS_HISTORY = 180;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const TODAY = new Date(TODAY_ISO);
export const HISTORY_START = new Date(TODAY.getTime() - DAYS_HISTORY * DAY_MS);

export const SERVICES: ServiceName[] = [
  "gateway",
  "auth-service",
  "billing-api",
  "frontend-web",
  "mobile-api",
  "data-pipeline",
];
