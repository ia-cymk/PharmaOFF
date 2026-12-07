import { useEffect, useState, type FormEvent } from 'react';
import { RotateCcw, Save, SlidersHorizontal, X } from 'lucide-react';
import {
  applyLayoutStructureParams,
  cloneDefault3DLayout,
  getGridCabinetShelvesCount,
  isGridCabinetUnit,
  type Furniture3DUnit,
  type Pharmacy3DLayoutConfig,
} from '../data/pharmacy3dLayout';
import type { Zone } from '../data/pharmacyData';

interface Layout3DStructureModalProps {
  isOpen: boolean;
  layout: Pharmacy3DLayoutConfig;
  zones: Zone[];
  onClose: () => void;
  onSave: (nextLayout: Pharmacy3DLayoutConfig) => void;
}

export function Layout3DStructureModal({
  isOpen,
  layout,
  zones,
  onClose,
  onSave,
}: Layout3DStructureModalProps) {
  const [paraDrawers, setParaDrawers] = useState<4 | 5>(layout.parapharmacieDrawers);
  const [placardsShelves, setPlacardsShelves] = useState<6 | 7>(layout.placardsShelves);
  const [tableauxShelves, setTableauxShelves] = useState<4 | 5>(layout.tableauxShelves ?? 5);
  const [frigoShelves, setFrigoShelves] = useState<3 | 4 | 5>(layout.frigoShelves ?? 4);
  const [unitsDraft, setUnitsDraft] = useState<Furniture3DUnit[]>(layout.units);

  useEffect(() => {
    if (!isOpen) return;
    setParaDrawers(layout.parapharmacieDrawers);
    setPlacardsShelves(layout.placardsShelves);
    setTableauxShelves(layout.tableauxShelves ?? 5);
    setFrigoShelves(layout.frigoShelves ?? 4);
    setUnitsDraft(
      layout.units.map((u) => ({
        ...u,
        position: { ...u.position },
        dimensions: { ...u.dimensions },
      }))
    );
  }, [isOpen, layout]);

  if (!isOpen) return null;

  const sortedZones = [...zones].sort((a, b) => a.ordre - b.ordre);

  const handleUnitChange = (
    unitId: string,
    patch: Partial<Pick<Furniture3DUnit, 'name' | 'zoneId' | 'sortingRule'>>
  ) => {
    setUnitsDraft((curr) =>
      curr.map((u) => {
        if (u.id !== unitId) return u;
        const nextName = patch.name !== undefined ? patch.name : u.name;
        const nextVisualColor =
          patch.zoneId !== undefined
            ? u.id === 'placard-2-droite-face-droite' && patch.zoneId === 'pommades'
              ? '#B45309'
              : u.id === 'arriere-gauche-arriere' && patch.zoneId === 'collyres'
              ? '#06B6D4'
              : u.id === 'tableaux' && patch.zoneId === 'tableaux'
              ? '#DC2626'
              : u.id === 'frigo' && patch.zoneId === 'frigo'
              ? '#0284C7'
              : undefined
            : u.visualColor;
        return {
          ...u,
          ...patch,
          visualColor: nextVisualColor,
          shortLabel: nextName.trim().slice(0, 14) || u.shortLabel,
        };
      })
    );
  };

  const handleReset3DDefaults = () => {
    const defaults = cloneDefault3DLayout();
    setParaDrawers(defaults.parapharmacieDrawers);
    setPlacardsShelves(defaults.placardsShelves);
    setTableauxShelves(defaults.tableauxShelves);
    setFrigoShelves(defaults.frigoShelves);
    setUnitsDraft(defaults.units);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanedUnits = unitsDraft.map((u) => ({
      ...u,
      name: u.name.trim() || u.shortLabel,
      sortingRule: u.sortingRule.trim() || 'Classement officinal',
    }));

    const nextLayout = applyLayoutStructureParams(
      {
        version: 7,
        parapharmacieDrawers: paraDrawers,
        placardsShelves,
        tableauxShelves,
        frigoShelves,
        units: cleanedUnits,
      },
      {
        parapharmacieDrawers: paraDrawers,
        placardsShelves,
        tableauxShelves,
        frigoShelves,
      }
    );

    onSave(nextLayout);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ajuster la structure de la maquette 3D"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Fermer la fenêtre de structure 3D"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-[#131C2B]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal
              className="h-5 w-5 shrink-0 text-[#047857] dark:text-emerald-400"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
                Ajuster la structure 3D
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Modifiez les tiroirs de la parapharmacie, les étages des placards et les zones.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="space-y-5 overflow-y-auto p-5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-[11px] font-semibold leading-relaxed text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-100">
            Grilles fixes 4 colonnes (Gauche 1 → Droite 4) : 7×4 (28 cases Collyres) sur la Face Arrière du Bloc Arrière-Gauche, et 9×4 (36 cases) sur Placard 1-Gauche &amp; Placard 2-Droite (Face Droite).
          </div>

          {/* Quick Structural Dimensions */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                Tiroirs Parapharmacie (bas)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                Sous le plateau bas et les 5 étagères verre (6 niveaux)
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {([4, 5] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={paraDrawers === count}
                    onClick={() => setParaDrawers(count)}
                    className={`min-h-[42px] rounded-xl border-2 font-mono text-xs font-bold tabular-nums transition-colors ${
                      paraDrawers === count
                        ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                    }`}
                  >
                    {count} tiroirs
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                Étages des placards standard (3 faces)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                Placard 1-Droite &amp; Allée 2 (les 3 meubles 9×4 gardent 9 étagères × 4 colonnes)
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {([6, 7] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={placardsShelves === count}
                    onClick={() => setPlacardsShelves(count)}
                    className={`min-h-[42px] rounded-xl border-2 font-mono text-xs font-bold tabular-nums transition-colors ${
                      placardsShelves === count
                        ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                    }`}
                  >
                    {count} étages
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/20">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                Étagères Armoire Tableaux
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                Zone réglementée derrière Placard 1-Gauche
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                {([4, 5] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={tableauxShelves === count}
                    onClick={() => setTableauxShelves(count)}
                    className={`min-h-[42px] rounded-xl border-2 font-mono text-xs font-bold tabular-nums transition-colors ${
                      tableauxShelves === count
                        ? 'border-[#DC2626] bg-[#DC2626] text-white dark:border-rose-400 dark:bg-rose-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                    }`}
                  >
                    {count} étagères
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-sky-200/80 bg-sky-50/50 p-3.5 dark:border-sky-900/50 dark:bg-sky-950/20">
              <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                Clayettes Frigo (2–8 °C)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                Chaîne du froid derrière l’Armoire Tableaux
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2">
                {([3, 4, 5] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={frigoShelves === count}
                    onClick={() => setFrigoShelves(count)}
                    className={`min-h-[42px] rounded-xl border-2 font-mono text-xs font-bold tabular-nums transition-colors ${
                      frigoShelves === count
                        ? 'border-[#0284C7] bg-[#0284C7] text-white dark:border-sky-400 dark:bg-sky-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200'
                    }`}
                  >
                    {count} clayettes
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Furniture Names & Assigned Zones */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
                Nom et zone de chaque meuble ({unitsDraft.length})
              </h3>
              <button
                type="button"
                onClick={handleReset3DDefaults}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Défauts 3D</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {unitsDraft.map((unit) => {
                const linkedZone = sortedZones.find((z) => z.id === unit.zoneId);
                return (
                  <div
                    key={unit.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`unit-name-${unit.id}`}
                          className="mb-1 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-400"
                        >
                          <span>Nom du meuble</span>
                          {isGridCabinetUnit(unit) && (
                            <span className="font-mono text-[10px] font-extrabold text-[#047857] tabular-nums dark:text-emerald-400">
                              {getGridCabinetShelvesCount(unit)}×4 (
                              {getGridCabinetShelvesCount(unit) * 4} cases)
                            </span>
                          )}
                        </label>
                        <input
                          id={`unit-name-${unit.id}`}
                          type="text"
                          value={unit.name}
                          onChange={(e) =>
                            handleUnitChange(unit.id, { name: e.target.value })
                          }
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`unit-zone-${unit.id}`}
                          className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-400"
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-xs"
                            style={{ backgroundColor: linkedZone?.couleur ?? '#334155' }}
                            aria-hidden="true"
                          />
                          <span>Zone attribuée</span>
                        </label>
                        <select
                          id={`unit-zone-${unit.id}`}
                          value={unit.zoneId}
                          onChange={(e) =>
                            handleUnitChange(unit.id, { zoneId: e.target.value })
                          }
                          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                        >
                          {sortedZones.map((z) => (
                            <option key={z.id} value={z.id}>
                              {z.nom}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center gap-2.5 border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C2B]">
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="flex h-11 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-[#047857] text-sm font-bold text-white transition-transform hover:bg-[#065F46] active:scale-[0.98]"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Appliquer à la maquette 3D</span>
          </button>
        </div>
      </form>
    </div>
  );
}
