import { AlertTriangle, Box, ChevronRight, MapPin, Snowflake } from 'lucide-react';
import type { Medication, Zone } from '../data/pharmacyData';

interface MedicationCardProps {
  medication: Medication;
  zone: Zone;
  isSelected: boolean;
  onSelect: (medication: Medication) => void;
  onViewIn3D?: (medication: Medication) => void;
}

export function MedicationCard({
  medication,
  zone,
  isSelected,
  onSelect,
  onViewIn3D,
}: MedicationCardProps) {
  const isColdChain = zone.id === 'frigo';

  return (
    <article
      className={`group flex w-full flex-col overflow-hidden rounded-2xl border text-left transition-all ${
        isSelected
          ? 'border-slate-950 bg-white ring-2 ring-slate-950/15 dark:border-emerald-400 dark:bg-[#131C2B] dark:ring-emerald-400/20'
          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#131C2B] dark:hover:border-slate-700'
      }`}
    >
      {/* Main clickable card surface opening counseling details */}
      <button
        type="button"
        onClick={() => onSelect(medication)}
        aria-label={`${medication.nomCommercial} ${medication.dosage}, ${medication.dci}, ${zone.nom}, ${medication.emplacementExact}`}
        aria-current={isSelected ? 'true' : undefined}
        className="w-full flex-1 text-left transition-transform active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#047857]"
      >
        {/* High-visibility Zone Color Band + Highlighted Exact Shelf Location */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
          style={{ backgroundColor: zone.couleur, color: zone.couleurTexte }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <MapPin className="h-4 w-4 shrink-0 opacity-95" aria-hidden="true" />
            <span className="text-sm font-extrabold tracking-tight whitespace-nowrap">
              {zone.nom}
            </span>
          </div>

          <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-950 tabular-nums shadow-xs sm:text-[13px] dark:bg-slate-950 dark:text-white">
            {medication.emplacementExact}
          </span>
        </div>

        {/* Main Drug Identification & Counter Counseling Preview */}
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-xl">
              {medication.nomCommercial}
            </h2>
            <span className="font-mono text-sm font-semibold text-slate-700 tabular-nums shrink-0 dark:text-slate-300">
              {medication.dosage}
            </span>
          </div>

          <p className="mt-0.5 text-[15px] font-semibold text-slate-700 dark:text-slate-300">
            {medication.dci}
          </p>

          {/* Clean unboxed metadata (Zero-Pill discipline) */}
          <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{medication.formeGalenique}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{medication.classeTherapeutique}</span>
          </p>

          {/* Special rule alert (never color-only: icon + clear text) */}
          {medication.regleParticuliere && (
            <div
              className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                isColdChain
                  ? 'border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-100'
                  : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100'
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

          {/* Quick 1-line counter advice preview */}
          <p className="mt-3 truncate text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="font-bold text-slate-900 dark:text-white">Comptoir : </span>
            {medication.conseilComptoir[0]}
          </p>
        </div>
      </button>

      {/* Bottom Action Bar: Voir en 3D + Conseils */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2 dark:border-slate-800">
        {onViewIn3D ? (
          <button
            type="button"
            onClick={() => onViewIn3D(medication)}
            aria-label={`Voir ${medication.nomCommercial} en 3D`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100 active:scale-[0.98] dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
          >
            <Box className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Voir en 3D</span>
          </button>
        ) : (
          <span />
        )}

        <button
          type="button"
          onClick={() => onSelect(medication)}
          className="inline-flex min-h-[36px] items-center gap-0.5 rounded-lg px-2 text-xs font-bold text-[#047857] whitespace-nowrap transition-colors hover:bg-slate-50 dark:text-emerald-400 dark:hover:bg-slate-800"
        >
          <span>Conseils</span>
          <ChevronRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>
      </div>
    </article>
  );
}
