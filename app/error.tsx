"use client";

import Link from "next/link";
import { EditorialScreen } from "../components/ui/EditorialScreen";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <EditorialScreen
      badge="Error"
      title="Something broke"
      description="Internal error. Stacktrace truncated for safety. Refresh the page or return to Overview."
      action={
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-block border border-rule px-4 py-2 font-mono text-[12px] tracking-[0.08em] uppercase text-text-primary hover:border-rule-strong transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
          >
            ↻ Try again
          </button>
          <Link
            href="/overview"
            className="inline-block border border-rule px-4 py-2 font-mono text-[12px] tracking-[0.08em] uppercase text-text-muted hover:text-text-primary hover:border-rule-strong transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
          >
            → Overview
          </Link>
        </div>
      }
    />
  );
}
