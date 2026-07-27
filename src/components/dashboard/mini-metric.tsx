interface MiniMetricProps {
  label: string;
  value: string;
}

export const MiniMetric = ({ label, value }: MiniMetricProps) => {
  return (
    <div className="rounded-xl bg-gray-50 p-3">
      <p className="text-xs text-(--color-slate)">{label}</p>
      <p className="mt-1 text-lg font-bold text-(--color-gray-darker)">
        {value}
      </p>
    </div>
  );
};
