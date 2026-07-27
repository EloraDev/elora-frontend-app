import type { ComponentType } from "react";
import { cn } from "../../lib/utils";

interface MetricCardProps {
  title: string;
  value: number | string;
  caption: string;
  icon: ComponentType<{ className?: string }>;
  iconClassName?: string;
}

export const MetricCard = ({
  title,
  value,
  caption,
  icon: Icon,
  iconClassName,
}: MetricCardProps) => {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="mb-2 text-xs font-medium text-(--color-slate) md:text-sm">
            {title}
          </p>
          <p className="text-2xl font-bold text-(--color-gray-darker) md:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs text-(--color-gray-blue)">{caption}</p>
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg md:h-11 md:w-11",
            iconClassName
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
};
