import {
  AlertTriangle,
  HelpCircle,
  MapPin,
  MessageSquareText,
  ShieldAlert,
  Snowflake,
  X,
} from 'lucide-react';
import type { Medication, Zone } from '../data/pharmacyData';

interface MedicationDetailContentProps {
  medication: Medication;
  zone: Zone;
  onClose?: () => void;
  showCloseButton?: boolean;
}

export function MedicationDetailContent({
  medication,
  zone,
  onClose,
  showCloseButton = false,
}: MedicationDetailContentProps) {
  const isColdChain = zone.id === 'frigo';

  return (
    <div className="flex flex-col">
      {/* Top Location Header Block */}
      <div
        className="px-5 py-4"
        style={{ backgroundColor: zone.couleur, color: zone.couleurTexte }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white/90">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{zone.nom}</span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold tracking-tight text-white tabular-nums sm:text-xl">
              {medication.emplacementExact}
            </p>
          </div>

          {showCloseButton && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la fiche médicament"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/20 text-white transition-colors hover:bg-black/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="mt-2 text-xs leading-relaxed text-white/90">
          {zone.descriptionPhysique}
        </p>
      </div>

      {/* Main Content */}
      <div className="space-y-5 p-5">
        {/* Identity */}
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
              {medication.nomCommercial}
            </h2>
            <span className="font-mono text-sm font-semibold text-slate-700 tabular-nums dark:text-slate-300">
              {medication.dosage}
            </span>
          </div>
          <p className="mt-1 text-base font-semibold text-slate-700 dark:text-slate-300">
            {medication.dci}
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>{medication.formeGalenique}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{medication.classeTherapeutique}</span>
          </p>
        </div>

        {/* Special rule */}
        {medication.regleParticuliere && (
          <div
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-semibold ${
              isColdChain
                ? 'border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-100'
                : 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100'
            }`}
          >
            {isColdChain ? (
              <Snowflake className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden="true" />
            ) : (
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
            )}
            <span>{medication.regleParticuliere}</span>
          </div>
        )}

        {/* Quoi dire au patient au comptoir */}
        <section aria-label="Quoi dire au patient au comptoir">
          <div className="mb-2.5 flex items-center gap-2">
            <MessageSquareText
              className="h-4 w-4 text-[#047857] dark:text-emerald-400"
              aria-hidden="true"
            />
            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
              Quoi dire au patient au comptoir
            </h3>
          </div>
          <ol className="space-y-2.5">
            {medication.conseilComptoir.map((point, index) => (
              <li
                key={point}
                className="flex items-start gap-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-100 font-mono text-xs font-bold text-emerald-900 tabular-nums dark:bg-emerald-950 dark:text-emerald-300">
                  {index + 1}
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Questions réflexes */}
        {medication.questionsPatient.length > 0 && (
          <section
            aria-label="Questions réflexes à poser"
            className="border-t border-slate-100 pt-4 dark:border-slate-800"
          >
            <div className="mb-2 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-slate-600 dark:text-slate-400" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Questions réflexes avant délivrance
              </h3>
            </div>
            <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {medication.questionsPatient.map((question) => (
                <li key={question} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-1 text-slate-400">
                    –
                  </span>
                  <span>{question}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Vigilance Alert */}
        {medication.alerteVigilance && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-950 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-100">
            <ShieldAlert
              className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-bold text-rose-900 dark:text-rose-200">
                Point de vigilance
              </p>
              <p className="mt-0.5 text-sm leading-snug">{medication.alerteVigilance}</p>
            </div>
          </div>
        )}

        {/* Zone Rule Footnote */}
        <div className="border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <p>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Règle de la zone :
            </span>{' '}
            {zone.regleClassement}
          </p>
        </div>
      </div>
    </div>
  );
}

interface MobileMedicationSheetProps {
  medication: Medication | null;
  zone: Zone | null;
  onClose: () => void;
}

export function MobileMedicationSheet({
  medication,
  zone,
  onClose,
}: MobileMedicationSheetProps) {
  if (!medication || !zone) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Fiche comptoir : ${medication.nomCommercial}`}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs lg:hidden"
    >
      <button
        type="button"
        aria-label="Fermer en touchant l’arrière-plan"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative z-10 flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#131C2B]">
        {/* Grab handle */}
        <div className="flex justify-center bg-white py-2.5 dark:bg-[#131C2B]">
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto">
          <MedicationDetailContent
            medication={medication}
            zone={zone}
            onClose={onClose}
            showCloseButton
          />
        </div>

        {/* Thumb-zone bottom close action */}
        <div className="border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131C2B]">
          <button
            type="button"
            onClick={onClose}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white transition-transform active:scale-[0.98] dark:bg-white dark:text-slate-950"
          >
            Fermer la fiche
          </button>
        </div>
      </div>
    </div>
  );
}
