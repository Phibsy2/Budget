import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Plus, Edit2, Trash2, Lightbulb } from 'lucide-react';
import type { PlannedBudget, Transaction, Category } from '../types';
import { CATEGORIES, getCategoryInfo } from '../types';
import { formatCurrency, formatMonth, getEndOfMonth } from '../utils/analytics';
import { storage } from '../storage';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';

interface BudgetPlanningProps {
  plannedBudgets: PlannedBudget[];
  transactions: Transaction[];
  onUpdate: () => void;
}

export default function BudgetPlanning({ plannedBudgets, transactions, onUpdate }: BudgetPlanningProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPlanned, setEditingPlanned] = useState<PlannedBudget | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [formCategory, setFormCategory] = useState<Category>('food');
  const [formAmount, setFormAmount] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Aktueller Monat
  const currentMonth = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const isPastMonth = selectedMonth < currentMonth;
  const isCurrentMonth = selectedMonth === currentMonth;

  // Geplante Budgets für den ausgewählten Monat
  const monthPlanned = useMemo(
    () => plannedBudgets.filter(p => p.month === selectedMonth),
    [plannedBudgets, selectedMonth]
  );

  // Tatsächliche Ausgaben für den Monat (nur für vergangene/aktuelle Monate)
  const actualExpenses = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const startDate = new Date(year, month - 1, 1);
    const endDate = getEndOfMonth(startDate);

    const start = startDate.toISOString().split('T')[0];
    const end = endDate.toISOString().split('T')[0];

    const monthTransactions = transactions.filter(
      t => t.type === 'expense' && t.date >= start && t.date <= end
    );

    const expenses = new Map<Category, number>();

    monthTransactions.forEach(t => {
      const current = expenses.get(t.category) || 0;
      expenses.set(t.category, current + t.amount);
    });

    return expenses;
  }, [transactions, selectedMonth]);

  // Empfehlungen basierend auf 3-Monats-Durchschnitt
  const recommendations = useMemo(() => {
    const expenseCategories = CATEGORIES.filter(c => c.type === 'expense');
    const [year, month] = selectedMonth.split('-').map(Number);

    return expenseCategories.map(cat => {
      // Durchschnitt der letzten 3 Monate berechnen
      let total = 0;
      let monthsWithData = 0;

      for (let i = 1; i <= 3; i++) {
        const targetDate = new Date(year, month - 1 - i, 1);
        const start = targetDate.toISOString().split('T')[0];
        const end = getEndOfMonth(targetDate).toISOString().split('T')[0];

        const monthExpenses = transactions
          .filter(t => t.type === 'expense' && t.category === cat.id && t.date >= start && t.date <= end)
          .reduce((sum, t) => sum + t.amount, 0);

        if (monthExpenses > 0) {
          total += monthExpenses;
          monthsWithData++;
        }
      }

      return {
        category: cat.id,
        recommended: monthsWithData > 0 ? total / monthsWithData : 0,
      };
    }).filter(r => r.recommended > 0);
  }, [transactions, selectedMonth]);

  const navigateMonth = (direction: number) => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const newDate = new Date(year, month - 1 + direction, 1);
    setSelectedMonth(`${newDate.getFullYear()}-${String(newDate.getMonth() + 1).padStart(2, '0')}`);
  };

  const openForm = (planned?: PlannedBudget) => {
    if (planned) {
      setEditingPlanned(planned);
      setFormCategory(planned.category);
      setFormAmount(planned.plannedAmount.toString());
      setFormNotes(planned.notes || '');
    } else {
      setEditingPlanned(null);
      setFormCategory('food');
      setFormAmount('');
      setFormNotes('');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const amount = parseFloat(formAmount.replace(',', '.'));
    if (isNaN(amount) || amount <= 0) return;

    const planned: PlannedBudget = {
      id: editingPlanned?.id || storage.generateId(),
      month: selectedMonth,
      category: formCategory,
      plannedAmount: amount,
      notes: formNotes.trim() || undefined,
    };

    if (editingPlanned) {
      storage.updatePlannedBudget(planned);
    } else {
      storage.addPlannedBudget(planned);
    }

    onUpdate();
    setIsFormOpen(false);
  };

  const handleDelete = () => {
    if (deleteId) {
      storage.deletePlannedBudget(deleteId);
      onUpdate();
    }
  };

  const applyRecommendation = (category: Category, amount: number) => {
    setFormCategory(category);
    setFormAmount(amount.toFixed(2));
    setFormNotes('');
    setEditingPlanned(null);
    setIsFormOpen(true);
  };

  // Kategorien ohne geplantes Budget für diesen Monat
  const availableCategories = CATEGORIES
    .filter(c => c.type === 'expense')
    .filter(c => !monthPlanned.find(p => p.category === c.id));

  return (
    <>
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

          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {formatMonth(selectedMonth)}
            </h3>
            {isPastMonth && (
              <span className="text-xs text-gray-500 dark:text-gray-400">Vergangen</span>
            )}
            {isCurrentMonth && (
              <span className="text-xs text-blue-600 dark:text-blue-400">Aktuell</span>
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

        {/* Empfehlungen */}
        {!isPastMonth && recommendations.length > 0 && availableCategories.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="w-5 h-5 text-blue-500" />
              <span className="font-medium text-blue-700 dark:text-blue-300">
                Empfehlungen (basierend auf 3-Monats-Durchschnitt)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {recommendations
                .filter(r => availableCategories.find(c => c.id === r.category))
                .slice(0, 5)
                .map(rec => {
                  const cat = getCategoryInfo(rec.category);
                  return (
                    <button
                      key={rec.category}
                      onClick={() => applyRecommendation(rec.category, rec.recommended)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-gray-800 rounded-full text-sm hover:shadow-md transition-shadow"
                    >
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="text-gray-700 dark:text-gray-300">{cat.name}:</span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {formatCurrency(rec.recommended)}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {/* Header mit Add-Button */}
        {!isPastMonth && availableCategories.length > 0 && (
          <div className="flex justify-end">
            <button
              onClick={() => openForm()}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              Budget planen
            </button>
          </div>
        )}

        {/* Geplante Budgets */}
        {monthPlanned.length > 0 ? (
          <div className="space-y-3">
            {monthPlanned.map(planned => {
              const cat = getCategoryInfo(planned.category);
              const actual = actualExpenses.get(planned.category) || 0;
              const difference = planned.plannedAmount - actual;
              const percentage = (actual / planned.plannedAmount) * 100;

              return (
                <div
                  key={planned.id}
                  className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="font-medium text-gray-900 dark:text-white">
                        {cat.name}
                      </span>
                    </div>

                    {!isPastMonth && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openForm(planned)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                          aria-label="Bearbeiten"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteId(planned.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                          aria-label="Löschen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500 dark:text-gray-400">Geplant</p>
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {formatCurrency(planned.plannedAmount)}
                      </p>
                    </div>

                    {(isPastMonth || isCurrentMonth) && (
                      <>
                        <div>
                          <p className="text-gray-500 dark:text-gray-400">Tatsächlich</p>
                          <p className={`font-semibold ${
                            actual > planned.plannedAmount
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-gray-900 dark:text-white'
                          }`}>
                            {formatCurrency(actual)}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-500 dark:text-gray-400">Differenz</p>
                          <p className={`font-semibold ${
                            difference >= 0
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}>
                            {difference >= 0 ? '+' : ''}{formatCurrency(difference)}
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  {planned.notes && (
                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 italic">
                      {planned.notes}
                    </p>
                  )}

                  {(isPastMonth || isCurrentMonth) && (
                    <div className="mt-3">
                      <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            percentage > 100
                              ? 'bg-red-500'
                              : percentage > 80
                              ? 'bg-yellow-500'
                              : 'bg-green-500'
                          }`}
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-8 text-center border border-gray-200 dark:border-gray-700">
            <p className="text-gray-500 dark:text-gray-400">
              {isPastMonth
                ? 'Für diesen Monat wurden keine Budgets geplant.'
                : 'Noch keine Budgets für diesen Monat geplant.'}
            </p>
          </div>
        )}
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingPlanned ? 'Budget bearbeiten' : 'Budget planen'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Kategorie
            </label>
            <select
              value={formCategory}
              onChange={e => setFormCategory(e.target.value as Category)}
              disabled={!!editingPlanned}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {editingPlanned ? (
                <option value={editingPlanned.category}>
                  {getCategoryInfo(editingPlanned.category).name}
                </option>
              ) : (
                availableCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Geplanter Betrag
            </label>
            <div className="relative">
              <input
                type="text"
                value={formAmount}
                onChange={e => setFormAmount(e.target.value)}
                placeholder="0,00"
                className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">€</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Notizen (optional)
            </label>
            <textarea
              value={formNotes}
              onChange={e => setFormNotes(e.target.value)}
              placeholder="z.B. Urlaubsmonat, besondere Ausgaben..."
              rows={2}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={!formAmount}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              Speichern
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Geplantes Budget löschen"
        message="Möchtest du dieses geplante Budget wirklich löschen?"
        confirmText="Löschen"
        variant="danger"
      />
    </>
  );
}
