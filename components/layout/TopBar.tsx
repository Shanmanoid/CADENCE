"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ThemeToggle } from "../ThemeToggle";
import { useCommandStore } from "../../lib/command/command-store";

const RANGES = ["7d", "30d", "90d", "180d"] as const;
const VIEWS = ["personal", "team"] as const;

type Range = (typeof RANGES)[number];
type View = (typeof VIEWS)[number];

const DEFAULT_RANGE: Range = "30d";
const DEFAULT_VIEW: View = "team";

export function TopBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawRange = searchParams.get("range");
  const rawView = searchParams.get("view");
  const currentRange: Range = (RANGES as readonly string[]).includes(rawRange ?? "")
    ? (rawRange as Range)
    : DEFAULT_RANGE;
  const currentView: View = (VIEWS as readonly string[]).includes(rawView ?? "")
    ? (rawView as View)
    : DEFAULT_VIEW;

  function updateParam(key: string, value: string): void {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-20 h-[60px] bg-bg-base border-b border-rule flex items-center justify-between px-3 lg:px-6 gap-3">
      <div className="flex items-center gap-2 lg:gap-4 min-w-0">
        <Segment
          ariaLabel="Date range"
          options={RANGES}
          selected={currentRange}
          onSelect={(v) => updateParam("range", v)}
        />
        <Segment
          ariaLabel="View scope"
          options={VIEWS}
          selected={currentView}
          onSelect={(v) => updateParam("view", v)}
        />
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => useCommandStore.getState().open()}
          aria-label="Open command palette"
          className="hidden sm:inline-flex items-center bg-bg-raised border border-rule text-text-muted hover:text-text-primary font-mono text-[11px] tracking-[0.08em] uppercase px-2 py-1 transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
        >
          ⌘K
        </button>
        <div aria-hidden className="hidden sm:block h-5 border-l border-rule" />
        <ThemeToggle />
      </div>
    </header>
  );
}

function Segment<T extends string>({
  ariaLabel,
  options,
  selected,
  onSelect,
}: {
  ariaLabel: string;
  options: readonly T[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex border border-rule divide-x divide-rule"
    >
      {options.map((opt) => {
        const isSelected = opt === selected;
        return (
          <button
            key={opt}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(opt)}
            className={`px-2 lg:px-3 py-1.5 font-mono text-[11px] tracking-[0.08em] uppercase transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong ${
              isSelected
                ? "bg-bg-raised text-text-primary"
                : "text-text-muted hover:text-text-primary"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
