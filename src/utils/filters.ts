import type { Transaction, Category } from '../types';
import { getStartOfWeek, getEndOfWeek, getStartOfMonth, getEndOfMonth, getStartOfYear, getEndOfYear } from './analytics';

export type FilterPeriod = 'today' | 'week' | 'month' | 'year' | 'all';

export interface FilterOptions {
  searchText?: string;
  period?: FilterPeriod;
  category?: Category | 'all';
  accountId?: string | 'all';
  type?: 'income' | 'expense' | 'all';
  sortBy?: 'date' | 'amount' | 'category';
  sortOrder?: 'asc' | 'desc';
}

export function filterTransactions(
  transactions: Transaction[],
  options: FilterOptions
): Transaction[] {
  let filtered = [...transactions];
  const today = new Date();

  // Filter by search text
  if (options.searchText && options.searchText.trim()) {
    const search = options.searchText.toLowerCase().trim();
    filtered = filtered.filter(t =>
      t.description.toLowerCase().includes(search) ||
      t.category.toLowerCase().includes(search)
    );
  }

  // Filter by period
  if (options.period && options.period !== 'all') {
    let startDate: Date;
    let endDate: Date;

    switch (options.period) {
      case 'today':
        startDate = new Date(today);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(today);
        endDate.setHours(23, 59, 59, 999);
        break;
      case 'week':
        startDate = getStartOfWeek(today);
        endDate = getEndOfWeek(today);
        break;
      case 'month':
        startDate = getStartOfMonth(today);
        endDate = getEndOfMonth(today);
        break;
      case 'year':
        startDate = getStartOfYear(today);
        endDate = getEndOfYear(today);
        break;
    }

    const start = startDate!.toISOString().split('T')[0];
    const end = endDate!.toISOString().split('T')[0];
    filtered = filtered.filter(t => t.date >= start && t.date <= end);
  }

  // Filter by category
  if (options.category && options.category !== 'all') {
    filtered = filtered.filter(t => t.category === options.category);
  }

  // Filter by account
  if (options.accountId && options.accountId !== 'all') {
    filtered = filtered.filter(t => t.accountId === options.accountId);
  }

  // Filter by type
  if (options.type && options.type !== 'all') {
    filtered = filtered.filter(t => t.type === options.type);
  }

  // Sort
  if (options.sortBy) {
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (options.sortBy) {
        case 'date':
          comparison = a.date.localeCompare(b.date);
          break;
        case 'amount':
          comparison = a.amount - b.amount;
          break;
        case 'category':
          comparison = a.category.localeCompare(b.category);
          break;
      }

      return options.sortOrder === 'asc' ? comparison : -comparison;
    });
  } else {
    // Default: Sort by date descending
    filtered.sort((a, b) => b.date.localeCompare(a.date));
  }

  return filtered;
}

export function getTransactionsForDay(
  transactions: Transaction[],
  date: Date
): Transaction[] {
  const dateString = date.toISOString().split('T')[0];
  return transactions
    .filter(t => t.date === dateString)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getTransactionsForWeek(
  transactions: Transaction[],
  date: Date
): Transaction[] {
  const start = getStartOfWeek(date).toISOString().split('T')[0];
  const end = getEndOfWeek(date).toISOString().split('T')[0];
  return transactions
    .filter(t => t.date >= start && t.date <= end)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getTransactionsForMonth(
  transactions: Transaction[],
  date: Date
): Transaction[] {
  const start = getStartOfMonth(date).toISOString().split('T')[0];
  const end = getEndOfMonth(date).toISOString().split('T')[0];
  return transactions
    .filter(t => t.date >= start && t.date <= end)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getTransactionsForYear(
  transactions: Transaction[],
  date: Date
): Transaction[] {
  const year = date.getFullYear();
  return transactions
    .filter(t => t.date.startsWith(year.toString()))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function groupTransactionsByDate(
  transactions: Transaction[]
): Map<string, Transaction[]> {
  const grouped = new Map<string, Transaction[]>();

  transactions.forEach(t => {
    const existing = grouped.get(t.date) || [];
    existing.push(t);
    grouped.set(t.date, existing);
  });

  return grouped;
}

export function groupTransactionsByCategory(
  transactions: Transaction[]
): Map<Category, Transaction[]> {
  const grouped = new Map<Category, Transaction[]>();

  transactions.forEach(t => {
    const existing = grouped.get(t.category) || [];
    existing.push(t);
    grouped.set(t.category, existing);
  });

  return grouped;
}

export function groupTransactionsByMonth(
  transactions: Transaction[]
): Map<string, Transaction[]> {
  const grouped = new Map<string, Transaction[]>();

  transactions.forEach(t => {
    const month = t.date.substring(0, 7); // YYYY-MM
    const existing = grouped.get(month) || [];
    existing.push(t);
    grouped.set(month, existing);
  });

  return grouped;
}

export const FILTER_PERIOD_LABELS: Record<FilterPeriod, string> = {
  today: 'Heute',
  week: 'Diese Woche',
  month: 'Dieser Monat',
  year: 'Dieses Jahr',
  all: 'Alle',
};
