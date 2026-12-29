export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'Card' | 'Cash' | 'Bank Transfer' | 'Invoice';

export type IncomeCategory =
  | 'Counter Sales'
  | 'Coffee & Drinks'
  | 'Custom Cakes'
  | 'Wholesale Accounts'
  | 'Catering Events'
  | 'Seasonal Pre-Orders';

export type ExpenseCategory =
  | 'Flour & Ingredients'
  | 'Staff Wages'
  | 'Rent & Utilities'
  | 'Packaging & Boxes'
  | 'Equipment & Repairs'
  | 'Marketing & Ads'
  | 'Delivery & Fees';

export type TransactionCategory = IncomeCategory | ExpenseCategory;

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: TransactionCategory;
  description: string;
  counterparty: string;
  amount: number; // Always positive
  paymentMethod: PaymentMethod;
  notes?: string;
}

export type BudgetMap = Record<ExpenseCategory, number>;

export type TimeRange = '7D' | '30D' | '90D' | '6M' | '12M' | 'ALL';

export type ViewId = 'overview' | 'analytics' | 'transactions' | 'budgets';

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Counter Sales',
  'Coffee & Drinks',
  'Custom Cakes',
  'Wholesale Accounts',
  'Catering Events',
  'Seasonal Pre-Orders',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Flour & Ingredients',
  'Staff Wages',
  'Rent & Utilities',
  'Packaging & Boxes',
  'Equipment & Repairs',
  'Marketing & Ads',
  'Delivery & Fees',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Card',
  'Cash',
  'Bank Transfer',
  'Invoice',
];

export const INCOME_CATEGORY_COLORS: Record<IncomeCategory, string> = {
  'Counter Sales': '#0D8A5B',
  'Coffee & Drinks': '#1E40AF',
  'Custom Cakes': '#D9468F',
  'Wholesale Accounts': '#0E7490',
  'Catering Events': '#E08E0B',
  'Seasonal Pre-Orders': '#6D28D9',
};

export const EXPENSE_CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'Staff Wages': '#C82828',
  'Flour & Ingredients': '#EA580C',
  'Rent & Utilities': '#1E40AF',
  'Packaging & Boxes': '#E08E0B',
  'Equipment & Repairs': '#0E7490',
  'Marketing & Ads': '#9333EA',
  'Delivery & Fees': '#DB2777',
};

export const PAYMENT_METHOD_COLORS: Record<PaymentMethod, string> = {
  Card: '#1E40AF',
  Cash: '#E08E0B',
  'Bank Transfer': '#0D8A5B',
  Invoice: '#9333EA',
};

export const DEFAULT_BUDGETS: BudgetMap = {
  'Flour & Ingredients': 495000,
  'Staff Wages': 920000,
  'Rent & Utilities': 390000,
  'Packaging & Boxes': 102000,
  'Equipment & Repairs': 76500,
  'Marketing & Ads': 72000,
  'Delivery & Fees': 64000,
};

export const TIME_RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: '7D', label: '7D' },
  { value: '30D', label: '30D' },
  { value: '90D', label: '90D' },
  { value: '6M', label: '6M' },
  { value: '12M', label: '12M' },
  { value: 'ALL', label: 'All' },
];
