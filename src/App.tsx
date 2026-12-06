import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Clock, Compass, Plus } from 'lucide-react';
import type { Medication, Zone } from './data/pharmacyData';
import { COUNTER_MOTIVES } from './data/counselingData';
import { searchMedications } from './utils/fuzzySearch';
import {
  cloneDefaultData,
  createQuickMedication,
  loadPharmacyData,
  matchShelfIndex,
  mergePharmacyData,
  parseAndValidatePharmacyImport,
  savePharmacyData,
  type ImportStats,
  type PharmacyStateData,
  type QuickMedicationInput,
} from './utils/pharmacyStorage';
import { SearchHeader } from './components/SearchHeader';
import { QuickFilters } from './components/QuickFilters';
import { MedicationCard } from './components/MedicationCard';
import { MedicationDetailContent, MobileMedicationSheet } from './components/MedicationDetail';
import { FallbackRules } from './components/FallbackRules';
import { CounselingView } from './components/CounselingView';
import { BottomNav, type AppTab } from './components/BottomNav';
import {
  PharmacyPlanView,
  type PlanHighlightTarget,
  type PlanViewMode,
} from './components/PharmacyPlanView';
import type { PlaceMedication3DPrefill } from './components/Pharmacy3DMap';
import {
  inferFallback3DLocation,
  type Fallback3DTarget,
  type Pharmacy3DLayoutConfig,
} from './data/pharmacy3dLayout';
import { SettingsPlanView } from './components/SettingsPlanView';
import { MedicationFormModal } from './components/MedicationFormModal';
import { ZoneFormModal } from './components/ZoneFormModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  getStoredSyncCode,
  isCloudSyncConfigured,
  pullPharmacyState,
  pushPharmacyState,
  saveStoredSyncCode,
  subscribeToPharmacySync,
} from './services/sync';

const THEME_STORAGE_KEY = 'officinemap-theme';
const RECENTS_STORAGE_KEY = 'officinemap-recents-v1';

function loadRecentMedIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string').slice(0, 5);
  } catch {
    return [];
  }
}

export default function App() {
  const [pharmacyData, setPharmacyData] = useState<PharmacyStateData>(() =>
    loadPharmacyData()
  );

  const { pharmacyName, zones, medications, layout3d } = pharmacyData;

  const [activeTab, setActiveTab] = useState<AppTab>('search');
  const [planViewMode, setPlanViewMode] = useState<PlanViewMode>('2d');
  const [query, setQuery] = useState('');
  const [activeZoneId, setActiveZoneId] = useState<string>('all');
  const [selectedMedId, setSelectedMedId] = useState<string>(
    () => medications[0]?.id ?? ''
  );
  const [overrideDesktopMed, setOverrideDesktopMed] = useState<Medication | null>(null);
  const [sheetMed, setSheetMed] = useState<Medication | null>(null);
  const [fallbackZoneId, setFallbackZoneId] = useState<string | null>(null);

  // Plan highlight state ("Voir sur le plan" 2D + "Voir en 3D" + Règle de secours 3D)
  const [highlightedTarget, setHighlightedTarget] =
    useState<PlanHighlightTarget | null>(null);
  const [highlighted3DMedId, setHighlighted3DMedId] = useState<string | null>(null);
  const [fallback3DTarget, setFallback3DTarget] = useState<Fallback3DTarget | null>(null);
  const [recentMedIds, setRecentMedIds] = useState<string[]>(() => loadRecentMedIds());

  // Quick-add / edit medication modal state
  const [isMedFormOpen, setIsMedFormOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medication | null>(null);
  const [medFormDefaultZoneId, setMedFormDefaultZoneId] = useState<string | undefined>(
    undefined
  );
  const [medFormDefaultName, setMedFormDefaultName] = useState<string | undefined>(
    undefined
  );
  const [medForm3DPrefill, setMedForm3DPrefill] =
    useState<PlaceMedication3DPrefill | null>(null);

  // Add / edit zone modal state
  const [isZoneFormOpen, setIsZoneFormOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);

  // Counseling tab state
  const [selectedMotiveId, setSelectedMotiveId] = useState<string>(
    COUNTER_MOTIVES[0].id
  );
  const [showMobileCounselingDetail, setShowMobileCounselingDetail] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const cloudConfigured = isCloudSyncConfigured();
  const [syncCode, setSyncCode] = useState<string>(() => getStoredSyncCode());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);
  const skipNextPushRef = useRef(false);

  // Persist pharmacy data to localStorage whenever zones, medications, or name change
  useEffect(() => {
    savePharmacyData(pharmacyData);
  }, [pharmacyData]);

  // Persist last 5 localized medications
  useEffect(() => {
    try {
      window.localStorage.setItem(RECENTS_STORAGE_KEY, JSON.stringify(recentMedIds));
    } catch {
      // Ignore storage errors
    }
  }, [recentMedIds]);

  // Optional Cloud Sync: initial pull + realtime subscription + debounced push when online
  useEffect(() => {
    if (!cloudConfigured) return;

    let cancelled = false;
    const initialSync = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const res = await pullPharmacyState(syncCode);
      if (cancelled) return;
      if (res.ok && res.action === 'pulled' && res.data) {
        skipNextPushRef.current = true;
        setPharmacyData(res.data);
        setSyncFeedback('Base synchronisée depuis le cloud.');
      }
    };
    void initialSync();

    const unsubscribe = subscribeToPharmacySync(syncCode, (remoteData) => {
      skipNextPushRef.current = true;
      setPharmacyData(remoteData);
      setSyncFeedback('Mise à jour reçue depuis un autre appareil.');
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [cloudConfigured, syncCode]);

  useEffect(() => {
    if (!cloudConfigured) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    const timer = window.setTimeout(() => {
      void pushPharmacyState(pharmacyData, syncCode);
    }, 800);

    return () => window.clearTimeout(timer);
  }, [cloudConfigured, pharmacyData, syncCode]);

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
      // Ignore storage errors
    }
  }, [isDark]);

  // Global keyboard shortcuts: '/' focuses search, 'Escape' closes modals or clears query
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isMedFormOpen) {
          setIsMedFormOpen(false);
          return;
        }
        if (isZoneFormOpen) {
          setIsZoneFormOpen(false);
          return;
        }
        if (sheetMed) {
          setSheetMed(null);
          return;
        }
        if (activeTab === 'search' && query) {
          setQuery('');
          setFallbackZoneId(null);
          setOverrideDesktopMed(null);
        }
        return;
      }

      if (
        event.key === '/' &&
        activeTab === 'search' &&
        !isMedFormOpen &&
        !isZoneFormOpen &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, isMedFormOpen, isZoneFormOpen, sheetMed, query]);

  const sortedZones = useMemo(
    () => [...zones].sort((a, b) => a.ordre - b.ordre),
    [zones]
  );

  const zonesById = useMemo(
    () => Object.fromEntries(sortedZones.map((z) => [z.id, z])),
    [sortedZones]
  );

  const medicationsById = useMemo(
    () => Object.fromEntries(medications.map((m) => [m.id, m])),
    [medications]
  );

  // Precompute medication counts per zone
  const countsByZone = useMemo(() => {
    return medications.reduce<Record<string, number>>((acc, med) => {
      acc[med.zoneId] = (acc[med.zoneId] ?? 0) + 1;
      return acc;
    }, {});
  }, [medications]);

  // Instant fuzzy search results
  const matches = useMemo(
    () => searchMedications(medications, query, activeZoneId),
    [medications, query, activeZoneId]
  );

  // Check if query matches medications in OTHER zones when a specific zone filter yields 0 results
  const hasOtherZoneMatches = useMemo(() => {
    if (activeZoneId === 'all' || matches.length > 0 || !query.trim()) return false;
    return searchMedications(medications, query, 'all').length > 0;
  }, [medications, activeZoneId, matches.length, query]);

  // Active medication for desktop side panel
  const activeDesktopMed: Medication | null = useMemo(() => {
    if (overrideDesktopMed) {
      return medicationsById[overrideDesktopMed.id] ?? null;
    }
    if (matches.length === 0) return null;
    const found = matches.find((m) => m.medication.id === selectedMedId);
    return found ? found.medication : matches[0].medication;
  }, [matches, overrideDesktopMed, selectedMedId, medicationsById]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setOverrideDesktopMed(null);
    if (!value.trim()) {
      setFallbackZoneId(null);
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setFallbackZoneId(null);
    setOverrideDesktopMed(null);
    searchInputRef.current?.focus();
  };

  const recentMedications = useMemo(
    () =>
      recentMedIds
        .map((id) => medicationsById[id])
        .filter((m): m is Medication => Boolean(m))
        .slice(0, 5),
    [recentMedIds, medicationsById]
  );

  const recordRecentMedication = (medicationId: string) => {
    setRecentMedIds((prev) =>
      [medicationId, ...prev.filter((id) => id !== medicationId)].slice(0, 5)
    );
  };

  const handleSelectMedication = (medication: Medication) => {
    setSelectedMedId(medication.id);
    setOverrideDesktopMed(null);
    recordRecentMedication(medication.id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSheetMed(medication);
    }
  };

  const handleSelectEquivalentOnDesktop = (medication: Medication) => {
    setSelectedMedId(medication.id);
    setOverrideDesktopMed(medication);
  };

  const handleTabChange = (tab: AppTab) => {
    setActiveTab(tab);
    setSheetMed(null);
    if (tab === 'counseling') {
      setShowMobileCounselingDetail(false);
    }
  };

  const handleViewOnPlan = (medication: Medication) => {
    const zone = zonesById[medication.zoneId] ?? sortedZones[0];
    if (!zone) return;
    const shelfIndex = matchShelfIndex(zone, medication.emplacementExact);
    recordRecentMedication(medication.id);
    setHighlightedTarget({
      zoneId: zone.id,
      shelfIndex,
      medicationId: medication.id,
      medicationName: medication.nomCommercial,
      emplacementExact: medication.emplacementExact,
    });
    setHighlighted3DMedId(null);
    setFallback3DTarget(null);
    setPlanViewMode('2d');
    setSheetMed(null);
    setActiveTab('plan');
  };

  const handleViewIn3D = (medication: Medication) => {
    recordRecentMedication(medication.id);
    setFallback3DTarget(null);
    setHighlighted3DMedId(medication.id);
    setHighlightedTarget(null);
    setPlanViewMode('3d');
    setSheetMed(null);
    setActiveTab('plan');
  };

  const handleHighlight3DFromMap = (medication: Medication) => {
    recordRecentMedication(medication.id);
    setFallback3DTarget(null);
    setHighlighted3DMedId(medication.id);
  };

  const handleLocateFallbackIn3D = (preferredZoneId: string | null) => {
    const target = inferFallback3DLocation(
      query,
      layout3d,
      sortedZones,
      preferredZoneId
    );
    if (!target) return;
    setHighlighted3DMedId(null);
    setHighlightedTarget(null);
    setFallback3DTarget(target);
    setPlanViewMode('3d');
    setSheetMed(null);
    setActiveTab('plan');
  };

  const handleOpenQuickAdd = (defaultZoneId?: string) => {
    setEditingMed(null);
    setMedForm3DPrefill(null);
    setMedFormDefaultName(undefined);
    setMedFormDefaultZoneId(
      defaultZoneId ?? (activeZoneId !== 'all' ? activeZoneId : undefined)
    );
    setIsMedFormOpen(true);
  };

  const handleQuickAddFromQuery = (drugName: string, zoneId: string) => {
    setEditingMed(null);
    setMedForm3DPrefill(null);
    setMedFormDefaultName(drugName);
    setMedFormDefaultZoneId(zoneId);
    setIsMedFormOpen(true);
  };

  const handlePlaceMedicationFrom3D = (prefill: PlaceMedication3DPrefill) => {
    setEditingMed(null);
    setMedForm3DPrefill(prefill);
    setMedFormDefaultName(undefined);
    setMedFormDefaultZoneId(prefill.zoneId);
    setIsMedFormOpen(true);
  };

  const handleOpenEditMedication = (medication: Medication) => {
    setEditingMed(medication);
    setMedForm3DPrefill(null);
    setMedFormDefaultName(undefined);
    setMedFormDefaultZoneId(medication.zoneId);
    setIsMedFormOpen(true);
  };

  const handleUpdateLayout3D = (nextLayout: Pharmacy3DLayoutConfig) => {
    setPharmacyData((curr) => ({
      ...curr,
      layout3d: nextLayout,
    }));
  };

  const handleUpdateUnitSortingRule = (unitId: string, nextRule: string) => {
    setPharmacyData((curr) => ({
      ...curr,
      layout3d: {
        ...curr.layout3d,
        units: curr.layout3d.units.map((u) =>
          u.id === unitId ? { ...u, sortingRule: nextRule } : u
        ),
      },
    }));
  };

  const handleSaveMedication = (
    input: QuickMedicationInput,
    existingId?: string
  ) => {
    const existingIds = new Set(medications.map((m) => m.id));

    if (existingId && medicationsById[existingId]) {
      const prev = medicationsById[existingId];
      const updated: Medication = {
        ...prev,
        nomCommercial: input.nomCommercial,
        dci: input.dci || 'Non précisée',
        dosage: input.dosage || prev.dosage || 'Standard',
        formeGalenique: input.formeGalenique || prev.formeGalenique || 'Spécialité',
        classeTherapeutique:
          input.classeTherapeutique || prev.classeTherapeutique || 'Officine',
        zoneId: input.zoneId,
        emplacementExact:
          input.emplacementExact ||
          `Lettre ${input.nomCommercial.charAt(0).toUpperCase()}`,
        regleParticuliere: input.noteRapide || undefined,
        momentPrise: input.momentPrise ?? prev.momentPrise,
        frigo: input.frigo ?? prev.frigo,
        grossesse: input.grossesse ?? prev.grossesse,
        ordonnance: input.ordonnance ?? prev.ordonnance,
        posologie: input.posologie || prev.posologie,
        dureeEtRegles: input.dureeEtRegles || prev.dureeEtRegles,
        effetsIndesirables: input.effetsIndesirables || prev.effetsIndesirables,
        phraseComptoir: {
          fr: input.phraseFr || prev.phraseComptoir.fr,
          darija: input.phraseDarija || prev.phraseComptoir.darija,
        },
      };

      setPharmacyData((curr) => ({
        ...curr,
        medications: curr.medications.map((m) => (m.id === existingId ? updated : m)),
      }));
      setSelectedMedId(updated.id);
      if (sheetMed?.id === existingId) setSheetMed(updated);
      if (overrideDesktopMed?.id === existingId) setOverrideDesktopMed(updated);
    } else {
      const created = createQuickMedication(input, existingIds);
      setPharmacyData((curr) => ({
        ...curr,
        medications: [created, ...curr.medications],
      }));
      setSelectedMedId(created.id);
      setOverrideDesktopMed(created);
    }

    setIsMedFormOpen(false);
    setEditingMed(null);
    setMedForm3DPrefill(null);
    setMedFormDefaultName(undefined);
  };

  const handleDeleteMedication = (medicationId: string) => {
    setPharmacyData((curr) => ({
      ...curr,
      medications: curr.medications.filter((m) => m.id !== medicationId),
    }));
    if (sheetMed?.id === medicationId) setSheetMed(null);
    if (overrideDesktopMed?.id === medicationId) setOverrideDesktopMed(null);
    if (highlightedTarget?.medicationId === medicationId) {
      setHighlightedTarget(null);
    }
    if (highlighted3DMedId === medicationId) {
      setHighlighted3DMedId(null);
    }
  };

  const handleSaveZone = (zone: Zone, isEdit: boolean) => {
    setPharmacyData((curr) => {
      const nextZones = isEdit
        ? curr.zones.map((z) => (z.id === zone.id ? zone : z))
        : [...curr.zones, zone];
      return {
        ...curr,
        zones: nextZones.sort((a, b) => a.ordre - b.ordre),
      };
    });
    setIsZoneFormOpen(false);
    setEditingZone(null);
  };

  const handleDeleteZone = (zoneId: string) => {
    setPharmacyData((curr) => {
      if (curr.zones.length <= 1) return curr;
      const nextZones = curr.zones.filter((z) => z.id !== zoneId);
      const fallbackId = nextZones[0].id;
      const nextMeds = curr.medications.map((m) =>
        m.zoneId === zoneId ? { ...m, zoneId: fallbackId } : m
      );
      return {
        ...curr,
        zones: nextZones,
        medications: nextMeds,
      };
    });
    if (activeZoneId === zoneId) setActiveZoneId('all');
    if (highlightedTarget?.zoneId === zoneId) setHighlightedTarget(null);
  };

  const handleImportJson = (
    rawJson: string,
    mode: 'merge' | 'replace'
  ): { ok: true; stats: ImportStats } | { ok: false; error: string } => {
    const parsed = parseAndValidatePharmacyImport(rawJson);
    if (!parsed.ok) return { ok: false, error: parsed.error };

    const result = mergePharmacyData(pharmacyData, parsed.data, mode);
    setPharmacyData({
      pharmacyName: result.pharmacyName,
      zones: result.zones,
      medications: result.medications,
      layout3d: result.layout3d,
    });
    setActiveZoneId('all');
    setOverrideDesktopMed(null);
    setHighlightedTarget(null);
    setHighlighted3DMedId(null);
    setFallback3DTarget(null);
    if (result.medications[0]) {
      setSelectedMedId(result.medications[0].id);
    }

    return { ok: true, stats: result.stats };
  };

  const handleResetDefaults = () => {
    const defaults = cloneDefaultData();
    setPharmacyData(defaults);
    setActiveZoneId('all');
    setQuery('');
    setOverrideDesktopMed(null);
    setHighlightedTarget(null);
    setHighlighted3DMedId(null);
    setFallback3DTarget(null);
    setSelectedMedId(defaults.medications[0]?.id ?? '');
  };

  const activeZone = activeZoneId === 'all' ? null : zonesById[activeZoneId] ?? null;
  const highlighted3DMedication = highlighted3DMedId
    ? medicationsById[highlighted3DMedId] ?? null
    : null;

  return (
    <div className="min-h-dvh bg-[#F4F6F8] pb-24 text-slate-900 transition-colors dark:bg-[#0B111A] dark:text-slate-100">
      {/* Sticky Top Header */}
      <SearchHeader
        showSearchBar={activeTab === 'search'}
        query={query}
        onQueryChange={handleQueryChange}
        onClear={handleClearSearch}
        inputRef={searchInputRef}
        isDark={isDark}
        onToggleDark={() => setIsDark((prev) => !prev)}
        onOpenZones={() => handleTabChange('plan')}
      />

      {activeTab === 'search' && (
        <>
          <QuickFilters
            zones={sortedZones}
            activeZoneId={activeZoneId}
            onSelectZone={(zoneId) => {
              setActiveZoneId(zoneId);
              setFallbackZoneId(null);
              setOverrideDesktopMed(null);
            }}
            countsByZone={countsByZone}
            totalCount={medications.length}
          />

          <main className="mx-auto max-w-6xl px-4 pt-3 sm:px-6">
            {/* Horizontal "Récents" Chips Bar (Last 5 localized medications -> 1-tap 3D) */}
            {recentMedications.length > 0 && (
              <div
                aria-label="Médicaments récemment localisés"
                data-testid="recent-medications-bar"
                className="no-scrollbar mb-3 flex items-center gap-1.5 overflow-x-auto pb-0.5"
              >
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-extrabold tracking-tight text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Récents :</span>
                </span>
                {recentMedications.map((med) => {
                  const z = zonesById[med.zoneId];
                  return (
                    <button
                      key={`recent-${med.id}`}
                      type="button"
                      onClick={() => handleViewIn3D(med)}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 shadow-2xs transition-colors hover:border-[#047857] hover:bg-emerald-50/70 active:scale-[0.98] dark:border-slate-700 dark:bg-[#131C2B] dark:text-slate-100 dark:hover:border-emerald-400 dark:hover:bg-emerald-950/40"
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: z?.couleur ?? '#047857' }}
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap">
                        {med.nomCommercial}
                        {med.dosage && med.dosage !== 'Standard' ? ` ${med.dosage}` : ''}
                      </span>
                      <Box
                        className="h-3 w-3 shrink-0 text-[#047857] dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            )}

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
                      Touchez le bandeau couleur pour localiser en 3D ou la carte pour le conseil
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
                    setOverrideDesktopMed(null);
                  }}
                  className="hidden items-center gap-1.5 text-xs font-semibold text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline sm:inline-flex dark:text-slate-400 dark:hover:text-white"
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tester les règles de secours</span>
                </button>
              )}
            </div>

            {matches.length === 0 ? (
              <div className="max-w-3xl">
                <FallbackRules
                  query={query}
                  zones={sortedZones}
                  selectedFallbackZoneId={fallbackZoneId}
                  onSelectFallbackZone={setFallbackZoneId}
                  hasOtherZoneMatches={hasOtherZoneMatches}
                  activeZoneName={activeZone?.nom}
                  onResetZoneFilter={() => {
                    setActiveZoneId('all');
                    setOverrideDesktopMed(null);
                  }}
                  onClearSearch={handleClearSearch}
                  onLocateFallbackIn3D={handleLocateFallbackIn3D}
                  onQuickAddFromQuery={handleQuickAddFromQuery}
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <div
                  data-testid="medication-list"
                  className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-1 xl:grid-cols-2"
                >
                  {matches.map(({ medication }) => {
                    const zone = zonesById[medication.zoneId] ?? sortedZones[0];
                    if (!zone) return null;

                    return (
                      <MedicationCard
                        key={medication.id}
                        medication={medication}
                        zone={zone}
                        isSelected={activeDesktopMed?.id === medication.id}
                        onSelect={handleSelectMedication}
                        onViewIn3D={handleViewIn3D}
                      />
                    );
                  })}
                </div>

                {activeDesktopMed && zonesById[activeDesktopMed.zoneId] && (
                  <aside
                    aria-label="Fiche emplacement et conseil comptoir"
                    className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:sticky lg:top-[120px] lg:col-span-5 lg:max-h-[calc(100dvh-204px)] lg:overflow-y-auto lg:block dark:border-slate-800 dark:bg-[#131C2B]"
                  >
                    <MedicationDetailContent
                      medication={activeDesktopMed}
                      zone={zonesById[activeDesktopMed.zoneId]}
                      medications={medications}
                      zonesById={zonesById}
                      onSelectMedication={handleSelectEquivalentOnDesktop}
                      onViewOnPlan={handleViewOnPlan}
                      onViewIn3D={handleViewIn3D}
                      onEdit={handleOpenEditMedication}
                      onDelete={handleDeleteMedication}
                    />
                  </aside>
                )}
              </div>
            )}
          </main>
        </>
      )}

      {activeTab === 'counseling' && (
        <main className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <CounselingView
            motives={COUNTER_MOTIVES}
            medicationsById={medicationsById}
            zonesById={zonesById}
            selectedMotiveId={selectedMotiveId}
            showMobileDetail={showMobileCounselingDetail}
            onSelectMotive={(motiveId) => {
              setSelectedMotiveId(motiveId);
              setShowMobileCounselingDetail(true);
            }}
            onBackToMotives={() => setShowMobileCounselingDetail(false)}
            onOpenMedication={(med) => setSheetMed(med)}
          />
        </main>
      )}

      {activeTab === 'plan' && (
        <main className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          <PharmacyPlanView
            pharmacyName={pharmacyName}
            zones={sortedZones}
            medications={medications}
            layout3d={layout3d}
            viewMode={planViewMode}
            onChangeViewMode={setPlanViewMode}
            highlightedTarget={highlightedTarget}
            highlighted3DMedication={highlighted3DMedication}
            fallback3DTarget={fallback3DTarget}
            onHighlight3DMedication={handleHighlight3DFromMap}
            onAddMedicationFromFallback={handleQuickAddFromQuery}
            onClearHighlight={() => {
              setHighlightedTarget(null);
              setHighlighted3DMedId(null);
              setFallback3DTarget(null);
            }}
            onSelectMedication={(med) => setSheetMed(med)}
            onAddMedicationInZone={(zoneId) => handleOpenQuickAdd(zoneId)}
            onPlaceMedicationFrom3D={handlePlaceMedicationFrom3D}
            onUpdateLayout3D={handleUpdateLayout3D}
            onUpdateUnitSortingRule={handleUpdateUnitSortingRule}
            onEditZone={(zone) => {
              setEditingZone(zone);
              setIsZoneFormOpen(true);
            }}
            onOpenZoneCreate={() => {
              setEditingZone(null);
              setIsZoneFormOpen(true);
            }}
            isDark={isDark}
          />
        </main>
      )}

      {activeTab === 'settings' && (
        <main className="mx-auto max-w-5xl px-4 pt-4 sm:px-6">
          <SettingsPlanView
            pharmacyName={pharmacyName}
            zones={sortedZones}
            medications={medications}
            layout3d={layout3d}
            countsByZone={countsByZone}
            syncCode={syncCode}
            isCloudConfigured={cloudConfigured}
            isSyncing={isSyncing}
            syncFeedback={syncFeedback}
            onUpdateSyncCode={(nextCode) => {
              const normalized = saveStoredSyncCode(nextCode);
              setSyncCode(normalized);
              setSyncFeedback(`Code officine défini : ${normalized}`);
            }}
            onSyncNow={async () => {
              setIsSyncing(true);
              const res = await pushPharmacyState(pharmacyData, syncCode);
              setIsSyncing(false);
              setSyncFeedback(
                res.ok
                  ? 'Synchronisation réussie avec le cloud.'
                  : res.error
              );
            }}
            onUpdatePharmacyName={(nextName) =>
              setPharmacyData((curr) => ({ ...curr, pharmacyName: nextName }))
            }
            onImportJson={handleImportJson}
            onCreateZone={() => {
              setEditingZone(null);
              setIsZoneFormOpen(true);
            }}
            onEditZone={(zone) => {
              setEditingZone(zone);
              setIsZoneFormOpen(true);
            }}
            onDeleteZone={handleDeleteZone}
            onResetDefaults={handleResetDefaults}
            onGoToPlan={() => handleTabChange('plan')}
          />
        </main>
      )}

      {/* Offline status indicator */}
      <OfflineIndicator />

      {/* Floating '+' Quick-Add Button */}
      {activeTab !== 'settings' && !(activeTab === 'plan' && planViewMode === '3d') && (
        <button
          type="button"
          onClick={() => handleOpenQuickAdd()}
          aria-label="Ajouter un médicament"
          title="Ajout rapide (10 secondes)"
          className="fixed right-4 bottom-20 z-30 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#047857] text-white shadow-lg shadow-emerald-950/25 transition-transform hover:bg-[#065F46] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] sm:right-6 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400"
        >
          <Plus className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
        </button>
      )}

      {/* Medication Detail Sheet / Modal */}
      <MobileMedicationSheet
        medication={sheetMed}
        zone={sheetMed ? zonesById[sheetMed.zoneId] ?? sortedZones[0] ?? null : null}
        medications={medications}
        zonesById={zonesById}
        onSelectMedication={(med) => setSheetMed(med)}
        onViewOnPlan={handleViewOnPlan}
        onViewIn3D={handleViewIn3D}
        onEdit={handleOpenEditMedication}
        onDelete={handleDeleteMedication}
        onClose={() => setSheetMed(null)}
        showOnDesktop={activeTab === 'counseling' || activeTab === 'plan'}
      />

      {/* Quick-Add / Edit Medication Modal */}
      <MedicationFormModal
        isOpen={isMedFormOpen}
        zones={sortedZones}
        initialMedication={editingMed}
        defaultZoneId={medFormDefaultZoneId}
        defaultNomCommercial={medFormDefaultName}
        default3DPrefill={medForm3DPrefill}
        onClose={() => {
          setIsMedFormOpen(false);
          setEditingMed(null);
          setMedForm3DPrefill(null);
          setMedFormDefaultName(undefined);
        }}
        onSave={handleSaveMedication}
      />

      {/* Add / Edit Zone Modal */}
      <ZoneFormModal
        isOpen={isZoneFormOpen}
        initialZone={editingZone}
        nextOrder={sortedZones.length + 1}
        existingIds={new Set(sortedZones.map((z) => z.id))}
        onClose={() => {
          setIsZoneFormOpen(false);
          setEditingZone(null);
        }}
        onSave={handleSaveZone}
      />

      {/* Fixed 4-tab Bottom Navigation */}
      <BottomNav activeTab={activeTab} onSelectTab={handleTabChange} />
    </div>
  );
}
