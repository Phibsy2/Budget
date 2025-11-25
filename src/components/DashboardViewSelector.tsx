import { Calendar, CalendarDays, CalendarRange, CalendarClock } from 'lucide-react';
import type { DashboardView } from '../types';

interface DashboardViewSelectorProps {
  view: DashboardView;
  onViewChange: (view: DashboardView) => void;
}

const views: Array<{ id: DashboardView; label: string; icon: typeof Calendar }> = [
  { id: 'day', label: 'Tag', icon: Calendar },
  { id: 'week', label: 'Woche', icon: CalendarDays },
  { id: 'month', label: 'Monat', icon: CalendarRange },
  { id: 'year', label: 'Jahr', icon: CalendarClock },
];

export default function DashboardViewSelector({ view, onViewChange }: DashboardViewSelectorProps) {
  return (
    <div className="flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-700 p-1">
      {views.map(v => {
        const Icon = v.icon;
        const isActive = view === v.id;

        return (
          <button
            key={v.id}
            onClick={() => onViewChange(v.id)}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md transition-all ${
              isActive
                ? 'bg-white dark:bg-gray-600 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="hidden sm:inline">{v.label}</span>
          </button>
        );
      })}
    </div>
  );
}
