import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Pencil } from 'lucide-react';
import { TimeRange, Transaction } from '../types';
import {
  buildCategoryBreakdown,
  buildTrendSeries,
  computeSummary,
  formatCompactCurrency,
  formatCurrency,
  formatShortDate,
  pctDelta,
} from '../utils/finance';
import { ChartTooltip } from './ChartTooltip';
import { KpiCard } from './KpiCard';

interface OverviewViewProps {
  filteredTransactions: Transaction[];
  previousTransactions: Transaction[];
  timeRange: TimeRange;
  onEditTransaction: (tx: Transaction) => void;
  onJumpToTransactions: (filter?: { type?: 'all' | 'income' | 'expense'; category?: string }) => void;
  onAddFirst: () => void;
}

export function OverviewView({
  filteredTransactions,
  previousTransactions,
  timeRange,
  onEditTransaction,
  onJumpToTransactions,
  onAddFirst,
}: OverviewViewProps) {
  const [chartMode, setChartMode] = useState<'bar' | 'area'>('bar');

  const summary = useMemo(() => computeSummary(filteredTransactions), [filteredTransactions]);
  const prevSummary = useMemo(() => computeSummary(previousTransactions), [previousTransactions]);
  const trendSeries = useMemo(
    () => buildTrendSeries(filteredTransactions, timeRange),
    [filteredTransactions, timeRange],
  );
  const expenseSlices = useMemo(
    () => buildCategoryBreakdown(filteredTransactions, 'expense'),
    [filteredTransactions],
  );
  const incomeSlices = useMemo(
    () => buildCategoryBreakdown(filteredTransactions, 'income'),
    [filteredTransactions],
  );

  const incomeDelta = timeRange === 'ALL' ? null : pctDelta(summary.totalIncome, prevSummary.totalIncome);
  const expenseDelta = timeRange === 'ALL' ? null : pctDelta(summary.totalExpenses, prevSummary.totalExpenses);
  const profitDelta = timeRange === 'ALL' ? null : pctDelta(summary.netProfit, prevSummary.netProfit);
  const marginDelta =
    timeRange === 'ALL' || previousTransactions.length === 0
      ? null
      : summary.profitMargin - prevSummary.profitMargin;

  const recentEntries = useMemo(() => filteredTransactions.slice(0, 7), [filteredTransactions]);

  if (filteredTransactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-[#E4E7EC] bg-white px-6 py-20 text-center">
        <h2 className="font-display text-2xl font-semibold text-[#14181F]">
          No entries in this range
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#5C6470]">
          Record your bakery&apos;s daily counter sales, wholesale invoices, or supplier expenses to populate your charts and profit summary.
        </p>
        <button
          type="button"
          onClick={onAddFirst}
          className="mt-6 rounded-lg bg-[#14181F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2A303B] whitespace-nowrap"
        >
          Record first entry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total income"
          value={formatCurrency(summary.totalIncome)}
          subtext={`${summary.incomeCount} entries`}
          delta={incomeDelta}
          sparkData={trendSeries.map((p) => p.income)}
          sparkColor="#0D8A5B"
          accentColor="#0D8A5B"
        />
        <KpiCard
          label="Total expenses"
          value={formatCurrency(summary.totalExpenses)}
          subtext={`${summary.expenseCount} entries`}
          delta={expenseDelta}
          invertDeltaColor
          sparkData={trendSeries.map((p) => p.expenses)}
          sparkColor="#D63333"
          accentColor="#D63333"
        />
        <KpiCard
          label="Net profit"
          value={formatCurrency(summary.netProfit)}
          subtext={summary.netProfit >= 0 ? 'Positive margin' : 'Net deficit'}
          delta={profitDelta}
          sparkData={trendSeries.map((p) => p.profit)}
          sparkColor={summary.netProfit >= 0 ? '#1E40AF' : '#D63333'}
          accentColor={summary.netProfit >= 0 ? '#1E40AF' : '#D63333'}
        />
        <KpiCard
          label="Profit margin"
          value={`${summary.profitMargin.toFixed(1)}%`}
          subtext={`Avg sale ${formatCurrency(summary.avgIncome)}`}
          delta={marginDelta}
          deltaLabel="pts vs prior"
          sparkData={trendSeries.map((p) => p.margin)}
          sparkColor="#E08E0B"
          accentColor="#E08E0B"
        />
      </div>

      {/* Primary Focal Chart: Income vs Expenses */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-[#14181F]">
              Income vs. Expenses
            </h2>
            <p className="mt-0.5 text-xs text-[#5C6470]">
              {timeRange === '7D' || timeRange === '30D' ? 'Daily' : 'Monthly'} cash inflow compared against operating costs
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-4 text-xs text-[#44403C]">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0D8A5B]" aria-hidden="true" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-[#D63333]" aria-hidden="true" />
                Expenses
              </span>
            </div>

            <div className="inline-flex items-center rounded-lg bg-[#F3EFE6] p-1" role="group" aria-label="Chart style">
              <button
                type="button"
                onClick={() => setChartMode('bar')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B4F] ${
                  chartMode === 'bar'
                    ? 'bg-white text-[#14181F] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-[#5C6470] hover:text-[#14181F]'
                }`}
              >
                Bars
              </button>
              <button
                type="button"
                onClick={() => setChartMode('area')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B4F] ${
                  chartMode === 'area'
                    ? 'bg-white text-[#14181F] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-[#5C6470] hover:text-[#14181F]'
                }`}
              >
                Area
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'bar' ? (
              <BarChart data={trendSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEFF3" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5C6470', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  tick={{ fill: '#5C6470', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  width={64}
                />
                <Tooltip
                  cursor={{ fill: '#F6F7F8' }}
                  content={<ChartTooltip valueFormatter={(v) => formatCurrency(v, true)} />}
                />
                <Bar dataKey="income" name="Income" fill="#0D8A5B" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="expenses" name="Expenses" fill="#D63333" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            ) : (
              <AreaChart data={trendSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="ovIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0D8A5B" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#0D8A5B" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="ovExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D63333" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="#D63333" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE8DE" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#57534E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  tick={{ fill: '#57534E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  width={64}
                />
                <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v, true)} />} />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke="#0D8A5B"
                  strokeWidth={2.2}
                  fill="url(#ovIncomeGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#D63333"
                  strokeWidth={2.2}
                  fill="url(#ovExpenseGrad)"
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Middle 2-column balanced charts */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        {/* Expense Breakdown Donut */}
        <section className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14181F]">
                Expense Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-[#5C6470]">
                Select any category to inspect its ledger entries
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToTransactions({ type: 'expense' })}
              className="text-xs font-semibold text-[#D63333] hover:underline whitespace-nowrap shrink-0"
            >
              All expenses
            </button>
          </div>

          <div className="mt-5 grid flex-1 grid-cols-1 items-center gap-6 sm:grid-cols-[200px_1fr]">
            <div className="relative mx-auto h-[200px] w-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseSlices}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={90}
                    paddingAngle={1.5}
                    strokeWidth={0}
                    onClick={(slice: { name?: string }) => {
                      if (slice?.name) {
                        onJumpToTransactions({ type: 'expense', category: slice.name });
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {expenseSlices.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v, true)} />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-medium text-[#5C6470]">Total</span>
                <span className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#14181F]">
                  {formatCompactCurrency(summary.totalExpenses)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              {expenseSlices.map((slice) => (
                <button
                  key={slice.name}
                  type="button"
                  onClick={() => onJumpToTransactions({ type: 'expense', category: slice.name })}
                  className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-[#F6F7F8]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: slice.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-[#374151]">{slice.name}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                    <span className="text-[#5C6470]">{slice.share.toFixed(0)}%</span>
                    <span className="w-[92px] text-right font-medium text-[#14181F]">
                      {formatCurrency(slice.value)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Cumulative Cash Flow */}
        <section className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14181F]">
                Cumulative Net Cash Flow
              </h2>
              <p className="mt-0.5 text-xs text-[#5C6470]">
                Running bakery profit across the selected window
              </p>
            </div>
            <span
              className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                summary.netProfit >= 0 ? 'text-[#1E40AF]' : 'text-[#D63333]'
              }`}
            >
              {summary.netProfit >= 0 ? '+' : ''}
              {formatCurrency(summary.netProfit)}
            </span>
          </div>

          <div className="mt-5 h-[220px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cumProfitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1E40AF" stopOpacity={0.26} />
                    <stop offset="100%" stopColor="#1E40AF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE8DE" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#57534E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  tick={{ fill: '#57534E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  width={64}
                />
                <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v, true)} />} />
                <Area
                  type="monotone"
                  dataKey="cumulativeProfit"
                  name="Cumulative Profit"
                  stroke="#1E40AF"
                  strokeWidth={2.4}
                  fill="url(#cumProfitGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Bottom 2-column row: Revenue Streams + Recent Entries */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Income Streams ranked bars */}
        <section className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14181F]">
                Income by Stream
              </h2>
              <p className="mt-0.5 text-xs text-[#5C6470]">
                Where your bakery revenue comes from
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToTransactions({ type: 'income' })}
              className="text-xs font-semibold text-[#1E40AF] hover:underline whitespace-nowrap shrink-0"
            >
              All income
            </button>
          </div>

          <div className="mt-5 flex-1 space-y-3.5">
            {incomeSlices.map((slice) => (
              <button
                key={slice.name}
                type="button"
                onClick={() => onJumpToTransactions({ type: 'income', category: slice.name })}
                className="group block w-full text-left"
              >
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-medium text-[#1F2937] group-hover:text-[#1B6B4F] transition-colors truncate">
                    {slice.name}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                    <span className="text-[#5C6470]">{slice.share.toFixed(1)}%</span>
                    <span className="font-semibold text-[#14181F]">{formatCurrency(slice.value)}</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F1F3F5]">
                  <div
                    className="h-full rounded-full transition-opacity duration-200 group-hover:opacity-85"
                    style={{
                      width: `${Math.max(2, slice.share)}%`,
                      backgroundColor: slice.color,
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Entries ledger preview */}
        <section className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14181F]">
                Recent Entries
              </h2>
              <p className="mt-0.5 text-xs text-[#5C6470]">
                Latest income and expense records in this period
              </p>
            </div>
            <button
              type="button"
              onClick={() => onJumpToTransactions({ type: 'all' })}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E40AF] hover:underline whitespace-nowrap shrink-0"
            >
              View full ledger
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="ledger-scroll mt-4 -mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
            <table className="w-full min-w-[500px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E4E7EC] text-[11px] font-medium text-[#5C6470]">
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Description</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-2 text-right">Amount</th>
                  <th className="py-2.5 w-9" aria-label="Actions" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] text-[13px]">
                {recentEntries.map((tx) => (
                  <tr
                    key={tx.id}
                    className="group transition-colors hover:bg-[#F9FAFB]"
                  >
                    <td className="py-2.5 pr-3 font-mono text-xs tabular-nums text-[#5C6470] whitespace-nowrap">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="max-w-[230px] truncate font-medium text-[#14181F]">
                        {tx.description}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#5C6470] whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td
                      className={`py-2.5 pr-2 text-right font-mono text-[13px] font-semibold tabular-nums whitespace-nowrap ${
                        tx.type === 'income' ? 'text-[#0D8A5B]' : 'text-[#D63333]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '−'}
                      {formatCurrency(tx.amount, true)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#6B7280] opacity-70 transition-all hover:bg-[#ECEFF3] hover:text-[#14181F] hover:opacity-100"
                        aria-label={`Edit ${tx.description}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
