import type { Metadata } from "next";
import { engineersById } from "../../../lib/mock-data";
import { ThemeSetting } from "../../../components/settings/ThemeSetting";
import { DensitySetting } from "../../../components/settings/DensitySetting";

export const metadata: Metadata = { title: "Settings" };

const YUNUS_ID = "yunus-h";

export default function SettingsPage() {
  const yunus = engineersById[YUNUS_ID];

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 lg:py-10">
      <header>
        <h1 className="font-mono text-[11px] tracking-[0.14em] uppercase text-text-muted">
          Settings
        </h1>
      </header>

      <section className="mt-8">
        <h2 className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-muted">
          Appearance
        </h2>
        <div className="mt-3 border-t border-rule">
          <ThemeSetting />
          <DensitySetting />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-muted">
          About
        </h2>
        <div className="mt-3 border-t border-rule pt-4 font-mono text-[12px] space-y-2">
          <div className="text-text-primary">
            Cadence · v1.0.0 · Engineering health platform
          </div>
          <div className="text-text-muted">
            Logged in as {yunus?.name ?? "—"} · EM Platform
          </div>
          <div className="text-text-faint text-[11px]">
            Built with Next.js 16 · React 19 · Tailwind 4
          </div>
        </div>
      </section>
    </div>
  );
}
