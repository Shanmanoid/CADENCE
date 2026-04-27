interface Props {
  label: string;
  value: string;
  unit?: string;
}

export function StatCard({ label, value, unit }: Props) {
  return (
    <div className="bg-bg-raised border border-rule p-[var(--card-padding)]">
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
    </div>
  );
}
