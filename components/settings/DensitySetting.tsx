"use client";

import { useThemeStore } from "../../lib/theme-store";
import { SettingsSegment } from "./SettingsSegment";

export function DensitySetting() {
  const density = useThemeStore((s) => s.density);
  const setDensity = useThemeStore((s) => s.setDensity);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4">
      <div>
        <div className="font-mono text-[12px] text-text-primary">Density</div>
        <div className="font-mono text-[11px] text-text-muted">
          Spacing for tables and cards
        </div>
      </div>
      <div className="flex gap-2">
        <SettingsSegment
          active={density === "comfortable"}
          onClick={() => setDensity("comfortable")}
        >
          Comfortable
        </SettingsSegment>
        <SettingsSegment
          active={density === "compact"}
          onClick={() => setDensity("compact")}
        >
          Compact
        </SettingsSegment>
      </div>
    </div>
  );
}
