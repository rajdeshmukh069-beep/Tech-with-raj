import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';

interface KpiCardProps {
  label: string;
  value: string;
  subtext: string;
  delta?: number | null;
  deltaLabel?: string;
  invertDeltaColor?: boolean; // For expenses, lower is favorable
  sparkData?: number[];
  sparkColor?: string;
  accentColor?: string;
}

export function KpiCard({
  label,
  value,
  subtext,
  delta,
  deltaLabel = 'vs prior period',
  invertDeltaColor = false,
  sparkData,
  sparkColor = '#0D8A5B',
  accentColor = '#1E40AF',
}: KpiCardProps) {
  const hasDelta = typeof delta === 'number' && Number.isFinite(delta);
  const isPositive = hasDelta && delta > 0.05;
  const isNegative = hasDelta && delta < -0.05;

  const isFavorable = invertDeltaColor ? isNegative : isPositive;
  const isUnfavorable = invertDeltaColor ? isPositive : isNegative;

  const deltaColorClass = isFavorable
    ? 'text-[#0D8A5B]'
    : isUnfavorable
      ? 'text-[#D63333]'
      : 'text-[#57534E]';

  const chartPoints = sparkData?.map((v, i) => ({ i, v })) ?? [];
  const safeId = `spark-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  return (
    <div
      className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E0DAD0] border-t-[3px] bg-white p-5"
      style={{ borderTopColor: accentColor }}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[13px] font-semibold text-[#57534E]">{label}</span>
        {chartPoints.length >= 2 && (
          <div className="h-8 w-20 shrink-0" aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartPoints} margin={{ top: 2, right: 1, bottom: 2, left: 1 }}>
                <defs>
                  <linearGradient id={safeId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={sparkColor} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={sparkColor} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="v"
                  stroke={sparkColor}
                  strokeWidth={2}
                  fill={`url(#${safeId})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="mt-3 font-mono text-[28px] font-semibold leading-tight tracking-[-0.02em] tabular-nums text-[#181615]">
        {value}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {hasDelta ? (
          <span className={`inline-flex items-center gap-1 font-semibold tabular-nums ${deltaColorClass}`}>
            {isPositive ? (
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            ) : isNegative ? (
              <ArrowDownRight className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Minus className="h-3.5 w-3.5 shrink-0" />
            )}
            <span className="font-mono">
              {delta > 0 ? '+' : ''}
              {delta.toFixed(1)}%
            </span>
          </span>
        ) : (
          <span className="text-[#57534E]">—</span>
        )}
        <span className="text-[#C9C1B3]" aria-hidden="true">
          ·
        </span>
        <span className="text-[#57534E] truncate">{hasDelta ? deltaLabel : subtext}</span>
      </div>
    </div>
  );
}
