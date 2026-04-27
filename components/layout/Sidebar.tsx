"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Users,
  GitPullRequest,
  AlertTriangle,
  Calendar,
  Settings,
  type LucideIcon,
} from "lucide-react";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/overview", label: "Overview", icon: Activity },
  { href: "/team", label: "Team", icon: Users },
  { href: "/prs", label: "PRs", icon: GitPullRequest },
  { href: "/incidents", label: "Incidents", icon: AlertTriangle },
  { href: "/on-call", label: "On-call", icon: Calendar },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-[60px] bottom-0 z-10 w-[60px] lg:w-[240px] bg-bg-base border-r border-rule flex flex-col">
      <div className="h-14 flex items-center justify-center lg:justify-start lg:px-6 border-b border-rule">
        <span className="font-mono text-[14px] tracking-[0.18em] uppercase text-text-primary">
          <span className="lg:hidden">C</span>
          <span className="hidden lg:inline">CADENCE</span>
        </span>
      </div>

      <nav className="flex-1 overflow-y-auto py-2" aria-label="Primary">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center gap-3 border-l-2 px-[calc(1rem-2px)] lg:px-[calc(1.5rem-2px)] py-3 font-mono text-[12px] tracking-[0.08em] uppercase transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong ${
                isActive
                  ? "bg-bg-raised text-text-primary border-accent"
                  : "text-text-muted border-transparent hover:text-text-primary"
              }`}
            >
              <Icon
                size={16}
                aria-hidden
                className={`shrink-0 transition-colors ${
                  isActive ? "text-text-primary" : "text-text-faint"
                }`}
              />
              <span className="sr-only lg:not-sr-only">{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-rule flex items-center gap-3 p-3 lg:p-5">
        <div
          aria-hidden
          className="w-8 h-8 bg-bg-elevated border border-rule flex items-center justify-center font-mono text-[11px] tracking-[0.08em] text-text-primary shrink-0"
        >
          YH
        </div>
        <div className="hidden lg:block min-w-0">
          <div className="font-mono text-[12px] text-text-primary truncate">
            Yunus Huseynkhanov
          </div>
          <div className="font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
            EM · Platform
          </div>
        </div>
      </div>
    </aside>
  );
}
