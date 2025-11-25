import { useState } from 'react';
import { Plus, Edit2, Trash2, Play, Pause, RefreshCw } from 'lucide-react';
import type { RecurringTransaction, Account, Category, TransactionType, RecurringFrequency } from '../types';
import { getCategoryInfo, getCategoriesByType, FREQUENCY_LABELS } from '../types';
import { formatCurrency, formatDate } from '../utils/analytics';
import { storage } from '../storage';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import EmptyState, { EmptyStateContainer } from './EmptyState';
import { useToast } from './ToastContainer';

interface RecurringTransactionsProps {
  recurring: RecurringTransaction[];
  accounts: Account[];
  onUpdate: () => void;
}

export default function RecurringTransactions({ recurring, accounts, onUpdate }: RecurringTransactionsProps) {
  const { showToast } = useToast();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecurring, setEditingRecurring] = useState<RecurringTransaction | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [formType, setFormType] = useState<TransactionType>('expense');
  const [formAmount, setFormAmount] = useState('');
  const [formCategory, setFormCategory] = useState<Category>('food');
  const [formDescription, setFormDescription] = useState('');
  const [formFrequency, setFormFrequency] = useState<RecurringFrequency>('monthly');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formAccountId, setFormAccountId] = useState('');

  const openForm = (item?: RecurringTransaction) => {
    if (item) {
      setEditingRecurring(item);
      setFormType(item.type);
      setFormAmount(item.amount.toString());
      setFormCategory(item.category);
      setFormDescription(item.description);
      setFormFrequency(item.frequency);
      setFormStartDate(item.startDate);
      setFormEndDate(item.endDate || '');
      setFormAccountId(item.accountId);
    } else {
      setEditingRecurring(null);
      setFormType('expense');
      setFormAmount('');
      setFormCategory('food');
      setFormDescription('');
      setFormFrequency('monthly');
      setFormStartDate(new Date().toISOString().split('T')[0]);
      setFormEndDate('');
      setFormAccountId(accounts[0]?.id || '');
    }
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const amount = parseFloat(formAmount.replace(',', '.'));
    if (isNaN(amount) || amount <= 0) return;

    if (editingRecurring) {
      const updated: RecurringTransaction = {
        ...editingRecurring,
        type: formType,
        amount,
        category: formCategory,
        description: formDescription,
        frequency: formFrequency,
        startDate: formStartDate,
        endDate: formEndDate || undefined,
        accountId: formAccountId,
      };
      storage.updateRecurringTransaction(updated);
      showToast('success', 'Wiederkehrende Zahlung aktualisiert');
    } else {
      const newRecurring: RecurringTransaction = {
        id: storage.generateId(),
        type: formType,
        amount,
        category: formCategory,
        description: formDescription,
        frequency: formFrequency,
        startDate: formStartDate,
        endDate: formEndDate || undefined,
        active: true,
        accountId: formAccountId,
      };
      storage.addRecurringTransaction(newRecurring);
      showToast('success', 'Wiederkehrende Zahlung erstellt');
    }

    onUpdate();
    setIsFormOpen(false);
  };

  const handleDelete = () => {
    if (deleteId) {
      storage.deleteRecurringTransaction(deleteId);
      showToast('success', 'Wiederkehrende Zahlung gelöscht');
      onUpdate();
    }
  };

  const toggleActive = (item: RecurringTransaction) => {
    storage.updateRecurringTransaction({ ...item, active: !item.active });
    showToast('success', item.active ? 'Zahlung pausiert' : 'Zahlung aktiviert');
    onUpdate();
  };

  const processRecurring = () => {
    const today = new Date().toISOString().split('T')[0];
    let processed = 0;

    recurring.filter(r => r.active).forEach(r => {
      // Prüfen ob Transaktionen erstellt werden müssen
      const lastProcessed = r.lastProcessed || r.startDate;
      const dates = getNextDates(r.frequency, lastProcessed, today);

      dates.forEach(date => {
        if (r.endDate && date > r.endDate) return;

        const transaction = {
          id: storage.generateId(),
          type: r.type,
          amount: r.amount,
          category: r.category,
          description: r.description,
          date,
          accountId: r.accountId,
          recurringId: r.id,
        };

        storage.addTransaction(transaction);
        processed++;
      });

      if (dates.length > 0) {
        storage.updateRecurringTransaction({
          ...r,
          lastProcessed: dates[dates.length - 1],
        });
      }
    });

    if (processed > 0) {
      showToast('success', `${processed} Transaktion(en) erstellt`);
      onUpdate();
    } else {
      showToast('info', 'Keine fälligen Zahlungen');
    }
  };

  if (recurring.length === 0) {
    return (
      <>
        <EmptyStateContainer>
          <EmptyState
            icon={RefreshCw}
            title="Keine wiederkehrenden Zahlungen"
            description="Richte wiederkehrende Zahlungen ein, um regelmäßige Ausgaben oder Einnahmen automatisch zu erfassen."
            action={{ label: 'Wiederkehrende Zahlung erstellen', onClick: () => openForm() }}
            tip="Ideal für: Miete, Abonnements, Gehalt, Versicherungen..."
          />
        </EmptyStateContainer>

        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title="Wiederkehrende Zahlung erstellen"
          size="lg"
        >
          <RecurringForm
            type={formType}
            amount={formAmount}
            category={formCategory}
            description={formDescription}
            frequency={formFrequency}
            startDate={formStartDate}
            endDate={formEndDate}
            accountId={formAccountId}
            accounts={accounts}
            onTypeChange={setFormType}
            onAmountChange={setFormAmount}
            onCategoryChange={setFormCategory}
            onDescriptionChange={setFormDescription}
            onFrequencyChange={setFormFrequency}
            onStartDateChange={setFormStartDate}
            onEndDateChange={setFormEndDate}
            onAccountIdChange={setFormAccountId}
            onSubmit={handleSubmit}
            onCancel={() => setIsFormOpen(false)}
          />
        </Modal>
      </>
    );
  }

  return (
    <>
      <div className="space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
            Wiederkehrende Zahlungen
          </h3>
          <div className="flex gap-2">
            <button
              onClick={processRecurring}
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/30 hover:bg-green-100 dark:hover:bg-green-900/50 rounded-lg transition-colors"
            >
              <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">Verarbeiten</span>
              <span className="xs:hidden">Start</span>
            </button>
            <button
              onClick={() => openForm()}
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">Hinzufügen</span>
              <span className="xs:hidden">Neu</span>
            </button>
          </div>
        </div>

        {/* Liste */}
        <div className="space-y-3">
          {recurring.map(item => {
            const categoryInfo = getCategoryInfo(item.category);
            const account = accounts.find(a => a.id === item.accountId);

            return (
              <div
                key={item.id}
                className={`bg-white dark:bg-gray-800 rounded-xl p-3 sm:p-4 shadow-sm border transition-opacity ${
                  item.active
                    ? 'border-gray-200 dark:border-gray-700'
                    : 'border-gray-200 dark:border-gray-700 opacity-50'
                }`}
              >
                {/* Mobile Layout */}
                <div className="sm:hidden">
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div
                      className={`p-2 rounded-lg flex-shrink-0 ${
                        item.type === 'income'
                          ? 'bg-green-100 dark:bg-green-900/30'
                          : 'bg-red-100 dark:bg-red-900/30'
                      }`}
                    >
                      <RefreshCw
                        className={`w-4 h-4 ${
                          item.type === 'income'
                            ? 'text-green-600 dark:text-green-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      />
                    </div>

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
                          {item.description || categoryInfo.name}
                        </p>
                        {!item.active && (
                          <span className="px-1.5 py-0.5 text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                            Pausiert
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        <span
                          className="px-1.5 py-0.5 text-xs font-medium rounded-full"
                          style={{ backgroundColor: categoryInfo.color + '20', color: categoryInfo.color }}
                        >
                          {categoryInfo.name}
                        </span>
                        <span>{FREQUENCY_LABELS[item.frequency]}</span>
                      </div>
                    </div>

                    {/* Betrag */}
                    <div className="text-right flex-shrink-0">
                      <p className={`text-sm font-semibold ${
                        item.type === 'income'
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
                      </p>
                    </div>
                  </div>

                  {/* Mobile Footer */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      <span>{account?.name || 'Unbekannt'}</span>
                      {item.lastProcessed && (
                        <span> • {formatDate(item.lastProcessed)}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => toggleActive(item)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          item.active
                            ? 'text-yellow-600'
                            : 'text-green-600'
                        }`}
                        aria-label={item.active ? 'Pausieren' : 'Aktivieren'}
                      >
                        {item.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => openForm(item)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg"
                        aria-label="Bearbeiten"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteId(item.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg"
                        aria-label="Löschen"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Desktop Layout */}
                <div className="hidden sm:flex items-center gap-4">
                  {/* Icon */}
                  <div
                    className={`p-3 rounded-xl ${
                      item.type === 'income'
                        ? 'bg-green-100 dark:bg-green-900/30'
                        : 'bg-red-100 dark:bg-red-900/30'
                    }`}
                  >
                    <RefreshCw
                      className={`w-5 h-5 ${
                        item.type === 'income'
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-gray-900 dark:text-white truncate">
                        {item.description || categoryInfo.name}
                      </p>
                      <span
                        className="px-2 py-0.5 text-xs font-medium rounded-full"
                        style={{ backgroundColor: categoryInfo.color + '20', color: categoryInfo.color }}
                      >
                        {categoryInfo.name}
                      </span>
                      {!item.active && (
                        <span className="px-2 py-0.5 text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                          Pausiert
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 dark:text-gray-400">
                      <span>{FREQUENCY_LABELS[item.frequency]}</span>
                      <span>•</span>
                      <span>{account?.name || 'Unbekannt'}</span>
                      {item.lastProcessed && (
                        <>
                          <span>•</span>
                          <span>Zuletzt: {formatDate(item.lastProcessed)}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Betrag */}
                  <div className="text-right">
                    <p className={`text-lg font-semibold ${
                      item.type === 'income'
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleActive(item)}
                      className={`p-2 rounded-lg transition-colors ${
                        item.active
                          ? 'text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/30'
                          : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30'
                      }`}
                      aria-label={item.active ? 'Pausieren' : 'Aktivieren'}
                    >
                      {item.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => openForm(item)}
                      className="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      aria-label="Bearbeiten"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteId(item.id)}
                      className="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      aria-label="Löschen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingRecurring ? 'Wiederkehrende Zahlung bearbeiten' : 'Wiederkehrende Zahlung erstellen'}
        size="lg"
      >
        <RecurringForm
          type={formType}
          amount={formAmount}
          category={formCategory}
          description={formDescription}
          frequency={formFrequency}
          startDate={formStartDate}
          endDate={formEndDate}
          accountId={formAccountId}
          accounts={accounts}
          onTypeChange={setFormType}
          onAmountChange={setFormAmount}
          onCategoryChange={setFormCategory}
          onDescriptionChange={setFormDescription}
          onFrequencyChange={setFormFrequency}
          onStartDateChange={setFormStartDate}
          onEndDateChange={setFormEndDate}
          onAccountIdChange={setFormAccountId}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
        />
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Wiederkehrende Zahlung löschen"
        message="Möchtest du diese wiederkehrende Zahlung wirklich löschen? Bereits erstellte Transaktionen bleiben erhalten."
        confirmText="Löschen"
        variant="danger"
      />
    </>
  );
}

function getNextDates(frequency: RecurringFrequency, lastDate: string, untilDate: string): string[] {
  const dates: string[] = [];
  const last = new Date(lastDate);
  const until = new Date(untilDate);

  let current = new Date(last);

  while (current <= until) {
    switch (frequency) {
      case 'daily':
        current.setDate(current.getDate() + 1);
        break;
      case 'weekly':
        current.setDate(current.getDate() + 7);
        break;
      case 'monthly':
        current.setMonth(current.getMonth() + 1);
        break;
      case 'yearly':
        current.setFullYear(current.getFullYear() + 1);
        break;
    }

    if (current <= until) {
      dates.push(current.toISOString().split('T')[0]);
    }
  }

  return dates;
}

interface RecurringFormProps {
  type: TransactionType;
  amount: string;
  category: Category;
  description: string;
  frequency: RecurringFrequency;
  startDate: string;
  endDate: string;
  accountId: string;
  accounts: Account[];
  onTypeChange: (type: TransactionType) => void;
  onAmountChange: (amount: string) => void;
  onCategoryChange: (category: Category) => void;
  onDescriptionChange: (description: string) => void;
  onFrequencyChange: (frequency: RecurringFrequency) => void;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onAccountIdChange: (accountId: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

function RecurringForm({
  type,
  amount,
  category,
  description,
  frequency,
  startDate,
  endDate,
  accountId,
  accounts,
  onTypeChange,
  onAmountChange,
  onCategoryChange,
  onDescriptionChange,
  onFrequencyChange,
  onStartDateChange,
  onEndDateChange,
  onAccountIdChange,
  onSubmit,
  onCancel,
}: RecurringFormProps) {
  const availableCategories = getCategoriesByType(type);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Typ-Toggle */}
      <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={() => {
            onTypeChange('expense');
            onCategoryChange('food');
          }}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            type === 'expense'
              ? 'bg-red-600 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
          }`}
        >
          Ausgabe
        </button>
        <button
          type="button"
          onClick={() => {
            onTypeChange('income');
            onCategoryChange('salary');
          }}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            type === 'income'
              ? 'bg-green-600 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
          }`}
        >
          Einnahme
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Betrag *
          </label>
          <div className="relative">
            <input
              type="text"
              value={amount}
              onChange={e => onAmountChange(e.target.value)}
              placeholder="0,00"
              className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">€</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Frequenz
          </label>
          <select
            value={frequency}
            onChange={e => onFrequencyChange(e.target.value as RecurringFrequency)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {Object.entries(FREQUENCY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Kategorie
        </label>
        <select
          value={category}
          onChange={e => onCategoryChange(e.target.value as Category)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
          Beschreibung
        </label>
        <input
          type="text"
          value={description}
          onChange={e => onDescriptionChange(e.target.value)}
          placeholder="z.B. Netflix, Miete, Gehalt..."
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Startdatum
          </label>
          <input
            type="date"
            value={startDate}
            onChange={e => onStartDateChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Enddatum (optional)
          </label>
          <input
            type="date"
            value={endDate}
            onChange={e => onEndDateChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Konto
        </label>
        <select
          value={accountId}
          onChange={e => onAccountIdChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {accounts.filter(a => a.isActive).map(account => (
            <option key={account.id} value={account.id}>
              {account.name}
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
          disabled={!amount}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}
