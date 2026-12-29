import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Pencil, X } from 'lucide-react';
import { BudgetMap, ExpenseCategory, Transaction } from '../types';
import {
  buildBudgetComparison,
  formatCompactCurrency,
  formatCurrency,
  formatMonthKey,
  getAvailableMonths,
} from '../utils/finance';
import { ChartTooltip } from './ChartTooltip';

interface BudgetsViewProps {
  transactions: Transaction[];
  budgets: BudgetMap;
  onUpdateBudget: (category: ExpenseCategory, nextLimit: number) => void;
}

export function BudgetsView({
  transactions,
  budgets,
  onUpdateBudget,
}: BudgetsViewProps) {
  const availableMonths = useMemo(() => {
    const list = getAvailableMonths(transactions);
    return list.length > 0 ? list : ['2026-12'];
  }, [transactions]);

  const [selectedMonth, setSelectedMonth] = useState<string>(availableMonths[0]);
  const [editingCat, setEditingCat] = useState<ExpenseCategory | null>(null);
  const [draftAmount, setDraftAmount] = useState('');

  const activeMonth = availableMonths.includes(selectedMonth)
    ? selectedMonth
    : availableMonths[0];

  const rows = useMemo(
    () => buildBudgetComparison(transactions, budgets, activeMonth),
    [transactions, budgets, activeMonth],
  );

  const totalBudget = rows.reduce((sum, r) => sum + r.budget, 0);
  const totalActual = rows.reduce((sum, r) => sum + r.actual, 0);
  const totalRemaining = totalBudget - totalActual;
  const totalPct = totalBudget > 0 ? (totalActual / totalBudget) * 100 : 0;

  const chartData = rows.map((r) => ({
    name: r.category.replace(' & ', '/').replace('Flour/Ingredients', 'Ingredients'),
    Budget: r.budget,
    Actual: r.actual,
  }));

  const startEdit = (cat: ExpenseCategory, current: number) => {
    setEditingCat(cat);
    setDraftAmount(String(current));
  };

  const commitEdit = () => {
    if (!editingCat) return;
    const parsed = parseFloat(draftAmount);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onUpdateBudget(editingCat, Math.round(parsed));
    }
    setEditingCat(null);
  };

  return (
    <div className="space-y-6">
      {/* Month selector & high-level summary */}
      <div className="flex flex-col gap-4 rounded-xl border border-[#E4E7EC] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-8">
          <div>
            <div className="text-xs font-medium text-[#5C6470]">Monthly Budget</div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#14181F]">
              {formatCurrency(totalBudget)}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[#5C6470]">Actual Spend</div>
            <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#14181F]">
              {formatCurrency(totalActual)}
            </div>
            <div className="mt-0.5 text-xs font-mono tabular-nums text-[#5C6470]">
              {totalPct.toFixed(1)}% utilized
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-[#5C6470]">
              {totalRemaining >= 0 ? 'Remaining Headroom' : 'Over Monthly Budget'}
            </div>
            <div
              className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${
                totalRemaining >= 0 ? 'text-[#0D8A5B]' : 'text-[#D63333]'
              }`}
            >
              {totalRemaining >= 0 ? '' : '−'}
              {formatCurrency(Math.abs(totalRemaining))}
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <label htmlFor="budget-month" className="mb-1 block text-xs font-medium text-[#5C6470]">
            Month
          </label>
          <select
            id="budget-month"
            value={activeMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm font-medium text-[#14181F] sm:w-48 focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
          >
            {availableMonths.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthKey(mk, true)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Budget vs Actual Chart */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#14181F]">
              Budget vs. Actual Spending
            </h2>
            <p className="mt-0.5 text-xs text-[#5C6470]">
              {formatMonthKey(activeMonth, true)} operating spend compared with monthly category limits
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-[#44403C]">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#93C5FD]" aria-hidden="true" />
              Monthly Budget
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#D63333]" aria-hidden="true" />
              Actual Spend
            </span>
          </div>
        </div>

        <div className="mt-6 h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE8DE" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#57534E', fontSize: 11 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => formatCompactCurrency(v)}
                tick={{ fill: '#57534E', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                width={64}
              />
              <Tooltip
                cursor={{ fill: '#FAF7F2' }}
                content={<ChartTooltip valueFormatter={(v) => formatCurrency(v, true)} />}
              />
              <Bar dataKey="Budget" fill="#93C5FD" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="Actual" fill="#D63333" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Editable Budget Progress List */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="font-display text-lg font-semibold text-[#14181F]">
            Category Limits
          </h2>
          <p className="mt-0.5 text-xs text-[#5C6470]">
            Click the edit icon next to any target to adjust your monthly bakery cap. Changes save automatically.
          </p>
        </div>

        <div className="divide-y divide-[#F1F3F5]">
          {rows.map((row) => {
            const barPct = Math.min(100, Math.max(0, row.percentUsed));
            const statusText =
              row.status === 'over-budget'
                ? 'Over budget'
                : row.status === 'near-limit'
                  ? 'Near limit'
                  : 'On track';
            const statusColor =
              row.status === 'over-budget'
                ? 'text-[#D63333]'
                : row.status === 'near-limit'
                  ? 'text-[#B86E00]'
                  : 'text-[#0D8A5B]';
            const barColor =
              row.status === 'over-budget'
                ? '#D63333'
                : row.status === 'near-limit'
                  ? '#E08E0B'
                  : '#0D8A5B';

            const isEditing = editingCat === row.category;

            return (
              <div key={row.category} className="py-4 first:pt-2 last:pb-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5 text-sm">
                    <span className="font-semibold text-[#14181F]">{row.category}</span>
                    <span className="text-[#CBD2DB]" aria-hidden="true">
                      ·
                    </span>
                    <span className={`text-xs font-medium ${statusColor}`}>{statusText}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                    <span className="text-[#14181F] font-semibold">
                      {formatCurrency(row.actual)}
                    </span>
                    <span className="text-[#5C6470]">of</span>

                    {isEditing ? (
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          value={draftAmount}
                          onChange={(e) => setDraftAmount(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit();
                            if (e.key === 'Escape') setEditingCat(null);
                          }}
                          autoFocus
                          aria-label={`Budget limit for ${row.category}`}
                          className="w-24 rounded-md border border-[#1B6B4F] px-2 py-1 text-right font-mono text-xs tabular-nums text-[#14181F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
                        />
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#1B6B4F] text-white hover:bg-[#144E39]"
                          aria-label="Save budget"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCat(null)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#F3F4F6] text-[#5C6470] hover:text-[#14181F]"
                          aria-label="Cancel edit"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(row.category, row.budget)}
                        className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[#374151] hover:bg-[#F3F4F6] hover:text-[#14181F]"
                        aria-label={`Edit budget limit for ${row.category}`}
                      >
                        <span>{formatCurrency(row.budget)}</span>
                        <Pencil className="h-3 w-3 text-[#6B7280]" />
                      </button>
                    )}

                    <span className="text-[#CBD2DB]" aria-hidden="true">
                      ·
                    </span>
                    <span className={`w-32 text-right ${row.remaining >= 0 ? 'text-[#5C6470]' : 'text-[#B43E2F] font-medium'}`}>
                      {row.remaining >= 0
                        ? `${formatCurrency(row.remaining)} left`
                        : `${formatCurrency(Math.abs(row.remaining))} over`}
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#F1F3F5]">
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{ width: `${barPct}%`, backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
