import type { ReactNode } from "react";

interface Props {
  badge: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

// Reusable editorial layout for 404 / error / loading screens. Caller passes
// the action element (Link or button) so router/handler choice is local.
export function EditorialScreen({ badge, title, description, action }: Props) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6">
      <div className="max-w-md text-center font-mono">
        <div className="text-[10px] tracking-[0.18em] uppercase text-text-muted mb-6">
          {badge}
        </div>
        <h1 className="text-[28px] lg:text-[32px] tracking-tight text-text-primary mb-4 leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-[13px] text-text-muted leading-relaxed mb-8">
            {description}
          </p>
        )}
        {action}
      </div>
    </div>
  );
}
