import type { KeyboardEvent, RefObject } from 'react';
import { Moon, Pill, Search, Sun, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SearchHeaderProps {
  showSearchBar: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onClear: () => void;
  onSearchKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  isDark: boolean;
  onToggleDark: () => void;
}

export function SearchHeader({
  showSearchBar,
  query,
  onQueryChange,
  onClear,
  onSearchKeyDown,
  inputRef,
  isDark,
  onToggleDark,
}: SearchHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-[#0F172A]/95">
      <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6">
        <div
          className={`flex items-center justify-between gap-3 ${
            showSearchBar ? 'mb-2' : ''
          }`}
        >
          <div className="flex items-center gap-2 shrink-0">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#047857] text-white"
            >
              <Pill className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            </span>
            <span className="text-[17px] font-extrabold tracking-tight text-slate-950 whitespace-nowrap dark:text-white">
              OfficineMap
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
              title={isDark ? 'Mode clair' : 'Mode nuit'}
              className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <Sun className="h-[18px] w-[18px] text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-[18px] w-[18px] text-slate-700" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {showSearchBar && (
          <div className="relative flex items-center">
            <label htmlFor="medication-search" className="sr-only">
              Rechercher un médicament, une DCI, une classe thérapeutique ou une forme
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="medication-search"
              type="search"
              inputMode="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onKeyDown={onSearchKeyDown}
              placeholder="Nom, DCI ou forme (ex : Augmentin, paracétamol)…"
              className="h-11 w-full rounded-xl border border-slate-300 bg-[#F6F7F9] pl-10 pr-12 text-base font-medium text-slate-950 placeholder:text-slate-500 transition-colors focus:border-[#047857] focus:bg-white focus:outline-none md:pr-20 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-emerald-400 dark:focus:bg-slate-950 [&::-webkit-search-cancel-button]:hidden"
            />
            {query.length > 0 ? (
              <button
                type="button"
                onClick={onClear}
                aria-label="Effacer la recherche"
                className="absolute right-1 inline-flex h-9 min-w-[40px] items-center justify-center rounded-lg bg-slate-200 text-slate-800 transition-colors hover:bg-slate-300 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <kbd
                aria-hidden="true"
                data-testid="search-shortcut-hint"
                className="pointer-events-none absolute right-2.5 hidden items-center rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-semibold text-slate-400 shadow-2xs md:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
              >
                Ctrl K
              </kbd>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
