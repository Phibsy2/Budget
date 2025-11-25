import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, AlertTriangle, CheckCircle, HelpCircle } from 'lucide-react';
import type { Transaction, Forecast } from '../types';
import { generateForecast, formatCurrency, formatMonth, getYearStats, getSavingsRate } from '../utils/analytics';

interface ForecastViewProps {
  transactions: Transaction[];
}

export default function ForecastView({ transactions }: ForecastViewProps) {
  const forecasts = useMemo(() => generateForecast(transactions, 6), [transactions]);

  // Jahresendhochrechnung
  const yearEndProjection = useMemo(() => {
    const today = new Date();
    const yearStats = getYearStats(transactions, today);

    const monthsPassed = today.getMonth() + 1;
    const monthsRemaining = 12 - monthsPassed;

    if (monthsPassed < 1) return null;

    const avgMonthlyIncome = yearStats.income / monthsPassed;
    const avgMonthlyExpenses = yearStats.expenses / monthsPassed;

    const projectedIncome = yearStats.income + (avgMonthlyIncome * monthsRemaining);
    const projectedExpenses = yearStats.expenses + (avgMonthlyExpenses * monthsRemaining);

    return {
      projectedIncome,
      projectedExpenses,
      projectedBalance: projectedIncome - projectedExpenses,
      currentIncome: yearStats.income,
      currentExpenses: yearStats.expenses,
    };
  }, [transactions]);

  // Chart-Daten
  const chartData = useMemo(() => {
    return forecasts.map(f => ({
      month: formatMonth(f.month).split(' ')[0].substring(0, 3),
      einnahmen: f.predictedIncome,
      ausgaben: f.predictedExpenses,
      balance: f.predictedBalance,
    }));
  }, [forecasts]);

  // Trend-Analyse
  const trend = useMemo(() => {
    if (forecasts.length < 2) return null;

    const avgBalance = forecasts.reduce((sum, f) => sum + f.predictedBalance, 0) / forecasts.length;

    if (avgBalance > 0) {
      return { type: 'positive', message: 'Dein prognostizierter Trend ist positiv. Du sparst im Durchschnitt.' };
    } else if (avgBalance < -100) {
      return { type: 'negative', message: 'Achtung: Dein prognostizierter Trend ist negativ. Überprüfe deine Ausgaben.' };
    } else {
      return { type: 'neutral', message: 'Dein prognostizierter Trend ist ausgeglichen.' };
    }
  }, [forecasts]);

  if (forecasts.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Prognose
        </h3>
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <HelpCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>Nicht genügend Daten für eine Prognose.</p>
          <p className="text-sm mt-1">Mindestens 2 Monate Daten werden benötigt.</p>
        </div>
      </div>
    );
  }

  const getConfidenceColor = (confidence: Forecast['confidence']) => {
    switch (confidence) {
      case 'high': return 'text-green-600 dark:text-green-400';
      case 'medium': return 'text-yellow-600 dark:text-yellow-400';
      case 'low': return 'text-red-600 dark:text-red-400';
    }
  };

  const getConfidenceLabel = (confidence: Forecast['confidence']) => {
    switch (confidence) {
      case 'high': return 'Hoch';
      case 'medium': return 'Mittel';
      case 'low': return 'Niedrig';
    }
  };

  return (
    <div className="space-y-6">
      {/* Trend-Hinweis */}
      {trend && (
        <div className={`p-4 rounded-xl border ${
          trend.type === 'positive'
            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
            : trend.type === 'negative'
            ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
            : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
        }`}>
          <div className="flex items-center gap-3">
            {trend.type === 'positive' ? (
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
            ) : trend.type === 'negative' ? (
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            ) : (
              <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            )}
            <p className={`text-sm font-medium ${
              trend.type === 'positive'
                ? 'text-green-700 dark:text-green-300'
                : trend.type === 'negative'
                ? 'text-red-700 dark:text-red-300'
                : 'text-blue-700 dark:text-blue-300'
            }`}>
              {trend.message}
            </p>
          </div>
        </div>
      )}

      {/* Prognose-Chart */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
            6-Monats-Prognose
          </h3>
          <span className={`text-xs font-medium ${getConfidenceColor(forecasts[0]?.confidence || 'low')}`}>
            Vertrauen: {getConfidenceLabel(forecasts[0]?.confidence || 'low')}
          </span>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorEinnahmen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorAusgaben" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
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
                tickFormatter={v => `${(v / 1000).toFixed(0)}k€`}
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
                  name === 'einnahmen' ? 'Progn. Einnahmen' : 'Progn. Ausgaben'
                ]}
              />
              <Area
                type="monotone"
                dataKey="einnahmen"
                stroke="#10B981"
                strokeWidth={2}
                fill="url(#colorEinnahmen)"
              />
              <Area
                type="monotone"
                dataKey="ausgaben"
                stroke="#EF4444"
                strokeWidth={2}
                fill="url(#colorAusgaben)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Jahresendhochrechnung */}
      {yearEndProjection && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-4">
            Jahresendhochrechnung {new Date().getFullYear()}
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Progn. Einnahmen</p>
              <p className="text-xl font-bold text-green-600 dark:text-green-400">
                {formatCurrency(yearEndProjection.projectedIncome)}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Bisher: {formatCurrency(yearEndProjection.currentIncome)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Progn. Ausgaben</p>
              <p className="text-xl font-bold text-red-600 dark:text-red-400">
                {formatCurrency(yearEndProjection.projectedExpenses)}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Bisher: {formatCurrency(yearEndProjection.currentExpenses)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Progn. Bilanz</p>
              <p className={`text-xl font-bold ${
                yearEndProjection.projectedBalance >= 0
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-orange-600 dark:text-orange-400'
              }`}>
                {formatCurrency(yearEndProjection.projectedBalance)}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Sparquote: {getSavingsRate(yearEndProjection.projectedIncome, yearEndProjection.projectedExpenses).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Monatliche Prognosen */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Monatliche Details
          </h3>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {forecasts.map((forecast) => (
            <div
              key={forecast.month}
              className="px-6 py-4 flex items-center justify-between"
            >
              <div>
                <p className="font-medium text-gray-900 dark:text-white">
                  {formatMonth(forecast.month)}
                </p>
                <span className={`text-xs ${getConfidenceColor(forecast.confidence)}`}>
                  Vertrauen: {getConfidenceLabel(forecast.confidence)}
                </span>
              </div>
              <div className="flex items-center gap-6 text-sm">
                <div className="text-right">
                  <p className="text-gray-500 dark:text-gray-400">Einnahmen</p>
                  <p className="font-medium text-green-600 dark:text-green-400">
                    {formatCurrency(forecast.predictedIncome)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-gray-500 dark:text-gray-400">Ausgaben</p>
                  <p className="font-medium text-red-600 dark:text-red-400">
                    {formatCurrency(forecast.predictedExpenses)}
                  </p>
                </div>
                <div className="text-right min-w-[80px]">
                  <p className="text-gray-500 dark:text-gray-400">Bilanz</p>
                  <p className={`font-medium ${
                    forecast.predictedBalance >= 0
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-orange-600 dark:text-orange-400'
                  }`}>
                    {formatCurrency(forecast.predictedBalance)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
