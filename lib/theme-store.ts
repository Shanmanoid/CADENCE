"use client";

import { create } from "zustand";
import { persist, type PersistStorage } from "zustand/middleware";

export type Theme = "dark" | "light";
export type Density = "comfortable" | "compact";

type PersistedState = { theme: Theme; density: Density };

type ThemeStore = {
  theme: Theme;
  density: Density;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setDensity: (density: Density) => void;
};

const THEME_KEY = "cadence-theme";
const DENSITY_KEY = "cadence-density";

// Writes theme + density as raw strings to two localStorage keys so the
// pre-hydration inline script in app/layout.tsx can read each without
// JSON parsing. Single Zustand store keeps both UI prefs aligned in one
// lifecycle.
const prefsStorage: PersistStorage<PersistedState> = {
  getItem: () => {
    if (typeof window === "undefined") return null;
    const themeRaw = window.localStorage.getItem(THEME_KEY);
    const densityRaw = window.localStorage.getItem(DENSITY_KEY);
    if (themeRaw === null && densityRaw === null) return null;
    const theme: Theme =
      themeRaw === "dark" || themeRaw === "light" ? themeRaw : "dark";
    const density: Density =
      densityRaw === "compact" || densityRaw === "comfortable"
        ? densityRaw
        : "comfortable";
    return { state: { theme, density }, version: 0 };
  },
  setItem: (_name, value) => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(THEME_KEY, value.state.theme);
    window.localStorage.setItem(DENSITY_KEY, value.state.density);
  },
  removeItem: () => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(THEME_KEY);
    window.localStorage.removeItem(DENSITY_KEY);
  },
};

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      theme: "dark",
      density: "comfortable",
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),
      setDensity: (density) => set({ density }),
    }),
    {
      name: "cadence-prefs",
      storage: prefsStorage,
      skipHydration: true,
      partialize: (state) => ({ theme: state.theme, density: state.density }),
    },
  ),
);
