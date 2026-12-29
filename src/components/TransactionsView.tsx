import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  Transaction,
} from '../types';
import {
  computeSummary,
  exportTransactionsToCsv,
  formatCurrency,
  formatShortDate,
} from '../utils/finance';

type SortField = 'date' | 'description' | 'category' | 'paymentMethod' | 'amount';

interface TransactionsViewProps {
  transactions: Transaction[];
  typeFilter: 'all' | 'income' | 'expense';
  categoryFilter: string;
  onTypeFilterChange: (next: 'all' | 'income' | 'expense') => void;
  onCategoryFilterChange: (next: string) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onAddNew: () => void;
}

export function TransactionsView({
  transactions,
  typeFilter,
  categoryFilter,
  onTypeFilterChange,
  onCategoryFilterChange,
  onEdit,
  onDelete,
  onAddNew,
}: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [visibleCount, setVisibleCount] = useState(40);

  const availableCategories = useMemo(() => {
    if (typeFilter === 'income') return INCOME_CATEGORIES;
    if (typeFilter === 'expense') return EXPENSE_CATEGORIES;
    return [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
  }, [typeFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.description.toLowerCase().includes(q) ||
        t.counterparty.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.paymentMethod.toLowerCase().includes(q) ||
        (t.notes?.toLowerCase().includes(q) ?? false)
      );
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    list.sort((a, b) => {
      if (sortField === 'amount') {
        const va = a.type === 'income' ? a.amount : -a.amount;
        const vb = b.type === 'income' ? b.amount : -b.amount;
        return (va - vb) * mult;
      }
      const va = String(a[sortField] ?? '').toLowerCase();
      const vb = String(b[sortField] ?? '').toLowerCase();
      if (va < vb) return -1 * mult;
      if (va > vb) return 1 * mult;
      return 0;
    });

    return list;
  }, [transactions, typeFilter, categoryFilter, search, sortField, sortDir]);

  const summary = useMemo(() => computeSummary(filtered), [filtered]);
  const displayed = filtered.slice(0, visibleCount);
  const hasFilters = typeFilter !== 'all' || categoryFilter !== 'all' || search.trim() !== '';

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'date' || field === 'amount' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 opacity-45" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-[#14181F]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[#14181F]" />
    );
  };

  return (
    <div className="space-y-4">
      {/* Compact live filter summary row */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E4E7EC] bg-white px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <div>
            <span className="text-[#5C6470]">Showing </span>
            <span className="font-mono font-semibold tabular-nums text-[#14181F]">
              {filtered.length}
            </span>
            <span className="text-[#5C6470]"> entries</span>
          </div>
          <span className="hidden h-3.5 w-px bg-[#E4E7EC] sm:inline-block" aria-hidden="true" />
          <div>
            <span className="text-[#57534E]">Income </span>
            <span className="font-mono font-semibold tabular-nums text-[#0D8A5B]">
              +{formatCurrency(summary.totalIncome, true)}
            </span>
          </div>
          <div>
            <span className="text-[#57534E]">Expenses </span>
            <span className="font-mono font-semibold tabular-nums text-[#D63333]">
              −{formatCurrency(summary.totalExpenses, true)}
            </span>
          </div>
          <div>
            <span className="text-[#57534E]">Net </span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                summary.netProfit >= 0 ? 'text-[#1E40AF]' : 'text-[#D63333]'
              }`}
            >
              {summary.netProfit >= 0 ? '+' : ''}
              {formatCurrency(summary.netProfit, true)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => exportTransactionsToCsv(filtered)}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B4F]"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Main ledger card */}
      <section className="rounded-xl border border-[#E4E7EC] bg-white">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-[#E4E7EC] p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(40);
                }}
                placeholder="Search descriptions, vendors, notes..."
                aria-label="Search transactions"
                className="w-full rounded-lg border border-[#CBD2DB] bg-white py-2 pl-9 pr-3 text-sm text-[#14181F] placeholder:text-[#98A2B3] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
              />
            </div>

            <div className="inline-flex items-center rounded-lg bg-[#F3F4F6] p-1 self-start">
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    onTypeFilterChange(t);
                    onCategoryFilterChange('all');
                    setVisibleCount(40);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B4F] ${
                    typeFilter === t
                      ? 'bg-white text-[#14181F] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'text-[#5C6470] hover:text-[#14181F]'
                  }`}
                >
                  {t === 'expense' ? 'Expenses' : t === 'income' ? 'Income' : 'All'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={categoryFilter}
              onChange={(e) => {
                onCategoryFilterChange(e.target.value);
                setVisibleCount(40);
              }}
              aria-label="Filter by category"
              className="rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-xs font-medium text-[#374151] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
            >
              <option value="all">All categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  onTypeFilterChange('all');
                  onCategoryFilterChange('all');
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-[#5C6470] hover:bg-[#F3F4F6] hover:text-[#14181F] whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        {displayed.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-base font-semibold text-[#14181F]">No matching entries</h3>
            <p className="mt-1 text-sm text-[#5C6470]">
              Adjust your search terms or filters, or record a new bakery entry.
            </p>
            <button
              type="button"
              onClick={onAddNew}
              className="mt-5 rounded-lg bg-[#14181F] px-4 py-2 text-sm font-medium text-white hover:bg-[#2A303B]"
            >
              Record entry
            </button>
          </div>
        ) : (
          <div className="ledger-scroll overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E4E7EC] bg-[#FAFBFB] text-[11px] font-medium text-[#5C6470]">
                  <th className="py-2.5 pl-5 pr-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-[#14181F]"
                    >
                      Date {renderSortIcon('date')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('description')}
                      className="inline-flex items-center gap-1 hover:text-[#14181F]"
                    >
                      Description {renderSortIcon('description')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('category')}
                      className="inline-flex items-center gap-1 hover:text-[#14181F]"
                    >
                      Category {renderSortIcon('category')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('paymentMethod')}
                      className="inline-flex items-center gap-1 hover:text-[#14181F]"
                    >
                      Method {renderSortIcon('paymentMethod')}
                    </button>
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('amount')}
                      className="ml-auto inline-flex items-center gap-1 hover:text-[#14181F]"
                    >
                      Amount {renderSortIcon('amount')}
                    </button>
                  </th>
                  <th className="py-2.5 pl-2 pr-5 text-right w-20">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F5] text-[13px]">
                {displayed.map((tx) => (
                  <tr key={tx.id} className="transition-colors hover:bg-[#F9FAFB]">
                    <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-[#5C6470] whitespace-nowrap">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="max-w-[290px] truncate font-medium text-[#14181F]">
                        {tx.description}
                      </div>
                      <div className="mt-0.5 text-xs text-[#5C6470] truncate max-w-[290px]">
                        {tx.counterparty}
                        {tx.notes ? ` · ${tx.notes}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs whitespace-nowrap">
                      <span className="font-medium text-[#374151]">{tx.category}</span>
                      <span className="mx-1.5 text-[#CBD2DB]" aria-hidden="true">
                        ·
                      </span>
                      <span className={tx.type === 'income' ? 'font-medium text-[#0D8A5B]' : 'font-medium text-[#D63333]'}>
                        {tx.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#57534E] whitespace-nowrap">
                      {tx.paymentMethod}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono text-[13px] font-semibold tabular-nums whitespace-nowrap ${
                        tx.type === 'income' ? 'text-[#0D8A5B]' : 'text-[#D63333]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '−'}
                      {formatCurrency(tx.amount, true)}
                    </td>
                    <td className="py-3 pl-2 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(tx)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5C6470] transition-colors hover:bg-[#ECEFF3] hover:text-[#14181F]"
                          aria-label={`Edit ${tx.description}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(tx)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5C6470] transition-colors hover:bg-[#FBEFEE] hover:text-[#B43E2F]"
                          aria-label={`Delete ${tx.description}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > visibleCount && (
          <div className="border-t border-[#E4E7EC] px-5 py-3 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 40)}
              className="text-xs font-medium text-[#1B6B4F] hover:underline"
            >
              Show more ({filtered.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
