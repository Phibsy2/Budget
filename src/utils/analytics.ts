import type { Transaction, PeriodStats, Forecast, Category } from '../types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount);
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateShort(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
  }).format(date);
}

export function formatMonth(dateString: string): string {
  const date = new Date(dateString + '-01');
  return new Intl.DateTimeFormat('de-DE', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

export function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function getEndOfWeek(date: Date): Date {
  const start = getStartOfWeek(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

export function getStartOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function getEndOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function getStartOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1);
}

export function getEndOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
}

export function calculatePeriodStats(
  transactions: Transaction[],
  startDate: Date,
  endDate: Date,
  periodLabel: string
): PeriodStats {
  const start = startDate.toISOString().split('T')[0];
  const end = endDate.toISOString().split('T')[0];

  const periodTransactions = transactions.filter(
    t => t.date >= start && t.date <= end
  );

  let income = 0;
  let expenses = 0;

  periodTransactions.forEach(t => {
    if (t.type === 'income') {
      income += t.amount;
    } else {
      expenses += t.amount;
    }
  });

  const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  return {
    period: periodLabel,
    income,
    expenses,
    balance: income - expenses,
    transactionCount: periodTransactions.length,
    avgDailyExpense: days > 0 ? expenses / days : 0,
  };
}

export function getDayStats(transactions: Transaction[], date: Date): PeriodStats {
  const dateString = date.toISOString().split('T')[0];
  return calculatePeriodStats(
    transactions,
    date,
    date,
    formatDate(dateString)
  );
}

export function getWeekStats(transactions: Transaction[], date: Date): PeriodStats {
  const start = getStartOfWeek(date);
  const end = getEndOfWeek(date);
  return calculatePeriodStats(
    transactions,
    start,
    end,
    `KW ${getWeekNumber(date)}`
  );
}

export function getMonthStats(transactions: Transaction[], date: Date): PeriodStats {
  const start = getStartOfMonth(date);
  const end = getEndOfMonth(date);
  const monthLabel = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' }).format(date);
  return calculatePeriodStats(transactions, start, end, monthLabel);
}

export function getYearStats(transactions: Transaction[], date: Date): PeriodStats {
  const start = getStartOfYear(date);
  const end = getEndOfYear(date);
  return calculatePeriodStats(
    transactions,
    start,
    end,
    date.getFullYear().toString()
  );
}

export function getWeekNumber(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - (d.getDay() || 7));
  const yearStart = new Date(d.getFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getMonthlyTrend(
  transactions: Transaction[],
  months: number = 6
): Array<{ month: string; income: number; expenses: number }> {
  const result: Array<{ month: string; income: number; expenses: number }> = [];
  const today = new Date();

  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const start = getStartOfMonth(date);
    const end = getEndOfMonth(date);
    const stats = calculatePeriodStats(
      transactions,
      start,
      end,
      ''
    );
    result.push({
      month: new Intl.DateTimeFormat('de-DE', { month: 'short' }).format(date),
      income: stats.income,
      expenses: stats.expenses,
    });
  }

  return result;
}

export function getCategoryTotals(
  transactions: Transaction[],
  type: 'income' | 'expense',
  startDate?: Date,
  endDate?: Date
): Array<{ category: Category; amount: number; percentage: number }> {
  let filtered = transactions.filter(t => t.type === type);

  if (startDate && endDate) {
    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];
    filtered = filtered.filter(t => t.date >= start && t.date <= end);
  }

  const totals = new Map<Category, number>();
  let total = 0;

  filtered.forEach(t => {
    const current = totals.get(t.category) || 0;
    totals.set(t.category, current + t.amount);
    total += t.amount;
  });

  const result: Array<{ category: Category; amount: number; percentage: number }> = [];

  totals.forEach((amount, category) => {
    result.push({
      category,
      amount,
      percentage: total > 0 ? (amount / total) * 100 : 0,
    });
  });

  return result.sort((a, b) => b.amount - a.amount);
}

export function getAverageMonthlyExpenses(
  transactions: Transaction[],
  months: number = 3
): number {
  const today = new Date();
  let total = 0;
  let actualMonths = 0;

  for (let i = 1; i <= months; i++) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const start = getStartOfMonth(date);
    const end = getEndOfMonth(date);
    const stats = calculatePeriodStats(transactions, start, end, '');
    if (stats.transactionCount > 0) {
      total += stats.expenses;
      actualMonths++;
    }
  }

  return actualMonths > 0 ? total / actualMonths : 0;
}

export function generateForecast(
  transactions: Transaction[],
  months: number = 6
): Forecast[] {
  const monthlyTrend = getMonthlyTrend(transactions, 6);
  const forecasts: Forecast[] = [];

  if (monthlyTrend.length < 2) {
    // Nicht genug Daten für Prognose
    return [];
  }

  // Durchschnittswerte berechnen
  const avgIncome = monthlyTrend.reduce((sum, m) => sum + m.income, 0) / monthlyTrend.length;
  const avgExpenses = monthlyTrend.reduce((sum, m) => sum + m.expenses, 0) / monthlyTrend.length;

  // Varianz berechnen für Confidence
  const incomeVariance = monthlyTrend.reduce(
    (sum, m) => sum + Math.pow(m.income - avgIncome, 2),
    0
  ) / monthlyTrend.length;

  const expenseVariance = monthlyTrend.reduce(
    (sum, m) => sum + Math.pow(m.expenses - avgExpenses, 2),
    0
  ) / monthlyTrend.length;

  const totalVariance = Math.sqrt(incomeVariance + expenseVariance);
  const avgAmount = (avgIncome + avgExpenses) / 2;

  let confidence: 'high' | 'medium' | 'low' = 'high';
  if (avgAmount > 0) {
    const varianceRatio = totalVariance / avgAmount;
    if (varianceRatio > 0.3) confidence = 'low';
    else if (varianceRatio > 0.15) confidence = 'medium';
  }

  const today = new Date();

  for (let i = 1; i <= months; i++) {
    const futureDate = new Date(today.getFullYear(), today.getMonth() + i, 1);
    const monthString = futureDate.toISOString().slice(0, 7);

    // Leichte Variation hinzufügen (±5%)
    const variation = 1 + (Math.random() * 0.1 - 0.05);

    forecasts.push({
      month: monthString,
      predictedIncome: avgIncome * variation,
      predictedExpenses: avgExpenses * variation,
      predictedBalance: (avgIncome - avgExpenses) * variation,
      confidence,
    });
  }

  return forecasts;
}

export function getSavingsRate(income: number, expenses: number): number {
  if (income <= 0) return 0;
  return Math.max(0, ((income - expenses) / income) * 100);
}

export function getDaysUntilDate(targetDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(targetDate);
  target.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getRequiredMonthlySavings(
  targetAmount: number,
  currentAmount: number,
  targetDate: string
): number {
  const daysLeft = getDaysUntilDate(targetDate);
  if (daysLeft <= 0) return 0;
  const monthsLeft = daysLeft / 30;
  const remaining = targetAmount - currentAmount;
  return remaining > 0 ? remaining / monthsLeft : 0;
}
