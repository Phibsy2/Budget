import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { Transaction } from '../types';
import { getWeekStats, getWeekNumber, getStartOfWeek, formatCurrency } from '../utils/analytics';
import { getTransactionsForWeek } from '../utils/filters';
import Summary from './Summary';

interface WeekDashboardProps {
  transactions: Transaction[];
}

export default function WeekDashboard({ transactions }: WeekDashboardProps) {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const stats = useMemo(() => getWeekStats(transactions, selectedDate), [transactions, selectedDate]);
  const weekTransactions = useMemo(
    () => getTransactionsForWeek(transactions, selectedDate),
    [transactions, selectedDate]
  );

  // Daten für Balkendiagramm pro Tag
  const dailyData = useMemo(() => {
    const startOfWeek = getStartOfWeek(selectedDate);
    const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

    return days.map((day, index) => {
      const date = new Date(startOfWeek);
      date.setDate(date.getDate() + index);
      const dateString = date.toISOString().split('T')[0];

      const dayTransactions = weekTransactions.filter(t => t.date === dateString);
      let income = 0;
      let expenses = 0;

      dayTransactions.forEach(t => {
        if (t.type === 'income') {
          income += t.amount;
        } else {
          expenses += t.amount;
        }
      });

      return {
        day,
        date: dateString,
        income,
        expenses,
        balance: income - expenses,
      };
    });
  }, [weekTransactions, selectedDate]);

  // Beste/Schlechteste Tag
  const bestDay = useMemo(() => {
    return dailyData.reduce((best, current) =>
      current.balance > best.balance ? current : best
    );
  }, [dailyData]);

  const worstDay = useMemo(() => {
    return dailyData.reduce((worst, current) =>
      current.balance < worst.balance ? current : worst
    );
  }, [dailyData]);

  const navigateWeek = (direction: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + direction * 7);
    setSelectedDate(newDate);
  };

  const goToCurrentWeek = () => {
    setSelectedDate(new Date());
  };

  const weekNumber = getWeekNumber(selectedDate);
  const currentWeekNumber = getWeekNumber(new Date());
  const isCurrentWeek = weekNumber === currentWeekNumber &&
    selectedDate.getFullYear() === new Date().getFullYear();

  const startOfWeek = getStartOfWeek(selectedDate);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateWeek(-1)}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          aria-label="Vorherige Woche"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>

        <div className="flex items-center gap-3">
          <div className="text-center">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              KW {weekNumber}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {startOfWeek.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} - {endOfWeek.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}
            </p>
          </div>
          {!isCurrentWeek && (
            <button
              onClick={goToCurrentWeek}
              className="px-3 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
            >
              Diese Woche
            </button>
          )}
        </div>

        <button
          onClick={() => navigateWeek(1)}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          aria-label="Nächste Woche"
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
          Tagesübersicht
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyData} barGap={2}>
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                tickFormatter={v => `${v}€`}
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
              <Bar dataKey="income" radius={[4, 4, 0, 0]}>
                {dailyData.map((_, index) => (
                  <Cell key={`income-${index}`} fill="#10B981" />
                ))}
              </Bar>
              <Bar dataKey="expenses" radius={[4, 4, 0, 0]}>
                {dailyData.map((_, index) => (
                  <Cell key={`expense-${index}`} fill="#EF4444" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Beste/Schlechteste Tag */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-green-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Bester Tag
            </span>
          </div>
          <p className="text-lg font-semibold text-green-600 dark:text-green-400">
            {bestDay.day}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {formatCurrency(bestDay.balance)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-4 h-4 text-red-500" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Schlechtester Tag
            </span>
          </div>
          <p className="text-lg font-semibold text-red-600 dark:text-red-400">
            {worstDay.day}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {formatCurrency(worstDay.balance)}
          </p>
        </div>
      </div>
    </div>
  );
}
