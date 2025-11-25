import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Receipt, Calculator, PiggyBank } from 'lucide-react';
import type { Transaction } from '../types';
import { getCategoryInfo } from '../types';
import { getCategoryTotals, formatCurrency, getStartOfMonth, getEndOfMonth, getSavingsRate } from '../utils/analytics';

interface StatisticsProps {
  transactions: Transaction[];
}

export default function Statistics({ transactions }: StatisticsProps) {
  const today = new Date();
  const monthStart = getStartOfMonth(today);
  const monthEnd = getEndOfMonth(today);

  // Top 5 Ausgabenkategorien
  const topCategories = useMemo(() => {
    const totals = getCategoryTotals(transactions, 'expense', monthStart, monthEnd);
    return totals.slice(0, 5).map(item => {
      const categoryInfo = getCategoryInfo(item.category);
      return {
        name: categoryInfo.name,
        amount: item.amount,
        color: categoryInfo.color,
      };
    });
  }, [transactions]);

  // Statistiken berechnen
  const stats = useMemo(() => {
    const monthStartStr = monthStart.toISOString().split('T')[0];
    const monthEndStr = monthEnd.toISOString().split('T')[0];

    const monthTransactions = transactions.filter(
      t => t.date >= monthStartStr && t.date <= monthEndStr
    );

    let monthIncome = 0;
    let monthExpenses = 0;
    let largestExpense = { amount: 0, description: '', date: '' };
    let largestIncome = { amount: 0, description: '', date: '' };

    monthTransactions.forEach(t => {
      if (t.type === 'income') {
        monthIncome += t.amount;
        if (t.amount > largestIncome.amount) {
          largestIncome = { amount: t.amount, description: t.description, date: t.date };
        }
      } else {
        monthExpenses += t.amount;
        if (t.amount > largestExpense.amount) {
          largestExpense = { amount: t.amount, description: t.description, date: t.date };
        }
      }
    });

    const daysInMonth = monthEnd.getDate();
    const avgDailyExpense = monthExpenses / daysInMonth;
    const savingsRate = getSavingsRate(monthIncome, monthExpenses);

    return {
      transactionCount: monthTransactions.length,
      avgDailyExpense,
      largestExpense,
      largestIncome,
      savingsRate,
    };
  }, [transactions]);

  return (
    <div className="space-y-6">
      {/* Statistik-Karten */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Receipt className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Transaktionen (Monat)
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {stats.transactionCount}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <Calculator className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Ø Tagesausgabe
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatCurrency(stats.avgDailyExpense)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Größte Ausgabe
            </span>
          </div>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">
            {formatCurrency(stats.largestExpense.amount)}
          </p>
          {stats.largestExpense.description && (
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {stats.largestExpense.description}
            </p>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <PiggyBank className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Sparquote (Monat)
            </span>
          </div>
          <p className={`text-2xl font-bold ${
            stats.savingsRate >= 20
              ? 'text-purple-600 dark:text-purple-400'
              : stats.savingsRate >= 0
              ? 'text-gray-600 dark:text-gray-300'
              : 'text-red-600 dark:text-red-400'
          }`}>
            {stats.savingsRate.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Top 5 Ausgabenkategorien */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
          Top 5 Ausgabenkategorien (dieser Monat)
        </h3>
        {topCategories.length > 0 ? (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topCategories}
                layout="vertical"
                margin={{ left: 80 }}
              >
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9CA3AF', fontSize: 12 }}
                  tickFormatter={v => `${v}€`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#9CA3AF', fontSize: 12 }}
                  width={80}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgb(31, 41, 55)',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white',
                  }}
                  formatter={(value: number) => [formatCurrency(value), 'Ausgaben']}
                />
                <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
                  {topCategories.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
            Keine Ausgaben in diesem Monat
          </div>
        )}
      </div>

      {/* Größte Einnahme */}
      {stats.largestIncome.amount > 0 && (
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-6 h-6" />
            <span className="text-green-100">Größte Einnahme (Monat)</span>
          </div>
          <p className="text-3xl font-bold">
            {formatCurrency(stats.largestIncome.amount)}
          </p>
          {stats.largestIncome.description && (
            <p className="text-green-100 mt-1">
              {stats.largestIncome.description}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
