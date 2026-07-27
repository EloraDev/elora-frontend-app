import type { ComponentType } from "react";

interface TreatmentRoutineCardProps {
  title: string;
  items: string[];
  time: string;
  icon: ComponentType<{ className?: string }>;
}

export const TreatmentRoutineCard = ({
  title,
  items,
  time,
  icon: Icon,
}: TreatmentRoutineCardProps) => {
  return (
    <div className="rounded-xl border border-gray-100 bg-(--color-cream) p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#3A9BA5]">
            <Icon className="h-4 w-4" />
          </div>
          <h3 className="font-medium text-(--color-gray-darker)">{title}</h3>
        </div>
        <span className="shrink-0 rounded-full bg-white px-2 py-1 text-xs text-(--color-slate)">
          {time}
        </span>
      </div>
      <ul className="space-y-1">
        {items.map((item) => (
          <li
            key={item}
            className="flex items-center gap-2 text-sm text-(--color-slate)"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#3A9BA5]" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
};
