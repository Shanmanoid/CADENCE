import type { ReactNode } from "react";
import { Suspense } from "react";
import { Sidebar } from "../../components/layout/Sidebar";
import { TopBar } from "../../components/layout/TopBar";
import { DrawerRoot } from "../../components/drawers/DrawerRoot";
import { CommandHotkey } from "../../components/command/CommandHotkey";
import { CommandPalette } from "../../components/command/CommandPalette";

// Matches TopBar height so Suspense fallback doesn't cause layout shift while
// useSearchParams() resolves during static prerender.
function TopBarFallback() {
  return (
    <div
      aria-hidden
      className="fixed top-0 left-0 right-0 z-20 h-[60px] bg-bg-base border-b border-rule"
    />
  );
}

export default function ShellLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg-base">
      <Suspense fallback={<TopBarFallback />}>
        <TopBar />
      </Suspense>
      <Sidebar />
      <main className="pt-[60px] pl-[60px] lg:pl-[240px] min-h-screen">
        {children}
      </main>
      <DrawerRoot />
      <CommandHotkey />
      <CommandPalette />
    </div>
  );
}
