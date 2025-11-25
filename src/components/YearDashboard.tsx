import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { Transaction } from '../types';
import { getYearStats, formatCurrency, getSavingsRate } from '../utils/analytics';
import Summary from './Summary';

interface YearDashboardProps {
  transactions: Transaction[];
}

export default function YearDashboard({ transactions }: YearDashboardProps) {
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const stats = useMemo(() => {
    const yearDate = new Date(selectedYear, 0, 1);
    return getYearStats(transactions, yearDate);
  }, [transactions, selectedYear]);

  // Monatsdaten für das Jahr
  const monthlyData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

    return months.map((month, index) => {
      const monthStart = new Date(selectedYear, index, 1);
      const monthEnd = new Date(selectedYear, index + 1, 0);

      const startStr = monthStart.toISOString().split('T')[0];
      const endStr = monthEnd.toISOString().split('T')[0];

      const monthTransactions = transactions.filter(
        t => t.date >= startStr && t.date <= endStr
      );

      let income = 0;
      let expenses = 0;

      monthTransactions.forEach(t => {
        if (t.type === 'income') {
          income += t.amount;
        } else {
          expenses += t.amount;
        }
      });

      return {
        month,
        income,
        expenses,
        balance: income - expenses,
        savingsRate: getSavingsRate(income, expenses),
      };
    });
  }, [transactions, selectedYear]);

  // Durchschnittswerte
  const averages = useMemo(() => {
    const monthsWithData = monthlyData.filter(m => m.income > 0 || m.expenses > 0);
    if (monthsWithData.length === 0) return { income: 0, expenses: 0, savings: 0 };

    const totalIncome = monthsWithData.reduce((sum, m) => sum + m.income, 0);
    const totalExpenses = monthsWithData.reduce((sum, m) => sum + m.expenses, 0);

    return {
      income: totalIncome / monthsWithData.length,
      expenses: totalExpenses / monthsWithData.length,
      savings: (totalIncome - totalExpenses) / monthsWithData.length,
    };
  }, [monthlyData]);

  const navigateYear = (direction: number) => {
    setSelectedYear(prev => prev + direction);
  };

  const goToCurrentYear = () => {
    setSelectedYear(new Date().getFullYear());
  };

  const isCurrentYear = selectedYear === new Date().getFullYear();
  const savingsRate = getSavingsRate(stats.income, stats.expenses);

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateYear(-1)}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          aria-label="Vorheriges Jahr"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>

        <div className="flex items-center gap-3">
          <div className="text-center">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {selectedYear}
            </h2>
          </div>
          {!isCurrentYear && (
            <button
              onClick={goToCurrentYear}
              className="px-3 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
            >
              Dieses Jahr
            </button>
          )}
        </div>

        <button
          onClick={() => navigateYear(1)}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          aria-label="Nächstes Jahr"
        >
          <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
      </div>

      {/* Zusammenfassung */}
      <Summary
        income={stats.income}
        expenses={stats.expenses}
        balance={stats.balance}
      />

      {/* Balkendiagramm */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
          Monatsvergleich
        </h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} barGap={2}>
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgb(31, 41, 55)',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                }}
                formatter={(value: number, name: string) => [
                  formatCurrency(value),
                  name === 'income' ? 'Einnahmen' : 'Ausgaben'
                ]}
              />
              <Legend
                formatter={(value) => value === 'income' ? 'Einnahmen' : 'Ausgaben'}
              />
              <Bar dataKey="income" fill="#10B981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Statistiken */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            Ø Einnahmen/Monat
          </p>
          <p className="text-lg font-semibold text-green-600 dark:text-green-400">
            {formatCurrency(averages.income)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            Ø Ausgaben/Monat
          </p>
          <p className="text-lg font-semibold text-red-600 dark:text-red-400">
            {formatCurrency(averages.expenses)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            Ø Ersparnis/Monat
          </p>
          <p className={`text-lg font-semibold ${
            averages.savings >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-orange-600 dark:text-orange-400'
          }`}>
            {formatCurrency(averages.savings)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
            Sparquote
          </p>
          <p className={`text-lg font-semibold ${
            savingsRate >= 20 ? 'text-purple-600 dark:text-purple-400' : 'text-gray-600 dark:text-gray-300'
          }`}>
            {savingsRate.toFixed(1)}%
          </p>
        </div>
      </div>
    </div>
  );
}
