import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PaymentMethod,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types';

interface TransactionModalProps {
  open: boolean;
  editingTransaction: Transaction | null;
  defaultDate: string;
  onSave: (tx: Omit<Transaction, 'id'>, existingId?: string) => void;
  onClose: () => void;
}

export function TransactionModal({
  open,
  editingTransaction,
  defaultDate,
  onSave,
  onClose,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('income');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [category, setCategory] = useState<TransactionCategory>(INCOME_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(editingTransaction.amount.toFixed(2));
      setDate(editingTransaction.date);
      setCategory(editingTransaction.category);
      setDescription(editingTransaction.description);
      setCounterparty(editingTransaction.counterparty);
      setPaymentMethod(editingTransaction.paymentMethod);
      setNotes(editingTransaction.notes ?? '');
    } else {
      setType('income');
      setAmount('');
      setDate(defaultDate);
      setCategory(INCOME_CATEGORIES[0]);
      setDescription('');
      setCounterparty('');
      setPaymentMethod('Card');
      setNotes('');
    }
    setError('');
  }, [open, editingTransaction, defaultDate]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const availableCategories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const nextList = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextList.includes(category as never)) {
      setCategory(nextList[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount greater than zero.');
      return;
    }
    if (!date) {
      setError('Choose a transaction date.');
      return;
    }
    if (!description.trim()) {
      setError('Add a short description for this entry.');
      return;
    }

    onSave(
      {
        type,
        amount: Math.round(numericAmount * 100) / 100,
        date,
        category,
        description: description.trim(),
        counterparty: counterparty.trim() || (type === 'income' ? 'Walk-in Customers' : 'Supplier'),
        paymentMethod,
        notes: notes.trim() || undefined,
      },
      editingTransaction?.id,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14181F]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-[0_20px_50px_rgba(20,24,31,0.16)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="tx-modal-title" className="font-display text-xl font-semibold text-[#14181F]">
              {editingTransaction ? 'Edit Entry' : 'Record Entry'}
            </h2>
            <p className="mt-0.5 text-xs text-[#5C6470]">
              Updates all charts, KPIs, and budget totals immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#5C6470] hover:bg-[#F3F4F6] hover:text-[#14181F]"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Segmented Income / Expense selector */}
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F3EFE6] p-1">
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`rounded-md py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D8A5B] ${
                type === 'income'
                  ? 'bg-[#0D8A5B] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                  : 'text-[#57534E] hover:text-[#181615]'
              }`}
            >
              + Income
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`rounded-md py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D63333] ${
                type === 'expense'
                  ? 'bg-[#D63333] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                  : 'text-[#57534E] hover:text-[#181615]'
              }`}
            >
              − Expense
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tx-amount" className="mb-1.5 block text-xs font-medium text-[#374151]">
                Amount (INR · ₹)
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#14181F] placeholder:text-[#98A2B3] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
              />
            </div>

            <div>
              <label htmlFor="tx-date" className="mb-1.5 block text-xs font-medium text-[#374151]">
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#14181F] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tx-category" className="mb-1.5 block text-xs font-medium text-[#374151]">
                Category
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#14181F] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
              >
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tx-payment" className="mb-1.5 block text-xs font-medium text-[#374151]">
                Payment method
              </label>
              <select
                id="tx-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#14181F] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tx-desc" className="mb-1.5 block text-xs font-medium text-[#374151]">
              Description
            </label>
            <input
              id="tx-desc"
              type="text"
              placeholder={
                type === 'income'
                  ? 'e.g., Saturday sourdough & croissant counter'
                  : 'e.g., Organic bread flour & cultured butter'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#14181F] placeholder:text-[#98A2B3] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
            />
          </div>

          <div>
            <label htmlFor="tx-counterparty" className="mb-1.5 block text-xs font-medium text-[#374151]">
              {type === 'income' ? 'Customer / Account' : 'Vendor / Payee'}
            </label>
            <input
              id="tx-counterparty"
              type="text"
              placeholder={type === 'income' ? 'e.g., Harbor Street Café' : 'e.g., Central Milling Co.'}
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#14181F] placeholder:text-[#98A2B3] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20"
            />
          </div>

          <div>
            <label htmlFor="tx-notes" className="mb-1.5 block text-xs font-medium text-[#374151]">
              Notes <span className="font-normal text-[#5C6470]">(optional)</span>
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              placeholder="Invoice number, batch details, or reminders"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-[#CBD2DB] bg-white px-3 py-2 text-sm text-[#14181F] placeholder:text-[#98A2B3] focus:border-[#1B6B4F] focus:outline-none focus:ring-2 focus:ring-[#1B6B4F]/20 resize-none"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-[#F2C7C2] bg-[#FBEFEE] px-3 py-2 text-xs font-medium text-[#963125]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E4E7EC] bg-white px-4 py-2 text-sm font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6B4F]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1E40AF] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E3A8A] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E40AF] focus-visible:ring-offset-1"
            >
              {editingTransaction ? 'Save changes' : 'Add entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
