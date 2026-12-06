import type { Zone } from '../data/pharmacyData';

interface QuickFiltersProps {
  zones: Zone[];
  activeZoneId: string;
  onSelectZone: (zoneId: string) => void;
  countsByZone: Record<string, number>;
  totalCount: number;
}

export function QuickFilters({
  zones,
  activeZoneId,
  onSelectZone,
  countsByZone,
  totalCount,
}: QuickFiltersProps) {
  const isAllActive = activeZoneId === 'all';

  return (
    <nav aria-label="Filtres rapides par zone" className="mx-auto max-w-6xl px-4 pt-3 pb-1 sm:px-6">
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          aria-pressed={isAllActive}
          onClick={() => onSelectZone('all')}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
            isAllActive
              ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
          }`}
        >
          <span>Tous</span>
          <span
            className={`font-mono text-xs tabular-nums ${
              isAllActive ? 'text-slate-300 dark:text-slate-600' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {totalCount}
          </span>
        </button>

        {zones.map((zone) => {
          const isActive = activeZoneId === zone.id;
          const count = countsByZone[zone.id] ?? 0;

          return (
            <button
              key={zone.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectZone(isActive ? 'all' : zone.id)}
              style={
                isActive
                  ? {
                      backgroundColor: zone.couleur,
                      color: zone.couleurTexte,
                      borderColor: zone.couleur,
                    }
                  : undefined
              }
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                isActive
                  ? 'shadow-xs'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <span>{zone.nomCourt}</span>
              <span
                className={`font-mono text-xs tabular-nums ${
                  isActive ? 'text-white/85' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
