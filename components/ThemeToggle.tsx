"use client";

import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "../lib/theme-store";

export function ThemeToggle() {
  // Only subscribe to the action — never to `theme` — so this button renders
  // the same markup on server and client. The visible icon is driven by CSS
  // reacting to [data-theme] on <html>, which the pre-hydration inline script
  // has already set correctly before first paint.
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="inline-flex h-8 w-8 items-center justify-center text-text-muted transition-colors hover:text-text-primary focus-visible:outline focus-visible:outline-1 focus-visible:outline-rule-strong"
    >
      <Sun size={16} aria-hidden className="hidden dark:block" />
      <Moon size={16} aria-hidden className="hidden light:block" />
    </button>
  );
}
