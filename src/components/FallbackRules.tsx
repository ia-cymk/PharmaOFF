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
      aria-label="Règles de secours : où chercher par défaut"
      className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B] sm:p-6"
    >
      {/* Cross-zone helper if the drug actually exists under another filter */}
      {hasOtherZoneMatches && activeZoneName && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 dark:border-emerald-800/70 dark:bg-emerald-950/40">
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
                n’est pas encore répertorié dans la base. Localisez le meuble probable en 3D ou
                ajoutez-le en 10 secondes.
              </>
            ) : (
              'Sélectionnez la catégorie du médicament pour afficher sa zone et sa règle de classement.'
            )}
          </p>
        </div>
      </div>

      {/* Direct 3D Fallback Shortcut + "+ Ajouter ce médicament" */}
      {(onLocateFallbackIn3D || onQuickAddFromQuery) && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/70 dark:bg-emerald-950/35">
          {onLocateFallbackIn3D && (
            <button
              type="button"
              onClick={() => onLocateFallbackIn3D(selectedFallbackZoneId)}
              data-testid="fallback-locate-3d-btn"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-xs font-extrabold text-white shadow-xs transition-transform hover:bg-[#065F46] active:scale-[0.98] sm:flex-initial sm:text-sm"
            >
              <Box className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Localiser par règle de secours (A–Z / Forme)</span>
            </button>
          )}

          {onQuickAddFromQuery && probableZone && (
            <button
              type="button"
              onClick={() => onQuickAddFromQuery(query.trim(), probableZone.id)}
              data-testid="fallback-quick-add-btn"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border-2 border-slate-300 bg-white px-4 text-xs font-extrabold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 sm:text-sm"
            >
              <Plus className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
              <span>+ Ajouter ce médicament</span>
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
              className={`flex min-h-[64px] flex-col items-start justify-center rounded-xl border px-3.5 py-3 text-left transition-all active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                isSelected
                  ? 'shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/70 dark:text-white dark:hover:border-slate-700 dark:hover:bg-slate-900'
              }`}
            >
              <span className="text-sm font-extrabold tracking-tight">{zone.nomCourt}</span>
              <span
                className={`mt-0.5 line-clamp-1 text-xs font-medium ${
                  isSelected ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'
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
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/80">
          <div
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            style={{ backgroundColor: selectedZone.couleur, color: selectedZone.couleurTexte }}
          >
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="text-base font-extrabold">{selectedZone.nom}</span>
            </div>
            <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-950 dark:bg-slate-950 dark:text-white">
              {selectedZone.regleClassement}
            </span>
          </div>

          <div className="space-y-4 p-4">
            {/* Dynamic alphabetical letter instruction */}
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 dark:border-slate-700 dark:bg-[#131C2B]">
              <p className="text-sm font-extrabold text-slate-950 dark:text-white">
                {getAlphabeticalGuidance(selectedZone, query)}
              </p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Emplacement physique :{' '}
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
