import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import type { Transaction } from '../types';
import { getDayStats, formatDate, getAverageMonthlyExpenses } from '../utils/analytics';
import { getTransactionsForDay } from '../utils/filters';
import Summary from './Summary';
import TransactionList from './TransactionList';

interface DayDashboardProps {
  transactions: Transaction[];
  onEditTransaction: (transaction: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onAddTransaction: () => void;
}

export default function DayDashboard({
  transactions,
  onEditTransaction,
  onDeleteTransaction,
  onAddTransaction,
}: DayDashboardProps) {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const stats = useMemo(() => getDayStats(transactions, selectedDate), [transactions, selectedDate]);
  const dayTransactions = useMemo(
    () => getTransactionsForDay(transactions, selectedDate),
    [transactions, selectedDate]
  );

  const avgDailyExpense = useMemo(() => {
    const monthlyAvg = getAverageMonthlyExpenses(transactions, 3);
    return monthlyAvg / 30;
  }, [transactions]);

  const navigateDay = (direction: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + direction);
    setSelectedDate(newDate);
  };

  const goToToday = () => {
    setSelectedDate(new Date());
  };

  const isToday = selectedDate.toDateString() === new Date().toDateString();

  // Vergleich mit Durchschnitt
  const expenseComparison = avgDailyExpense > 0
    ? ((stats.expenses - avgDailyExpense) / avgDailyExpense) * 100
    : 0;

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateDay(-1)}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          aria-label="Vorheriger Tag"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>

        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-gray-400" />
          <div className="text-center">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {formatDate(selectedDate.toISOString().split('T')[0])}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {selectedDate.toLocaleDateString('de-DE', { weekday: 'long' })}
            </p>
          </div>
          {!isToday && (
            <button
              onClick={goToToday}
              className="px-3 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
            >
              Heute
            </button>
          )}
        </div>

        <button
          onClick={() => navigateDay(1)}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          aria-label="Nächster Tag"
        >
          <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
      </div>

      {/* Zusammenfassung */}
      <Summary
        income={stats.income}
        expenses={stats.expenses}
        balance={stats.balance}
        showSavingsRate={false}
      />

      {/* Vergleich mit Durchschnitt */}
      {avgDailyExpense > 0 && stats.expenses > 0 && (
        <div className={`p-4 rounded-xl border ${
          expenseComparison > 20
            ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
            : expenseComparison < -20
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
            : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
        }`}>
          <p className={`text-sm font-medium ${
            expenseComparison > 20
              ? 'text-red-700 dark:text-red-300'
              : expenseComparison < -20
              ? 'text-green-700 dark:text-green-300'
              : 'text-blue-700 dark:text-blue-300'
          }`}>
            {expenseComparison > 20
              ? `${Math.round(expenseComparison)}% mehr als der 3-Monats-Durchschnitt`
              : expenseComparison < -20
              ? `${Math.round(Math.abs(expenseComparison))}% weniger als der 3-Monats-Durchschnitt`
              : 'Im Rahmen des 3-Monats-Durchschnitts'
            }
          </p>
        </div>
      )}

      {/* Transaktionen des Tages */}
      <div>
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Transaktionen ({dayTransactions.length})
        </h3>
        <TransactionList
          transactions={dayTransactions}
          onEdit={onEditTransaction}
          onDelete={onDeleteTransaction}
          onAdd={onAddTransaction}
        />
      </div>
    </div>
  );
}
