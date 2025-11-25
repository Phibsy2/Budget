import type {
  Transaction,
  Account,
  Budget,
  RecurringTransaction,
  SavingsGoal,
  Category
} from '../types';
import { storage } from '../storage';

function randomId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function randomDate(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * daysAgo));
  return date.toISOString().split('T')[0];
}

function randomAmount(min: number, max: number): number {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

export function generateSampleData(): void {
  // Konten erstellen
  const checkingAccount: Account = {
    id: randomId(),
    name: 'Girokonto',
    type: 'checking',
    initialBalance: 2500,
    currentBalance: 2500,
    color: '#3B82F6',
    icon: 'CreditCard',
    currency: 'EUR',
    isActive: true,
  };

  const savingsAccount: Account = {
    id: randomId(),
    name: 'Sparkonto',
    type: 'savings',
    initialBalance: 5000,
    currentBalance: 5000,
    color: '#10B981',
    icon: 'PiggyBank',
    currency: 'EUR',
    isActive: true,
  };

  const cashAccount: Account = {
    id: randomId(),
    name: 'Bargeld',
    type: 'cash',
    initialBalance: 200,
    currentBalance: 200,
    color: '#F59E0B',
    icon: 'Wallet',
    currency: 'EUR',
    isActive: true,
  };

  storage.addAccount(checkingAccount);
  storage.addAccount(savingsAccount);
  storage.addAccount(cashAccount);

  // Sparziele erstellen
  const vacationGoal: SavingsGoal = {
    id: randomId(),
    name: 'Sommerurlaub',
    targetAmount: 2000,
    currentAmount: 0,
    targetDate: new Date(new Date().getFullYear(), 6, 1).toISOString().split('T')[0],
    color: '#3B82F6',
    icon: 'Plane',
    notes: 'Urlaub in Italien geplant',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const emergencyGoal: SavingsGoal = {
    id: randomId(),
    name: 'Notfallfonds',
    targetAmount: 5000,
    currentAmount: 0,
    color: '#EF4444',
    icon: 'Shield',
    notes: '3 Monatsgehälter als Reserve',
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  storage.addSavingsGoal(vacationGoal);
  storage.addSavingsGoal(emergencyGoal);

  // Transaktionen für die letzten 3 Monate erstellen
  const transactions: Transaction[] = [];

  // Gehalt (monatlich)
  for (let i = 0; i < 3; i++) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    date.setDate(28);
    transactions.push({
      id: randomId(),
      type: 'income',
      amount: 3200,
      category: 'salary',
      description: 'Gehalt',
      date: date.toISOString().split('T')[0],
      accountId: checkingAccount.id,
    });
  }

  // Miete (monatlich)
  for (let i = 0; i < 3; i++) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    date.setDate(1);
    transactions.push({
      id: randomId(),
      type: 'expense',
      amount: 850,
      category: 'housing',
      description: 'Miete',
      date: date.toISOString().split('T')[0],
      accountId: checkingAccount.id,
    });
  }

  // Nebenkosten (monatlich)
  for (let i = 0; i < 3; i++) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    date.setDate(15);
    transactions.push({
      id: randomId(),
      type: 'expense',
      amount: randomAmount(120, 180),
      category: 'utilities',
      description: 'Strom & Gas',
      date: date.toISOString().split('T')[0],
      accountId: checkingAccount.id,
    });
  }

  // Verschiedene Ausgaben
  const expenseCategories: Array<{ category: Category; description: string; minAmount: number; maxAmount: number }> = [
    { category: 'food', description: 'Supermarkt', minAmount: 30, maxAmount: 80 },
    { category: 'food', description: 'Restaurant', minAmount: 20, maxAmount: 60 },
    { category: 'transportation', description: 'Tanken', minAmount: 40, maxAmount: 70 },
    { category: 'transportation', description: 'Öffentliche Verkehrsmittel', minAmount: 30, maxAmount: 50 },
    { category: 'entertainment', description: 'Kino', minAmount: 10, maxAmount: 25 },
    { category: 'entertainment', description: 'Streaming-Abo', minAmount: 10, maxAmount: 15 },
    { category: 'shopping', description: 'Kleidung', minAmount: 30, maxAmount: 100 },
    { category: 'shopping', description: 'Amazon', minAmount: 20, maxAmount: 80 },
    { category: 'healthcare', description: 'Apotheke', minAmount: 10, maxAmount: 40 },
    { category: 'education', description: 'Online-Kurs', minAmount: 20, maxAmount: 50 },
  ];

  // Zufällige Ausgaben über 90 Tage
  for (let day = 0; day < 90; day++) {
    // 0-3 Transaktionen pro Tag
    const transactionsPerDay = Math.floor(Math.random() * 4);

    for (let j = 0; j < transactionsPerDay; j++) {
      const expense = expenseCategories[Math.floor(Math.random() * expenseCategories.length)];
      const date = new Date();
      date.setDate(date.getDate() - day);

      transactions.push({
        id: randomId(),
        type: 'expense',
        amount: randomAmount(expense.minAmount, expense.maxAmount),
        category: expense.category,
        description: expense.description,
        date: date.toISOString().split('T')[0],
        accountId: Math.random() > 0.3 ? checkingAccount.id : cashAccount.id,
      });
    }
  }

  // Einige Einzahlungen für Sparziele
  transactions.push({
    id: randomId(),
    type: 'income',
    amount: 300,
    category: 'other-income',
    description: 'Einzahlung Urlaubskasse',
    date: randomDate(30),
    accountId: savingsAccount.id,
    savingsGoalId: vacationGoal.id,
  });

  transactions.push({
    id: randomId(),
    type: 'income',
    amount: 500,
    category: 'other-income',
    description: 'Einzahlung Notfallfonds',
    date: randomDate(45),
    accountId: savingsAccount.id,
    savingsGoalId: emergencyGoal.id,
  });

  // Freelance-Einnahmen
  transactions.push({
    id: randomId(),
    type: 'income',
    amount: 450,
    category: 'freelance',
    description: 'Freelance-Projekt',
    date: randomDate(20),
    accountId: checkingAccount.id,
  });

  // Alle Transaktionen speichern
  transactions.forEach(t => storage.addTransaction(t));

  // Budgets erstellen
  const budgets: Budget[] = [
    { category: 'food', limit: 400, period: 'monthly' },
    { category: 'transportation', limit: 200, period: 'monthly' },
    { category: 'entertainment', limit: 100, period: 'monthly' },
    { category: 'shopping', limit: 150, period: 'monthly' },
    { category: 'housing', limit: 900, period: 'monthly' },
  ];

  budgets.forEach(b => storage.addBudget(b));

  // Wiederkehrende Transaktionen
  const recurringTransactions: RecurringTransaction[] = [
    {
      id: randomId(),
      type: 'expense',
      amount: 14.99,
      category: 'entertainment',
      description: 'Netflix',
      frequency: 'monthly',
      startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
      active: true,
      accountId: checkingAccount.id,
    },
    {
      id: randomId(),
      type: 'expense',
      amount: 9.99,
      category: 'entertainment',
      description: 'Spotify',
      frequency: 'monthly',
      startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
      active: true,
      accountId: checkingAccount.id,
    },
    {
      id: randomId(),
      type: 'expense',
      amount: 30,
      category: 'healthcare',
      description: 'Fitnessstudio',
      frequency: 'monthly',
      startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
      active: true,
      accountId: checkingAccount.id,
    },
  ];

  recurringTransactions.forEach(r => storage.addRecurringTransaction(r));

  // Kontostände aktualisieren
  storage.recalculateAllBalances();

  // Sparziel-Beträge aktualisieren
  storage.updateSavingsGoalAmount(vacationGoal.id);
  storage.updateSavingsGoalAmount(emergencyGoal.id);
}

export function clearAndRegenerate(): void {
  storage.clearAllData();
  generateSampleData();
}
