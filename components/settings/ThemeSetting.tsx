"use client";

import { useThemeStore } from "../../lib/theme-store";
import { SettingsSegment } from "./SettingsSegment";

export function ThemeSetting() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 border-b border-rule">
      <div>
        <div className="font-mono text-[12px] text-text-primary">Theme</div>
        <div className="font-mono text-[11px] text-text-muted">
          Color theme for the interface
        </div>
      </div>
      <div className="flex gap-2">
        <SettingsSegment
          active={theme === "dark"}
          onClick={() => setTheme("dark")}
        >
          Dark
        </SettingsSegment>
        <SettingsSegment
          active={theme === "light"}
          onClick={() => setTheme("light")}
        >
          Light
        </SettingsSegment>
      </div>
    </div>
  );
}
