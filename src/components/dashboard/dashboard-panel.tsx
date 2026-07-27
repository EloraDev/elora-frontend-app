import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

interface DashboardPanelProps {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}

export const DashboardPanel = ({
  title,
  action,
  children,
  className,
  contentClassName,
}: DashboardPanelProps) => {
  return (
    <section
      className={cn(
        "rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6",
        className
      )}
    >
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-3">
          {title && (
            <h2 className="text-lg font-semibold text-(--color-gray-darker)">
              {title}
            </h2>
          )}
          {action}
        </div>
      )}
      <div className={contentClassName}>{children}</div>
    </section>
  );
};
