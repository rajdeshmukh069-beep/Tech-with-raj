import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_COLORS,
  INCOME_CATEGORIES,
  INCOME_CATEGORY_COLORS,
  PAYMENT_METHOD_COLORS,
  PAYMENT_METHODS,
  BudgetMap,
  ExpenseCategory,
  IncomeCategory,
  PaymentMethod,
  TimeRange,
  Transaction,
} from '../types';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const currencyExactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const shortDateFormatter = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const monthLabelFormatter = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  year: '2-digit',
});

const monthFullFormatter = new Intl.DateTimeFormat('en-IN', {
  month: 'long',
  year: 'numeric',
});

export function formatCurrency(value: number, exact = false): string {
  return exact ? currencyExactFormatter.format(value) : currencyFormatter.format(value);
}

export function formatCompactCurrency(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(abs >= 10_00_00_000 ? 1 : 2).replace(/\.0$/, '')}Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(abs >= 10_00_000 ? 1 : 2).replace(/\.0$/, '')}L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  }
  return currencyFormatter.format(value);
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return shortDateFormatter.format(new Date(y, m - 1, d));
}

export function formatMonthKey(monthKey: string, full = false): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return full ? monthFullFormatter.format(date) : monthLabelFormatter.format(date);
}

export function getReferenceDate(transactions: Transaction[]): Date {
  if (transactions.length === 0) return new Date(2026, 11, 28);
  let latest = transactions[0].date;
  for (const t of transactions) {
    if (t.date > latest) latest = t.date;
  }
  const [y, m, d] = latest.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getRangeDays(range: TimeRange): number | null {
  switch (range) {
    case '7D':
      return 7;
    case '30D':
      return 30;
    case '90D':
      return 90;
    case '6M':
      return 183;
    case '12M':
      return 365;
    case 'ALL':
      return null;
  }
}

export function filterByTimeRange(
  transactions: Transaction[],
  range: TimeRange,
): Transaction[] {
  const days = getRangeDays(range);
  if (days === null || transactions.length === 0) return transactions;

  const refDate = getReferenceDate(transactions);
  const cutoff = new Date(refDate);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  const cutoffIso = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;

  return transactions.filter((t) => t.date >= cutoffIso);
}

export function getPreviousPeriodTransactions(
  transactions: Transaction[],
  range: TimeRange,
): Transaction[] {
  const days = getRangeDays(range);
  if (days === null || transactions.length === 0) return [];

  const refDate = getReferenceDate(transactions);
  const currentStart = new Date(refDate);
  currentStart.setDate(currentStart.getDate() - (days - 1));

  const prevEnd = new Date(currentStart);
  prevEnd.setDate(prevEnd.getDate() - 1);

  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - (days - 1));

  const toIso = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

  const startIso = toIso(prevStart);
  const endIso = toIso(prevEnd);
  return transactions.filter((t) => t.date >= startIso && t.date <= endIso);
}

export interface PeriodSummary {
  totalIncome: number;
  totalExpenses: number;
  netProfit: number;
  profitMargin: number;
  incomeCount: number;
  expenseCount: number;
  avgIncome: number;
}

export function computeSummary(transactions: Transaction[]): PeriodSummary {
  let totalIncome = 0;
  let totalExpenses = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const t of transactions) {
    if (t.type === 'income') {
      totalIncome += t.amount;
      incomeCount += 1;
    } else {
      totalExpenses += t.amount;
      expenseCount += 1;
    }
  }

  const netProfit = totalIncome - totalExpenses;
  const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;
  const avgIncome = incomeCount > 0 ? totalIncome / incomeCount : 0;

  return {
    totalIncome,
    totalExpenses,
    netProfit,
    profitMargin,
    incomeCount,
    expenseCount,
    avgIncome,
  };
}

export function pctDelta(current: number, previous: number): number | null {
  if (Math.abs(previous) < 0.01) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export interface PeriodChartPoint {
  key: string;
  label: string;
  income: number;
  expenses: number;
  profit: number;
  margin: number;
  cumulativeProfit: number;
}

export function buildTrendSeries(
  transactions: Transaction[],
  range: TimeRange,
): PeriodChartPoint[] {
  const byDaily = range === '7D' || range === '30D';
  const buckets = new Map<string, { income: number; expenses: number }>();

  for (const t of transactions) {
    const key = byDaily ? t.date : t.date.slice(0, 7);
    const entry = buckets.get(key) ?? { income: 0, expenses: 0 };
    if (t.type === 'income') entry.income += t.amount;
    else entry.expenses += t.amount;
    buckets.set(key, entry);
  }

  const keys = Array.from(buckets.keys()).sort();
  let running = 0;

  return keys.map((key) => {
    const entry = buckets.get(key)!;
    const profit = entry.income - entry.expenses;
    running += profit;
    const margin = entry.income > 0 ? (profit / entry.income) * 100 : 0;

    let label = key;
    if (byDaily) {
      const [, m, d] = key.split('-').map(Number);
      label = `${new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(2026, m - 1, d))} ${d}`;
    } else {
      label = formatMonthKey(key);
    }

    return {
      key,
      label,
      income: Math.round(entry.income * 100) / 100,
      expenses: Math.round(entry.expenses * 100) / 100,
      profit: Math.round(profit * 100) / 100,
      margin: Math.round(margin * 10) / 10,
      cumulativeProfit: Math.round(running * 100) / 100,
    };
  });
}

export interface CategorySlice {
  name: string;
  value: number;
  share: number;
  count: number;
  color: string;
}

export function buildCategoryBreakdown(
  transactions: Transaction[],
  type: 'income' | 'expense',
): CategorySlice[] {
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const totals = new Map<string, { value: number; count: number }>();

  let grandTotal = 0;
  for (const t of transactions) {
    if (t.type !== type) continue;
    const curr = totals.get(t.category) ?? { value: 0, count: 0 };
    curr.value += t.amount;
    curr.count += 1;
    totals.set(t.category, curr);
    grandTotal += t.amount;
  }

  return categories
    .map((name) => {
      const entry = totals.get(name) ?? { value: 0, count: 0 };
      const color =
        type === 'income'
          ? INCOME_CATEGORY_COLORS[name as IncomeCategory]
          : EXPENSE_CATEGORY_COLORS[name as ExpenseCategory];
      return {
        name,
        value: Math.round(entry.value * 100) / 100,
        share: grandTotal > 0 ? (entry.value / grandTotal) * 100 : 0,
        count: entry.count,
        color,
      };
    })
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
}

export function buildPaymentMethodBreakdown(transactions: Transaction[]): CategorySlice[] {
  const totals = new Map<PaymentMethod, { value: number; count: number }>();
  let grandTotal = 0;

  for (const t of transactions) {
    if (t.type !== 'income') continue;
    const curr = totals.get(t.paymentMethod) ?? { value: 0, count: 0 };
    curr.value += t.amount;
    curr.count += 1;
    totals.set(t.paymentMethod, curr);
    grandTotal += t.amount;
  }

  return PAYMENT_METHODS.map((name) => {
    const entry = totals.get(name) ?? { value: 0, count: 0 };
    return {
      name,
      value: Math.round(entry.value * 100) / 100,
      share: grandTotal > 0 ? (entry.value / grandTotal) * 100 : 0,
      count: entry.count,
      color: PAYMENT_METHOD_COLORS[name],
    };
  })
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
}

export interface DayOfWeekPoint {
  day: string;
  avgCounterSales: number;
  totalIncome: number;
  entries: number;
}

const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function buildDayOfWeekSales(transactions: Transaction[]): DayOfWeekPoint[] {
  // Index 0 = Mon ... 6 = Sun
  const stats = Array.from({ length: 7 }, () => ({
    counterSum: 0,
    counterCount: 0,
    totalIncome: 0,
    entries: 0,
  }));

  for (const t of transactions) {
    if (t.type !== 'income') continue;
    const [y, m, d] = t.date.split('-').map(Number);
    const jsDow = new Date(y, m - 1, d).getDay(); // 0=Sun..6=Sat
    const idx = jsDow === 0 ? 6 : jsDow - 1;
    stats[idx].totalIncome += t.amount;
    stats[idx].entries += 1;
    if (t.category === 'Counter Sales') {
      stats[idx].counterSum += t.amount;
      stats[idx].counterCount += 1;
    }
  }

  return WEEK_LABELS.map((day, i) => ({
    day,
    avgCounterSales:
      stats[i].counterCount > 0 ? Math.round(stats[i].counterSum / stats[i].counterCount) : 0,
    totalIncome: Math.round(stats[i].totalIncome),
    entries: stats[i].entries,
  }));
}

export function getAvailableMonths(transactions: Transaction[]): string[] {
  const set = new Set<string>();
  for (const t of transactions) {
    set.add(t.date.slice(0, 7));
  }
  return Array.from(set).sort().reverse();
}

export interface BudgetRow {
  category: ExpenseCategory;
  budget: number;
  actual: number;
  remaining: number;
  percentUsed: number;
  status: 'on-track' | 'near-limit' | 'over-budget';
  color: string;
}

export function buildBudgetComparison(
  transactions: Transaction[],
  budgets: BudgetMap,
  monthKey: string,
): BudgetRow[] {
  const spent = new Map<ExpenseCategory, number>();
  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    if (!t.date.startsWith(monthKey)) continue;
    const cat = t.category as ExpenseCategory;
    spent.set(cat, (spent.get(cat) ?? 0) + t.amount);
  }

  return EXPENSE_CATEGORIES.map((category) => {
    const budget = budgets[category] ?? 0;
    const actual = Math.round((spent.get(category) ?? 0) * 100) / 100;
    const remaining = Math.round((budget - actual) * 100) / 100;
    const percentUsed = budget > 0 ? (actual / budget) * 100 : 0;

    let status: BudgetRow['status'] = 'on-track';
    if (percentUsed > 100) status = 'over-budget';
    else if (percentUsed >= 85) status = 'near-limit';

    return {
      category,
      budget,
      actual,
      remaining,
      percentUsed,
      status,
      color: EXPENSE_CATEGORY_COLORS[category],
    };
  });
}

export function exportTransactionsToCsv(transactions: Transaction[], filename = 'bakery-ledger.csv') {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (/[",\n]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const headers = ['Date', 'Type', 'Category', 'Description', 'Counterparty', 'Payment Method', 'Amount', 'Notes'];
  const rows = transactions.map((t) => [
    t.date,
    t.type,
    t.category,
    t.description,
    t.counterparty,
    t.paymentMethod,
    t.type === 'income' ? t.amount.toFixed(2) : (-t.amount).toFixed(2),
    t.notes ?? '',
  ]);

  const csv = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
