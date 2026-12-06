import { ClipboardList, Grid2x2, Search, Settings } from 'lucide-react';

export type AppTab = 'search' | 'counseling' | 'plan' | 'settings';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  ariaLabel: string;
  Icon: typeof Search;
}> = [
  { id: 'search', label: 'Recherche', ariaLabel: 'Recherche', Icon: Search },
  {
    id: 'counseling',
    label: 'Comptoir',
    ariaLabel: 'Conseil Comptoir',
    Icon: ClipboardList,
  },
  { id: 'plan', label: 'Plan', ariaLabel: 'Plan de la pharmacie', Icon: Grid2x2 },
  {
    id: 'settings',
    label: 'Paramètres',
    ariaLabel: 'Paramètres / Plan',
    Icon: Settings,
  },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-[#0F172A]/95"
    >
      <div className="mx-auto grid h-16 max-w-2xl grid-cols-4 items-center px-1.5">
        {NAV_ITEMS.map(({ id, label, ariaLabel, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-label={ariaLabel}
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                isActive
                  ? 'text-[#047857] dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon
                className="h-5 w-5"
                strokeWidth={isActive ? 2.5 : 2}
                aria-hidden="true"
              />
              <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
