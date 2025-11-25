import { LayoutDashboard, Receipt, Wallet, BarChart3, Briefcase, Settings } from 'lucide-react';
import type { TabId } from '../types';

interface TabNavigationProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
}

const tabs: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard; shortcut: string }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, shortcut: 'Strg+1' },
  { id: 'transactions', label: 'Transaktionen', icon: Receipt, shortcut: 'Strg+2' },
  { id: 'budget', label: 'Budget', icon: Wallet, shortcut: 'Strg+3' },
  { id: 'analytics', label: 'Analysen', icon: BarChart3, shortcut: 'Strg+4' },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase, shortcut: 'Strg+5' },
  { id: 'settings', label: 'Einstellungen', icon: Settings, shortcut: 'Strg+6' },
];

export default function TabNavigation({ activeTab, onTabChange }: TabNavigationProps) {
  return (
    <nav
      id="main-navigation"
      className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40"
      role="tablist"
      aria-label="Hauptnavigation"
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex overflow-x-auto scrollbar-hide -mb-px">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                aria-controls={`tabpanel-${tab.id}`}
                id={`tab-${tab.id}`}
                onClick={() => onTabChange(tab.id)}
                title={tab.shortcut}
                className={`
                  flex items-center gap-2 px-4 py-3 border-b-2 text-sm font-medium whitespace-nowrap
                  transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset
                  ${isActive
                    ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

interface TabPanelProps {
  id: TabId;
  activeTab: TabId;
  children: React.ReactNode;
}

export function TabPanel({ id, activeTab, children }: TabPanelProps) {
  if (activeTab !== id) return null;

  return (
    <div
      id={`tabpanel-${id}`}
      role="tabpanel"
      aria-labelledby={`tab-${id}`}
      tabIndex={0}
      className="animate-fadeIn focus:outline-none"
    >
      {children}
    </div>
  );
}
