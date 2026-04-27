"use client";

import { useEffect, type ReactNode } from "react";
import { useThemeStore, type Density, type Theme } from "../lib/theme-store";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useThemeStore((s) => s.theme);
  const density = useThemeStore((s) => s.density);

  useEffect(() => {
    // Sync store with the data-theme + data-density attrs already set by the
    // pre-hydration inline script, then hand persistence back to Zustand.
    const themeAttr = document.documentElement.dataset.theme;
    const densityAttr = document.documentElement.dataset.density;
    const updates: Partial<{ theme: Theme; density: Density }> = {};
    if (themeAttr === "dark" || themeAttr === "light") {
      updates.theme = themeAttr;
    }
    if (densityAttr === "compact" || densityAttr === "comfortable") {
      updates.density = densityAttr;
    }
    if (Object.keys(updates).length > 0) {
      useThemeStore.setState(updates);
    }
    void useThemeStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-density", density);
  }, [density]);

  return <>{children}</>;
}
