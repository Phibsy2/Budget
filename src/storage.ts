import type {
  Transaction,
  Account,
  Budget,
  PlannedBudget,
  RecurringTransaction,
  SavingsGoal,
  Stock,
  StockPurchase,
  StockSavingsPlan,
  StockPriceHistory
} from './types';

const KEYS = {
  transactions: 'budget_transactions',
  accounts: 'budget_accounts',
  budgets: 'budget_budgets',
  plannedBudgets: 'budget_planned_budgets',
  recurring: 'budget_recurring',
  savingsGoals: 'budget_savings_goals',
  stocks: 'budget_stocks',
  stockPurchases: 'budget_stock_purchases',
  stockSavingsPlans: 'budget_stock_savings_plans',
  stockPriceHistory: 'budget_stock_price_history',
  theme: 'budget_theme',
  hasSeenOnboarding: 'hasSeenOnboarding',
} as const;

function getItem<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Fehler beim Speichern:', error);
  }
}

// Transactions
export function getTransactions(): Transaction[] {
  return getItem<Transaction[]>(KEYS.transactions, []);
}

export function addTransaction(transaction: Transaction): void {
  const transactions = getTransactions();
  transactions.push(transaction);
  setItem(KEYS.transactions, transactions);
  updateAccountBalance(transaction.accountId);
  if (transaction.transferToAccountId) {
    updateAccountBalance(transaction.transferToAccountId);
  }
}

export function updateTransaction(updated: Transaction): void {
  const transactions = getTransactions();
  const index = transactions.findIndex(t => t.id === updated.id);
  if (index !== -1) {
    const oldTransaction = transactions[index];
    transactions[index] = updated;
    setItem(KEYS.transactions, transactions);
    updateAccountBalance(updated.accountId);
    if (oldTransaction.accountId !== updated.accountId) {
      updateAccountBalance(oldTransaction.accountId);
    }
    if (updated.transferToAccountId) {
      updateAccountBalance(updated.transferToAccountId);
    }
    if (oldTransaction.transferToAccountId && oldTransaction.transferToAccountId !== updated.transferToAccountId) {
      updateAccountBalance(oldTransaction.transferToAccountId);
    }
  }
}

export function deleteTransaction(id: string): void {
  const transactions = getTransactions();
  const transaction = transactions.find(t => t.id === id);
  const filtered = transactions.filter(t => t.id !== id);
  setItem(KEYS.transactions, filtered);
  if (transaction) {
    updateAccountBalance(transaction.accountId);
    if (transaction.transferToAccountId) {
      updateAccountBalance(transaction.transferToAccountId);
    }
  }
}

// Accounts
export function getAccounts(): Account[] {
  return getItem<Account[]>(KEYS.accounts, []);
}

export function addAccount(account: Account): void {
  const accounts = getAccounts();
  accounts.push(account);
  setItem(KEYS.accounts, accounts);
}

export function updateAccount(updated: Account): void {
  const accounts = getAccounts();
  const index = accounts.findIndex(a => a.id === updated.id);
  if (index !== -1) {
    accounts[index] = updated;
    setItem(KEYS.accounts, accounts);
  }
}

export function deleteAccount(id: string): void {
  const accounts = getAccounts().filter(a => a.id !== id);
  setItem(KEYS.accounts, accounts);
}

export function updateAccountBalance(accountId: string): void {
  const accounts = getAccounts();
  const account = accounts.find(a => a.id === accountId);
  if (!account) return;

  const transactions = getTransactions();

  let balance = account.initialBalance;

  transactions.forEach(t => {
    if (t.accountId === accountId) {
      if (t.type === 'income') {
        balance += t.amount;
      } else {
        balance -= t.amount;
      }
    }
    // Überträge zu diesem Konto
    if (t.transferToAccountId === accountId) {
      balance += t.amount;
    }
  });

  account.currentBalance = balance;
  updateAccount(account);
}

export function recalculateAllBalances(): void {
  const accounts = getAccounts();
  accounts.forEach(account => {
    updateAccountBalance(account.id);
  });
}

// Budgets
export function getBudgets(): Budget[] {
  return getItem<Budget[]>(KEYS.budgets, []);
}

export function setBudgets(budgets: Budget[]): void {
  setItem(KEYS.budgets, budgets);
}

export function addBudget(budget: Budget): void {
  const budgets = getBudgets();
  const existingIndex = budgets.findIndex(b => b.category === budget.category);
  if (existingIndex !== -1) {
    budgets[existingIndex] = budget;
  } else {
    budgets.push(budget);
  }
  setItem(KEYS.budgets, budgets);
}

export function deleteBudget(category: string): void {
  const budgets = getBudgets().filter(b => b.category !== category);
  setItem(KEYS.budgets, budgets);
}

// Planned Budgets
export function getPlannedBudgets(): PlannedBudget[] {
  return getItem<PlannedBudget[]>(KEYS.plannedBudgets, []);
}

export function addPlannedBudget(planned: PlannedBudget): void {
  const plannedBudgets = getPlannedBudgets();
  plannedBudgets.push(planned);
  setItem(KEYS.plannedBudgets, plannedBudgets);
}

export function updatePlannedBudget(updated: PlannedBudget): void {
  const plannedBudgets = getPlannedBudgets();
  const index = plannedBudgets.findIndex(p => p.id === updated.id);
  if (index !== -1) {
    plannedBudgets[index] = updated;
    setItem(KEYS.plannedBudgets, plannedBudgets);
  }
}

export function deletePlannedBudget(id: string): void {
  const plannedBudgets = getPlannedBudgets().filter(p => p.id !== id);
  setItem(KEYS.plannedBudgets, plannedBudgets);
}

// Recurring Transactions
export function getRecurringTransactions(): RecurringTransaction[] {
  return getItem<RecurringTransaction[]>(KEYS.recurring, []);
}

export function addRecurringTransaction(recurring: RecurringTransaction): void {
  const recurrings = getRecurringTransactions();
  recurrings.push(recurring);
  setItem(KEYS.recurring, recurrings);
}

export function updateRecurringTransaction(updated: RecurringTransaction): void {
  const recurrings = getRecurringTransactions();
  const index = recurrings.findIndex(r => r.id === updated.id);
  if (index !== -1) {
    recurrings[index] = updated;
    setItem(KEYS.recurring, recurrings);
  }
}

export function deleteRecurringTransaction(id: string): void {
  const recurrings = getRecurringTransactions().filter(r => r.id !== id);
  setItem(KEYS.recurring, recurrings);
}

// Savings Goals
export function getSavingsGoals(): SavingsGoal[] {
  return getItem<SavingsGoal[]>(KEYS.savingsGoals, []);
}

export function addSavingsGoal(goal: SavingsGoal): void {
  const goals = getSavingsGoals();
  goals.push(goal);
  setItem(KEYS.savingsGoals, goals);
}

export function updateSavingsGoal(updated: SavingsGoal): void {
  const goals = getSavingsGoals();
  const index = goals.findIndex(g => g.id === updated.id);
  if (index !== -1) {
    goals[index] = updated;
    setItem(KEYS.savingsGoals, goals);
  }
}

export function deleteSavingsGoal(id: string): void {
  const goals = getSavingsGoals().filter(g => g.id !== id);
  setItem(KEYS.savingsGoals, goals);
}

export function updateSavingsGoalAmount(goalId: string): void {
  const goals = getSavingsGoals();
  const goal = goals.find(g => g.id === goalId);
  if (!goal) return;

  const transactions = getTransactions();
  const goalTransactions = transactions.filter(t => t.savingsGoalId === goalId);

  let amount = 0;
  goalTransactions.forEach(t => {
    if (t.type === 'income') {
      amount += t.amount;
    } else {
      amount -= t.amount;
    }
  });

  goal.currentAmount = Math.max(0, amount);
  updateSavingsGoal(goal);
}

// Stocks
export function getStocks(): Stock[] {
  return getItem<Stock[]>(KEYS.stocks, []);
}

export function addStock(stock: Stock): void {
  const stocks = getStocks();
  stocks.push(stock);
  setItem(KEYS.stocks, stocks);
}

export function updateStock(updated: Stock): void {
  const stocks = getStocks();
  const index = stocks.findIndex(s => s.id === updated.id);
  if (index !== -1) {
    stocks[index] = updated;
    setItem(KEYS.stocks, stocks);
  }
}

export function deleteStock(id: string): void {
  // Lösche auch alle zugehörigen Käufe und Sparpläne
  const purchases = getStockPurchases().filter(p => p.stockId !== id);
  const plans = getStockSavingsPlans().filter(p => p.stockId !== id);
  setItem(KEYS.stockPurchases, purchases);
  setItem(KEYS.stockSavingsPlans, plans);

  const stocks = getStocks().filter(s => s.id !== id);
  setItem(KEYS.stocks, stocks);
}

export function getStockByIsin(isin: string): Stock | undefined {
  const stocks = getStocks();
  return stocks.find(s => s.isin.toUpperCase() === isin.toUpperCase());
}

// Stock Purchases
export function getStockPurchases(): StockPurchase[] {
  return getItem<StockPurchase[]>(KEYS.stockPurchases, []);
}

export function getStockPurchasesByStockId(stockId: string): StockPurchase[] {
  return getStockPurchases().filter(p => p.stockId === stockId);
}

export function addStockPurchase(purchase: StockPurchase): void {
  const purchases = getStockPurchases();
  purchases.push(purchase);
  setItem(KEYS.stockPurchases, purchases);
}

export function updateStockPurchase(updated: StockPurchase): void {
  const purchases = getStockPurchases();
  const index = purchases.findIndex(p => p.id === updated.id);
  if (index !== -1) {
    purchases[index] = updated;
    setItem(KEYS.stockPurchases, purchases);
  }
}

export function deleteStockPurchase(id: string): void {
  const purchases = getStockPurchases().filter(p => p.id !== id);
  setItem(KEYS.stockPurchases, purchases);
}

// Stock Savings Plans
export function getStockSavingsPlans(): StockSavingsPlan[] {
  return getItem<StockSavingsPlan[]>(KEYS.stockSavingsPlans, []);
}

export function getStockSavingsPlanByStockId(stockId: string): StockSavingsPlan | undefined {
  return getStockSavingsPlans().find(p => p.stockId === stockId);
}

export function addStockSavingsPlan(plan: StockSavingsPlan): void {
  const plans = getStockSavingsPlans();
  plans.push(plan);
  setItem(KEYS.stockSavingsPlans, plans);
}

export function updateStockSavingsPlan(updated: StockSavingsPlan): void {
  const plans = getStockSavingsPlans();
  const index = plans.findIndex(p => p.id === updated.id);
  if (index !== -1) {
    plans[index] = updated;
    setItem(KEYS.stockSavingsPlans, plans);
  }
}

export function deleteStockSavingsPlan(id: string): void {
  const plans = getStockSavingsPlans().filter(p => p.id !== id);
  setItem(KEYS.stockSavingsPlans, plans);
}

// Portfolio-Berechnung
export function calculateStockHolding(stockId: string): {
  totalQuantity: number;
  avgPurchasePrice: number;
  totalInvested: number;
  totalFees: number;
} {
  const purchases = getStockPurchasesByStockId(stockId);

  let totalQuantity = 0;
  let totalInvested = 0;
  let totalFees = 0;

  purchases.forEach(p => {
    totalQuantity += p.quantity;
    totalInvested += p.totalAmount;
    totalFees += p.fees || 0;
  });

  const avgPurchasePrice = totalQuantity > 0 ? totalInvested / totalQuantity : 0;

  return {
    totalQuantity,
    avgPurchasePrice,
    totalInvested,
    totalFees,
  };
}

// Stock Price History
export function getStockPriceHistory(): StockPriceHistory[] {
  return getItem<StockPriceHistory[]>(KEYS.stockPriceHistory, []);
}

export function getStockPriceHistoryByStockId(stockId: string): StockPriceHistory[] {
  return getStockPriceHistory()
    .filter(p => p.stockId === stockId)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export function addStockPriceHistory(entry: StockPriceHistory): void {
  const history = getStockPriceHistory();
  // Prüfe ob bereits ein Eintrag für dieses Datum existiert
  const existingIndex = history.findIndex(
    h => h.stockId === entry.stockId && h.date === entry.date
  );
  if (existingIndex !== -1) {
    history[existingIndex] = entry;
  } else {
    history.push(entry);
  }
  setItem(KEYS.stockPriceHistory, history);
}

export function updateStockCurrentPrice(stockId: string, price: number): void {
  const stocks = getStocks();
  const index = stocks.findIndex(s => s.id === stockId);
  if (index !== -1) {
    stocks[index].currentPrice = price;
    stocks[index].priceUpdatedAt = new Date().toISOString();
    setItem(KEYS.stocks, stocks);

    // Auch in Historie speichern
    const today = new Date().toISOString().split('T')[0];
    addStockPriceHistory({
      stockId,
      date: today,
      price,
      source: 'manual',
    });
  }
}

export function deleteStockPriceHistory(stockId: string): void {
  const history = getStockPriceHistory().filter(p => p.stockId !== stockId);
  setItem(KEYS.stockPriceHistory, history);
}

// Theme
export function getTheme(): 'light' | 'dark' {
  return getItem<'light' | 'dark'>(KEYS.theme, 'light');
}

export function setTheme(theme: 'light' | 'dark'): void {
  setItem(KEYS.theme, theme);
}

// Onboarding
export function hasSeenOnboarding(): boolean {
  return localStorage.getItem(KEYS.hasSeenOnboarding) === 'true';
}

export function setOnboardingSeen(): void {
  localStorage.setItem(KEYS.hasSeenOnboarding, 'true');
}

export function resetOnboarding(): void {
  localStorage.removeItem(KEYS.hasSeenOnboarding);
}

// Export/Import
export interface ExportData {
  version: number;
  exportedAt: string;
  transactions: Transaction[];
  accounts: Account[];
  budgets: Budget[];
  plannedBudgets: PlannedBudget[];
  recurring: RecurringTransaction[];
  savingsGoals: SavingsGoal[];
  stocks?: Stock[];
  stockPurchases?: StockPurchase[];
  stockSavingsPlans?: StockSavingsPlan[];
}

export function exportData(): ExportData {
  return {
    version: 2,
    exportedAt: new Date().toISOString(),
    transactions: getTransactions(),
    accounts: getAccounts(),
    budgets: getBudgets(),
    plannedBudgets: getPlannedBudgets(),
    recurring: getRecurringTransactions(),
    savingsGoals: getSavingsGoals(),
    stocks: getStocks(),
    stockPurchases: getStockPurchases(),
    stockSavingsPlans: getStockSavingsPlans(),
  };
}

export function importData(data: ExportData): void {
  setItem(KEYS.transactions, data.transactions || []);
  setItem(KEYS.accounts, data.accounts || []);
  setItem(KEYS.budgets, data.budgets || []);
  setItem(KEYS.plannedBudgets, data.plannedBudgets || []);
  setItem(KEYS.recurring, data.recurring || []);
  setItem(KEYS.savingsGoals, data.savingsGoals || []);
  setItem(KEYS.stocks, data.stocks || []);
  setItem(KEYS.stockPurchases, data.stockPurchases || []);
  setItem(KEYS.stockSavingsPlans, data.stockSavingsPlans || []);
  recalculateAllBalances();
}

export function clearAllData(): void {
  Object.values(KEYS).forEach(key => {
    localStorage.removeItem(key);
  });
}

// CSV Export
export function exportTransactionsToCSV(): string {
  const transactions = getTransactions();
  const accounts = getAccounts();

  const header = 'Datum;Typ;Kategorie;Beschreibung;Betrag;Konto\n';

  const rows = transactions.map(t => {
    const account = accounts.find(a => a.id === t.accountId);
    const type = t.type === 'income' ? 'Einnahme' : 'Ausgabe';
    const amount = t.amount.toFixed(2).replace('.', ',');
    return `${t.date};${type};${t.category};${t.description};${amount};${account?.name || 'Unbekannt'}`;
  }).join('\n');

  return header + rows;
}

// Generate unique ID
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Storage API object for convenient access
export const storage = {
  // Transactions
  getTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,

  // Accounts
  getAccounts,
  addAccount,
  updateAccount,
  deleteAccount,
  updateAccountBalance,
  recalculateAllBalances,

  // Budgets
  getBudgets,
  setBudgets,
  addBudget,
  deleteBudget,

  // Planned Budgets
  getPlannedBudgets,
  addPlannedBudget,
  updatePlannedBudget,
  deletePlannedBudget,

  // Recurring
  getRecurringTransactions,
  addRecurringTransaction,
  updateRecurringTransaction,
  deleteRecurringTransaction,

  // Savings Goals
  getSavingsGoals,
  addSavingsGoal,
  updateSavingsGoal,
  deleteSavingsGoal,
  updateSavingsGoalAmount,

  // Stocks
  getStocks,
  addStock,
  updateStock,
  deleteStock,
  getStockByIsin,

  // Stock Purchases
  getStockPurchases,
  getStockPurchasesByStockId,
  addStockPurchase,
  updateStockPurchase,
  deleteStockPurchase,

  // Stock Savings Plans
  getStockSavingsPlans,
  getStockSavingsPlanByStockId,
  addStockSavingsPlan,
  updateStockSavingsPlan,
  deleteStockSavingsPlan,

  // Portfolio
  calculateStockHolding,

  // Stock Price History
  getStockPriceHistory,
  getStockPriceHistoryByStockId,
  addStockPriceHistory,
  updateStockCurrentPrice,
  deleteStockPriceHistory,

  // Theme
  getTheme,
  setTheme,

  // Onboarding
  hasSeenOnboarding,
  setOnboardingSeen,
  resetOnboarding,

  // Export/Import
  exportData,
  importData,
  clearAllData,
  exportTransactionsToCSV,

  // Utility
  generateId,
};
