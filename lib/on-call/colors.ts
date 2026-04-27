import { hashString } from "../mock-data/seed";

export type ColorToken =
  | "accent"
  | "warning"
  | "info"
  | "critical"
  | "text-muted";

export const COLOR_ROTATION: readonly ColorToken[] = [
  "accent",
  "warning",
  "info",
  "critical",
  "text-muted",
];

// Tailwind classes for shift-bar tinted backgrounds. Full strings (not
// dynamically constructed) so Tailwind's class scanner picks them up.
export const BG_TINT: Record<ColorToken, string> = {
  accent: "bg-accent/30",
  warning: "bg-warning/30",
  info: "bg-info/30",
  critical: "bg-critical/30",
  "text-muted": "bg-text-muted/25",
};

// Stable per-engineer color via id hash. Same engineer always maps to same
// color across /overview on-call timeline and /on-call calendar.
export function colorForEngineer(id: string): ColorToken {
  return COLOR_ROTATION[hashString(id) % COLOR_ROTATION.length]!;
}
