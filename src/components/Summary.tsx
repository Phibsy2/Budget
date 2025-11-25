import { TrendingUp, TrendingDown, Wallet, PiggyBank } from 'lucide-react';
import { formatCurrency, getSavingsRate } from '../utils/analytics';

interface SummaryProps {
  income: number;
  expenses: number;
  balance: number;
  showSavingsRate?: boolean;
}

export default function Summary({ income, expenses, balance, showSavingsRate = true }: SummaryProps) {
  const savingsRate = getSavingsRate(income, expenses);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Einnahmen */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
            <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Einnahmen</p>
            <p className="text-lg font-semibold text-green-600 dark:text-green-400">
              {formatCurrency(income)}
            </p>
          </div>
        </div>
      </div>

      {/* Ausgaben */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
            <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Ausgaben</p>
            <p className="text-lg font-semibold text-red-600 dark:text-red-400">
              {formatCurrency(expenses)}
            </p>
          </div>
        </div>
      </div>

      {/* Bilanz */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${balance >= 0 ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-orange-100 dark:bg-orange-900/30'}`}>
            <Wallet className={`w-5 h-5 ${balance >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-orange-600 dark:text-orange-400'}`} />
          </div>
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Bilanz</p>
            <p className={`text-lg font-semibold ${balance >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-orange-600 dark:text-orange-400'}`}>
              {formatCurrency(balance)}
            </p>
          </div>
        </div>
      </div>

      {/* Sparquote */}
      {showSavingsRate && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${savingsRate >= 20 ? 'bg-purple-100 dark:bg-purple-900/30' : 'bg-gray-100 dark:bg-gray-700'}`}>
              <PiggyBank className={`w-5 h-5 ${savingsRate >= 20 ? 'text-purple-600 dark:text-purple-400' : 'text-gray-500 dark:text-gray-400'}`} />
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Sparquote</p>
              <p className={`text-lg font-semibold ${savingsRate >= 20 ? 'text-purple-600 dark:text-purple-400' : 'text-gray-600 dark:text-gray-300'}`}>
                {savingsRate.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
