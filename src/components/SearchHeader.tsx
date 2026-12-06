import type { RefObject } from 'react';
import { Map, Moon, Pill, Search, Sun, X } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface SearchHeaderProps {
  showSearchBar: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onClear: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
  isDark: boolean;
  onToggleDark: () => void;
  onOpenZones: () => void;
}

export function SearchHeader({
  showSearchBar,
  query,
  onQueryChange,
  onClear,
  inputRef,
  isDark,
  onToggleDark,
  onOpenZones,
}: SearchHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-[#0F172A]/95">
      <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6">
        {/* Compact single-row brand + actions */}
        <div
          className={`flex items-center justify-between gap-3 ${
            showSearchBar ? 'mb-2' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 shrink-0">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#047857] text-white"
            >
              <Pill className="h-4 w-4" strokeWidth={2.25} aria-hidden="true" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-950 whitespace-nowrap dark:text-white">
              OfficineMap
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />

            <button
              type="button"
              onClick={onOpenZones}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold text-slate-800 whitespace-nowrap shrink-0 transition-colors hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Map className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
              <span>Plan</span>
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
              title={isDark ? 'Mode clair (néons officine)' : 'Mode sombre (garde de nuit)'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 transition-colors hover:bg-slate-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <Sun className="h-5 w-5 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5 text-slate-700" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Fast-focus high-contrast search bar with large clear button */}
        {showSearchBar && (
          <div className="relative flex items-center">
            <label htmlFor="medication-search" className="sr-only">
              Rechercher un médicament, une DCI, une classe thérapeutique ou une forme
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 h-5 w-5 text-slate-500 dark:text-slate-400"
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
              placeholder="Nom, DCI, classe ou forme (ex : Augmentin, paracétamol, sirop)…"
              className="h-11 w-full rounded-2xl border-2 border-slate-300 bg-white pl-11 pr-14 text-base font-medium text-slate-950 placeholder:text-slate-500 transition-colors focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-400 dark:focus:border-emerald-400 [&::-webkit-search-cancel-button]:hidden"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Effacer la recherche"
                className="absolute right-1 inline-flex h-10 min-w-[44px] items-center justify-center rounded-xl bg-slate-900 text-white transition-transform hover:bg-slate-800 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
