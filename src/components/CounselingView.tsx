import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  ChevronRight,
  ClipboardList,
  HeartPulse,
  HelpCircle,
  MapPin,
  Pill,
  ShieldAlert,
} from 'lucide-react';
import type { CounterMotive } from '../data/counselingData';
import type { Medication, Zone } from '../data/pharmacyData';
import { CounterToolsView } from './CounterToolsView';

export type CounselingSubTab = 'protocols' | 'tools';

interface CounselingViewProps {
  motives: CounterMotive[];
  medicationsById: Record<string, Medication>;
  zonesById: Record<string, Zone>;
  selectedMotiveId: string;
  showMobileDetail: boolean;
  onSelectMotive: (motiveId: string) => void;
  onBackToMotives: () => void;
  onOpenMedication: (medication: Medication) => void;
  onAttachMedicationPhoto?: (medicationId: string, photoDataUrl: string) => void;
  onAttachZonePhoto?: (zoneId: string, photoDataUrl: string) => void;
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
    <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/90 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#121A26]">
      {/* Motive Header */}
      <div className="p-5 sm:px-6">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
          {motive.titre}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{motive.sousTitre}</p>
      </div>

      {/* 1. 3 questions clés */}
      <section aria-label="3 questions clés à poser" className="p-5 sm:px-6">
        <div className="mb-3 flex items-center gap-2">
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
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-50 font-mono text-xs font-bold text-[#047857] tabular-nums dark:bg-emerald-950/60 dark:text-emerald-300">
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
        className="bg-rose-50/70 p-5 sm:px-6 dark:bg-rose-950/25"
      >
        <div className="mb-2.5 flex items-center gap-2 text-rose-950 dark:text-rose-200">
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
              <span aria-hidden="true" className="mt-0.5 font-bold text-rose-700 dark:text-rose-300">
                •
              </span>
              <span>{flag}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Options en rayon */}
      <section aria-label="Options en rayon" className="p-5 sm:px-6">
        <div className="mb-3 flex items-center gap-2">
          <Pill className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
            En rayon
          </h3>
        </div>
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/90 dark:divide-slate-800 dark:border-slate-800">
          {motive.optionsDelivrance.map((option) => {
            const med = medicationsById[option.medicationId];
            if (!med) return null;
            const zone = zonesById[med.zoneId];

            return (
              <button
                key={med.id}
                type="button"
                onClick={() => onOpenMedication(med)}
                className="group flex min-h-[64px] w-full items-stretch justify-between gap-3 bg-white text-left transition-colors hover:bg-slate-50 active:bg-slate-100/70 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#047857] dark:bg-[#121A26] dark:hover:bg-slate-800/40"
              >
                {zone && (
                  <span
                    aria-hidden="true"
                    className="w-1 shrink-0"
                    style={{ backgroundColor: zone.couleur }}
                  />
                )}

                <div className="min-w-0 flex-1 py-3 pl-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-base font-extrabold text-slate-950 dark:text-white">
                      {med.nomCommercial}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-400">
                      {med.dosage}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {med.dci}
                  </p>

                  <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
                    {option.precision}
                  </p>

                  {zone && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                      <span
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-bold"
                        style={{ backgroundColor: zone.couleur, color: zone.couleurTexte }}
                      >
                        <MapPin className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                        <span>{zone.nomCourt}</span>
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        {med.emplacementExact}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center pr-3.5">
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#047857] transition-transform group-hover:translate-x-0.5 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Conseils hygiéno-diététiques */}
      <section aria-label="Conseils pratiques" className="p-5 sm:px-6">
        <div className="mb-2 flex items-center gap-2">
          <HeartPulse
            className="h-4 w-4 text-slate-600 dark:text-slate-400"
            aria-hidden="true"
          />
          <h3 className="text-sm font-extrabold text-slate-950 dark:text-white">
            Conseils pratiques au comptoir
          </h3>
        </div>
        <ul className="space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {motive.conseilsHygienoDietetiques.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span aria-hidden="true" className="mt-0.5 text-slate-400">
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
  onAttachMedicationPhoto,
  onAttachZonePhoto,
}: CounselingViewProps) {
  const [subTab, setSubTab] = useState<CounselingSubTab>('protocols');
  const activeMotive = motives.find((m) => m.id === selectedMotiveId) ?? motives[0];
  const medicationsList = Object.values(medicationsById);
  const zonesList = Object.values(zonesById);

  return (
    <div className="space-y-4">
      {/* Compact top header + Protocoles | Outils switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className={subTab === 'protocols' && showMobileDetail ? 'hidden lg:block' : 'block'}>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
            {subTab === 'protocols' ? 'Conseil comptoir' : 'Outils comptoir'}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {subTab === 'protocols'
              ? 'Motifs fréquents sans ordonnance : questions clés, signaux d’alerte et produits en rayon.'
              : 'Calculateurs rapides 100 % hors-ligne et compression photo locale.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Sous-onglets Comptoir"
          data-testid="counseling-subtab-switch"
          className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'protocols'}
            data-testid="counseling-tab-protocols"
            onClick={() => setSubTab('protocols')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-bold transition-colors ${
              subTab === 'protocols'
                ? 'bg-white text-slate-950 shadow-xs dark:bg-[#131C2B] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Protocoles</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'tools'}
            data-testid="counseling-tab-tools"
            onClick={() => setSubTab('tools')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-xs font-bold transition-colors ${
              subTab === 'tools'
                ? 'bg-[#047857] text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Outils</span>
          </button>
        </div>
      </div>

      {subTab === 'tools' ? (
        <CounterToolsView
          medications={medicationsList}
          zones={zonesList}
          onAttachMedicationPhoto={onAttachMedicationPhoto}
          onAttachZonePhoto={onAttachZonePhoto}
        />
      ) : (
        <>
          {showMobileDetail && (
            <div className="lg:hidden">
              <button
                type="button"
                onClick={onBackToMotives}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-slate-800 dark:bg-[#121A26] dark:text-white dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Tous les motifs ({motives.length})</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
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
                    className={`group flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#047857] ${
                      isSelected
                        ? 'border-[#047857] bg-white ring-2 ring-[#047857]/15 dark:border-emerald-400 dark:bg-[#121A26] dark:ring-emerald-400/20'
                        : 'border-slate-200/90 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#121A26] dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
                        {motive.titre}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                        {motive.sousTitre}
                      </p>
                      <p className="mt-1 font-mono text-[11px] font-semibold text-[#047857] tabular-nums dark:text-emerald-400">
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
        </>
      )}
    </div>
  );
}
