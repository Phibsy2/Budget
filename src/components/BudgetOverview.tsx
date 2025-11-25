import { useState, useMemo } from 'react';
import { Plus, Edit2, Trash2, AlertTriangle, PiggyBank } from 'lucide-react';
import type { Budget, Transaction, Category, BudgetPeriod } from '../types';
import { CATEGORIES, getCategoryInfo, PERIOD_LABELS } from '../types';
import { formatCurrency, getStartOfMonth, getEndOfMonth, getStartOfYear, getEndOfYear } from '../utils/analytics';
import { storage } from '../storage';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import EmptyState, { EmptyStateContainer } from './EmptyState';

interface BudgetOverviewProps {
  budgets: Budget[];
  transactions: Transaction[];
  onUpdate: () => void;
}

export default function BudgetOverview({ budgets, transactions, onUpdate }: BudgetOverviewProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null);

  // Form state
  const [formCategory, setFormCategory] = useState<Category>('food');
  const [formLimit, setFormLimit] = useState('');
  const [formPeriod, setFormPeriod] = useState<BudgetPeriod>('monthly');

  // Einkommen berechnen
  const income = useMemo(() => {
    const today = new Date();
    const monthStart = getStartOfMonth(today).toISOString().split('T')[0];
    const monthEnd = getEndOfMonth(today).toISOString().split('T')[0];
    const yearStart = getStartOfYear(today).toISOString().split('T')[0];
    const yearEnd = getEndOfYear(today).toISOString().split('T')[0];

    let monthly = 0;
    let yearly = 0;
    let total = 0;

    transactions
      .filter(t => t.type === 'income')
      .forEach(t => {
        total += t.amount;
        if (t.date >= monthStart && t.date <= monthEnd) {
          monthly += t.amount;
        }
        if (t.date >= yearStart && t.date <= yearEnd) {
          yearly += t.amount;
        }
      });

    return { monthly, yearly, total };
  }, [transactions]);

  // Ausgaben pro Kategorie berechnen
  const categoryExpenses = useMemo(() => {
    const today = new Date();
    const expenses = new Map<Category, { monthly: number; yearly: number; total: number }>();

    CATEGORIES.filter(c => c.type === 'expense').forEach(cat => {
      expenses.set(cat.id, { monthly: 0, yearly: 0, total: 0 });
    });

    const monthStart = getStartOfMonth(today).toISOString().split('T')[0];
    const monthEnd = getEndOfMonth(today).toISOString().split('T')[0];
    const yearStart = getStartOfYear(today).toISOString().split('T')[0];
    const yearEnd = getEndOfYear(today).toISOString().split('T')[0];

    transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        const current = expenses.get(t.category) || { monthly: 0, yearly: 0, total: 0 };

        current.total += t.amount;

        if (t.date >= monthStart && t.date <= monthEnd) {
          current.monthly += t.amount;
        }

        if (t.date >= yearStart && t.date <= yearEnd) {
          current.yearly += t.amount;
        }

        expenses.set(t.category, current);
      });

    return expenses;
  }, [transactions]);

  // Hilfsfunktion: Prozent vom Einkommen
  const getIncomePercent = (amount: number, period: BudgetPeriod): number => {
    let relevantIncome = 0;
    switch (period) {
      case 'monthly':
        relevantIncome = income.monthly;
        break;
      case 'yearly':
        relevantIncome = income.yearly;
        break;
      case 'total':
        relevantIncome = income.total;
        break;
    }
    return relevantIncome > 0 ? (amount / relevantIncome) * 100 : 0;
  };

  const openForm = (budget?: Budget) => {
    if (budget) {
      setEditingBudget(budget);
      setFormCategory(budget.category);
      setFormLimit(budget.limit.toString());
      setFormPeriod(budget.period);
    } else {
      setEditingBudget(null);
      // Erste verfügbare Kategorie auswählen, nicht immer 'food'
      const firstAvailable = categoriesWithoutBudget[0]?.id || 'food';
      setFormCategory(firstAvailable);
      setFormLimit('');
      setFormPeriod('monthly');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const limit = parseFloat(formLimit.replace(',', '.'));
    if (isNaN(limit) || limit <= 0) return;

    const budget: Budget = {
      category: formCategory,
      limit,
      period: formPeriod,
    };

    storage.addBudget(budget);
    onUpdate();
    setIsFormOpen(false);
  };

  const handleDelete = () => {
    if (deleteCategory) {
      storage.deleteBudget(deleteCategory);
      onUpdate();
    }
  };

  // Kategorien ohne Budget
  const categoriesWithoutBudget = CATEGORIES
    .filter(c => c.type === 'expense')
    .filter(c => !budgets.find(b => b.category === c.id));

  if (budgets.length === 0) {
    return (
      <>
        <EmptyStateContainer>
          <EmptyState
            icon={PiggyBank}
            title="Keine Budgets definiert"
            description="Setze Budgetlimits für deine Ausgabenkategorien, um deine Finanzen besser zu kontrollieren."
            action={{ label: 'Budget erstellen', onClick: () => openForm() }}
            tip="Empfohlen: Beginne mit Kategorien wie Lebensmittel, Transport und Unterhaltung."
          />
        </EmptyStateContainer>

        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title="Budget erstellen"
        >
          <BudgetForm
            category={formCategory}
            limit={formLimit}
            period={formPeriod}
            availableCategories={categoriesWithoutBudget}
            onCategoryChange={setFormCategory}
            onLimitChange={setFormLimit}
            onPeriodChange={setFormPeriod}
            onSubmit={handleSubmit}
            onCancel={() => setIsFormOpen(false)}
          />
        </Modal>
      </>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Budget-Übersicht
          </h3>
          {categoriesWithoutBudget.length > 0 && (
            <button
              onClick={() => openForm()}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Hinzufügen
            </button>
          )}
        </div>

        {/* Budget-Liste */}
        <div className="space-y-3">
          {budgets.map(budget => {
            const categoryInfo = getCategoryInfo(budget.category);
            const expenses = categoryExpenses.get(budget.category) || { monthly: 0, yearly: 0, total: 0 };

            let spent = 0;
            switch (budget.period) {
              case 'monthly':
                spent = expenses.monthly;
                break;
              case 'yearly':
                spent = expenses.yearly;
                break;
              case 'total':
                spent = expenses.total;
                break;
            }

            const percentage = (spent / budget.limit) * 100;
            const remaining = budget.limit - spent;

            let progressColor = 'bg-green-500';
            let textColor = 'text-green-600 dark:text-green-400';
            if (percentage >= 100) {
              progressColor = 'bg-red-500';
              textColor = 'text-red-600 dark:text-red-400';
            } else if (percentage >= 80) {
              progressColor = 'bg-yellow-500';
              textColor = 'text-yellow-600 dark:text-yellow-400';
            }

            return (
              <div
                key={budget.category}
                className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: categoryInfo.color }}
                    />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {categoryInfo.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {PERIOD_LABELS[budget.period]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {percentage >= 100 && (
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                    )}
                    <button
                      onClick={() => openForm(budget)}
                      className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      aria-label="Bearbeiten"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteCategory(budget.category)}
                      className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      aria-label="Löschen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Fortschrittsbalken */}
                <div className="mb-2">
                  <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${progressColor} transition-all duration-300`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Zahlen */}
                <div className="flex items-center justify-between text-sm">
                  <span className={textColor}>
                    {formatCurrency(spent)} von {formatCurrency(budget.limit)}
                  </span>
                  <span className={`font-medium ${textColor}`}>
                    {remaining >= 0
                      ? `${formatCurrency(remaining)} übrig`
                      : `${formatCurrency(Math.abs(remaining))} überschritten`
                    }
                  </span>
                </div>

                {/* Prozent vom Einkommen */}
                {(() => {
                  const spentPercent = getIncomePercent(spent, budget.period);
                  const limitPercent = getIncomePercent(budget.limit, budget.period);
                  const relevantIncome = budget.period === 'monthly' ? income.monthly
                    : budget.period === 'yearly' ? income.yearly
                    : income.total;

                  if (relevantIncome > 0) {
                    return (
                      <div className="mt-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                          <span>
                            {spentPercent.toFixed(1)}% vom Einkommen ausgegeben
                          </span>
                          <span>
                            Budget: {limitPercent.toFixed(1)}% vom Einkommen
                          </span>
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingBudget ? 'Budget bearbeiten' : 'Budget erstellen'}
      >
        <BudgetForm
          category={formCategory}
          limit={formLimit}
          period={formPeriod}
          availableCategories={editingBudget ? [getCategoryInfo(editingBudget.category)] : categoriesWithoutBudget}
          onCategoryChange={setFormCategory}
          onLimitChange={setFormLimit}
          onPeriodChange={setFormPeriod}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
          isEditing={!!editingBudget}
        />
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteCategory}
        onClose={() => setDeleteCategory(null)}
        onConfirm={handleDelete}
        title="Budget löschen"
        message="Möchtest du dieses Budget wirklich löschen? Deine Transaktionen bleiben erhalten."
        confirmText="Löschen"
        variant="danger"
      />
    </>
  );
}

interface BudgetFormProps {
  category: Category;
  limit: string;
  period: BudgetPeriod;
  availableCategories: Array<{ id: Category; name: string }>;
  onCategoryChange: (category: Category) => void;
  onLimitChange: (limit: string) => void;
  onPeriodChange: (period: BudgetPeriod) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  isEditing?: boolean;
}

function BudgetForm({
  category,
  limit,
  period,
  availableCategories,
  onCategoryChange,
  onLimitChange,
  onPeriodChange,
  onSubmit,
  onCancel,
  isEditing = false,
}: BudgetFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Kategorie
        </label>
        <select
          value={category}
          onChange={e => onCategoryChange(e.target.value as Category)}
          disabled={isEditing}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {availableCategories.map(cat => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Limit
        </label>
        <div className="relative">
          <input
            type="text"
            value={limit}
            onChange={e => onLimitChange(e.target.value)}
            placeholder="0,00"
            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">€</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Zeitraum
        </label>
        <select
          value={period}
          onChange={e => onPeriodChange(e.target.value as BudgetPeriod)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {Object.entries(PERIOD_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          disabled={!limit}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}
