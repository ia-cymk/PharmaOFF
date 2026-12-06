import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  HeartPulse,
  HelpCircle,
  MapPin,
  Pill,
  ShieldAlert,
} from 'lucide-react';
import type { CounterMotive } from '../data/counselingData';
import type { Medication, Zone } from '../data/pharmacyData';

interface CounselingViewProps {
  motives: CounterMotive[];
  medicationsById: Record<string, Medication>;
  zonesById: Record<string, Zone>;
  selectedMotiveId: string;
  showMobileDetail: boolean;
  onSelectMotive: (motiveId: string) => void;
  onBackToMotives: () => void;
  onOpenMedication: (medication: Medication) => void;
}

function MotiveProtocol({
  motive,
  medicationsById,
  zonesById,
  onOpenMedication,
}: {
  motive: CounterMotive;
  medicationsById: Record<string, Medication>;
  zonesById: Record<string, Zone>;
  onOpenMedication: (medication: Medication) => void;
}) {
  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B] sm:p-6">
      {/* Motive Header */}
      <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
          {motive.titre}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{motive.sousTitre}</p>
      </div>

      {/* 1. 3 questions clés */}
      <section aria-label="3 questions clés à poser">
        <div className="mb-2.5 flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
            3 questions clés avant de délivrer
          </h3>
        </div>
        <ol className="space-y-2.5">
          {motive.questionsCles.map((question, idx) => (
            <li
              key={question}
              className="flex items-start gap-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-100 font-mono text-xs font-bold text-emerald-900 tabular-nums dark:bg-emerald-950 dark:text-emerald-300">
                {idx + 1}
              </span>
              <span>{question}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* 2. Drapeaux rouges */}
      <section
        aria-label="Drapeaux rouges : quand orienter vers le médecin"
        className="rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/70 dark:bg-rose-950/35"
      >
        <div className="mb-2 flex items-center gap-2 text-rose-950 dark:text-rose-200">
          <ShieldAlert
            className="h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300"
            aria-hidden="true"
          />
          <h3 className="text-sm font-extrabold">
            Drapeaux rouges — Orienter vers le médecin
          </h3>
        </div>
        <ul className="space-y-1.5 text-sm leading-snug text-rose-950 dark:text-rose-100">
          {motive.drapeauxRouges.map((flag) => (
            <li key={flag} className="flex items-start gap-2">
              <span aria-hidden="true" className="mt-1 font-bold text-rose-700 dark:text-rose-300">
                •
              </span>
              <span>{flag}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Options de délivrance liées aux médicaments de la base */}
      <section aria-label="Options de délivrance en rayon">
        <div className="mb-2.5 flex items-center gap-2">
          <Pill className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
            Options de délivrance (cliquer pour localiser)
          </h3>
        </div>
        <div className="space-y-2.5">
          {motive.optionsDelivrance.map((option) => {
            const med = medicationsById[option.medicationId];
            if (!med) return null;
            const zone = zonesById[med.zoneId];

            return (
              <button
                key={med.id}
                type="button"
                onClick={() => onOpenMedication(med)}
                className="group flex min-h-[64px] w-full items-center justify-between gap-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-left transition-all hover:border-slate-300 hover:bg-white active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-slate-700 dark:hover:bg-slate-900"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-base font-extrabold text-slate-950 dark:text-white">
                      {med.nomCommercial}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-400">
                      {med.dosage}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {med.dci}
                  </p>

                  <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {option.precision}
                  </p>

                  {zone && (
                    <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 text-xs font-bold">
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-white"
                        style={{ backgroundColor: zone.couleur }}
                      >
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{zone.nomCourt}</span>
                      </span>
                      <span className="font-mono text-slate-900 dark:text-slate-100">
                        {med.emplacementExact}
                      </span>
                    </div>
                  )}
                </div>

                <ArrowRight
                  className="h-5 w-5 shrink-0 text-[#047857] transition-transform group-hover:translate-x-0.5 dark:text-emerald-400"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Conseils hygiéno-diététiques rapides */}
      <section
        aria-label="Conseils hygiéno-diététiques rapides"
        className="border-t border-slate-100 pt-4 dark:border-slate-800"
      >
        <div className="mb-2 flex items-center gap-2">
          <HeartPulse
            className="h-4 w-4 text-slate-700 dark:text-slate-300"
            aria-hidden="true"
          />
          <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
            Conseils hygiéno-diététiques rapides
          </h3>
        </div>
        <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {motive.conseilsHygienoDietetiques.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span aria-hidden="true" className="mt-1 text-slate-400">
                –
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function CounselingView({
  motives,
  medicationsById,
  zonesById,
  selectedMotiveId,
  showMobileDetail,
  onSelectMotive,
  onBackToMotives,
  onOpenMedication,
}: CounselingViewProps) {
  const activeMotive = motives.find((m) => m.id === selectedMotiveId) ?? motives[0];

  return (
    <div className="space-y-4">
      {/* Intro heading */}
      <div className={showMobileDetail ? 'hidden lg:block' : 'block'}>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
          Conseil Comptoir sans ordonnance
        </h1>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Sélectionnez le motif du patient pour voir les questions clés, drapeaux rouges et
          produits en rayon.
        </p>
      </div>

      {/* Mobile Back Button when viewing a protocol */}
      {showMobileDetail && (
        <div className="lg:hidden">
          <button
            type="button"
            onClick={onBackToMotives}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-[#131C2B] dark:text-white dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Tous les motifs ({motives.length})</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Motives List (hidden on mobile when protocol detail is active) */}
        <div
          data-testid="counseling-motives-list"
          className={`${
            showMobileDetail ? 'hidden lg:grid' : 'grid'
          } grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1`}
        >
          {motives.map((motive) => {
            const isSelected = motive.id === activeMotive.id;

            return (
              <button
                key={motive.id}
                type="button"
                aria-current={isSelected ? 'true' : undefined}
                onClick={() => onSelectMotive(motive.id)}
                className={`group flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                  isSelected
                    ? 'border-[#047857] bg-white ring-2 ring-[#047857]/15 dark:border-emerald-400 dark:bg-[#131C2B] dark:ring-emerald-400/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#131C2B] dark:hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
                    {motive.titre}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                    {motive.sousTitre}
                  </p>
                  <p className="mt-1.5 font-mono text-[11px] font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
                    {motive.optionsDelivrance.length}{' '}
                    {motive.optionsDelivrance.length > 1
                      ? 'options en rayon'
                      : 'option en rayon'}
                  </p>
                </div>

                <ChevronRight
                  className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700 dark:group-hover:text-slate-200"
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Motive Protocol Pane (always shown on lg+, shown on mobile when selected) */}
        <div
          data-testid="counseling-protocol-pane"
          className={`${showMobileDetail ? 'block' : 'hidden lg:block'} lg:col-span-7`}
        >
          {activeMotive && (
            <MotiveProtocol
              motive={activeMotive}
              medicationsById={medicationsById}
              zonesById={zonesById}
              onOpenMedication={onOpenMedication}
            />
          )}
        </div>
      </div>
    </div>
  );
}
