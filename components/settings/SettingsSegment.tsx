import type { ReactNode } from "react";

interface Props {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}

// Larger than table-filter Chip (px-4 py-2 vs px-3 py-1.5) so settings
// primary controls read as standalone choices, not inline filters.
export function SettingsSegment({ active, onClick, children }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`px-4 py-2 font-mono text-[12px] tracking-[0.08em] uppercase border transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong ${
        active
          ? "bg-bg-raised text-text-primary border-rule-strong"
          : "bg-transparent text-text-muted border-rule hover:text-text-primary"
      }`}
    >
      {children}
    </button>
  );
}
