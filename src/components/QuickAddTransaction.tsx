import { useState, useEffect } from 'react';
import { Home, ShoppingCart, Car, Zap, Heart, Film, ShoppingBag, GraduationCap, Briefcase, Laptop, TrendingUp as TrendingUpIcon, Plus, PiggyBank } from 'lucide-react';
import type { Category, TransactionType, Account } from '../types';
import { getCategoriesByType } from '../types';
import { storage } from '../storage';
import { getToday } from '../utils/analytics';
import Modal from './Modal';

interface QuickAddTransactionProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    type: TransactionType;
    amount: number;
    category: Category;
    description: string;
    date: string;
    accountId: string;
  }) => void;
}

const categoryIcons: Partial<Record<Category, typeof Home>> = {
  housing: Home,
  food: ShoppingCart,
  transportation: Car,
  utilities: Zap,
  healthcare: Heart,
  entertainment: Film,
  shopping: ShoppingBag,
  education: GraduationCap,
  savings: PiggyBank,
  salary: Briefcase,
  freelance: Laptop,
  investment: TrendingUpIcon,
};

export default function QuickAddTransaction({ isOpen, onClose, onSubmit }: QuickAddTransactionProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>('food');
  const [description, setDescription] = useState('');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountId, setAccountId] = useState('');

  useEffect(() => {
    if (isOpen) {
      const loadedAccounts = storage.getAccounts();
      setAccounts(loadedAccounts);
      if (loadedAccounts.length > 0 && !accountId) {
        setAccountId(loadedAccounts[0].id);
      }
      // Reset form
      setAmount('');
      setDescription('');
      setType('expense');
      setCategory('food');
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    onSubmit({
      type,
      amount: parsedAmount,
      category,
      description,
      date: getToday(),
      accountId,
    });

    onClose();
  };

  const quickCategories = getCategoriesByType(type).slice(0, 8);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Schnelle Eingabe" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Typ-Toggle */}
        <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={() => {
              setType('expense');
              setCategory('food');
            }}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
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
              setType('income');
              setCategory('salary');
            }}
            className={`flex-1 py-3 text-sm font-medium transition-colors ${
              type === 'income'
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
            }`}
          >
            Einnahme
          </button>
        </div>

        {/* Betrag (groß) */}
        <div className="relative">
          <input
            type="text"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0,00"
            autoFocus
            className="w-full text-center text-4xl font-bold py-4 border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-2xl text-gray-400">
            €
          </span>
        </div>

        {/* Quick Category Buttons */}
        <div>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Kategorie
          </p>
          <div className="grid grid-cols-4 gap-2">
            {quickCategories.map(cat => {
              const Icon = categoryIcons[cat.id] || Plus;
              const isSelected = category === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-lg transition-all ${
                    isSelected
                      ? 'bg-blue-100 dark:bg-blue-900/30 border-2 border-blue-500'
                      : 'bg-gray-50 dark:bg-gray-700 border-2 border-transparent hover:bg-gray-100 dark:hover:bg-gray-600'
                  }`}
                >
                  <Icon
                    className="w-5 h-5"
                    style={{ color: isSelected ? cat.color : undefined }}
                  />
                  <span className="text-xs text-gray-700 dark:text-gray-300 truncate w-full text-center">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Beschreibung */}
        <input
          type="text"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Beschreibung (optional)"
          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />

        {/* Konto */}
        {accounts.length > 1 && (
          <select
            value={accountId}
            onChange={e => setAccountId(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {accounts.filter(a => a.isActive).map(account => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </select>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={!amount}
          className={`w-full py-4 text-lg font-semibold text-white rounded-xl transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed ${
            type === 'expense'
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-green-600 hover:bg-green-700'
          }`}
        >
          {type === 'expense' ? 'Ausgabe speichern' : 'Einnahme speichern'}
        </button>
      </form>
    </Modal>
  );
}
