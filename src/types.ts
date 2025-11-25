export type TransactionType = 'income' | 'expense';

export type Category =
  | 'salary' | 'freelance' | 'investment' | 'other-income'
  | 'housing' | 'food' | 'transportation' | 'utilities'
  | 'healthcare' | 'entertainment' | 'shopping' | 'education'
  | 'savings' | 'other-expense';

// Typ für Spar-Ziel bei Transaktionen
export type SavingsTargetType = 'account' | 'stock';

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type BudgetPeriod = 'monthly' | 'yearly' | 'total';
export type DashboardView = 'day' | 'week' | 'month' | 'year';
export type TabId = 'dashboard' | 'transactions' | 'budget' | 'analytics' | 'portfolio' | 'settings';

// Aktien-Typen
export type SavingsPlanFrequency = 'weekly' | 'biweekly' | 'monthly' | 'quarterly';

export interface Stock {
  id: string;
  isin: string;
  name: string;
  symbol?: string;
  currency: string;
  sector?: string;
  addedAt: string;
  currentPrice?: number;
  priceUpdatedAt?: string;
}

export interface StockPriceHistory {
  stockId: string;
  date: string; // YYYY-MM-DD
  price: number;
  source: 'manual' | 'api';
}

export interface StockPurchase {
  id: string;
  stockId: string;
  date: string; // YYYY-MM-DD
  quantity: number;
  pricePerShare: number;
  totalAmount: number;
  fees?: number;
  notes?: string;
  isSavingsPlan: boolean;
  savingsPlanId?: string;
}

export interface StockSavingsPlan {
  id: string;
  stockId: string;
  amount: number; // Monatlicher Betrag
  frequency: SavingsPlanFrequency;
  executionDay: number; // Tag im Monat (1-28)
  startDate: string;
  endDate?: string;
  isActive: boolean;
  lastExecuted?: string;
  accountId?: string; // Verknüpfung mit Konto für Abbuchung
}

export interface StockHolding {
  stock: Stock;
  totalQuantity: number;
  avgPurchasePrice: number;
  totalInvested: number;
  currentPrice?: number;
  currentValue?: number;
  profitLoss?: number;
  profitLossPercent?: number;
  purchases: StockPurchase[];
  savingsPlan?: StockSavingsPlan;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: Category;
  description: string;
  date: string; // YYYY-MM-DD
  accountId: string;
  recurringId?: string;
  savingsGoalId?: string;
  transferToAccountId?: string; // Für Überträge zwischen Konten
  // Für Spar-Transaktionen (Kategorie 'savings')
  savingsTargetType?: SavingsTargetType; // 'account' oder 'stock'
  savingsTargetId?: string; // ID des Ziel-Kontos oder der Aktie
}

export interface Account {
  id: string;
  name: string;
  type: 'checking' | 'savings' | 'cash' | 'credit';
  initialBalance: number;
  currentBalance: number;
  color: string; // Hex color
  icon: string;
  currency: string; // 'EUR'
  isActive: boolean;
}

export interface Budget {
  category: Category;
  limit: number;
  period: BudgetPeriod;
}

export interface PlannedBudget {
  id: string;
  month: string; // YYYY-MM format
  category: Category;
  plannedAmount: number;
  notes?: string;
}

export interface RecurringTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: Category;
  description: string;
  frequency: RecurringFrequency;
  startDate: string;
  endDate?: string;
  lastProcessed?: string;
  active: boolean;
  accountId: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  category?: Category;
  color: string;
  icon: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
}

export interface PeriodStats {
  period: string;
  income: number;
  expenses: number;
  balance: number;
  transactionCount: number;
  avgDailyExpense: number;
}

export interface Forecast {
  month: string;
  predictedIncome: number;
  predictedExpenses: number;
  predictedBalance: number;
  confidence: 'high' | 'medium' | 'low';
}

export interface CategoryInfo {
  id: Category;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
}

export const CATEGORIES: CategoryInfo[] = [
  // Einnahmen
  { id: 'salary', name: 'Gehalt', type: 'income', color: '#10B981', icon: 'Briefcase' },
  { id: 'freelance', name: 'Freiberuflich', type: 'income', color: '#3B82F6', icon: 'Laptop' },
  { id: 'investment', name: 'Investitionen', type: 'income', color: '#8B5CF6', icon: 'TrendingUp' },
  { id: 'other-income', name: 'Sonstiges (Einnahme)', type: 'income', color: '#6B7280', icon: 'Plus' },
  // Ausgaben
  { id: 'housing', name: 'Wohnen', type: 'expense', color: '#EF4444', icon: 'Home' },
  { id: 'food', name: 'Lebensmittel', type: 'expense', color: '#F59E0B', icon: 'ShoppingCart' },
  { id: 'transportation', name: 'Transport', type: 'expense', color: '#3B82F6', icon: 'Car' },
  { id: 'utilities', name: 'Nebenkosten', type: 'expense', color: '#8B5CF6', icon: 'Zap' },
  { id: 'healthcare', name: 'Gesundheit', type: 'expense', color: '#EC4899', icon: 'Heart' },
  { id: 'entertainment', name: 'Unterhaltung', type: 'expense', color: '#F97316', icon: 'Film' },
  { id: 'shopping', name: 'Einkaufen', type: 'expense', color: '#14B8A6', icon: 'ShoppingBag' },
  { id: 'education', name: 'Bildung', type: 'expense', color: '#6366F1', icon: 'GraduationCap' },
  { id: 'savings', name: 'Sparen/Investieren', type: 'expense', color: '#10B981', icon: 'PiggyBank' },
  { id: 'other-expense', name: 'Sonstiges (Ausgabe)', type: 'expense', color: '#6B7280', icon: 'MoreHorizontal' },
];

export const ACCOUNT_TYPES = {
  checking: { name: 'Girokonto', icon: 'CreditCard' },
  savings: { name: 'Sparkonto', icon: 'PiggyBank' },
  cash: { name: 'Bargeld', icon: 'Wallet' },
  credit: { name: 'Kreditkarte', icon: 'CreditCard' },
} as const;

export const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  daily: 'Täglich',
  weekly: 'Wöchentlich',
  monthly: 'Monatlich',
  yearly: 'Jährlich',
};

export const PERIOD_LABELS: Record<BudgetPeriod, string> = {
  monthly: 'Monatlich',
  yearly: 'Jährlich',
  total: 'Gesamt',
};

export const SAVINGS_PLAN_FREQUENCY_LABELS: Record<SavingsPlanFrequency, string> = {
  weekly: 'Wöchentlich',
  biweekly: 'Zweiwöchentlich',
  monthly: 'Monatlich',
  quarterly: 'Vierteljährlich',
};

export function getCategoryInfo(categoryId: Category): CategoryInfo {
  return CATEGORIES.find(c => c.id === categoryId) || CATEGORIES[CATEGORIES.length - 1];
}

export function getCategoriesByType(type: TransactionType): CategoryInfo[] {
  return CATEGORIES.filter(c => c.type === type);
}
