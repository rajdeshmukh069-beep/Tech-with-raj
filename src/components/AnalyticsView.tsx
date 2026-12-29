import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  TimeRange,
  Transaction,
} from '../types';
import {
  buildCategoryBreakdown,
  buildDayOfWeekSales,
  buildPaymentMethodBreakdown,
  buildTrendSeries,
  formatCompactCurrency,
  formatCurrency,
  formatMonthKey,
  getAvailableMonths,
} from '../utils/finance';
import { ChartTooltip } from './ChartTooltip';

interface AnalyticsViewProps {
  allTransactions: Transaction[];
  filteredTransactions: Transaction[];
  timeRange: TimeRange;
}

export function AnalyticsView({
  allTransactions,
  filteredTransactions,
  timeRange,
}: AnalyticsViewProps) {
  const trendSeries = useMemo(
    () => buildTrendSeries(filteredTransactions, timeRange === '7D' || timeRange === '30D' ? '30D' : timeRange),
    [filteredTransactions, timeRange],
  );
  const dowSales = useMemo(
    () => buildDayOfWeekSales(filteredTransactions),
    [filteredTransactions],
  );
  const paymentSlices = useMemo(
    () => buildPaymentMethodBreakdown(filteredTransactions),
    [filteredTransactions],
  );
  const expenseSlices = useMemo(
    () => buildCategoryBreakdown(filteredTransactions, 'expense'),
    [filteredTransactions],
  );

  // Build 6-month category matrix across allTransactions so the P&L table is always informative
  const recentMonths = useMemo(() => {
    return getAvailableMonths(allTransactions).slice(0, 6).reverse();
  }, [allTransactions]);

  const matrix = useMemo(() => {
    const buildRows = (type: 'income' | 'expense', categories: string[]) => {
      return categories.map((cat) => {
        const monthly = recentMonths.map((mk) => {
          return allTransactions
            .filter((t) => t.type === type && t.category === cat && t.date.startsWith(mk))
            .reduce((sum, t) => sum + t.amount, 0);
        });
        const total = monthly.reduce((a, b) => a + b, 0);
        return { category: cat, monthly, total };
      });
    };

    const incomeRows = buildRows('income', INCOME_CATEGORIES).filter((r) => r.total > 0);
    const expenseRows = buildRows('expense', EXPENSE_CATEGORIES).filter((r) => r.total > 0);

    const incomeTotals = recentMonths.map((_, idx) =>
      incomeRows.reduce((sum, r) => sum + r.monthly[idx], 0),
    );
    const expenseTotals = recentMonths.map((_, idx) =>
      expenseRows.reduce((sum, r) => sum + r.monthly[idx], 0),
    );
    const netTotals = recentMonths.map((_, idx) => incomeTotals[idx] - expenseTotals[idx]);

    return { incomeRows, expenseRows, incomeTotals, expenseTotals, netTotals };
  }, [allTransactions, recentMonths]);

  if (filteredTransactions.length === 0) {
    return (
      <div className="rounded-xl border border-[#E4E7EC] bg-white px-6 py-16 text-center">
        <h2 className="font-display text-xl font-semibold text-[#14181F]">No analytics data</h2>
        <p className="mt-2 text-sm text-[#5C6470]">
          Select a wider time window or record new income and expense entries.
        </p>
      </div>
    );
  }

  const peakDay = dowSales.reduce((best, cur) =>
    cur.avgCounterSales > best.avgCounterSales ? cur : best,
  );

  return (
    <div className="space-y-6">
      {/* Net Profit & Margin % dual-axis composed chart */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14181F]">
              Net Profit &amp; Margin Rate
            </h2>
            <p className="mt-0.5 text-xs text-[#5C6470]">
              Dollar profit bars overlaid with percentage profit margin across each period
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#44403C] font-medium">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0D8A5B]" aria-hidden="true" />
              Net profit (₹)
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-0.5 w-4 bg-[#1E40AF]" aria-hidden="true" />
              Margin (%)
            </span>
          </div>
        </div>

        <div className="mt-6 h-[310px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={trendSeries} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEFF3" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#5C6470', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                dy={8}
              />
              <YAxis
                yAxisId="left"
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => formatCompactCurrency(v)}
                tick={{ fill: '#5C6470', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                width={64}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `${v}%`}
                tick={{ fill: '#5C6470', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                width={46}
              />
              <ReferenceLine yAxisId="left" y={0} stroke="#CBD2DB" />
              <Tooltip
                content={
                  <ChartTooltip
                    valueFormatter={(val, name) =>
                      name?.includes('Margin') ? `${val.toFixed(1)}%` : formatCurrency(val, true)
                    }
                  />
                }
              />
              <Bar yAxisId="left" dataKey="profit" name="Net Profit" radius={[4, 4, 0, 0]} maxBarSize={36}>
                {trendSeries.map((pt) => (
                  <Cell key={pt.key} fill={pt.profit >= 0 ? '#0D8A5B' : '#D63333'} />
                ))}
              </Bar>
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="margin"
                name="Profit Margin"
                stroke="#1E40AF"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#1E40AF', strokeWidth: 2 }}
                activeDot={{ r: 5.5, fill: '#1E40AF' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Day of week + Payment method row */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <section className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#14181F]">
                Average Counter Sales by Day
              </h2>
              <p className="mt-0.5 text-xs text-[#5C6470]">
                Peak day: <span className="font-medium text-[#14181F]">{peakDay.day}</span> averaging{' '}
                <span className="font-mono tabular-nums text-[#14181F]">
                  {formatCurrency(peakDay.avgCounterSales)}
                </span>{' '}
                per recorded batch
              </p>
            </div>
          </div>

          <div className="mt-5 h-[250px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dowSales} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ECEFF3" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5C6470', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                  dy={6}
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
                  content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />}
                />
                <Bar
                  dataKey="avgCounterSales"
                  name="Avg Counter Sales"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={42}
                >
                  {dowSales.map((pt) => (
                    <Cell
                      key={pt.day}
                      fill={pt.day === peakDay.day ? '#E08E0B' : '#2563EB'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#14181F]">
              Income by Payment Method
            </h2>
            <p className="mt-0.5 text-xs text-[#5C6470]">
              Share of total revenue across tender types
            </p>
          </div>

          <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-5 sm:flex-row">
            <div className="h-[190px] w-[190px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentSlices}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {paymentSlices.map((s) => (
                      <Cell key={s.name} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v, true)} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="w-full space-y-2.5">
              {paymentSlices.map((s) => (
                <div key={s.name} className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex items-center gap-2 text-[#374151]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: s.color }}
                      aria-hidden="true"
                    />
                    <span className="font-medium">{s.name}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#14181F]">
                    {s.share.toFixed(1)}% · {formatCompactCurrency(s.value)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Expense category horizontal bar chart */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="font-display text-lg font-semibold text-[#14181F]">
            Operating Costs Ranked
          </h2>
          <p className="mt-0.5 text-xs text-[#5C6470]">
            Total spending by expense category during the selected period
          </p>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={expenseSlices}
              layout="vertical"
              margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#ECEFF3" />
              <XAxis
                type="number"
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => formatCompactCurrency(v)}
                tick={{ fill: '#5C6470', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              />
              <YAxis
                type="category"
                dataKey="name"
                axisLine={false}
                tickLine={false}
                width={138}
                tick={{ fill: '#374151', fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: '#F6F7F8' }}
                content={<ChartTooltip valueFormatter={(v) => formatCurrency(v, true)} />}
              />
              <Bar dataKey="value" name="Spend" radius={[0, 4, 4, 0]} barSize={20}>
                {expenseSlices.map((s) => (
                  <Cell key={s.name} fill={s.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 6-Month Profit & Loss Summary Matrix */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="font-display text-lg font-semibold text-[#14181F]">
            6-Month Profit &amp; Loss Statement
          </h2>
          <p className="mt-0.5 text-xs text-[#5C6470]">
            Category totals across the six most recent months of records
          </p>
        </div>

        <div className="ledger-scroll -mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#CBD2DB] font-medium text-[#5C6470]">
                <th className="py-2.5 pr-4">Category</th>
                {recentMonths.map((mk) => (
                  <th key={mk} className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatMonthKey(mk)}
                  </th>
                ))}
                <th className="py-2.5 pl-4 text-right font-mono tabular-nums whitespace-nowrap text-[#14181F]">
                  6-Mo Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F3F5]">
              {/* Income section */}
              <tr className="bg-[#FAF7F2]">
                <td colSpan={recentMonths.length + 2} className="py-2 pl-2 font-semibold text-[#0D8A5B]">
                  Income
                </td>
              </tr>
              {matrix.incomeRows.map((row) => (
                <tr key={row.category} className="hover:bg-[#FAF7F2]">
                  <td className="py-2 pl-2 pr-4 text-[#374151] whitespace-nowrap">{row.category}</td>
                  {row.monthly.map((val, i) => (
                    <td key={recentMonths[i]} className="py-2 px-2.5 text-right font-mono tabular-nums text-[#374151]">
                      {val > 0 ? formatCurrency(val) : '—'}
                    </td>
                  ))}
                  <td className="py-2 pl-4 text-right font-mono font-medium tabular-nums text-[#181615]">
                    {formatCurrency(row.total)}
                  </td>
                </tr>
              ))}
              <tr className="border-t border-[#C9C1B3] bg-[#E3F5ED]/75 font-semibold">
                <td className="py-2.5 pl-2 pr-4 text-[#096140]">Total Income</td>
                {matrix.incomeTotals.map((val, i) => (
                  <td key={recentMonths[i]} className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#096140]">
                    {formatCurrency(val)}
                  </td>
                ))}
                <td className="py-2.5 pl-4 text-right font-mono tabular-nums text-[#096140]">
                  {formatCurrency(matrix.incomeTotals.reduce((a, b) => a + b, 0))}
                </td>
              </tr>

              {/* Expense section */}
              <tr className="bg-[#FAF7F2]">
                <td colSpan={recentMonths.length + 2} className="py-2 pl-2 font-semibold text-[#D63333]">
                  Expenses
                </td>
              </tr>
              {matrix.expenseRows.map((row) => (
                <tr key={row.category} className="hover:bg-[#FAF7F2]">
                  <td className="py-2 pl-2 pr-4 text-[#374151] whitespace-nowrap">{row.category}</td>
                  {row.monthly.map((val, i) => (
                    <td key={recentMonths[i]} className="py-2 px-2.5 text-right font-mono tabular-nums text-[#374151]">
                      {val > 0 ? formatCurrency(val) : '—'}
                    </td>
                  ))}
                  <td className="py-2 pl-4 text-right font-mono font-medium tabular-nums text-[#181615]">
                    {formatCurrency(row.total)}
                  </td>
                </tr>
              ))}
              <tr className="border-t border-[#C9C1B3] bg-[#FCE9E9]/75 font-semibold">
                <td className="py-2.5 pl-2 pr-4 text-[#9E1C1C]">Total Expenses</td>
                {matrix.expenseTotals.map((val, i) => (
                  <td key={recentMonths[i]} className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#9E1C1C]">
                    {formatCurrency(val)}
                  </td>
                ))}
                <td className="py-2.5 pl-4 text-right font-mono tabular-nums text-[#9E1C1C]">
                  {formatCurrency(matrix.expenseTotals.reduce((a, b) => a + b, 0))}
                </td>
              </tr>

              {/* Net Profit bottom line */}
              <tr className="border-t-2 border-[#1E3A8A] bg-[#E8EEFC]/40 font-semibold text-[13px]">
                <td className="py-3 pl-2 pr-4 text-[#1E3A8A]">Net Profit</td>
                {matrix.netTotals.map((val, i) => (
                  <td
                    key={recentMonths[i]}
                    className={`py-3 px-2.5 text-right font-mono tabular-nums ${
                      val >= 0 ? 'text-[#0D8A5B]' : 'text-[#D63333]'
                    }`}
                  >
                    {val >= 0 ? '+' : ''}
                    {formatCurrency(val)}
                  </td>
                ))}
                <td
                  className={`py-3 pl-4 text-right font-mono tabular-nums ${
                    matrix.netTotals.reduce((a, b) => a + b, 0) >= 0 ? 'text-[#0D8A5B]' : 'text-[#D63333]'
                  }`}
                >
                  {matrix.netTotals.reduce((a, b) => a + b, 0) >= 0 ? '+' : ''}
                  {formatCurrency(matrix.netTotals.reduce((a, b) => a + b, 0))}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
