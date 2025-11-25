import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import type { Transaction } from '../types';
import { getCategoryInfo } from '../types';
import { getCategoryTotals, formatCurrency } from '../utils/analytics';

interface ExpensePieChartProps {
  transactions: Transaction[];
  startDate?: Date;
  endDate?: Date;
}

export default function ExpensePieChart({ transactions, startDate, endDate }: ExpensePieChartProps) {
  const data = useMemo(() => {
    const totals = getCategoryTotals(transactions, 'expense', startDate, endDate);

    return totals.map(item => {
      const categoryInfo = getCategoryInfo(item.category);
      return {
        name: categoryInfo.name,
        value: item.amount,
        color: categoryInfo.color,
        percentage: item.percentage,
      };
    });
  }, [transactions, startDate, endDate]);

  const totalExpenses = data.reduce((sum, item) => sum + item.value, 0);

  if (data.length === 0 || totalExpenses === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
          Ausgaben nach Kategorie
        </h3>
        <div className="h-64 flex items-center justify-center text-gray-500 dark:text-gray-400">
          Keine Ausgaben vorhanden
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
        Ausgaben nach Kategorie
      </h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgb(31, 41, 55)',
                border: 'none',
                borderRadius: '8px',
                color: 'white',
              }}
              formatter={(value: number) => [formatCurrency(value), 'Betrag']}
            />
            <Legend
              layout="vertical"
              align="right"
              verticalAlign="middle"
              formatter={(value: string) => (
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  {value}
                </span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="text-center mt-2">
        <p className="text-sm text-gray-500 dark:text-gray-400">Gesamt</p>
        <p className="text-xl font-bold text-gray-900 dark:text-white">
          {formatCurrency(totalExpenses)}
        </p>
      </div>
    </div>
  );
}
