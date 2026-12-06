import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Baby,
  Box,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  FileCheck2,
  GitCompareArrows,
  HelpCircle,
  Map,
  MapPin,
  MessageSquareQuote,
  MessageSquareText,
  ShieldAlert,
  Snowflake,
  Thermometer,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import type {
  Medication,
  StatutGrossesse,
  Zone,
} from '../data/pharmacyData';
import { findSameDciEquivalents } from '../utils/fuzzySearch';

interface MedicationDetailContentProps {
  medication: Medication;
  zone: Zone;
  medications: Medication[];
  zonesById: Record<string, Zone>;
  onSelectMedication?: (medication: Medication) => void;
  onViewOnPlan?: (medication: Medication) => void;
  onViewIn3D?: (medication: Medication) => void;
  onEdit?: (medication: Medication) => void;
  onDelete?: (medicationId: string) => void;
  onClose?: () => void;
  showCloseButton?: boolean;
}

function getPregnancyTone(status: StatutGrossesse): string {
  switch (status) {
    case 'Autorisé':
      return 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100';
    case 'Prudence':
      return 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100';
    case 'Contre-indiqué':
      return 'border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-100';
  }
}

export function MedicationDetailContent({
  medication,
  zone,
  medications,
  zonesById,
  onSelectMedication,
  onViewOnPlan,
  onViewIn3D,
  onEdit,
  onDelete,
  onClose,
  showCloseButton = false,
}: MedicationDetailContentProps) {
  const [showEquivalents, setShowEquivalents] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Reset toggles when switching medication
  useEffect(() => {
    setShowEquivalents(false);
    setConfirmDelete(false);
  }, [medication.id]);

  const equivalents = useMemo(
    () => findSameDciEquivalents(medications, medication),
    [medications, medication]
  );

  const isColdChain = medication.frigo || zone.id === 'frigo';
  const requiresPrescription = medication.ordonnance !== 'Conseil / Libre';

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

        {/* Action Strip inside Location Header: Voir en 3D + Voir sur le plan + Modifier + Supprimer */}
        {(onViewIn3D || onViewOnPlan || onEdit || onDelete) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {onViewIn3D && (
              <button
                type="button"
                onClick={() => onViewIn3D(medication)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-extrabold text-slate-950 shadow-xs transition-transform active:scale-[0.98]"
              >
                <Box className="h-3.5 w-3.5 text-[#047857]" aria-hidden="true" />
                <span>Voir en 3D</span>
              </button>
            )}
            {onViewOnPlan && (
              <button
                type="button"
                onClick={() => onViewOnPlan(medication)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-black/20 px-3 text-xs font-bold text-white transition-colors hover:bg-black/30"
              >
                <Map className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Plan 2D</span>
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(medication)}
                aria-label={`Modifier ${medication.nomCommercial}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-black/20 px-3 text-xs font-bold text-white transition-colors hover:bg-black/30"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Modifier</span>
              </button>
            )}
            {onDelete &&
              (confirmDelete ? (
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-black/30 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(medication.id);
                      setConfirmDelete(false);
                    }}
                    className="min-h-[32px] rounded-lg bg-rose-600 px-2.5 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Confirmer suppression
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[32px] rounded-lg px-2 text-xs font-semibold text-white/90 hover:bg-white/10"
                  >
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label={`Supprimer ${medication.nomCommercial}`}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-black/20 px-2.5 text-xs font-bold text-white/90 transition-colors hover:bg-rose-700/80"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Supprimer</span>
                </button>
              ))}
          </div>
        )}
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

        {/* 4 Quick Visual Alert Tiles */}
        <div
          aria-label="Alertes rapides de délivrance"
          className="grid grid-cols-2 gap-2"
        >
          {/* Moment de prise */}
          <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
            {medication.momentPrise === 'Pendant repas' ? (
              <Utensils
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-700 dark:text-slate-300"
                aria-hidden="true"
              />
            ) : (
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-700 dark:text-slate-300"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Moment de prise
              </p>
              <p className="text-xs font-extrabold text-slate-950 dark:text-white">
                {medication.momentPrise}
              </p>
            </div>
          </div>

          {/* Conservation / Frigo */}
          <div
            className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 ${
              isColdChain
                ? 'border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-100'
                : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-100'
            }`}
          >
            {isColdChain ? (
              <Snowflake
                className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300"
                aria-hidden="true"
              />
            ) : (
              <Thermometer
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-600 dark:text-slate-400"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold opacity-75">Conservation</p>
              <p className="text-xs font-extrabold">
                {isColdChain ? 'Frigo (2°C – 8°C)' : 'Temp. ambiante'}
              </p>
            </div>
          </div>

          {/* Grossesse */}
          <div
            className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 ${getPregnancyTone(
              medication.grossesse
            )}`}
          >
            <Baby className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold opacity-80">Grossesse</p>
              <p className="text-xs font-extrabold">{medication.grossesse}</p>
            </div>
          </div>

          {/* Ordonnance / Tableau A */}
          <div
            className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 ${
              requiresPrescription
                ? 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-100'
                : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-100'
            }`}
          >
            <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold opacity-80">Délivrance</p>
              <p className="text-xs font-extrabold leading-tight">
                {medication.ordonnance}
              </p>
            </div>
          </div>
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
              <Snowflake
                className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
            )}
            <span>{medication.regleParticuliere}</span>
          </div>
        )}

        {/* Quoi dire au patient */}
        <section aria-label="Quoi dire au patient">
          <div className="mb-2.5 flex items-center gap-2">
            <MessageSquareText
              className="h-4 w-4 text-[#047857] dark:text-emerald-400"
              aria-hidden="true"
            />
            <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
              Quoi dire au patient
            </h3>
          </div>

          <ul className="space-y-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857] dark:bg-emerald-400"
              />
              <div>
                <span className="font-bold text-slate-950 dark:text-white">
                  Posologie usuelle :{' '}
                </span>
                <span>{medication.posologie}</span>
              </div>
            </li>

            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857] dark:bg-emerald-400"
              />
              <div>
                <span className="font-bold text-slate-950 dark:text-white">
                  Durée & règles de prise :{' '}
                </span>
                <span>{medication.dureeEtRegles}</span>
              </div>
            </li>

            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#047857] dark:bg-emerald-400"
              />
              <div>
                <span className="font-bold text-slate-950 dark:text-white">
                  Effets indésirables fréquents :{' '}
                </span>
                <span>{medication.effetsIndesirables}</span>
              </div>
            </li>
          </ul>

          {/* Phrase type au comptoir (FR / Darija) */}
          <div className="mt-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/70 dark:bg-emerald-950/30">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-300">
              <MessageSquareQuote className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Phrase type au comptoir (FR / Darija)</span>
            </div>
            <div className="space-y-2 text-sm leading-snug">
              <div className="grid grid-cols-[46px_1fr] items-baseline gap-x-2">
                <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  FR
                </span>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {medication.phraseComptoir.fr}
                </p>
              </div>
              <div className="grid grid-cols-[46px_1fr] items-baseline gap-x-2 border-t border-emerald-200/80 pt-2 dark:border-emerald-900/70">
                <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  Darija
                </span>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {medication.phraseComptoir.darija}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Médicaments équivalents / Même DCI */}
        <section
          aria-label="Médicaments équivalents même DCI"
          className="border-t border-slate-100 pt-4 dark:border-slate-800"
        >
          <button
            type="button"
            aria-expanded={showEquivalents}
            onClick={() => setShowEquivalents((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-[13px] font-bold text-slate-900 transition-colors hover:bg-slate-100 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] sm:text-sm dark:border-slate-700 dark:bg-slate-900/80 dark:text-white dark:hover:bg-slate-800"
          >
            <span className="flex items-center gap-2 min-w-0">
              <GitCompareArrows
                className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">Médicaments équivalents / Même DCI</span>
              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                ({equivalents.length})
              </span>
            </span>
            {showEquivalents ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            )}
          </button>

          {showEquivalents && (
            <div className="mt-2.5 space-y-2">
              {equivalents.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300">
                  Aucun autre équivalent contenant{' '}
                  <span className="font-bold text-slate-900 dark:text-white">
                    {medication.dci}
                  </span>{' '}
                  n’est enregistré dans cette base de démonstration. Cherchez cette DCI
                  dans le logiciel de l’officine en cas de rupture.
                </p>
              ) : (
                equivalents.map((eq) => {
                  const eqZone = zonesById[eq.zoneId];
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => onSelectMedication?.(eq)}
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/80"
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-extrabold text-slate-950 dark:text-white">
                            {eq.nomCommercial}
                          </span>
                          <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-400">
                            {eq.dosage}
                          </span>
                        </div>
                        {eqZone && (
                          <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                            <span
                              className="mr-1.5 inline-block h-2 w-2 rounded-xs align-middle"
                              style={{ backgroundColor: eqZone.couleur }}
                              aria-hidden="true"
                            />
                            <span className="font-semibold">{eqZone.nom}</span>
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono">{eq.emplacementExact}</span>
                          </p>
                        )}
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              )}
            </div>
          )}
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
  medications: Medication[];
  zonesById: Record<string, Zone>;
  onSelectMedication?: (medication: Medication) => void;
  onViewOnPlan?: (medication: Medication) => void;
  onViewIn3D?: (medication: Medication) => void;
  onEdit?: (medication: Medication) => void;
  onDelete?: (medicationId: string) => void;
  onClose: () => void;
  showOnDesktop?: boolean;
}

export function MobileMedicationSheet({
  medication,
  zone,
  medications,
  zonesById,
  onSelectMedication,
  onViewOnPlan,
  onViewIn3D,
  onEdit,
  onDelete,
  onClose,
  showOnDesktop = false,
}: MobileMedicationSheetProps) {
  if (!medication || !zone) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Fiche comptoir : ${medication.nomCommercial}`}
      className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4 ${
        showOnDesktop ? '' : 'lg:hidden'
      }`}
    >
      <button
        type="button"
        aria-label="Fermer en touchant l’arrière-plan"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative z-10 flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#131C2B] sm:rounded-3xl">
        {/* Grab handle on mobile */}
        <div className="flex justify-center bg-white py-2.5 dark:bg-[#131C2B] sm:hidden">
          <div className="h-1.5 w-11 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto">
          <MedicationDetailContent
            medication={medication}
            zone={zone}
            medications={medications}
            zonesById={zonesById}
            onSelectMedication={onSelectMedication}
            onViewOnPlan={onViewOnPlan}
            onViewIn3D={onViewIn3D}
            onEdit={onEdit}
            onDelete={onDelete}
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
