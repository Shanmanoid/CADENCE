"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

// Native <dialog> + showModal() provides focus trap, Escape handling, and
// focus-return to the trigger element for free. Dialog open/close state is
// driven declaratively from the isOpen prop, with a programmatic-close flag
// to suppress the close-event handler when WE close the dialog ourselves
// (otherwise React Strict Mode's double-effect cycle in dev would trigger
// a close→onClose→isOpen=false cascade that ghosts the drawer immediately).
export function Drawer({ isOpen, onClose, title, children }: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  const programmaticCloseRef = useRef(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Listener for native close events (Escape / backdrop / programmatic).
  // Skips onClose when WE initiated the close to avoid feedback loops.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    function handleNativeClose(): void {
      if (programmaticCloseRef.current) {
        programmaticCloseRef.current = false;
        return;
      }
      onCloseRef.current();
    }
    dialog.addEventListener("close", handleNativeClose);
    return () => dialog.removeEventListener("close", handleNativeClose);
  }, []);

  // Sync dialog open state with isOpen prop. Idempotent guards prevent
  // showModal-on-open / close-on-closed errors. Reactive on [isOpen]; no
  // mount-side-effect that Strict Mode could replay incorrectly.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
      const closeBtn = dialog.querySelector<HTMLButtonElement>(
        "[data-drawer-close]",
      );
      closeBtn?.focus();
    } else if (!isOpen && dialog.open) {
      programmaticCloseRef.current = true;
      dialog.close();
    }
  }, [isOpen]);

  // Body scroll lock — only while open. Independent of dialog state effect.
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  function handleDialogClick(e: React.MouseEvent<HTMLDialogElement>): void {
    if (e.target === dialogRef.current) {
      dialogRef.current.close();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="drawer-title"
      onClick={handleDialogClick}
      className="cadence-drawer"
    >
      <div
        className="flex flex-col h-full"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-rule px-4 h-14 shrink-0">
          <h2
            id="drawer-title"
            className="font-mono text-[13px] tracking-[0.04em] text-text-primary truncate"
          >
            {title}
          </h2>
          <button
            type="button"
            data-drawer-close
            onClick={() => dialogRef.current?.close()}
            aria-label="Close drawer"
            className="inline-flex items-center justify-center w-10 h-10 -mr-2 text-text-muted hover:text-text-primary transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
          >
            <X size={16} aria-hidden />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </dialog>
  );
}

// Consistent section wrapper used across drawer content components.
export function DrawerSection({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-rule px-4 py-5">
      <h3 className="font-mono text-[10px] tracking-[0.14em] uppercase text-text-muted mb-3">
        {label}
      </h3>
      {children}
    </section>
  );
}
