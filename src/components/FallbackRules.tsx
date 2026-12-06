import { Box, Compass, Info, Layers, MapPin, Plus, RotateCcw } from 'lucide-react';
import type { Zone } from '../data/pharmacyData';
import { getAlphabeticalGuidance, inferProbableZoneId } from '../utils/fuzzySearch';

interface FallbackRulesProps {
  query: string;
  zones: Zone[];
  selectedFallbackZoneId: string | null;
  onSelectFallbackZone: (zoneId: string) => void;
  hasOtherZoneMatches: boolean;
  activeZoneName?: string;
  onResetZoneFilter: () => void;
  onClearSearch: () => void;
  onLocateFallbackIn3D?: (preferredZoneId: string | null) => void;
  onQuickAddFromQuery?: (query: string, zoneId: string) => void;
}

export function FallbackRules({
  query,
  zones,
  selectedFallbackZoneId,
  onSelectFallbackZone,
  hasOtherZoneMatches,
  activeZoneName,
  onResetZoneFilter,
  onClearSearch,
  onLocateFallbackIn3D,
  onQuickAddFromQuery,
}: FallbackRulesProps) {
  const inferredZoneId = inferProbableZoneId(query, zones);
  const effectiveZoneId = selectedFallbackZoneId ?? inferredZoneId;
  const selectedZone = zones.find((z) => z.id === selectedFallbackZoneId) ?? null;
  const probableZone = zones.find((z) => z.id === effectiveZoneId) ?? zones[0] ?? null;

  return (
    <section
      aria-label="Où chercher par défaut"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#121A26]"
    >
      {/* Cross-zone helper if the drug actually exists under another filter */}
      {hasOtherZoneMatches && activeZoneName && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3.5 dark:bg-emerald-950/40">
          <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
            Aucun résultat dans « {activeZoneName} », mais « {query} » existe dans une autre zone.
          </p>
          <button
            type="button"
            onClick={onResetZoneFilter}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#065F46] active:scale-[0.98]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Chercher dans Tous</span>
          </button>
        </div>
      )}

      {/* Main Fallback Header */}
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            Où chercher par défaut ?
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {query.trim() ? (
              <>
                <span className="font-bold text-slate-900 dark:text-white">« {query.trim()} »</span>{' '}
                n’est pas encore dans le catalogue. Localisez le meuble probable en 3D ou
                ajoutez-le directement.
              </>
            ) : (
              'Sélectionnez la catégorie du médicament pour afficher sa zone et sa règle de classement.'
            )}
          </p>
        </div>
      </div>

      {/* Direct 3D Fallback Shortcut + Add Medication */}
      {(onLocateFallbackIn3D || onQuickAddFromQuery) && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {onLocateFallbackIn3D && (
            <button
              type="button"
              onClick={() => onLocateFallbackIn3D(selectedFallbackZoneId)}
              data-testid="fallback-locate-3d-btn"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-xs font-bold text-white transition-colors hover:bg-[#065F46] active:scale-[0.98] sm:flex-initial sm:text-sm"
            >
              <Box className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Localiser le meuble en 3D</span>
            </button>
          )}

          {onQuickAddFromQuery && probableZone && (
            <button
              type="button"
              onClick={() => onQuickAddFromQuery(query.trim(), probableZone.id)}
              data-testid="fallback-quick-add-btn"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 sm:text-sm"
            >
              <Plus className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
              <span>
                {query.trim() ? `Ajouter « ${query.trim()} »` : 'Ajouter un médicament'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Large one-handed category buttons */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {zones.map((zone) => {
          const isSelected = zone.id === selectedFallbackZoneId;

          return (
            <button
              key={zone.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectFallbackZone(zone.id)}
              style={
                isSelected
                  ? {
                      backgroundColor: zone.couleur,
                      color: zone.couleurTexte,
                      borderColor: zone.couleur,
                    }
                  : undefined
              }
              className={`flex min-h-[64px] flex-col items-start justify-center rounded-xl border px-3.5 py-3 text-left transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                isSelected
                  ? 'shadow-xs'
                  : 'border-slate-200 bg-[#F6F7F9] text-slate-900 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/70 dark:text-white dark:hover:border-slate-700 dark:hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {!isSelected && (
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: zone.couleur }}
                  />
                )}
                <span className="text-sm font-extrabold tracking-tight">{zone.nomCourt}</span>
              </div>
              <span
                className={`mt-0.5 line-clamp-1 text-xs font-medium ${
                  isSelected ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {zone.exemplesFormes}
              </span>
            </button>
          );
        })}
      </div>

      {/* Immediate Zone Guidance Panel */}
      {selectedZone && (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/90 bg-[#F6F7F9] dark:border-slate-800 dark:bg-slate-900/70">
          <div
            className="h-1.5 w-full"
            style={{ backgroundColor: selectedZone.couleur }}
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#121A26]">
            <div className="flex items-center gap-2">
              <MapPin
                className="h-4 w-4 shrink-0"
                style={{ color: selectedZone.couleur }}
                aria-hidden="true"
              />
              <span className="text-base font-extrabold text-slate-950 dark:text-white">
                {selectedZone.nom}
              </span>
            </div>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {selectedZone.regleClassement}
            </span>
          </div>

          <div className="space-y-4 p-4">
            {/* Dynamic alphabetical letter instruction */}
            <div>
              <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                {getAlphabeticalGuidance(selectedZone, query)}
              </p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Emplacement :{' '}
                </span>
                {selectedZone.descriptionPhysique}
              </p>
            </div>

            {/* Shelves / drawers list */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Étagères et tiroirs de cette zone</span>
              </div>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {selectedZone.etageres.map((etagere) => (
                  <li key={etagere} className="flex items-start gap-2">
                    <span aria-hidden="true" className="text-slate-400">
                      •
                    </span>
                    <span>{etagere}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Intern tip */}
            <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#131C2B] dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
              <p>
                <span className="font-bold text-slate-900 dark:text-white">Astuce stagiaire : </span>
                {selectedZone.astuceStagiaire}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Clear search reset */}
      {query.trim().length > 0 && (
        <div className="mt-5 flex justify-end border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClearSearch}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Réinitialiser la recherche</span>
          </button>
        </div>
      )}
    </section>
  );
}
