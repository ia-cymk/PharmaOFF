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
  Star,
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
  isFavorite?: boolean;
  onToggleFavorite?: (medicationId: string) => void;
  onSelectMedication?: (medication: Medication) => void;
  onViewOnPlan?: (medication: Medication) => void;
  onViewIn3D?: (medication: Medication) => void;
  onEdit?: (medication: Medication) => void;
  onDelete?: (medicationId: string) => void;
  onClose?: () => void;
  showCloseButton?: boolean;
  actionsInBottomBar?: boolean;
}

function getPregnancyAccent(status: StatutGrossesse): string {
  switch (status) {
    case 'Autorisé':
      return 'text-emerald-800 dark:text-emerald-300';
    case 'Prudence':
      return 'text-amber-800 dark:text-amber-300';
    case 'Contre-indiqué':
      return 'text-rose-700 dark:text-rose-300';
  }
}

export function MedicationDetailContent({
  medication,
  zone,
  medications,
  zonesById,
  isFavorite = false,
  onToggleFavorite,
  onSelectMedication,
  onViewOnPlan,
  onViewIn3D,
  onEdit,
  onDelete,
  onClose,
  showCloseButton = false,
  actionsInBottomBar = false,
}: MedicationDetailContentProps) {
  const [showEquivalents, setShowEquivalents] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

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
      {/* Zone Color Top Accent Bar */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full shrink-0"
        style={{ backgroundColor: zone.couleur }}
      />

      {/* Clean Location & Utility Header */}
      <div className="border-b border-slate-100 px-5 pt-4 pb-3.5 dark:border-slate-800">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold"
                style={{ backgroundColor: zone.couleur, color: zone.couleurTexte }}
              >
                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{zone.nom}</span>
              </span>
            </div>

            <p className="mt-2 font-mono text-base font-bold tracking-tight text-slate-950 tabular-nums sm:text-lg dark:text-white">
              {medication.emplacementExact}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {zone.descriptionPhysique}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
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
                data-testid={`med-detail-favorite-${medication.id}`}
                className={`inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                  isFavorite
                    ? 'border-amber-300 bg-amber-50 text-amber-500 hover:bg-amber-100/80 dark:border-amber-500/40 dark:bg-amber-950/50 dark:text-amber-400 dark:hover:bg-amber-950/80'
                    : 'border-slate-200 bg-[#F6F7F9] text-slate-400 hover:border-amber-300 hover:bg-amber-50/50 hover:text-amber-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:border-amber-500/40 dark:hover:text-amber-400'
                }`}
              >
                <Star
                  className={`h-5 w-5 ${isFavorite ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}

            {showCloseButton && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer la fiche"
                className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F6F7F9] text-slate-700 transition-colors hover:bg-slate-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Utility / Map Actions */}
        {(onEdit || onDelete || (!actionsInBottomBar && (onViewIn3D || onViewOnPlan))) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {!actionsInBottomBar && onViewIn3D && (
              <button
                type="button"
                onClick={() => onViewIn3D(medication)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#065F46] active:scale-[0.98]"
              >
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Localiser en 3D</span>
              </button>
            )}
            {!actionsInBottomBar && onViewOnPlan && (
              <button
                type="button"
                onClick={() => onViewOnPlan(medication)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Map className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span>Plan 2D</span>
              </button>
            )}

            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(medication)}
                aria-label={`Modifier ${medication.nomCommercial}`}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Modifier</span>
              </button>
            )}

            {onDelete &&
              (confirmDelete ? (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 p-1 dark:border-rose-900 dark:bg-rose-950/50">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(medication.id);
                      setConfirmDelete(false);
                    }}
                    className="min-h-[32px] rounded-lg bg-rose-600 px-2.5 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Supprimer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[32px] rounded-lg px-2 text-xs font-semibold text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Annuler
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label={`Supprimer ${medication.nomCommercial}`}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-200 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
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
            <span className="font-mono text-sm font-semibold text-slate-600 tabular-nums dark:text-slate-300">
              {medication.dosage}
            </span>
          </div>
          <p className="mt-0.5 text-base font-semibold text-slate-700 dark:text-slate-300">
            {medication.dci}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            <span>{medication.formeGalenique}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{medication.classeTherapeutique}</span>
          </p>
        </div>

        {/* Optional Photo of Box / Shelf */}
        {medication.photoDataUrl && (
          <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
            <img
              src={medication.photoDataUrl}
              alt={`Photo de ${medication.nomCommercial} / rayon`}
              className="max-h-52 w-full object-cover"
            />
          </div>
        )}

        {/* Unified Hairline 2x2 Delivery Summary Strip (no 4-card clutter) */}
        <div
          aria-label="Points clés de délivrance"
          className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200/90 bg-slate-200/90 dark:border-slate-800 dark:bg-slate-800"
        >
          {/* Moment de prise */}
          <div className="flex items-start gap-2.5 bg-white p-3 dark:bg-[#121A26]">
            {medication.momentPrise === 'Pendant repas' ? (
              <Utensils
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
            ) : (
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Prise
              </p>
              <p className="text-xs font-bold text-slate-950 dark:text-white">
                {medication.momentPrise}
              </p>
            </div>
          </div>

          {/* Conservation */}
          <div className="flex items-start gap-2.5 bg-white p-3 dark:bg-[#121A26]">
            {isColdChain ? (
              <Snowflake
                className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300"
                aria-hidden="true"
              />
            ) : (
              <Thermometer
                className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Conservation
              </p>
              <p
                className={`text-xs font-bold ${
                  isColdChain
                    ? 'text-sky-800 dark:text-sky-300'
                    : 'text-slate-950 dark:text-white'
                }`}
              >
                {isColdChain ? 'Frigo (2°C – 8°C)' : 'Temp. ambiante'}
              </p>
            </div>
          </div>

          {/* Grossesse */}
          <div className="flex items-start gap-2.5 bg-white p-3 dark:bg-[#121A26]">
            <Baby
              className={`mt-0.5 h-4 w-4 shrink-0 ${getPregnancyAccent(medication.grossesse)}`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Grossesse
              </p>
              <p className={`text-xs font-bold ${getPregnancyAccent(medication.grossesse)}`}>
                {medication.grossesse}
              </p>
            </div>
          </div>

          {/* Délivrance */}
          <div className="flex items-start gap-2.5 bg-white p-3 dark:bg-[#121A26]">
            <FileCheck2
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                requiresPrescription
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Délivrance
              </p>
              <p
                className={`text-xs font-bold leading-tight ${
                  requiresPrescription
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {medication.ordonnance}
              </p>
            </div>
          </div>
        </div>

        {/* Special rule */}
        {medication.regleParticuliere && (
          <div
            className={`flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
              isColdChain
                ? 'bg-sky-50 text-sky-950 dark:bg-sky-950/45 dark:text-sky-100'
                : 'bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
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
            <span className="leading-snug">{medication.regleParticuliere}</span>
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

          <ul className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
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
                  Durée & prise :{' '}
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
                  Effets fréquents :{' '}
                </span>
                <span>{medication.effetsIndesirables}</span>
              </div>
            </li>
          </ul>

          {/* Phrase comptoir FR / Darija */}
          <div className="mt-4 rounded-xl bg-emerald-50/80 p-3.5 dark:bg-emerald-950/30">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300">
              <MessageSquareQuote className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Phrase comptoir (FR / Darija)</span>
            </div>
            <div className="space-y-2 text-sm leading-relaxed">
              <div className="grid grid-cols-[54px_1fr] items-baseline gap-x-2">
                <span className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  FR
                </span>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {medication.phraseComptoir.fr}
                </p>
              </div>
              <div className="grid grid-cols-[54px_1fr] items-baseline gap-x-2 border-t border-emerald-200/70 pt-2 dark:border-emerald-900/60">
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

        {/* Même molécule (DCI) */}
        <section
          aria-label="Même molécule (DCI)"
          className="border-t border-slate-100 pt-4 dark:border-slate-800"
        >
          <button
            type="button"
            aria-expanded={showEquivalents}
            onClick={() => setShowEquivalents((prev) => !prev)}
            className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl bg-[#F6F7F9] px-3.5 py-2.5 text-left text-sm font-bold text-slate-900 transition-colors hover:bg-slate-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
          >
            <span className="flex min-w-0 items-center gap-2">
              <GitCompareArrows
                className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                aria-hidden="true"
              />
              <span className="truncate">Même molécule (DCI)</span>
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
            <div className="mt-2 overflow-hidden rounded-xl border border-slate-200/90 divide-y divide-slate-100 dark:border-slate-800 dark:divide-slate-800">
              {equivalents.length === 0 ? (
                <p className="px-3.5 py-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Aucun autre équivalent contenant{' '}
                  <span className="font-bold text-slate-900 dark:text-white">
                    {medication.dci}
                  </span>{' '}
                  n’est enregistré ici. Vérifiez cette DCI dans votre logiciel en cas de rupture.
                </p>
              ) : (
                equivalents.map((eq) => {
                  const eqZone = zonesById[eq.zoneId];
                  return (
                    <button
                      key={eq.id}
                      type="button"
                      onClick={() => onSelectMedication?.(eq)}
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 bg-white px-3.5 py-2.5 text-left transition-colors hover:bg-slate-50 dark:bg-[#121A26] dark:hover:bg-slate-800/60"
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
                          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                            <span
                              className="mr-1.5 inline-block h-2 w-2 rounded-xs align-middle"
                              style={{ backgroundColor: eqZone.couleur }}
                              aria-hidden="true"
                            />
                            <span className="font-semibold">{eqZone.nomCourt}</span>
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
            aria-label="Questions avant délivrance"
            className="border-t border-slate-100 pt-4 dark:border-slate-800"
          >
            <div className="mb-2 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                À vérifier avant de délivrer
              </h3>
            </div>
            <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {medication.questionsPatient.map((question) => (
                <li key={question} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-0.5 text-slate-400">
                    –
                  </span>
                  <span>{question}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Point de vigilance */}
        {medication.alerteVigilance && (
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 px-3.5 py-3 text-sm text-rose-950 dark:bg-rose-950/40 dark:text-rose-100">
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
  isFavorite?: boolean;
  onToggleFavorite?: (medicationId: string) => void;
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
  isFavorite = false,
  onToggleFavorite,
  onSelectMedication,
  onViewOnPlan,
  onViewIn3D,
  onEdit,
  onDelete,
  onClose,
  showOnDesktop = false,
}: MobileMedicationSheetProps) {
  if (!medication || !zone) return null;

  const hasMapActions = Boolean(onViewIn3D || onViewOnPlan);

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
        aria-label="Fermer la fenêtre"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <div className="relative z-10 flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#121A26] sm:rounded-3xl">
        {/* Grab handle on mobile */}
        <div className="flex justify-center bg-white py-2 dark:bg-[#121A26] sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto">
          <MedicationDetailContent
            medication={medication}
            zone={zone}
            medications={medications}
            zonesById={zonesById}
            isFavorite={isFavorite}
            onToggleFavorite={onToggleFavorite}
            onSelectMedication={onSelectMedication}
            onViewOnPlan={onViewOnPlan}
            onViewIn3D={onViewIn3D}
            onEdit={onEdit}
            onDelete={onDelete}
            onClose={onClose}
            showCloseButton
            actionsInBottomBar={hasMapActions}
          />
        </div>

        {/* Thumb-zone bottom action bar: Primary 3D + Plan 2D */}
        <div className="flex items-center gap-2.5 border-t border-slate-200/90 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-[#121A26] sm:pb-3.5">
          {hasMapActions ? (
            <>
              {onViewOnPlan && (
                <button
                  type="button"
                  onClick={() => onViewOnPlan(medication)}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Map className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
                  <span>Plan 2D</span>
                </button>
              )}
              {onViewIn3D && (
                <button
                  type="button"
                  onClick={() => onViewIn3D(medication)}
                  className="inline-flex h-12 flex-[1.5] items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white transition-colors hover:bg-[#065F46] active:scale-[0.98]"
                >
                  <Box className="h-4 w-4" aria-hidden="true" />
                  <span>Localiser en 3D</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-slate-950 text-sm font-bold text-white transition-transform active:scale-[0.98] dark:bg-white dark:text-slate-950"
            >
              Fermer
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
