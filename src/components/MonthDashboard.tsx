import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Transaction } from '../types';
import { getMonthStats, formatCurrency, getEndOfMonth } from '../utils/analytics';
import { getTransactionsForMonth } from '../utils/filters';
import Summary from './Summary';

interface MonthDashboardProps {
  transactions: Transaction[];
}

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  transactions: Transaction[];
  income: number;
  expenses: number;
  balance: number;
}

export default function MonthDashboard({ transactions }: MonthDashboardProps) {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const stats = useMemo(() => getMonthStats(transactions, selectedDate), [transactions, selectedDate]);
  const monthTransactions = useMemo(
    () => getTransactionsForMonth(transactions, selectedDate),
    [transactions, selectedDate]
  );

  // Kalender-Daten generieren
  const calendarDays = useMemo((): CalendarDay[] => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = getEndOfMonth(selectedDate);

    // Wochentag des ersten Tags (Mo=0, So=6)
    let startDay = firstDayOfMonth.getDay() - 1;
    if (startDay === -1) startDay = 6; // Sonntag

    // Tage vom Vormonat hinzufügen
    const days: CalendarDay[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = startDay - 1; i >= 0; i--) {
      const date = new Date(year, month, -i);
      days.push({
        date,
        isCurrentMonth: false,
        isToday: false,
        transactions: [],
        income: 0,
        expenses: 0,
        balance: 0,
      });
    }

    // Tage des aktuellen Monats
    for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
      const date = new Date(year, month, day);
      const dateString = date.toISOString().split('T')[0];

      const dayTransactions = monthTransactions.filter(t => t.date === dateString);
      let income = 0;
      let expenses = 0;

      dayTransactions.forEach(t => {
        if (t.type === 'income') {
          income += t.amount;
        } else {
          expenses += t.amount;
        }
      });

      days.push({
        date,
        isCurrentMonth: true,
        isToday: date.getTime() === today.getTime(),
        transactions: dayTransactions,
        income,
        expenses,
        balance: income - expenses,
      });
    }

    // Tage vom nächsten Monat hinzufügen (bis 42 Tage = 6 Wochen)
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const date = new Date(year, month + 1, i);
      days.push({
        date,
        isCurrentMonth: false,
        isToday: false,
        transactions: [],
        income: 0,
        expenses: 0,
        balance: 0,
      });
    }

    return days;
  }, [selectedDate, monthTransactions]);

  const navigateMonth = (direction: number) => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + direction);
    setSelectedDate(newDate);
  };

  const goToCurrentMonth = () => {
    setSelectedDate(new Date());
  };

  const isCurrentMonth =
    selectedDate.getMonth() === new Date().getMonth() &&
    selectedDate.getFullYear() === new Date().getFullYear();

  const weekDays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

  return (
    <div className="space-y-6">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigateMonth(-1)}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          aria-label="Vorheriger Monat"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>

        <div className="flex items-center gap-3">
          <div className="text-center">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {selectedDate.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}
            </h2>
          </div>
          {!isCurrentMonth && (
            <button
              onClick={goToCurrentMonth}
              className="px-3 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 rounded-full hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
            >
              Dieser Monat
            </button>
          )}
        </div>

        <button
          onClick={() => navigateMonth(1)}
          className="p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          aria-label="Nächster Monat"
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

      {/* Kalender */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        {/* Wochentage */}
        <div className="grid grid-cols-7 border-b border-gray-200 dark:border-gray-700">
          {weekDays.map(day => (
            <div
              key={day}
              className="py-2 text-center text-xs font-medium text-gray-500 dark:text-gray-400"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Kalender-Tage */}
        <div className="grid grid-cols-7">
          {calendarDays.map((day, index) => (
            <div
              key={index}
              className={`
                min-h-[80px] p-1 border-b border-r border-gray-100 dark:border-gray-700
                ${!day.isCurrentMonth ? 'bg-gray-50 dark:bg-gray-800/50' : ''}
                ${day.isToday ? 'bg-blue-50 dark:bg-blue-900/20' : ''}
              `}
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`
                    text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full
                    ${day.isToday
                      ? 'bg-blue-600 text-white'
                      : day.isCurrentMonth
                      ? 'text-gray-900 dark:text-white'
                      : 'text-gray-400 dark:text-gray-600'
                    }
                  `}
                >
                  {day.date.getDate()}
                </span>
                {day.transactions.length > 0 && (
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    {day.transactions.length}
                  </span>
                )}
              </div>

              {day.isCurrentMonth && day.transactions.length > 0 && (
                <div className="space-y-0.5">
                  {day.income > 0 && (
                    <p className="text-xs text-green-600 dark:text-green-400 truncate">
                      +{formatCurrency(day.income)}
                    </p>
                  )}
                  {day.expenses > 0 && (
                    <p className="text-xs text-red-600 dark:text-red-400 truncate">
                      -{formatCurrency(day.expenses)}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
