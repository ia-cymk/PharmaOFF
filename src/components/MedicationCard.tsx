import { AlertTriangle, Box, ChevronRight, MapPin, Snowflake, Star } from 'lucide-react';
import type { Medication, Zone } from '../data/pharmacyData';

interface MedicationCardProps {
  medication: Medication;
  zone: Zone;
  isSelected: boolean;
  isFavorite?: boolean;
  onSelect: (medication: Medication) => void;
  onViewIn3D?: (medication: Medication) => void;
  onToggleFavorite?: (medicationId: string) => void;
}

export function MedicationCard({
  medication,
  zone,
  isSelected,
  isFavorite = false,
  onSelect,
  onViewIn3D,
  onToggleFavorite,
}: MedicationCardProps) {
  const isColdChain = medication.frigo || zone.id === 'frigo';

  return (
    <article
      data-med-id={medication.id}
      className={`group flex w-full overflow-hidden rounded-2xl border bg-white text-left transition-colors dark:bg-[#121A26] ${
        isSelected
          ? 'border-[#047857] ring-2 ring-[#047857]/15 dark:border-emerald-400 dark:ring-emerald-400/20'
          : 'border-slate-200/90 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
      }`}
    >
      {/* Half-second scannable zone color spine */}
      <div
        aria-hidden="true"
        className="w-[5px] shrink-0"
        style={{ backgroundColor: zone.couleur }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Location Bar: Zone badge + Full-width location + Single 3D trigger */}
        <div className="flex items-center justify-between gap-2.5 border-b border-slate-100 px-3.5 py-2 dark:border-slate-800/80">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-tight whitespace-nowrap"
                style={{ backgroundColor: zone.couleur, color: zone.couleurTexte }}
              >
                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{zone.nomCourt}</span>
              </span>
            </div>
            <p className="mt-1 font-mono text-[13px] font-semibold leading-snug text-slate-900 tabular-nums dark:text-slate-100">
              {medication.emplacementExact}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(medication.id)}
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite
                    ? `Retirer ${medication.nomCommercial} des favoris comptoir`
                    : `Épingler ${medication.nomCommercial} en favori comptoir`
                }
                title={
                  isFavorite ? 'Retirer des favoris comptoir' : 'Épingler en favori comptoir'
                }
                data-testid={`med-card-favorite-${medication.id}`}
                className={`inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                  isFavorite
                    ? 'border-amber-300 bg-amber-50 text-amber-500 hover:bg-amber-100/80 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-400 dark:hover:bg-amber-950/80'
                    : 'border-slate-200 bg-[#F6F7F9] text-slate-400 hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-500 dark:hover:border-amber-500/40 dark:hover:text-amber-400'
                }`}
              >
                <Star
                  className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}

            {onViewIn3D && (
              <button
                type="button"
                onClick={() => onViewIn3D(medication)}
                aria-label={`Localiser ${medication.nomCommercial} en 3D (${zone.nom}, ${medication.emplacementExact})`}
                data-testid={`med-card-locate-3d-${medication.id}`}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#F6F7F9] px-3 text-xs font-bold text-slate-900 transition-colors hover:border-[#047857] hover:bg-emerald-50 hover:text-[#047857] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-emerald-400 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300"
              >
                <Box className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                <span>3D</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Card Body -> Opens Counter Counseling Sheet */}
        <button
          type="button"
          onClick={() => onSelect(medication)}
          aria-label={`Fiche conseil ${medication.nomCommercial} ${medication.dosage}, ${medication.dci}`}
          aria-current={isSelected ? 'true' : undefined}
          className="flex w-full flex-1 flex-col justify-between px-3.5 py-3 text-left transition-colors hover:bg-slate-50/70 active:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#047857] dark:hover:bg-slate-800/30 dark:active:bg-slate-800/50"
        >
          <div>
            <div className="flex items-baseline justify-between gap-2.5">
              <h2 className="text-[17px] font-extrabold tracking-tight text-slate-950 sm:text-lg dark:text-white">
                {medication.nomCommercial}
              </h2>
              <span className="shrink-0 font-mono text-[13px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                {medication.dosage}
              </span>
            </div>

            <p className="mt-0.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              {medication.dci}
            </p>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{medication.formeGalenique}</span>
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              <span>{medication.classeTherapeutique}</span>
            </p>

            {medication.regleParticuliere && (
              <div
                className={`mt-2.5 flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  isColdChain
                    ? 'bg-sky-50 text-sky-950 dark:bg-sky-950/50 dark:text-sky-100'
                    : 'bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
                }`}
              >
                {isColdChain ? (
                  <Snowflake
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-300"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300"
                    aria-hidden="true"
                  />
                )}
                <span className="leading-snug">{medication.regleParticuliere}</span>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
            <p className="min-w-0 flex-1 truncate text-xs text-slate-600 dark:text-slate-300">
              <span className="font-bold text-slate-800 dark:text-slate-100">Comptoir : </span>
              {medication.conseilComptoir[0]}
            </p>
            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-[#047857] dark:text-emerald-400">
              <span>Conseils</span>
              <ChevronRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </button>
      </div>
    </article>
  );
}
