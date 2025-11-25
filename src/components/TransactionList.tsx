import { useState } from 'react';
import { TrendingUp, TrendingDown, ArrowRightLeft, Edit2, Trash2, Receipt } from 'lucide-react';
import type { Transaction } from '../types';
import { getCategoryInfo } from '../types';
import { formatCurrency, formatDate } from '../utils/analytics';
import { storage } from '../storage';
import EmptyState, { EmptyStateContainer } from './EmptyState';
import ConfirmDialog from './ConfirmDialog';

interface TransactionListProps {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
  onAdd?: () => void;
}

export default function TransactionList({ transactions, onEdit, onDelete, onAdd }: TransactionListProps) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const accounts = storage.getAccounts();

  const getAccountName = (accountId: string): string => {
    const account = accounts.find(a => a.id === accountId);
    return account?.name || 'Unbekannt';
  };

  const getAccountColor = (accountId: string): string => {
    const account = accounts.find(a => a.id === accountId);
    return account?.color || '#6B7280';
  };

  if (transactions.length === 0) {
    return (
      <EmptyStateContainer>
        <EmptyState
          icon={Receipt}
          title="Keine Transaktionen"
          description="Du hast noch keine Transaktionen erfasst. Füge deine erste Einnahme oder Ausgabe hinzu."
          action={onAdd ? { label: 'Transaktion hinzufügen', onClick: onAdd } : undefined}
          tip="Nutze Strg+N um schnell eine neue Transaktion zu erstellen."
        />
      </EmptyStateContainer>
    );
  }

  return (
    <>
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {transactions.map(transaction => {
            const categoryInfo = getCategoryInfo(transaction.category);
            const isTransfer = !!transaction.transferToAccountId;

            return (
              <div
                key={transaction.id}
                className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  {/* Icon */}
                  <div
                    className={`p-2 rounded-lg ${
                      isTransfer
                        ? 'bg-blue-100 dark:bg-blue-900/30'
                        : transaction.type === 'income'
                        ? 'bg-green-100 dark:bg-green-900/30'
                        : 'bg-red-100 dark:bg-red-900/30'
                    }`}
                  >
                    {isTransfer ? (
                      <ArrowRightLeft className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    ) : transaction.type === 'income' ? (
                      <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {transaction.description || categoryInfo.name}
                      </p>
                      {!isTransfer && (
                        <span
                          className="px-2 py-0.5 text-xs font-medium rounded-full"
                          style={{ backgroundColor: categoryInfo.color + '20', color: categoryInfo.color }}
                        >
                          {categoryInfo.name}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(transaction.date)}
                      </span>
                      <span className="text-gray-300 dark:text-gray-600">•</span>
                      <span
                        className="text-xs font-medium"
                        style={{ color: getAccountColor(transaction.accountId) }}
                      >
                        {getAccountName(transaction.accountId)}
                      </span>
                      {isTransfer && (
                        <>
                          <span className="text-gray-300 dark:text-gray-600">→</span>
                          <span
                            className="text-xs font-medium"
                            style={{ color: getAccountColor(transaction.transferToAccountId!) }}
                          >
                            {getAccountName(transaction.transferToAccountId!)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Betrag */}
                  <div className="text-right">
                    <p
                      className={`text-sm font-semibold ${
                        isTransfer
                          ? 'text-blue-600 dark:text-blue-400'
                          : transaction.type === 'income'
                          ? 'text-green-600 dark:text-green-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {transaction.type === 'income' && !isTransfer ? '+' : isTransfer ? '' : '-'}
                      {formatCurrency(transaction.amount)}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onEdit(transaction)}
                      className="p-2 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                      aria-label="Bearbeiten"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteId(transaction.id)}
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

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            onDelete(deleteId);
          }
        }}
        title="Transaktion löschen"
        message="Möchtest du diese Transaktion wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        confirmText="Löschen"
        cancelText="Abbrechen"
        variant="danger"
      />
    </>
  );
}
