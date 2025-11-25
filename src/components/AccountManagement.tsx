import { useState } from 'react';
import { Plus, Edit2, Trash2, CreditCard, PiggyBank, Wallet, CircleDollarSign } from 'lucide-react';
import type { Account } from '../types';
import { ACCOUNT_TYPES } from '../types';
import { formatCurrency } from '../utils/analytics';
import { storage } from '../storage';
import Modal from './Modal';
import ConfirmDialog from './ConfirmDialog';
import EmptyState, { EmptyStateContainer } from './EmptyState';

interface AccountManagementProps {
  accounts: Account[];
  onUpdate: () => void;
}

const accountIcons = {
  CreditCard,
  PiggyBank,
  Wallet,
};

const defaultColors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export default function AccountManagement({ accounts, onUpdate }: AccountManagementProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<Account['type']>('checking');
  const [formInitialBalance, setFormInitialBalance] = useState('');
  const [formColor, setFormColor] = useState('#3B82F6');

  const totalBalance = accounts
    .filter(a => a.isActive)
    .reduce((sum, a) => sum + a.currentBalance, 0);

  const openForm = (account?: Account) => {
    if (account) {
      setEditingAccount(account);
      setFormName(account.name);
      setFormType(account.type);
      setFormInitialBalance(account.initialBalance.toString());
      setFormColor(account.color);
    } else {
      setEditingAccount(null);
      setFormName('');
      setFormType('checking');
      setFormInitialBalance('');
      setFormColor(defaultColors[accounts.length % defaultColors.length]);
    }
    setIsFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formName.trim()) return;

    const initialBalance = parseFloat(formInitialBalance.replace(',', '.')) || 0;

    if (editingAccount) {
      const updated: Account = {
        ...editingAccount,
        name: formName.trim(),
        type: formType,
        initialBalance,
        color: formColor,
      };
      storage.updateAccount(updated);
      storage.updateAccountBalance(updated.id);
    } else {
      const newAccount: Account = {
        id: storage.generateId(),
        name: formName.trim(),
        type: formType,
        initialBalance,
        currentBalance: initialBalance,
        color: formColor,
        icon: ACCOUNT_TYPES[formType].icon,
        currency: 'EUR',
        isActive: true,
      };
      storage.addAccount(newAccount);
    }

    onUpdate();
    setIsFormOpen(false);
  };

  const handleDelete = () => {
    if (deleteId) {
      storage.deleteAccount(deleteId);
      onUpdate();
    }
  };

  const toggleActive = (account: Account) => {
    storage.updateAccount({ ...account, isActive: !account.isActive });
    onUpdate();
  };

  if (accounts.length === 0) {
    return (
      <>
        <EmptyStateContainer>
          <EmptyState
            icon={Wallet}
            title="Keine Konten vorhanden"
            description="Erstelle dein erstes Konto, um Transaktionen zu erfassen und deine Finanzen zu verwalten."
            action={{ label: 'Konto erstellen', onClick: () => openForm() }}
            tip="Empfohlen: Beginne mit deinem Girokonto als Hauptkonto."
          />
        </EmptyStateContainer>

        <Modal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          title="Konto erstellen"
        >
          <AccountForm
            name={formName}
            type={formType}
            initialBalance={formInitialBalance}
            color={formColor}
            onNameChange={setFormName}
            onTypeChange={setFormType}
            onInitialBalanceChange={setFormInitialBalance}
            onColorChange={setFormColor}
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
        {/* Gesamtsaldo */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-4 sm:p-6 text-white">
          <p className="text-blue-100 text-xs sm:text-sm mb-1">Gesamtvermögen</p>
          <p className="text-2xl sm:text-3xl font-bold">{formatCurrency(totalBalance)}</p>
          <p className="text-blue-200 text-xs sm:text-sm mt-2">
            {accounts.filter(a => a.isActive).length} aktive Konten
          </p>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
            Konten
          </h3>
          <button
            onClick={() => openForm()}
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden xs:inline">Konto hinzufügen</span>
            <span className="xs:hidden">Hinzufügen</span>
          </button>
        </div>

        {/* Konten-Liste */}
        <div className="space-y-3">
          {accounts.map(account => {
            const IconComponent = accountIcons[account.icon as keyof typeof accountIcons] || CircleDollarSign;

            return (
              <div
                key={account.id}
                className={`bg-white dark:bg-gray-800 rounded-xl p-3 sm:p-4 shadow-sm border transition-opacity ${
                  account.isActive
                    ? 'border-gray-200 dark:border-gray-700'
                    : 'border-gray-200 dark:border-gray-700 opacity-50'
                }`}
              >
                {/* Mobile Layout */}
                <div className="sm:hidden">
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div
                      className="p-2 rounded-lg flex-shrink-0"
                      style={{ backgroundColor: account.color + '20' }}
                    >
                      <IconComponent
                        className="w-5 h-5"
                        style={{ color: account.color }}
                      />
                    </div>

                    {/* Details + Saldo */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
                          {account.name}
                        </p>
                        {!account.isActive && (
                          <span className="px-1.5 py-0.5 text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full flex-shrink-0">
                            Inaktiv
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {ACCOUNT_TYPES[account.type].name}
                      </p>
                    </div>

                    {/* Saldo rechts */}
                    <div className="text-right flex-shrink-0">
                      <p className={`text-sm font-semibold ${
                        account.currentBalance >= 0
                          ? 'text-gray-900 dark:text-white'
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        {formatCurrency(account.currentBalance)}
                      </p>
                    </div>
                  </div>

                  {/* Actions - Mobile */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Start: {formatCurrency(account.initialBalance)}
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => toggleActive(account)}
                        className={`px-2 py-1 text-xs font-medium rounded-lg transition-colors ${
                          account.isActive
                            ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                            : 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                        }`}
                      >
                        {account.isActive ? 'Pause' : 'Aktiv'}
                      </button>
                      <button
                        onClick={() => openForm(account)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg"
                        aria-label="Bearbeiten"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteId(account.id)}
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
                    className="p-3 rounded-xl"
                    style={{ backgroundColor: account.color + '20' }}
                  >
                    <IconComponent
                      className="w-6 h-6"
                      style={{ color: account.color }}
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900 dark:text-white truncate">
                        {account.name}
                      </p>
                      {!account.isActive && (
                        <span className="px-2 py-0.5 text-xs font-medium bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full">
                          Inaktiv
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {ACCOUNT_TYPES[account.type].name}
                    </p>
                  </div>

                  {/* Saldo */}
                  <div className="text-right">
                    <p className={`text-lg font-semibold ${
                      account.currentBalance >= 0
                        ? 'text-gray-900 dark:text-white'
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {formatCurrency(account.currentBalance)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Start: {formatCurrency(account.initialBalance)}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => toggleActive(account)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                        account.isActive
                          ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                          : 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/50'
                      }`}
                    >
                      {account.isActive ? 'Deaktivieren' : 'Aktivieren'}
                    </button>
                    <button
                      onClick={() => openForm(account)}
                      className="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      aria-label="Bearbeiten"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteId(account.id)}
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
        title={editingAccount ? 'Konto bearbeiten' : 'Konto erstellen'}
      >
        <AccountForm
          name={formName}
          type={formType}
          initialBalance={formInitialBalance}
          color={formColor}
          onNameChange={setFormName}
          onTypeChange={setFormType}
          onInitialBalanceChange={setFormInitialBalance}
          onColorChange={setFormColor}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
          isEditing={!!editingAccount}
        />
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Konto löschen"
        message="Möchtest du dieses Konto wirklich löschen? Alle Transaktionen dieses Kontos werden ebenfalls gelöscht."
        confirmText="Löschen"
        variant="danger"
      />
    </>
  );
}

interface AccountFormProps {
  name: string;
  type: Account['type'];
  initialBalance: string;
  color: string;
  onNameChange: (name: string) => void;
  onTypeChange: (type: Account['type']) => void;
  onInitialBalanceChange: (balance: string) => void;
  onColorChange: (color: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  isEditing?: boolean;
}

function AccountForm({
  name,
  type,
  initialBalance,
  color,
  onNameChange,
  onTypeChange,
  onInitialBalanceChange,
  onColorChange,
  onSubmit,
  onCancel,
}: AccountFormProps) {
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
          placeholder="z.B. Girokonto, Sparkonto..."
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Typ
        </label>
        <select
          value={type}
          onChange={e => onTypeChange(e.target.value as Account['type'])}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {Object.entries(ACCOUNT_TYPES).map(([key, value]) => (
            <option key={key} value={key}>
              {value.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Anfangssaldo
        </label>
        <div className="relative">
          <input
            type="text"
            value={initialBalance}
            onChange={e => onInitialBalanceChange(e.target.value)}
            placeholder="0,00"
            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">€</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Farbe
        </label>
        <div className="flex gap-2">
          {defaultColors.map(c => (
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
          disabled={!name.trim()}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          Speichern
        </button>
      </div>
    </form>
  );
}
