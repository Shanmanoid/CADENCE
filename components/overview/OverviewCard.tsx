import { Sparkline } from "./Sparkline";
import type { Delta, GoodDirection } from "../../lib/metrics/config";

interface Props {
  label: string;
  value: string;
  unit: string;
  delta: Delta;
  sparkline: number[];
  isActive: boolean;
  onClick: () => void;
  goodDirection: GoodDirection;
}

export function OverviewCard({
  label,
  value,
  unit,
  delta,
  sparkline,
  isActive,
  onClick,
  goodDirection,
}: Props) {
  const deltaColorClass =
    delta.direction === "flat"
      ? "text-text-muted"
      : delta.direction === goodDirection
        ? "text-accent"
        : "text-critical";

  const arrow =
    delta.direction === "up" ? "↑" : delta.direction === "down" ? "↓" : "→";

  const deltaText =
    delta.direction === "flat"
      ? "0.0%"
      : `${delta.value > 0 ? "+" : ""}${delta.value.toFixed(1)}%`;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={`group text-left bg-bg-raised border p-[var(--card-padding)] transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong ${
        isActive
          ? "border-accent"
          : "border-rule hover:border-rule-strong"
      }`}
    >
      <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-muted">
        {label}
      </div>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="font-mono text-[40px] lg:text-[48px] text-text-primary tabular-nums leading-none">
          {value}
        </span>
        {unit && (
          <span className="font-mono text-[20px] text-text-muted tabular-nums">
            {unit}
          </span>
        )}
      </div>
      <div className={`mt-2 font-mono text-[12px] tabular-nums ${deltaColorClass}`}>
        <span aria-hidden>{arrow}</span> {deltaText}
      </div>
      <div
        className={`mt-3 ${
          isActive ? "text-accent" : "text-text-faint"
        } transition-colors`}
      >
        <Sparkline points={sparkline} height={40} />
      </div>
    </button>
  );
}
