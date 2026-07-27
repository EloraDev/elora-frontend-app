interface ProgressRowProps {
  label: string;
  value: number;
}

export const ProgressRow = ({ label, value }: ProgressRowProps) => {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-(--color-slate-dark)">{label}</span>
        <span className="text-(--color-brown)">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white">
        <div
          className="h-full rounded-full bg-[#3A9BA5]"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
};
