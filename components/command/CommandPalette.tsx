"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import {
  Activity,
  AlertTriangle,
  Calendar,
  GitPullRequest,
  LogOut,
  Moon,
  Rows3,
  Search,
  Settings,
  Sun,
  Users,
  type LucideIcon,
} from "lucide-react";
import type {
  Engineer,
  Incident,
  IncidentSeverity,
  PR,
  PRState,
} from "../../lib/types";
import {
  prs as allPrs,
  engineers as allEngineers,
  incidents as allIncidents,
  engineersById,
} from "../../lib/mock-data";
import { useCommandStore } from "../../lib/command/command-store";
import { useDrawerStore } from "../../lib/drawer-store";
import { useThemeStore } from "../../lib/theme-store";
import { getValidRecent } from "../../lib/command/recent";
import { MiniAvatar } from "../ui/MiniAvatar";

const NAV_ITEMS: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/overview", label: "Overview", icon: Activity },
  { href: "/team", label: "Team", icon: Users },
  { href: "/prs", label: "Pull Requests", icon: GitPullRequest },
  { href: "/incidents", label: "Incidents", icon: AlertTriangle },
  { href: "/on-call", label: "On-call", icon: Calendar },
  { href: "/settings", label: "Settings", icon: Settings },
];

const ROLE_LABEL: Record<Engineer["role"], string> = {
  em: "EM",
  staff: "STAFF",
  senior: "SENIOR",
  mid: "MID",
  junior: "JUNIOR",
};

const STATE_BADGE: Record<PRState, string> = {
  open: "border-info text-info",
  merged: "border-accent text-accent",
  closed: "border-text-muted text-text-muted",
};

const SEV_BADGE: Record<IncidentSeverity, string> = {
  p1: "border-critical text-critical",
  p2: "border-warning text-warning",
  p3: "border-info text-info",
  p4: "border-text-faint text-text-faint",
};

const ITEM_BASE =
  "flex items-center gap-3 px-3 py-2 text-[12px] text-text-primary";

export function CommandPalette() {
  const isOpen = useCommandStore((s) => s.isOpen);
  const close = useCommandStore((s) => s.close);
  const openDrawer = useDrawerStore((s) => s.open);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const density = useThemeStore((s) => s.density);
  const setDensity = useThemeStore((s) => s.setDensity);
  const router = useRouter();

  const [query, setQuery] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  const recent = useMemo(() => {
    if (!isOpen) return [];
    return getValidRecent(allPrs, allEngineers, allIncidents);
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = "hidden";
      setQuery("");
    } else if (!isOpen && dialog.open) {
      dialog.close();
      document.body.style.overflow = "";
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    function handleNativeClose(): void {
      document.body.style.overflow = "";
      useCommandStore.getState().close();
    }
    dialog.addEventListener("close", handleNativeClose);
    return () => dialog.removeEventListener("close", handleNativeClose);
  }, []);

  function handleBackdropClick(e: React.MouseEvent<HTMLDialogElement>): void {
    if (e.target === dialogRef.current) {
      dialogRef.current.close();
    }
  }

  function selectEngineer(id: string): void {
    openDrawer("engineer", id);
    close();
  }
  function selectPR(id: string): void {
    openDrawer("pr", id);
    close();
  }
  function selectIncident(id: string): void {
    openDrawer("incident", id);
    close();
  }
  function selectNav(href: string): void {
    router.push(href);
    close();
  }
  function actionToggleTheme(): void {
    toggleTheme();
    close();
  }
  function actionToggleDensity(): void {
    setDensity(density === "compact" ? "comfortable" : "compact");
    close();
  }

  return (
    <dialog
      ref={dialogRef}
      onClick={handleBackdropClick}
      className="cadence-palette"
      aria-label="Command palette"
    >
      <div onClick={(e) => e.stopPropagation()} className="flex flex-col">
        <Command label="Command palette" className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-rule px-4 h-12 shrink-0">
            <Search size={16} aria-hidden className="text-text-muted shrink-0" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={setQuery}
              placeholder="Search engineers, PRs, incidents…"
            />
            <kbd className="hidden sm:inline-flex items-center bg-bg-raised border border-rule text-text-muted font-mono text-[10px] tracking-[0.08em] uppercase px-2 py-0.5">
              Esc
            </kbd>
          </div>

          <Command.List className="overflow-y-auto p-2 max-h-[480px]">
            <Command.Empty
              className={`py-12 text-center font-mono text-[12px] text-text-muted`}
            >
              {query
                ? `No results for "${query}".`
                : "Start typing to search."}
            </Command.Empty>

            {recent.length > 0 && (
              <Command.Group heading="Recent">
                {recent.map((item) => {
                  if (item.type === "engineer") {
                    const eng = engineersById[item.id];
                    if (!eng) return null;
                    return (
                      <EngineerItem
                        key={`recent-eng-${item.id}`}
                        engineer={eng}
                        prefix="recent"
                        onSelect={() => selectEngineer(item.id)}
                      />
                    );
                  }
                  if (item.type === "pr") {
                    const pr = allPrs.find((p) => p.id === item.id);
                    if (!pr) return null;
                    return (
                      <PRItem
                        key={`recent-pr-${item.id}`}
                        pr={pr}
                        prefix="recent"
                        onSelect={() => selectPR(item.id)}
                      />
                    );
                  }
                  if (item.type === "incident") {
                    const inc = allIncidents.find((i) => i.id === item.id);
                    if (!inc) return null;
                    return (
                      <IncidentItem
                        key={`recent-inc-${item.id}`}
                        incident={inc}
                        prefix="recent"
                        onSelect={() => selectIncident(item.id)}
                      />
                    );
                  }
                  return null;
                })}
              </Command.Group>
            )}

            <Command.Group heading="Engineers">
              {allEngineers.map((eng) => (
                <EngineerItem
                  key={`eng-${eng.id}`}
                  engineer={eng}
                  prefix="eng"
                  onSelect={() => selectEngineer(eng.id)}
                />
              ))}
            </Command.Group>

            <Command.Group heading="Pull Requests">
              {allPrs.map((pr) => (
                <PRItem
                  key={`pr-${pr.id}`}
                  pr={pr}
                  prefix="pr"
                  onSelect={() => selectPR(pr.id)}
                />
              ))}
            </Command.Group>

            <Command.Group heading="Incidents">
              {allIncidents.map((inc) => (
                <IncidentItem
                  key={`inc-${inc.id}`}
                  incident={inc}
                  prefix="inc"
                  onSelect={() => selectIncident(inc.id)}
                />
              ))}
            </Command.Group>

            <Command.Group heading="Navigation">
              {NAV_ITEMS.map((item) => (
                <NavItem
                  key={`nav-${item.href}`}
                  icon={item.icon}
                  label={item.label}
                  onSelect={() => selectNav(item.href)}
                />
              ))}
            </Command.Group>

            <Command.Group heading="Actions">
              <Command.Item
                value={`toggle theme ${theme === "dark" ? "light" : "dark"}`}
                onSelect={actionToggleTheme}
                className={ITEM_BASE}
              >
                {theme === "dark" ? (
                  <Sun size={14} aria-hidden className="text-text-muted" />
                ) : (
                  <Moon size={14} aria-hidden className="text-text-muted" />
                )}
                <span className="font-mono">
                  Toggle theme · {theme === "dark" ? "light" : "dark"}
                </span>
              </Command.Item>
              <Command.Item
                value={`toggle density ${density === "compact" ? "comfortable" : "compact"}`}
                onSelect={actionToggleDensity}
                className={ITEM_BASE}
              >
                <Rows3 size={14} aria-hidden className="text-text-muted" />
                <span className="font-mono">
                  Toggle density ·{" "}
                  {density === "compact" ? "comfortable" : "compact"}
                </span>
              </Command.Item>
              <Command.Item
                value="sign out"
                disabled
                className={ITEM_BASE}
              >
                <LogOut size={14} aria-hidden className="text-text-muted" />
                <span className="font-mono">Sign out</span>
                <span className="ml-auto font-mono text-[9px] tracking-[0.14em] uppercase text-text-faint">
                  Demo mode
                </span>
              </Command.Item>
            </Command.Group>
          </Command.List>

          <div className="border-t border-rule px-4 h-9 flex items-center gap-4 font-mono text-[10px] tracking-[0.08em] uppercase text-text-faint shrink-0">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span className="ml-auto">Esc Close</span>
          </div>
        </Command>
      </div>
    </dialog>
  );
}

function EngineerItem({
  engineer,
  prefix,
  onSelect,
}: {
  engineer: Engineer;
  prefix: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      value={`${prefix} ${engineer.name} ${engineer.initials} ${engineer.role} ${engineer.team}`}
      onSelect={onSelect}
      className={ITEM_BASE}
    >
      <MiniAvatar initials={engineer.initials} size={16} />
      <span className="font-mono flex-1 truncate">{engineer.name}</span>
      <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-text-muted">
        {ROLE_LABEL[engineer.role]} · {engineer.team}
      </span>
    </Command.Item>
  );
}

function PRItem({
  pr,
  prefix,
  onSelect,
}: {
  pr: PR;
  prefix: string;
  onSelect: () => void;
}) {
  const author = engineersById[pr.authorId];
  return (
    <Command.Item
      value={`${prefix} ${pr.title} ${pr.id} ${pr.number} ${author?.name ?? ""}`}
      onSelect={onSelect}
      className={ITEM_BASE}
    >
      <span
        className={`inline-block px-1.5 py-0.5 border font-mono text-[9px] tracking-[0.12em] uppercase shrink-0 ${STATE_BADGE[pr.state]}`}
      >
        {pr.state}
      </span>
      <span className="font-mono flex-1 truncate">{pr.title}</span>
      <span className="font-mono text-[10px] tabular-nums text-text-faint shrink-0">
        #{pr.number}
      </span>
    </Command.Item>
  );
}

function IncidentItem({
  incident,
  prefix,
  onSelect,
}: {
  incident: Incident;
  prefix: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      value={`${prefix} ${incident.id} ${incident.service} ${incident.severity} ${incident.summary}`}
      onSelect={onSelect}
      className={ITEM_BASE}
    >
      <span
        className={`inline-block px-1.5 py-0.5 border font-mono text-[9px] tracking-[0.12em] uppercase shrink-0 ${SEV_BADGE[incident.severity]}`}
      >
        {incident.severity.toUpperCase()}
      </span>
      <span className="font-mono tabular-nums shrink-0">{incident.id}</span>
      <span className="font-mono text-text-muted truncate flex-1">
        {incident.service}
      </span>
    </Command.Item>
  );
}

function NavItem({
  icon: Icon,
  label,
  onSelect,
}: {
  icon: LucideIcon;
  label: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      value={`navigate ${label}`}
      onSelect={onSelect}
      className={ITEM_BASE}
    >
      <Icon size={14} aria-hidden className="text-text-muted" />
      <span className="font-mono">{label}</span>
    </Command.Item>
  );
}
