import { useState, useEffect } from 'react';
import type { Transaction, TransactionType, Category, Account, SavingsGoal, Stock, SavingsTargetType } from '../types';
import { getCategoriesByType } from '../types';
import { storage } from '../storage';
import { getToday } from '../utils/analytics';

interface TransactionFormProps {
  transaction?: Transaction;
  onSubmit: (transaction: Omit<Transaction, 'id'> & { id?: string }) => void;
  onCancel: () => void;
}

export default function TransactionForm({ transaction, onSubmit, onCancel }: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>(transaction?.type || 'expense');
  const [amount, setAmount] = useState(transaction?.amount?.toString() || '');
  const [category, setCategory] = useState<Category>(transaction?.category || 'food');
  const [description, setDescription] = useState(transaction?.description || '');
  const [date, setDate] = useState(transaction?.date || getToday());
  const [accountId, setAccountId] = useState(transaction?.accountId || '');
  const [savingsGoalId, setSavingsGoalId] = useState(transaction?.savingsGoalId || '');
  const [isTransfer, setIsTransfer] = useState(!!transaction?.transferToAccountId);
  const [transferToAccountId, setTransferToAccountId] = useState(transaction?.transferToAccountId || '');
  const [savingsTargetType, setSavingsTargetType] = useState<SavingsTargetType>(transaction?.savingsTargetType || 'account');
  const [savingsTargetId, setSavingsTargetId] = useState(transaction?.savingsTargetId || '');

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);

  useEffect(() => {
    const loadedAccounts = storage.getAccounts();
    setAccounts(loadedAccounts);
    if (!accountId && loadedAccounts.length > 0) {
      setAccountId(loadedAccounts[0].id);
    }

    const loadedGoals = storage.getSavingsGoals().filter(g => g.isActive);
    setSavingsGoals(loadedGoals);

    const loadedStocks = storage.getStocks();
    setStocks(loadedStocks);
  }, []);

  useEffect(() => {
    // Kategorie zurücksetzen wenn Typ geändert wird
    const categories = getCategoriesByType(type);
    if (!categories.find(c => c.id === category)) {
      setCategory(categories[0]?.id || 'other-expense');
    }
  }, [type, category]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      return;
    }

    const transactionData: Omit<Transaction, 'id'> & { id?: string } = {
      type,
      amount: parsedAmount,
      category,
      description: description.trim(),
      date,
      accountId,
      savingsGoalId: savingsGoalId || undefined,
      transferToAccountId: isTransfer ? transferToAccountId : undefined,
      savingsTargetType: category === 'savings' ? savingsTargetType : undefined,
      savingsTargetId: category === 'savings' && savingsTargetId ? savingsTargetId : undefined,
    };

    if (transaction) {
      transactionData.id = transaction.id;
    }

    onSubmit(transactionData);
  };

  const availableCategories = getCategoriesByType(type);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Typ-Toggle */}
      <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={() => {
            setType('expense');
            setIsTransfer(false);
          }}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            type === 'expense' && !isTransfer
              ? 'bg-red-600 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          Ausgabe
        </button>
        <button
          type="button"
          onClick={() => {
            setType('income');
            setIsTransfer(false);
          }}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            type === 'income' && !isTransfer
              ? 'bg-green-600 text-white'
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
          }`}
        >
          Einnahme
        </button>
        {accounts.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setIsTransfer(true);
              setType('expense');
            }}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              isTransfer
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            Übertrag
          </button>
        )}
      </div>

      {/* Betrag */}
      <div>
        <label htmlFor="amount" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Betrag *
        </label>
        <div className="relative">
          <input
            type="text"
            id="amount"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0,00"
            required
            className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
            €
          </span>
        </div>
      </div>

      {/* Kategorie */}
      {!isTransfer && (
        <div>
          <label htmlFor="category" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Kategorie
          </label>
          <select
            id="category"
            value={category}
            onChange={e => {
              setCategory(e.target.value as Category);
              // Reset savings target when changing category
              if (e.target.value !== 'savings') {
                setSavingsTargetId('');
              }
            }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {availableCategories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Sparziel-Auswahl bei Kategorie "Sparen" */}
      {category === 'savings' && !isTransfer && (
        <div className="space-y-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <p className="text-sm font-medium text-green-800 dark:text-green-300">
            Wohin wird gespart?
          </p>

          {/* Typ-Auswahl */}
          <div className="flex rounded-lg overflow-hidden border border-green-300 dark:border-green-700">
            <button
              type="button"
              onClick={() => {
                setSavingsTargetType('account');
                setSavingsTargetId('');
              }}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                savingsTargetType === 'account'
                  ? 'bg-green-600 text-white'
                  : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Sparkonto
            </button>
            <button
              type="button"
              onClick={() => {
                setSavingsTargetType('stock');
                setSavingsTargetId('');
              }}
              className={`flex-1 py-2 text-sm font-medium transition-colors ${
                savingsTargetType === 'stock'
                  ? 'bg-green-600 text-white'
                  : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300'
              }`}
            >
              Aktie/ETF
            </button>
          </div>

          {/* Ziel-Auswahl */}
          {savingsTargetType === 'account' ? (
            <select
              value={savingsTargetId}
              onChange={e => setSavingsTargetId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="">Konto auswählen...</option>
              {accounts.filter(a => a.isActive && (a.type === 'savings' || a.id !== accountId)).map(account => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.type === 'savings' ? 'Sparkonto' : account.type})
                </option>
              ))}
            </select>
          ) : (
            <select
              value={savingsTargetId}
              onChange={e => setSavingsTargetId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="">Aktie/ETF auswählen...</option>
              {stocks.map(stock => (
                <option key={stock.id} value={stock.id}>
                  {stock.name} ({stock.isin})
                </option>
              ))}
            </select>
          )}

          {stocks.length === 0 && savingsTargetType === 'stock' && (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Noch keine Aktien im Portfolio. Füge zuerst eine Aktie hinzu.
            </p>
          )}
        </div>
      )}

      {/* Beschreibung */}
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Beschreibung
        </label>
        <input
          type="text"
          id="description"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder={isTransfer ? 'Übertrag zwischen Konten' : 'z.B. Supermarkt, Restaurant...'}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Datum */}
      <div>
        <label htmlFor="date" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Datum
        </label>
        <input
          type="date"
          id="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Konto */}
      <div>
        <label htmlFor="account" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {isTransfer ? 'Von Konto' : 'Konto'}
        </label>
        <select
          id="account"
          value={accountId}
          onChange={e => setAccountId(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {accounts.filter(a => a.isActive).map(account => (
            <option key={account.id} value={account.id}>
              {account.name}
            </option>
          ))}
        </select>
      </div>

      {/* Zielkonto bei Übertrag */}
      {isTransfer && (
        <div>
          <label htmlFor="transferTo" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Zu Konto
          </label>
          <select
            id="transferTo"
            value={transferToAccountId}
            onChange={e => setTransferToAccountId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Konto auswählen...</option>
            {accounts.filter(a => a.isActive && a.id !== accountId).map(account => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Sparziel-Verknüpfung (nur für Einnahmen) */}
      {type === 'income' && !isTransfer && savingsGoals.length > 0 && (
        <div>
          <label htmlFor="savingsGoal" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Sparziel zuordnen (optional)
          </label>
          <select
            id="savingsGoal"
            value={savingsGoalId}
            onChange={e => setSavingsGoalId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Kein Sparziel</option>
            {savingsGoals.map(goal => (
              <option key={goal.id} value={goal.id}>
                {goal.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Buttons */}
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
          disabled={!amount || (isTransfer && !transferToAccountId)}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          {transaction ? 'Speichern' : 'Hinzufügen'}
        </button>
      </div>
    </form>
  );
}
