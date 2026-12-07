import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Crosshair,
  Edit3,
  LayoutGrid,
  Layers,
  Lock,
  MapPin,
  Plus,
  Snowflake,
  X,
} from 'lucide-react';
import type { Medication, Zone } from '../data/pharmacyData';
import type {
  Fallback3DTarget,
  Pharmacy3DLayoutConfig,
} from '../data/pharmacy3dLayout';
import { matchShelfIndex, type QuickMedicationInput } from '../utils/pharmacyStorage';
import type { PlaceMedication3DPrefill } from './Pharmacy3DMap';
import { Layout3DStructureModal } from './Layout3DStructureModal';

const Pharmacy3DMap = lazy(() =>
  import('./Pharmacy3DMap').then((mod) => ({ default: mod.Pharmacy3DMap }))
);

export type PlanViewMode = '2d' | '3d';

export interface PlanHighlightTarget {
  zoneId: string;
  shelfIndex: number | null;
  medicationId: string;
  medicationName: string;
  emplacementExact: string;
}

interface PharmacyPlanViewProps {
  pharmacyName: string;
  zones: Zone[];
  medications: Medication[];
  layout3d: Pharmacy3DLayoutConfig;
  viewMode: PlanViewMode;
  onChangeViewMode: (mode: PlanViewMode) => void;
  highlightedTarget: PlanHighlightTarget | null;
  highlighted3DMedication: Medication | null;
  fallback3DTarget?: Fallback3DTarget | null;
  onHighlight3DMedication?: (medication: Medication) => void;
  onAddMedicationFromFallback?: (query: string, zoneId: string) => void;
  onClearHighlight: () => void;
  onSelectMedication: (medication: Medication) => void;
  onAddMedicationInZone: (zoneId: string) => void;
  onPlaceMedicationFrom3D: (prefill: PlaceMedication3DPrefill) => void;
  onQuickBatchAddMedication?: (input: QuickMedicationInput) => void;
  onMoveMedicationToCompartment?: (
    medicationId: string,
    destination: PlaceMedication3DPrefill
  ) => void;
  onUpdateLayout3D: (nextLayout: Pharmacy3DLayoutConfig) => void;
  onUpdateUnitSortingRule: (unitId: string, nextRule: string) => void;
  onEditZone: (zone: Zone) => void;
  onOpenZoneCreate: () => void;
  isDark: boolean;
}

export function PharmacyPlanView({
  pharmacyName,
  zones,
  medications,
  layout3d,
  viewMode,
  onChangeViewMode,
  highlightedTarget,
  highlighted3DMedication,
  fallback3DTarget = null,
  onHighlight3DMedication,
  onAddMedicationFromFallback,
  onClearHighlight,
  onSelectMedication,
  onAddMedicationInZone,
  onPlaceMedicationFrom3D,
  onQuickBatchAddMedication,
  onMoveMedicationToCompartment,
  onUpdateLayout3D,
  onUpdateUnitSortingRule,
  onEditZone,
  onOpenZoneCreate,
  isDark,
}: PharmacyPlanViewProps) {
  const [isStructureModalOpen, setIsStructureModalOpen] = useState(false);
  const sortedZones = useMemo(
    () => [...zones].sort((a, b) => a.ordre - b.ordre),
    [zones]
  );

  const [selectedZoneId, setSelectedZoneId] = useState<string>(
    highlightedTarget?.zoneId ?? sortedZones[0]?.id ?? ''
  );

  const zoneRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (highlightedTarget?.zoneId) {
      setSelectedZoneId(highlightedTarget.zoneId);
      const targetEl = zoneRefs.current[highlightedTarget.zoneId];
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [highlightedTarget]);

  // Keep selectedZoneId valid if zones change
  useEffect(() => {
    if (!sortedZones.some((z) => z.id === selectedZoneId)) {
      setSelectedZoneId(sortedZones[0]?.id ?? '');
    }
  }, [sortedZones, selectedZoneId]);

  const medsByZone = useMemo(() => {
    const map: Record<string, Medication[]> = {};
    for (const z of sortedZones) {
      map[z.id] = [];
    }
    for (const med of medications) {
      if (!map[med.zoneId]) map[med.zoneId] = [];
      map[med.zoneId].push(med);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.nomCommercial.localeCompare(b.nomCommercial, 'fr'));
    }
    return map;
  }, [sortedZones, medications]);

  const activeZone =
    sortedZones.find((z) => z.id === selectedZoneId) ?? sortedZones[0] ?? null;

  const activeZoneMeds = activeZone ? medsByZone[activeZone.id] ?? [] : [];

  const handleSelectZoneCard = (zoneId: string) => {
    setSelectedZoneId(zoneId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top heading, stats & quick Plan 2D | Maquette 3D switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
            Plan de la Pharmacie
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {pharmacyName}
            </span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="font-mono font-bold tabular-nums">
              {viewMode === '3d' ? layout3d.units.length : sortedZones.length}
            </span>{' '}
            meubles
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="font-mono font-bold tabular-nums">{medications.length}</span>{' '}
            médicaments
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Segmented Switch: Plan 2D | Maquette 3D */}
          <div
            role="tablist"
            aria-label="Mode d’affichage du plan"
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '2d'}
              onClick={() => onChangeViewMode('2d')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-bold transition-colors ${
                viewMode === '2d'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-[#131C2B] dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Plan 2D</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === '3d'}
              onClick={() => onChangeViewMode('3d')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-bold transition-colors ${
                viewMode === '3d'
                  ? 'bg-[#047857] text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Box className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Maquette 3D</span>
            </button>
          </div>

          {viewMode === '2d' && (
            <button
              type="button"
              onClick={onOpenZoneCreate}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-[#131C2B] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
              <span>Ajouter un meuble</span>
            </button>
          )}
        </div>
      </div>

      {/* 3D Interactive Architectural Mockup View */}
      {viewMode === '3d' ? (
        <Suspense
          fallback={
            <div className="flex h-[540px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-600 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300">
              Chargement de la maquette 3D…
            </div>
          }
        >
          <Pharmacy3DMap
            layout={layout3d}
            zones={sortedZones}
            medications={medications}
            highlightedMedication={highlighted3DMedication}
            fallbackTarget={fallback3DTarget}
            onHighlightMedication={onHighlight3DMedication}
            onAddFallbackMedication={onAddMedicationFromFallback}
            onClearHighlight={onClearHighlight}
            onSelectMedication={onSelectMedication}
            onPlaceMedicationHere={onPlaceMedicationFrom3D}
            onQuickBatchAddMedication={onQuickBatchAddMedication}
            onMoveMedicationToCompartment={onMoveMedicationToCompartment}
            onUpdateUnitSortingRule={onUpdateUnitSortingRule}
            onOpenStructureModal={() => setIsStructureModalOpen(true)}
            isDark={isDark}
          />
        </Suspense>
      ) : (
        <>

      {/* Active "Voir sur le plan" target banner */}
      {highlightedTarget && (
        <div
          role="status"
          data-testid="plan-highlight-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#047857] bg-emerald-50 px-4 py-3 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-50"
        >
          <div className="flex items-start gap-2.5">
            <Crosshair
              className="mt-0.5 h-5 w-5 shrink-0 animate-pulse text-[#047857] dark:text-emerald-300"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                Repère actif sur le plan
              </p>
              <p className="text-sm font-extrabold">
                {highlightedTarget.medicationName}{' '}
                <span className="font-mono font-semibold">
                  → {highlightedTarget.emplacementExact}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearHighlight}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200 dark:hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Effacer le repère</span>
          </button>
        </div>
      )}

      {/* Main Split: Interactive Furniture Grid + Zone Detail Inspector */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Furniture Grid */}
        <div
          data-testid="pharmacy-plan-grid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7"
        >
          {sortedZones.map((zone) => {
            const zoneMeds = medsByZone[zone.id] ?? [];
            const isSelected = activeZone?.id === zone.id;
            const isTargetZone = highlightedTarget?.zoneId === zone.id;
            const shelfCount = Math.max(1, zone.nombreEtageres, zone.etageres.length);

            // Map meds to shelf indices for counts on each visual shelf
            const shelfMedCounts = new Array<number>(shelfCount).fill(0);
            for (const m of zoneMeds) {
              const sIdx = matchShelfIndex(zone, m.emplacementExact);
              if (sIdx !== null && sIdx >= 0 && sIdx < shelfCount) {
                shelfMedCounts[sIdx] += 1;
              }
            }

            return (
              <div
                key={zone.id}
                ref={(el) => {
                  zoneRefs.current[zone.id] = el;
                }}
                data-testid={`plan-zone-card-${zone.id}`}
                onClick={() => handleSelectZoneCard(zone.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectZoneCard(zone.id);
                  }
                }}
                aria-pressed={isSelected}
                className={`group flex cursor-pointer scroll-mt-24 flex-col overflow-hidden rounded-2xl border-2 bg-white text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:bg-[#131C2B] ${
                  isTargetZone
                    ? 'border-[#047857] ring-4 ring-emerald-500/25 dark:border-emerald-400 dark:ring-emerald-400/25'
                    : isSelected
                    ? 'border-slate-950 shadow-md dark:border-white'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                }`}
              >
                {/* Furniture top colored header */}
                <div
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-white"
                  style={{ backgroundColor: zone.couleur, color: zone.couleurTexte }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-black/25 font-mono text-xs font-bold tabular-nums">
                      {zone.ordre}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold leading-tight">
                        {zone.nom}
                      </p>
                      <p className="text-[11px] font-medium text-white/85">
                        {zone.typeMeuble}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {zone.typeMeuble === 'Frigo' && (
                      <Snowflake className="h-4 w-4 text-white" aria-hidden="true" />
                    )}
                    {zone.id === 'tableaux' && (
                      <Lock className="h-4 w-4 text-white" aria-hidden="true" />
                    )}
                    <span className="rounded-md bg-black/25 px-2 py-0.5 font-mono text-xs font-bold tabular-nums">
                      {zoneMeds.length}
                    </span>
                  </div>
                </div>

                {/* Visual Shelves / Drawers */}
                <div className="flex-1 space-y-1.5 p-3">
                  {Array.from({ length: shelfCount }).map((_, idx) => {
                    const label =
                      zone.etageres[idx] ??
                      `${
                        zone.typeMeuble === 'Tiroirs'
                          ? 'Tiroir'
                          : zone.typeMeuble === 'Bacs'
                          ? 'Bac'
                          : zone.typeMeuble === 'Frigo'
                          ? 'Clayette'
                          : 'Étagère'
                      } ${idx + 1}`;
                    const isTargetShelf =
                      isTargetZone && highlightedTarget?.shelfIndex === idx;
                    const countOnShelf = shelfMedCounts[idx] ?? 0;

                    return (
                      <div
                        key={`${zone.id}-shelf-${idx}`}
                        data-testid={
                          isTargetShelf ? `plan-shelf-highlighted-${zone.id}-${idx}` : undefined
                        }
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-all ${
                          isTargetShelf
                            ? 'animate-pulse border-emerald-600 bg-emerald-100 font-extrabold text-emerald-950 ring-2 ring-emerald-500/40 dark:border-emerald-400 dark:bg-emerald-900/60 dark:text-emerald-50'
                            : zone.typeMeuble === 'Tiroirs'
                            ? 'border-slate-200 bg-slate-100/80 text-slate-800 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200'
                            : zone.typeMeuble === 'Frigo'
                            ? 'border-sky-200/70 bg-sky-50/60 text-sky-950 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-100'
                            : zone.id === 'tableaux'
                            ? 'border-rose-200/70 bg-rose-50/55 text-rose-950 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-100'
                            : 'border-slate-200/80 bg-slate-50/70 text-slate-800 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-200'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {zone.typeMeuble === 'Tiroirs' ? (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-3.5 shrink-0 rounded-xs bg-slate-400 dark:bg-slate-600"
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="font-mono text-[10px] font-bold text-slate-400 tabular-nums dark:text-slate-500"
                            >
                              {idx + 1}
                            </span>
                          )}
                          <span className="truncate">{label}</span>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {isTargetShelf && (
                            <span className="rounded bg-[#047857] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-emerald-400 dark:text-slate-950">
                              ICI
                            </span>
                          )}
                          {countOnShelf > 0 && (
                            <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                              {countOnShelf}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Zone Inspector Panel */}
        {activeZone && (
          <aside
            ref={inspectorRef}
            data-testid="plan-zone-inspector"
            aria-label={`Contenu et règle de ${activeZone.nom}`}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:sticky lg:top-[84px] lg:col-span-5 dark:border-slate-800 dark:bg-[#131C2B]"
          >
            <div
              className="px-5 py-4 text-white"
              style={{
                backgroundColor: activeZone.couleur,
                color: activeZone.couleurTexte,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white/90">
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Meuble #{activeZone.ordre} · {activeZone.typeMeuble}
                    </span>
                  </div>
                  <h2 className="mt-1 text-xl font-extrabold tracking-tight">
                    {activeZone.nom}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onEditZone(activeZone)}
                  aria-label={`Modifier la zone ${activeZone.nom}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-black/20 px-3 text-xs font-bold text-white hover:bg-black/30"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Modifier</span>
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/90">
                {activeZone.descriptionPhysique}
              </p>
            </div>

            <div className="space-y-4 p-5">
              {activeZone.photoDataUrl && (
                <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
                  <img
                    src={activeZone.photoDataUrl}
                    alt={`Photo du meuble ${activeZone.nom}`}
                    className="max-h-48 w-full object-cover"
                  />
                </div>
              )}

              {/* Sorting rule */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                  <Layers className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                  <span>Règle de classement</span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {activeZone.regleClassement}
                </p>
                {activeZone.astuceStagiaire && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {activeZone.astuceStagiaire}
                  </p>
                )}
              </div>

              {/* Medications inside this zone */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                    Médicaments rangés ici ({activeZoneMeds.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => onAddMedicationInZone(activeZone.id)}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ajouter ici</span>
                  </button>
                </div>

                {activeZoneMeds.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Aucun médicament enregistré dans ce meuble pour l’instant.
                  </p>
                ) : (
                  <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                    {activeZoneMeds.map((med) => {
                      const isTargetMed = highlightedTarget?.medicationId === med.id;
                      return (
                        <button
                          key={med.id}
                          type="button"
                          onClick={() => onSelectMedication(med)}
                          className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.99] ${
                            isTargetMed
                              ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20 dark:border-emerald-400 dark:bg-emerald-950/40'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="truncate text-sm font-extrabold text-slate-950 dark:text-white">
                                {med.nomCommercial}
                              </span>
                              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                                {med.dosage}
                              </span>
                            </div>
                            <p className="mt-0.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                              {med.emplacementExact}
                            </p>
                          </div>

                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
        </>
      )}

      {/* 3D Structure Adjustment Modal */}
      <Layout3DStructureModal
        isOpen={isStructureModalOpen}
        layout={layout3d}
        zones={sortedZones}
        onClose={() => setIsStructureModalOpen(false)}
        onSave={onUpdateLayout3D}
      />
    </div>
  );
}
