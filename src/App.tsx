import { useState, useEffect, useCallback } from 'react';
import type { TabId, DashboardView, Transaction, Account, Budget, PlannedBudget, RecurringTransaction, SavingsGoal } from './types';
import { storage } from './storage';

// Contexts
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider, useToast } from './components/ToastContainer';

// Components
import TabNavigation, { TabPanel } from './components/TabNavigation';
import ThemeToggle from './components/ThemeToggle';
import FloatingActionButton from './components/FloatingActionButton';
import QuickAddTransaction from './components/QuickAddTransaction';
import Onboarding from './components/Onboarding';
import Modal from './components/Modal';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import FilterBar from './components/FilterBar';
import Summary from './components/Summary';

// Dashboard
import DashboardViewSelector from './components/DashboardViewSelector';
import DayDashboard from './components/DayDashboard';
import WeekDashboard from './components/WeekDashboard';
import MonthDashboard from './components/MonthDashboard';
import YearDashboard from './components/YearDashboard';

// Budget
import BudgetOverview from './components/BudgetOverview';
import BudgetPlanning from './components/BudgetPlanning';
import SavingsGoals from './components/SavingsGoals';

// Analytics
import ExpensePieChart from './components/ExpensePieChart';
import TrendLineChart from './components/TrendLineChart';
import Statistics from './components/Statistics';
import ForecastView from './components/ForecastView';

// Settings
import AccountManagement from './components/AccountManagement';
import RecurringTransactions from './components/RecurringTransactions';
import ExportImport from './components/ExportImport';

// Portfolio
import Portfolio from './components/Portfolio';

// Utils
import { filterTransactions } from './utils/filters';
import type { FilterOptions } from './utils/filters';
import { getMonthStats } from './utils/analytics';

function AppContent() {
  const { showToast } = useToast();

  // State
  const [showOnboarding, setShowOnboarding] = useState(() => !storage.hasSeenOnboarding());
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [dashboardView, setDashboardView] = useState<DashboardView>('month');

  // Data
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [plannedBudgets, setPlannedBudgets] = useState<PlannedBudget[]>([]);
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);

  // UI State
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState<FilterOptions>({ sortBy: 'date', sortOrder: 'desc' });

  // Load data
  const loadData = useCallback(() => {
    setTransactions(storage.getTransactions());
    setAccounts(storage.getAccounts());
    setBudgets(storage.getBudgets());
    setPlannedBudgets(storage.getPlannedBudgets());
    setRecurring(storage.getRecurringTransactions());
    setSavingsGoals(storage.getSavingsGoals());
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Strg+N: Quick Add öffnen
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        setShowQuickAdd(true);
      }

      // Strg+1-6: Tab-Navigation
      if (e.ctrlKey && e.key >= '1' && e.key <= '6') {
        e.preventDefault();
        const tabs: TabId[] = ['dashboard', 'transactions', 'budget', 'analytics', 'portfolio', 'settings'];
        const index = parseInt(e.key) - 1;
        if (tabs[index]) {
          setActiveTab(tabs[index]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Transaction handlers
  const handleAddTransaction = (data: Omit<Transaction, 'id'>) => {
    const transaction: Transaction = {
      ...data,
      id: storage.generateId(),
    };
    storage.addTransaction(transaction);

    if (data.savingsGoalId) {
      storage.updateSavingsGoalAmount(data.savingsGoalId);
    }

    loadData();
    showToast('success', 'Transaktion hinzugefügt');
    setShowTransactionForm(false);
    setShowQuickAdd(false);
  };

  const handleUpdateTransaction = (data: Omit<Transaction, 'id'> & { id?: string }) => {
    if (!data.id) return;

    const transaction: Transaction = {
      ...data,
      id: data.id,
    };
    storage.updateTransaction(transaction);

    if (data.savingsGoalId) {
      storage.updateSavingsGoalAmount(data.savingsGoalId);
    }

    loadData();
    showToast('success', 'Transaktion aktualisiert');
    setShowTransactionForm(false);
    setEditingTransaction(null);
  };

  const handleDeleteTransaction = (id: string) => {
    const transaction = transactions.find(t => t.id === id);
    storage.deleteTransaction(id);

    if (transaction?.savingsGoalId) {
      storage.updateSavingsGoalAmount(transaction.savingsGoalId);
    }

    loadData();
    showToast('success', 'Transaktion gelöscht');
  };

  const handleEditTransaction = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    setShowTransactionForm(true);
  };

  const openNewTransactionForm = () => {
    setEditingTransaction(null);
    setShowTransactionForm(true);
  };

  // Filtered transactions
  const filteredTransactions = filterTransactions(transactions, filters);

  // Current month stats
  const monthStats = getMonthStats(transactions, new Date());

  // Onboarding complete
  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
    loadData();
  };

  if (showOnboarding) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Skip Links */}
      <a href="#main-content" className="skip-link">
        Zum Hauptinhalt springen
      </a>
      <a href="#main-navigation" className="skip-link">
        Zur Navigation springen
      </a>

      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">
            Haushaltsbudget
          </h1>
          <ThemeToggle />
        </div>
      </header>

      {/* Tab Navigation */}
      <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content */}
      <main id="main-content" className="max-w-7xl mx-auto px-4 py-6">
        {/* Dashboard Tab */}
        <TabPanel id="dashboard" activeTab={activeTab}>
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Dashboard
              </h2>
              <DashboardViewSelector
                view={dashboardView}
                onViewChange={setDashboardView}
              />
            </div>

            {dashboardView === 'day' && (
              <DayDashboard
                transactions={transactions}
                onEditTransaction={handleEditTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                onAddTransaction={openNewTransactionForm}
              />
            )}

            {dashboardView === 'week' && (
              <WeekDashboard transactions={transactions} />
            )}

            {dashboardView === 'month' && (
              <MonthDashboard transactions={transactions} />
            )}

            {dashboardView === 'year' && (
              <YearDashboard transactions={transactions} />
            )}
          </div>
        </TabPanel>

        {/* Transactions Tab */}
        <TabPanel id="transactions" activeTab={activeTab}>
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Transaktionen
              </h2>
              <button
                onClick={openNewTransactionForm}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                Neue Transaktion
              </button>
            </div>

            <Summary
              income={monthStats.income}
              expenses={monthStats.expenses}
              balance={monthStats.balance}
            />

            <FilterBar filters={filters} onFilterChange={setFilters} />

            <TransactionList
              transactions={filteredTransactions}
              onEdit={handleEditTransaction}
              onDelete={handleDeleteTransaction}
              onAdd={openNewTransactionForm}
            />
          </div>
        </TabPanel>

        {/* Budget Tab */}
        <TabPanel id="budget" activeTab={activeTab}>
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Budget & Sparziele
            </h2>

            <div className="grid lg:grid-cols-2 gap-8">
              <BudgetOverview
                budgets={budgets}
                transactions={transactions}
                onUpdate={loadData}
              />

              <SavingsGoals
                goals={savingsGoals}
                transactions={transactions}
                onUpdate={loadData}
              />
            </div>

            <BudgetPlanning
              plannedBudgets={plannedBudgets}
              transactions={transactions}
              onUpdate={loadData}
            />
          </div>
        </TabPanel>

        {/* Analytics Tab */}
        <TabPanel id="analytics" activeTab={activeTab}>
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Analysen & Prognosen
            </h2>

            <Statistics transactions={transactions} />

            <div className="grid lg:grid-cols-2 gap-6">
              <ExpensePieChart transactions={transactions} />
              <TrendLineChart transactions={transactions} />
            </div>

            <ForecastView transactions={transactions} />
          </div>
        </TabPanel>

        {/* Portfolio Tab */}
        <TabPanel id="portfolio" activeTab={activeTab}>
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Portfolio
            </h2>

            <Portfolio
              onShowToast={(message, type) => showToast(type, message)}
            />
          </div>
        </TabPanel>

        {/* Settings Tab */}
        <TabPanel id="settings" activeTab={activeTab}>
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Einstellungen
            </h2>

            <AccountManagement
              accounts={accounts}
              onUpdate={loadData}
            />

            <RecurringTransactions
              recurring={recurring}
              accounts={accounts}
              onUpdate={loadData}
            />

            <ExportImport onUpdate={loadData} />
          </div>
        </TabPanel>
      </main>

      {/* Floating Action Button */}
      <FloatingActionButton onClick={() => setShowQuickAdd(true)} />

      {/* Quick Add Modal */}
      <QuickAddTransaction
        isOpen={showQuickAdd}
        onClose={() => setShowQuickAdd(false)}
        onSubmit={handleAddTransaction}
      />

      {/* Transaction Form Modal */}
      <Modal
        isOpen={showTransactionForm}
        onClose={() => {
          setShowTransactionForm(false);
          setEditingTransaction(null);
        }}
        title={editingTransaction ? 'Transaktion bearbeiten' : 'Neue Transaktion'}
      >
        <TransactionForm
          transaction={editingTransaction || undefined}
          onSubmit={editingTransaction ? handleUpdateTransaction : handleAddTransaction}
          onCancel={() => {
            setShowTransactionForm(false);
            setEditingTransaction(null);
          }}
        />
      </Modal>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </ThemeProvider>
  );
}
