import Link from "next/link";
import { EditorialScreen } from "../components/ui/EditorialScreen";

export default function NotFound() {
  return (
    <EditorialScreen
      badge="404"
      title="Route not in this deploy"
      description="The page you requested doesn't exist in this build. Check the URL or head back to Overview."
      action={
        <Link
          href="/overview"
          className="inline-block border border-rule px-4 py-2 text-[12px] tracking-[0.08em] uppercase text-text-primary hover:border-rule-strong transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-1px] focus-visible:outline-rule-strong"
        >
          → Back to Overview
        </Link>
      }
    />
  );
}
