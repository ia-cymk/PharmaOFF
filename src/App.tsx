import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { MEDICATIONS, ZONES, ZONES_BY_ID, type Medication } from './data/pharmacyData';
import { searchMedications } from './utils/fuzzySearch';
import { SearchHeader } from './components/SearchHeader';
import { QuickFilters } from './components/QuickFilters';
import { MedicationCard } from './components/MedicationCard';
import { MedicationDetailContent, MobileMedicationSheet } from './components/MedicationDetail';
import { FallbackRules } from './components/FallbackRules';
import { ZonesModal } from './components/ZonesModal';

const THEME_STORAGE_KEY = 'officinemap-theme';

export default function App() {
  const [query, setQuery] = useState('');
  const [activeZoneId, setActiveZoneId] = useState<string>('all');
  const [selectedMedId, setSelectedMedId] = useState<string>(MEDICATIONS[0].id);
  const [mobileSheetMed, setMobileSheetMed] = useState<Medication | null>(null);
  const [fallbackZoneId, setFallbackZoneId] = useState<string | null>(null);
  const [isZonesModalOpen, setIsZonesModalOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [isDark]);

  // Global keyboard shortcuts: '/' focuses search instantly, 'Escape' closes modals or clears query
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isZonesModalOpen) {
          setIsZonesModalOpen(false);
          return;
        }
        if (mobileSheetMed) {
          setMobileSheetMed(null);
          return;
        }
        if (query) {
          setQuery('');
          setFallbackZoneId(null);
        }
        return;
      }

      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZonesModalOpen, mobileSheetMed, query]);

  // Precompute medication counts per zone
  const countsByZone = useMemo(() => {
    return MEDICATIONS.reduce<Record<string, number>>((acc, med) => {
      acc[med.zoneId] = (acc[med.zoneId] ?? 0) + 1;
      return acc;
    }, {});
  }, []);

  // Instant fuzzy search results
  const matches = useMemo(
    () => searchMedications(MEDICATIONS, query, activeZoneId),
    [query, activeZoneId]
  );

  // Check if query matches medications in OTHER zones when a specific zone filter yields 0 results
  const hasOtherZoneMatches = useMemo(() => {
    if (activeZoneId === 'all' || matches.length > 0 || !query.trim()) return false;
    return searchMedications(MEDICATIONS, query, 'all').length > 0;
  }, [activeZoneId, matches.length, query]);

  // Active medication for desktop side panel (always points to a valid visible result)
  const activeDesktopMed: Medication | null = useMemo(() => {
    if (matches.length === 0) return null;
    const found = matches.find((m) => m.medication.id === selectedMedId);
    return found ? found.medication : matches[0].medication;
  }, [matches, selectedMedId]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (!value.trim()) {
      setFallbackZoneId(null);
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setFallbackZoneId(null);
    searchInputRef.current?.focus();
  };

  const handleSelectMedication = (medication: Medication) => {
    setSelectedMedId(medication.id);
    // Open bottom sheet on viewports smaller than lg (1024px)
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileSheetMed(medication);
    }
  };

  const handleJumpToZone = (zoneId: string) => {
    setActiveZoneId(zoneId);
    setQuery('');
    setFallbackZoneId(null);
    setIsZonesModalOpen(false);
  };

  const activeZone = activeZoneId === 'all' ? null : ZONES_BY_ID[activeZoneId];

  return (
    <div className="min-h-dvh bg-[#F4F6F8] text-slate-900 transition-colors dark:bg-[#0B111A] dark:text-slate-100">
      {/* Fixed/Sticky Top Search Header */}
      <SearchHeader
        query={query}
        onQueryChange={handleQueryChange}
        onClear={handleClearSearch}
        inputRef={searchInputRef}
        isDark={isDark}
        onToggleDark={() => setIsDark((prev) => !prev)}
        onOpenZones={() => setIsZonesModalOpen(true)}
      />

      {/* Horizontal Scrollable Zone / Form Filters */}
      <QuickFilters
        zones={ZONES}
        activeZoneId={activeZoneId}
        onSelectZone={(zoneId) => {
          setActiveZoneId(zoneId);
          setFallbackZoneId(null);
        }}
        countsByZone={countsByZone}
        totalCount={MEDICATIONS.length}
      />

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-12 pt-3 sm:px-6">
        {/* Quiet results status + quick access to active zone physical summary */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
              {matches.length}
            </span>{' '}
            {matches.length > 1 ? 'médicaments trouvés' : 'médicament trouvé'}
            {activeZone ? (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>{activeZone.nom}</span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-normal">{activeZone.descriptionPhysique}</span>
              </>
            ) : (
              <>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-normal">
                  Touchez une carte pour afficher le conseil comptoir
                </span>
              </>
            )}
          </p>

          {matches.length > 0 && !query.trim() && (
            <button
              type="button"
              onClick={() => {
                setQuery('Introuvable');
                setFallbackZoneId(null);
              }}
              className="hidden items-center gap-1.5 text-xs font-semibold text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline sm:inline-flex dark:text-slate-400 dark:hover:text-white"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tester les règles de secours</span>
            </button>
          )}
        </div>

        {/* Either Fallback "Règles de Secours" (0 matches) OR Responsive 2-Pane Results */}
        {matches.length === 0 ? (
          <div className="max-w-3xl">
            <FallbackRules
              query={query}
              zones={ZONES}
              selectedFallbackZoneId={fallbackZoneId}
              onSelectFallbackZone={setFallbackZoneId}
              hasOtherZoneMatches={hasOtherZoneMatches}
              activeZoneName={activeZone?.nom}
              onResetZoneFilter={() => setActiveZoneId('all')}
              onClearSearch={handleClearSearch}
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Left / Main Column: Scannable Medication Cards */}
            <div
              data-testid="medication-list"
              className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-1 xl:grid-cols-2"
            >
              {matches.map(({ medication }) => {
                const zone = ZONES_BY_ID[medication.zoneId];
                if (!zone) return null;

                return (
                  <MedicationCard
                    key={medication.id}
                    medication={medication}
                    zone={zone}
                    isSelected={activeDesktopMed?.id === medication.id}
                    onSelect={handleSelectMedication}
                  />
                );
              })}
            </div>

            {/* Right Sticky Column on Desktop: Full Counter Counseling Sheet */}
            {activeDesktopMed && ZONES_BY_ID[activeDesktopMed.zoneId] && (
              <aside
                aria-label="Fiche emplacement et conseil comptoir"
                className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:sticky lg:top-[128px] lg:col-span-5 lg:block dark:border-slate-800 dark:bg-[#131C2B]"
              >
                <MedicationDetailContent
                  medication={activeDesktopMed}
                  zone={ZONES_BY_ID[activeDesktopMed.zoneId]}
                />
              </aside>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Sheet for Counter Counseling */}
      <MobileMedicationSheet
        medication={mobileSheetMed}
        zone={mobileSheetMed ? ZONES_BY_ID[mobileSheetMed.zoneId] ?? null : null}
        onClose={() => setMobileSheetMed(null)}
      />

      {/* Full Pharmacy Zone Map Modal */}
      <ZonesModal
        isOpen={isZonesModalOpen}
        zones={ZONES}
        countsByZone={countsByZone}
        onClose={() => setIsZonesModalOpen(false)}
        onJumpToZone={handleJumpToZone}
      />
    </div>
  );
}
