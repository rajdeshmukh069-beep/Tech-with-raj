import { formatCurrency } from '../utils/finance';

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  valueFormatter?: (value: number, name?: string) => string;
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="min-w-[180px] rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-2.5 shadow-[0_8px_24px_rgba(20,24,31,0.08)]">
      {label && (
        <div className="mb-2 border-b border-[#F1F3F5] pb-1.5 text-xs font-semibold text-[#14181F]">
          {label}
        </div>
      )}
      <div className="space-y-1.5">
        {payload.map((entry, idx) => {
          const val = typeof entry.value === 'number' ? entry.value : 0;
          const formatted = valueFormatter
            ? valueFormatter(val, entry.name)
            : formatCurrency(val, true);
          return (
            <div key={`${entry.dataKey ?? entry.name}-${idx}`} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-2 text-[#4B5563]">
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: entry.color ?? '#334155' }}
                />
                <span className="truncate">{entry.name}</span>
              </span>
              <span className="font-mono font-medium tabular-nums text-[#14181F]">
                {formatted}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
