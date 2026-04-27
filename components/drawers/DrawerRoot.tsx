"use client";

import type { ReactNode } from "react";
import { Drawer } from "../ui/Drawer";
import { useDrawerStore, type DrawerType } from "../../lib/drawer-store";
import { engineersById, prs } from "../../lib/mock-data";
import { EngineerDrawer } from "./EngineerDrawer";
import { PRDrawer } from "./PRDrawer";
import { IncidentDrawer } from "./IncidentDrawer";

function titleFor(type: DrawerType, entityId: string): string {
  switch (type) {
    case "engineer":
      return engineersById[entityId]?.name ?? entityId;
    case "pr": {
      const pr = prs.find((p) => p.id === entityId);
      return pr ? `PR #${pr.number}` : entityId;
    }
    case "incident":
      return entityId;
  }
}

function contentFor(type: DrawerType, entityId: string): ReactNode {
  switch (type) {
    case "engineer":
      return <EngineerDrawer engineerId={entityId} />;
    case "pr":
      return <PRDrawer prId={entityId} />;
    case "incident":
      return <IncidentDrawer incidentId={entityId} />;
  }
}

// Drawer is mounted persistently — visibility is driven by isOpen prop, not
// conditional render. This avoids React Strict Mode double-mount which would
// cause the dialog cleanup to fire close-event → onClose → store.close, ghost-
// closing the drawer immediately on first open in dev.
//
// Inner content is keyed by entity so cross-navigation (engineer → PR →
// engineer) remounts content cleanly while the dialog stays open.
export function DrawerRoot() {
  const { type, entityId, close } = useDrawerStore();
  const isOpen = type !== null && entityId !== null;
  const title = isOpen ? titleFor(type, entityId) : "";

  return (
    <Drawer isOpen={isOpen} onClose={close} title={title}>
      {isOpen ? (
        <div key={`${type}-${entityId}`}>{contentFor(type, entityId)}</div>
      ) : null}
    </Drawer>
  );
}
