import { ClipboardList, Search } from 'lucide-react';

export type AppTab = 'search' | 'counseling';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-[#0F172A]/95"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-2 items-center px-2">
        <button
          type="button"
          onClick={() => onSelectTab('search')}
          aria-current={activeTab === 'search' ? 'page' : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
            activeTab === 'search'
              ? 'text-[#047857] dark:text-emerald-400'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <Search
            className="h-5 w-5"
            strokeWidth={activeTab === 'search' ? 2.5 : 2}
            aria-hidden="true"
          />
          <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
            Recherche
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('counseling')}
          aria-current={activeTab === 'counseling' ? 'page' : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
            activeTab === 'counseling'
              ? 'text-[#047857] dark:text-emerald-400'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <ClipboardList
            className="h-5 w-5"
            strokeWidth={activeTab === 'counseling' ? 2.5 : 2}
            aria-hidden="true"
          />
          <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
            Conseil Comptoir
          </span>
        </button>
      </div>
    </nav>
  );
}
