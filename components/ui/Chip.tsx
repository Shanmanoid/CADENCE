interface ChipProps {
  label: string;
  active: boolean;
  onClick: () => void;
}

export function Chip({ label, active, onClick }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] uppercase border transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong ${
        active
          ? "bg-bg-raised text-text-primary border-rule-strong"
          : "bg-transparent text-text-muted border-rule hover:text-text-primary"
      }`}
    >
      {label}
    </button>
  );
}
