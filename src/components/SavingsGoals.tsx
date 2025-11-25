import { useState, useMemo } from 'react';
import { Plus, Edit2, Trash2, Target, Trophy, Calendar } from 'lucide-react';
import type { SavingsGoal, Transaction } from '../types';
import { formatCurrency, getDaysUntilDate, getRequiredMonthlySavings } from '../utils/analytics';
import { storage } from '../storage';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import EmptyState, { EmptyStateContainer } from './EmptyState';

interface SavingsGoalsProps {
  goals: SavingsGoal[];
  transactions: Transaction[];
  onUpdate: () => void;
}

const goalColors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6'];
const goalIcons = ['Target', 'Plane', 'Home', 'Car', 'GraduationCap', 'Gift', 'Heart'];

export default function SavingsGoals({ goals, transactions, onUpdate }: SavingsGoalsProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formTargetAmount, setFormTargetAmount] = useState('');
  const [formTargetDate, setFormTargetDate] = useState('');
  const [formColor, setFormColor] = useState('#3B82F6');
  const [formNotes, setFormNotes] = useState('');

  // Berechne aktuelle Beträge für jedes Ziel
  const goalsWithProgress = useMemo(() => {
    return goals.map(goal => {
      const goalTransactions = transactions.filter(t => t.savingsGoalId === goal.id);
      let currentAmount = 0;

      goalTransactions.forEach(t => {
        if (t.type === 'income') {
          currentAmount += t.amount;
        } else {
          currentAmount -= t.amount;
        }
      });

      currentAmount = Math.max(0, currentAmount);
      const progress = goal.targetAmount > 0 ? (currentAmount / goal.targetAmount) * 100 : 0;

      return {
        ...goal,
        currentAmount,
        progress: Math.min(progress, 100),
        isCompleted: currentAmount >= goal.targetAmount,
      };
    });
  }, [goals, transactions]);

  const openForm = (goal?: SavingsGoal) => {
    if (goal) {
      setEditingGoal(goal);
      setFormName(goal.name);
      setFormTargetAmount(goal.targetAmount.toString());
      setFormTargetDate(goal.targetDate || '');
      setFormColor(goal.color);
      setFormNotes(goal.notes || '');
    } else {
      setEditingGoal(null);
      setFormName('');
      setFormTargetAmount('');
      setFormTargetDate('');
      setFormColor(goalColors[goals.length % goalColors.length]);
      setFormNotes('');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formName.trim()) return;

    const targetAmount = parseFloat(formTargetAmount.replace(',', '.'));
    if (isNaN(targetAmount) || targetAmount <= 0) return;

    if (editingGoal) {
      const updated: SavingsGoal = {
        ...editingGoal,
        name: formName.trim(),
        targetAmount,
        targetDate: formTargetDate || undefined,
        color: formColor,
        notes: formNotes.trim() || undefined,
      };
      storage.updateSavingsGoal(updated);
    } else {
      const newGoal: SavingsGoal = {
        id: storage.generateId(),
        name: formName.trim(),
        targetAmount,
        currentAmount: 0,
        targetDate: formTargetDate || undefined,
        color: formColor,
        icon: goalIcons[goals.length % goalIcons.length],
        notes: formNotes.trim() || undefined,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      storage.addSavingsGoal(newGoal);
    }

    onUpdate();
    setIsFormOpen(false);
  };

  const handleDelete = () => {
    if (deleteId) {
      storage.deleteSavingsGoal(deleteId);
      onUpdate();
    }
  };

  const toggleActive = (goal: SavingsGoal) => {
    storage.updateSavingsGoal({ ...goal, isActive: !goal.isActive });
    onUpdate();
  };

  if (goals.length === 0) {
    return (
      <>
        <EmptyStateContainer>
          <EmptyState
            icon={Target}
            title="Keine Sparziele vorhanden"
            description="Setze dir Sparziele, um auf etwas Besonderes zu sparen und deinen Fortschritt zu verfolgen."
            action={{ label: 'Sparziel erstellen', onClick: () => openForm() }}
            tip="Verknüpfe Einnahmen mit deinem Sparziel, um den Fortschritt automatisch zu tracken."
          />
        </EmptyStateContainer>

        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title="Sparziel erstellen"
        >
          <GoalForm
            name={formName}
            targetAmount={formTargetAmount}
            targetDate={formTargetDate}
            color={formColor}
            notes={formNotes}
            onNameChange={setFormName}
            onTargetAmountChange={setFormTargetAmount}
            onTargetDateChange={setFormTargetDate}
            onColorChange={setFormColor}
            onNotesChange={setFormNotes}
            onSubmit={handleSubmit}
            onCancel={() => setIsFormOpen(false)}
          />
        </Modal>
      </>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Sparziele
          </h3>
          <button
            onClick={() => openForm()}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Neues Ziel
          </button>
        </div>

        {/* Sparziele-Liste */}
        <div className="space-y-4">
          {goalsWithProgress.map(goal => {
            const daysUntil = goal.targetDate ? getDaysUntilDate(goal.targetDate) : null;
            const requiredMonthly = goal.targetDate && goal.currentAmount < goal.targetAmount
              ? getRequiredMonthlySavings(goal.targetAmount, goal.currentAmount, goal.targetDate)
              : 0;

            return (
              <div
                key={goal.id}
                className={`bg-white dark:bg-gray-800 rounded-xl p-5 shadow-sm border transition-opacity ${
                  goal.isActive
                    ? 'border-gray-200 dark:border-gray-700'
                    : 'border-gray-200 dark:border-gray-700 opacity-50'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="p-2 rounded-xl"
                      style={{ backgroundColor: goal.color + '20' }}
                    >
                      {goal.isCompleted ? (
                        <Trophy className="w-6 h-6" style={{ color: goal.color }} />
                      ) : (
                        <Target className="w-6 h-6" style={{ color: goal.color }} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-gray-900 dark:text-white">
                          {goal.name}
                        </h4>
                        {goal.isCompleted && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">
                            Erreicht!
                          </span>
                        )}
                        {!goal.isActive && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                            Inaktiv
                          </span>
                        )}
                      </div>
                      {goal.targetDate && (
                        <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 mt-1">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>
                            {daysUntil !== null && daysUntil > 0
                              ? `Noch ${daysUntil} Tage`
                              : daysUntil === 0
                              ? 'Heute!'
                              : `${Math.abs(daysUntil!)} Tage überfällig`
                            }
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleActive(goal)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                        goal.isActive
                          ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                          : 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/50'
                      }`}
                    >
                      {goal.isActive ? 'Pausieren' : 'Aktivieren'}
                    </button>
                    <button
                      onClick={() => openForm(goal)}
                      className="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      aria-label="Bearbeiten"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteId(goal.id)}
                      className="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      aria-label="Löschen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Fortschrittsbalken */}
                <div className="mb-3">
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${goal.progress}%`,
                        backgroundColor: goal.isCompleted ? '#10B981' : goal.color,
                      }}
                    />
                  </div>
                </div>

                {/* Zahlen */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    {formatCurrency(goal.currentAmount)} von {formatCurrency(goal.targetAmount)}
                  </span>
                  <span className="font-semibold" style={{ color: goal.color }}>
                    {goal.progress.toFixed(1)}%
                  </span>
                </div>

                {/* Zusätzliche Infos */}
                {!goal.isCompleted && (
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex justify-between">
                      <span>Noch benötigt:</span>
                      <span className="font-medium text-gray-700 dark:text-gray-300">
                        {formatCurrency(goal.targetAmount - goal.currentAmount)}
                      </span>
                    </div>
                    {requiredMonthly > 0 && (
                      <div className="flex justify-between mt-1">
                        <span>Benötigt pro Monat:</span>
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                          {formatCurrency(requiredMonthly)}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {goal.notes && (
                  <p className="mt-3 text-sm text-gray-500 dark:text-gray-400 italic">
                    {goal.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingGoal ? 'Sparziel bearbeiten' : 'Sparziel erstellen'}
      >
        <GoalForm
          name={formName}
          targetAmount={formTargetAmount}
          targetDate={formTargetDate}
          color={formColor}
          notes={formNotes}
          onNameChange={setFormName}
          onTargetAmountChange={setFormTargetAmount}
          onTargetDateChange={setFormTargetDate}
          onColorChange={setFormColor}
          onNotesChange={setFormNotes}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
        />
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Sparziel löschen"
        message="Möchtest du dieses Sparziel wirklich löschen? Die verknüpften Transaktionen bleiben erhalten."
        confirmText="Löschen"
        variant="danger"
      />
    </>
  );
}

interface GoalFormProps {
  name: string;
  targetAmount: string;
  targetDate: string;
  color: string;
  notes: string;
  onNameChange: (name: string) => void;
  onTargetAmountChange: (amount: string) => void;
  onTargetDateChange: (date: string) => void;
  onColorChange: (color: string) => void;
  onNotesChange: (notes: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

function GoalForm({
  name,
  targetAmount,
  targetDate,
  color,
  notes,
  onNameChange,
  onTargetAmountChange,
  onTargetDateChange,
  onColorChange,
  onNotesChange,
  onSubmit,
  onCancel,
}: GoalFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Name *
        </label>
        <input
          type="text"
          value={name}
          onChange={e => onNameChange(e.target.value)}
          placeholder="z.B. Urlaub, Notgroschen, Auto..."
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Zielbetrag *
        </label>
        <div className="relative">
          <input
            type="text"
            value={targetAmount}
            onChange={e => onTargetAmountChange(e.target.value)}
            placeholder="0,00"
            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">€</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Zieldatum (optional)
        </label>
        <input
          type="date"
          value={targetDate}
          onChange={e => onTargetDateChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Farbe
        </label>
        <div className="flex gap-2">
          {goalColors.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => onColorChange(c)}
              className={`w-8 h-8 rounded-full transition-transform ${
                color === c ? 'ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-gray-800 scale-110' : ''
              }`}
              style={{ backgroundColor: c }}
              aria-label={`Farbe ${c}`}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Notizen (optional)
        </label>
        <textarea
          value={notes}
          onChange={e => onNotesChange(e.target.value)}
          placeholder="Zusätzliche Informationen zum Sparziel..."
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
        />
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
          disabled={!name.trim() || !targetAmount}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}
