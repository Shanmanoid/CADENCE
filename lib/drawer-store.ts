"use client";

import { create } from "zustand";
import { addRecent } from "./command/recent";

export type DrawerType = "engineer" | "pr" | "incident";

interface DrawerState {
  type: DrawerType | null;
  entityId: string | null;
  open: (type: DrawerType, entityId: string) => void;
  close: () => void;
}

// Session-scoped. No persist middleware — drawers are ephemeral by design.
// One drawer at a time; opening a new one replaces the current.
// Side-effect: every open() also pushes the entity to the command-palette
// recent list (regardless of trigger source — table click / palette / etc).
export const useDrawerStore = create<DrawerState>()((set) => ({
  type: null,
  entityId: null,
  open: (type, entityId) => {
    set({ type, entityId });
    addRecent({ type, id: entityId });
  },
  close: () => set({ type: null, entityId: null }),
}));
