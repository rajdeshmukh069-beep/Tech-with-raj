import { useEffect, useMemo, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { INITIAL_SEED_TRANSACTIONS } from './data/seedData';
import {
  BudgetMap,
  DEFAULT_BUDGETS,
  ExpenseCategory,
  TIME_RANGE_OPTIONS,
  TimeRange,
  Transaction,
  ViewId,
} from './types';
import {
  filterByTimeRange,
  formatCurrency,
  formatShortDate,
  getPreviousPeriodTransactions,
} from './utils/finance';
import { AnalyticsView } from './components/AnalyticsView';
import { BudgetsView } from './components/BudgetsView';
import { ConfirmModal } from './components/ConfirmModal';
import { OverviewView } from './components/OverviewView';
import { Sidebar } from './components/Sidebar';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';

const STORAGE_KEYS = {
  transactions: 'crumb_ledger_transactions_inr_v2',
  budgets: 'crumb_ledger_budgets_inr_v2',
};

const VIEW_META: Record<ViewId, { label: string; subtitle: string }> = {
  overview: {
    label: 'Overview',
    subtitle: 'Income, operating costs, cash flow, and recent ledger entries',
  },
  analytics: {
    label: 'Charts & Analytics',
    subtitle: 'Margin trends, peak sales days, tender mix, and 6-month P&L statement',
  },
  transactions: {
    label: 'Transactions',
    subtitle: 'Search, filter, edit, or export every bakery income and expense entry',
  },
  budgets: {
    label: 'Budgets',
    subtitle: 'Track monthly operating expenses against customizable category caps',
  },
};

function loadInitialTransactions(): Transaction[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.transactions);
    if (!raw) return INITIAL_SEED_TRANSACTIONS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Transaction[];
    return INITIAL_SEED_TRANSACTIONS;
  } catch {
    return INITIAL_SEED_TRANSACTIONS;
  }
}

function loadInitialBudgets(): BudgetMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.budgets);
    if (!raw) return { ...DEFAULT_BUDGETS };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_BUDGETS, ...parsed };
    }
    return { ...DEFAULT_BUDGETS };
  } catch {
    return { ...DEFAULT_BUDGETS };
  }
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(loadInitialTransactions);
  const [budgets, setBudgets] = useState<BudgetMap>(loadInitialBudgets);

  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [timeRange, setTimeRange] = useState<TimeRange>('12M');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Transactions cross-filtering state
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [txCategoryFilter, setTxCategoryFilter] = useState<string>('all');

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    } catch {
      // Ignore storage quota errors
    }
  }, [transactions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
    } catch {
      // Ignore storage quota errors
    }
  }, [budgets]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const sortedTransactions = useMemo(() => {
    return [...transactions].sort((a, b) =>
      a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id),
    );
  }, [transactions]);

  const filteredTransactions = useMemo(
    () => filterByTimeRange(sortedTransactions, timeRange),
    [sortedTransactions, timeRange],
  );

  const previousTransactions = useMemo(
    () => getPreviousPeriodTransactions(sortedTransactions, timeRange),
    [sortedTransactions, timeRange],
  );

  const dateRangeCaption = useMemo(() => {
    if (filteredTransactions.length === 0) return 'No recorded dates';
    const newest = filteredTransactions[0].date;
    const oldest = filteredTransactions[filteredTransactions.length - 1].date;
    if (newest === oldest) return formatShortDate(newest);
    return `${formatShortDate(oldest)} – ${formatShortDate(newest)}`;
  }, [filteredTransactions]);

  const handleOpenAdd = () => {
    setEditingTx(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (tx: Transaction) => {
    setEditingTx(tx);
    setModalOpen(true);
  };

  const handleSaveTransaction = (payload: Omit<Transaction, 'id'>, existingId?: string) => {
    if (existingId) {
      setTransactions((prev) =>
        prev.map((item) => (item.id === existingId ? { ...payload, id: existingId } : item)),
      );
      setToast('Entry updated');
    } else {
      const id = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setTransactions((prev) => [{ ...payload, id }, ...prev]);
      setToast(payload.type === 'income' ? 'Income entry added' : 'Expense entry added');
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setTransactions((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setDeleteTarget(null);
    setToast('Entry deleted');
  };

  const handleUpdateBudget = (category: ExpenseCategory, nextLimit: number) => {
    setBudgets((prev) => ({ ...prev, [category]: nextLimit }));
    setToast(`Updated ${category} budget`);
  };

  const handleConfirmReset = () => {
    setTransactions(INITIAL_SEED_TRANSACTIONS);
    setBudgets({ ...DEFAULT_BUDGETS });
    setTxTypeFilter('all');
    setTxCategoryFilter('all');
    setTimeRange('12M');
    setResetOpen(false);
    setToast('Sample bakery data restored');
  };

  const handleJumpToTransactions = (filter?: {
    type?: 'all' | 'income' | 'expense';
    category?: string;
  }) => {
    setTxTypeFilter(filter?.type ?? 'all');
    setTxCategoryFilter(filter?.category ?? 'all');
    setActiveView('transactions');
  };

  const viewMeta = VIEW_META[activeView];
  const defaultModalDate =
    sortedTransactions.length > 0 ? sortedTransactions[0].date : getTodayIso();

  return (
    <div className="flex min-h-screen bg-[#F7F4EC] text-[#181615]">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        transactionCount={transactions.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onOpenReset={() => setResetOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean single-row top header bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E0DAD0] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E0DAD0] text-[#374151] hover:bg-[#F3EFE6] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[#57534E] sm:inline whitespace-nowrap">
                Bakery Finance
              </span>
              <span className="hidden text-[#C9C1B3] sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-[#181615]">
                {viewMeta.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1E40AF] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Record entry</span>
          </button>
        </header>

        {/* Main workspace viewport */}
        <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Page heading & timeframe toolbar */}
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-[#14181F] sm:text-[32px]">
                {viewMeta.label}
              </h1>
              <p className="mt-1 text-sm text-[#5C6470]">
                {viewMeta.subtitle}
                {activeView !== 'budgets' && (
                  <>
                    <span className="mx-2 text-[#CBD2DB]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-xs tabular-nums">{dateRangeCaption}</span>
                  </>
                )}
              </p>
            </div>

            {activeView !== 'budgets' && (
              <div
                className="inline-flex self-start items-center rounded-lg border border-[#E0DAD0] bg-white p-1"
                role="group"
                aria-label="Date range"
              >
                {TIME_RANGE_OPTIONS.map((opt) => {
                  const active = timeRange === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTimeRange(opt.value)}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] ${
                        active
                          ? 'bg-[#1E40AF] text-white'
                          : 'text-[#57534E] hover:bg-[#F3EFE6] hover:text-[#181615]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active view */}
          {activeView === 'overview' && (
            <OverviewView
              filteredTransactions={filteredTransactions}
              previousTransactions={previousTransactions}
              timeRange={timeRange}
              onEditTransaction={handleOpenEdit}
              onJumpToTransactions={handleJumpToTransactions}
              onAddFirst={handleOpenAdd}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsView
              allTransactions={sortedTransactions}
              filteredTransactions={filteredTransactions}
              timeRange={timeRange}
            />
          )}

          {activeView === 'transactions' && (
            <TransactionsView
              transactions={filteredTransactions}
              typeFilter={txTypeFilter}
              categoryFilter={txCategoryFilter}
              onTypeFilterChange={setTxTypeFilter}
              onCategoryFilterChange={setTxCategoryFilter}
              onEdit={handleOpenEdit}
              onDelete={(tx) => setDeleteTarget(tx)}
              onAddNew={handleOpenAdd}
            />
          )}

          {activeView === 'budgets' && (
            <BudgetsView
              transactions={sortedTransactions}
              budgets={budgets}
              onUpdateBudget={handleUpdateBudget}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={modalOpen}
        editingTransaction={editingTx}
        defaultDate={defaultModalDate}
        onSave={handleSaveTransaction}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
      />

      {/* Delete confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete entry?"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.description}" (${deleteTarget.type === 'income' ? '+' : '−'}${formatCurrency(deleteTarget.amount, true)}) from your ledger. All charts will recalculate immediately.`
            : ''
        }
        confirmLabel="Delete entry"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Reset sample data confirmation */}
      <ConfirmModal
        open={resetOpen}
        title="Reset sample data?"
        description="This replaces your current transactions and monthly budgets with the original 12-month artisan bakery dataset. Consider exporting a CSV backup first if you have custom entries."
        confirmLabel="Reset data"
        destructive
        onConfirm={handleConfirmReset}
        onCancel={() => setResetOpen(false)}
      />

      {/* Subtle transient toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-[#2A303B] bg-[#14181F] px-4 py-2.5 text-xs font-medium text-white shadow-[0_12px_32px_rgba(20,24,31,0.2)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
