import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Baby,
  Camera,
  CheckCircle2,
  Download,
  ImageDown,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { Medication, Zone } from '../data/pharmacyData';
import {
  BOX_SIZE_SHORTCUTS,
  PEDIATRIC_PRESETS,
  PEDIATRIC_WEIGHT_CHIPS,
  calculatePediatricDose,
  calculateTreatmentBoxes,
  type PediatricPreset,
} from '../utils/counterCalculators';
import {
  compressImageFile,
  formatBytes,
  type CompressedImageResult,
} from '../utils/imageCompressor';

interface CounterToolsViewProps {
  medications: Medication[];
  zones: Zone[];
  onAttachMedicationPhoto?: (medicationId: string, photoDataUrl: string) => void;
  onAttachZonePhoto?: (zoneId: string, photoDataUrl: string) => void;
}

function formatNumberFr(value: number, maxDecimals: number = 1): string {
  if (!Number.isFinite(value)) return '0';
  const rounded =
    Math.round(value * 10 ** maxDecimals) / 10 ** maxDecimals;
  return rounded.toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

function parseLocaleDecimal(raw: string): number {
  const normalized = raw.replace(',', '.').trim();
  if (!normalized) return 0;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

export function CounterToolsView({
  medications,
  zones,
  onAttachMedicationPhoto,
  onAttachZonePhoto,
}: CounterToolsViewProps) {
  // --- 1. Pediatric Dosage State ---
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    PEDIATRIC_PRESETS[0].id
  );
  const [weightInput, setWeightInput] = useState<string>('15');
  const [mgPerKgInput, setMgPerKgInput] = useState<string>(
    String(PEDIATRIC_PRESETS[0].mgPerKgPerDay)
  );
  const [dosesPerDayInput, setDosesPerDayInput] = useState<string>(
    String(PEDIATRIC_PRESETS[0].dosesPerDay)
  );
  const [concentrationInput, setConcentrationInput] = useState<string>(
    String(PEDIATRIC_PRESETS[0].concentrationMgPer5Ml)
  );
  const [maxAdultInput, setMaxAdultInput] = useState<string>(
    String(PEDIATRIC_PRESETS[0].maxAdultMgPerDay)
  );

  const activePreset =
    PEDIATRIC_PRESETS.find((p) => p.id === selectedPresetId) ??
    PEDIATRIC_PRESETS[0];

  const handleSelectPreset = (preset: PediatricPreset) => {
    setSelectedPresetId(preset.id);
    setMgPerKgInput(String(preset.mgPerKgPerDay));
    setDosesPerDayInput(String(preset.dosesPerDay));
    setConcentrationInput(String(preset.concentrationMgPer5Ml));
    setMaxAdultInput(String(preset.maxAdultMgPerDay));
  };

  const weightKg = parseLocaleDecimal(weightInput);
  const mgPerKgPerDay = parseLocaleDecimal(mgPerKgInput);
  const dosesPerDay = parseLocaleDecimal(dosesPerDayInput);
  const concentrationMgPer5Ml = parseLocaleDecimal(concentrationInput);
  const maxAdultMgPerDay = parseLocaleDecimal(maxAdultInput);

  const pediatricResult = useMemo(
    () =>
      calculatePediatricDose({
        weightKg,
        mgPerKgPerDay,
        dosesPerDay,
        concentrationMgPer5Ml,
        maxAdultMgPerDay,
      }),
    [weightKg, mgPerKgPerDay, dosesPerDay, concentrationMgPer5Ml, maxAdultMgPerDay]
  );

  const adjustWeight = (delta: number) => {
    const next = Math.max(1, Math.min(150, Math.round((weightKg + delta) * 2) / 2));
    setWeightInput(String(next));
  };

  // --- 2. Treatment Duration & Boxes State ---
  const [unitsPerIntake, setUnitsPerIntake] = useState<number>(1);
  const [intakesPerDay, setIntakesPerDay] = useState<number>(3);
  const [durationDays, setDurationDays] = useState<number>(7);
  const [unitsPerBox, setUnitsPerBox] = useState<number>(20);

  const boxResult = useMemo(
    () =>
      calculateTreatmentBoxes({
        unitsPerIntake,
        intakesPerDay,
        durationDays,
        unitsPerBox,
      }),
    [unitsPerIntake, intakesPerDay, durationDays, unitsPerBox]
  );

  // --- 3. Local Photo Compressor State ---
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressError, setCompressError] = useState<string | null>(null);
  const [compressedResult, setCompressedResult] =
    useState<CompressedImageResult | null>(null);
  const [attachTargetType, setAttachTargetType] = useState<'med' | 'zone'>('med');
  const [selectedAttachMedId, setSelectedAttachMedId] = useState<string>(
    () => medications[0]?.id ?? ''
  );
  const [selectedAttachZoneId, setSelectedAttachZoneId] = useState<string>(
    () => zones[0]?.id ?? ''
  );
  const [attachSuccessMsg, setAttachSuccessMsg] = useState<string | null>(null);

  const sortedMedsForAttach = useMemo(
    () =>
      [...medications].sort((a, b) =>
        a.nomCommercial.localeCompare(b.nomCommercial, 'fr')
      ),
    [medications]
  );

  const sortedZonesForAttach = useMemo(
    () => [...zones].sort((a, b) => a.ordre - b.ordre),
    [zones]
  );

  const handleCompressPhotoChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setCompressError(null);
    setAttachSuccessMsg(null);
    setIsCompressing(true);

    try {
      const result = await compressImageFile(file);
      setCompressedResult(result);
    } catch (err) {
      setCompressError(
        err instanceof Error
          ? err.message
          : 'Impossible de compresser cette photo.'
      );
    } finally {
      setIsCompressing(false);
      event.target.value = '';
    }
  };

  const handleAttachPhoto = () => {
    if (!compressedResult) return;
    if (attachTargetType === 'med' && selectedAttachMedId && onAttachMedicationPhoto) {
      onAttachMedicationPhoto(selectedAttachMedId, compressedResult.dataUrl);
      const med = medications.find((m) => m.id === selectedAttachMedId);
      setAttachSuccessMsg(
        `Photo enregistrée sur ${med?.nomCommercial ?? 'la fiche médicament'}.`
      );
    } else if (
      attachTargetType === 'zone' &&
      selectedAttachZoneId &&
      onAttachZonePhoto
    ) {
      onAttachZonePhoto(selectedAttachZoneId, compressedResult.dataUrl);
      const z = zones.find((item) => item.id === selectedAttachZoneId);
      setAttachSuccessMsg(
        `Photo enregistrée sur le meuble ${z?.nomCourt ?? 'sélectionné'}.`
      );
    }
  };

  const savingsPct =
    compressedResult && compressedResult.originalSizeBytes > 0
      ? Math.max(
          0,
          Math.round(
            (1 -
              compressedResult.compressedSizeBytes /
                compressedResult.originalSizeBytes) *
              100
          )
        )
      : 0;

  return (
    <div data-testid="counter-tools-view" className="space-y-4">
      {/* One-handed mobile quick anchor bar */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 lg:hidden">
        <a
          href="#tool-pediatrie"
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 active:scale-[0.98] dark:border-slate-800 dark:bg-[#121A26] dark:text-slate-100"
        >
          <Baby className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <span>Posologie pédiatrique</span>
        </a>
        <a
          href="#tool-boites"
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 active:scale-[0.98] dark:border-slate-800 dark:bg-[#121A26] dark:text-slate-100"
        >
          <Package className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <span>Durée & boîtes</span>
        </a>
        <a
          href="#tool-photo"
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 active:scale-[0.98] dark:border-slate-800 dark:bg-[#121A26] dark:text-slate-100"
        >
          <Camera className="h-3.5 w-3.5 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <span>Compression photo</span>
        </a>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* ================================================================
            1. CALCULATEUR POSOLOGIE PÉDIATRIQUE (Poids -> Dose)
            ================================================================ */}
        <section
          id="tool-pediatrie"
          aria-labelledby="tool-pediatrie-title"
          data-testid="tool-pediatric-calculator"
          className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200/90 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-[#121A26]"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-400">
                <Baby className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="tool-pediatrie-title"
                  className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white"
                >
                  Posologie pédiatrique
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Poids → Dose par prise (mg & ml) et total 24 h
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setWeightInput('15');
                handleSelectPreset(PEDIATRIC_PRESETS[0]);
              }}
              aria-label="Réinitialiser le calculateur pédiatrique"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Réinit.</span>
            </button>
          </div>

          <div className="space-y-4 p-4 sm:p-5">
            {/* Weight quick selector + free entry */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="pediatric-weight-input"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Poids de l’enfant (kg)
                </label>
                <span className="font-mono text-xs font-bold text-[#047857] tabular-nums dark:text-emerald-400">
                  {weightKg > 0 ? `${formatNumberFr(weightKg, 1)} kg` : '—'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {PEDIATRIC_WEIGHT_CHIPS.map((w) => {
                  const isActive = weightKg === w;
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWeightInput(String(w))}
                      aria-pressed={isActive}
                      className={`min-h-[44px] rounded-xl border font-mono text-xs font-bold tabular-nums transition-colors active:scale-[0.97] ${
                        isActive
                          ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {w} kg
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustWeight(-1)}
                  aria-label="Diminuer le poids de 1 kg"
                  className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 transition-colors hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="relative flex-1">
                  <input
                    id="pediatric-weight-input"
                    type="text"
                    inputMode="decimal"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    placeholder="Poids libre..."
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-10 pl-3.5 text-center font-mono text-base font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-emerald-400"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs font-semibold text-slate-400">
                    kg
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => adjustWeight(1)}
                  aria-label="Augmenter le poids de 1 kg"
                  className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 transition-colors hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Molecule / Editable Presets */}
            <div>
              <span className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Molécule / Préréglage éditable
              </span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {PEDIATRIC_PRESETS.map((preset) => {
                  const isSelected = preset.id === selectedPresetId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      aria-pressed={isSelected}
                      className={`flex min-h-[48px] flex-col justify-center rounded-xl border px-3 py-1.5 text-left transition-colors active:scale-[0.98] ${
                        isSelected
                          ? 'border-[#047857] bg-emerald-50/70 text-slate-950 ring-1 ring-[#047857] dark:border-emerald-400 dark:bg-emerald-950/40 dark:text-white dark:ring-emerald-400'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                      }`}
                    >
                      <span className="truncate text-xs font-extrabold">
                        {preset.label}
                      </span>
                      <span className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {preset.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editable Calculation Parameters */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/50">
              {/* mg/kg/jour */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="pediatric-mg-kg"
                    className="text-[11px] font-bold text-slate-700 dark:text-slate-300"
                  >
                    Dose (mg / kg / jour)
                  </label>
                  {activePreset.mgPerKgChoices &&
                    activePreset.mgPerKgChoices.length > 1 && (
                      <div className="flex items-center gap-1">
                        {activePreset.mgPerKgChoices.map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => setMgPerKgInput(String(choice))}
                            className={`min-h-[28px] rounded-md px-2 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                              mgPerKgPerDay === choice
                                ? 'bg-[#047857] text-white dark:bg-emerald-500 dark:text-slate-950'
                                : 'bg-white text-slate-700 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {choice}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
                <input
                  id="pediatric-mg-kg"
                  type="text"
                  inputMode="decimal"
                  value={mgPerKgInput}
                  onChange={(e) => setMgPerKgInput(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {/* Prises / jour */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label
                    htmlFor="pediatric-doses-day"
                    className="text-[11px] font-bold text-slate-700 dark:text-slate-300"
                  >
                    Prises / jour
                  </label>
                  <div className="flex items-center gap-1">
                    {(activePreset.dosesPerDayChoices ?? [2, 3, 4]).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => setDosesPerDayInput(String(choice))}
                        className={`min-h-[28px] rounded-md px-2 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                          dosesPerDay === choice
                            ? 'bg-[#047857] text-white dark:bg-emerald-500 dark:text-slate-950'
                            : 'bg-white text-slate-700 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {choice}×
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="pediatric-doses-day"
                  type="text"
                  inputMode="decimal"
                  value={dosesPerDayInput}
                  onChange={(e) => setDosesPerDayInput(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {/* Concentration sirop (mg / 5 ml) */}
              <div>
                <label
                  htmlFor="pediatric-concentration"
                  className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300"
                >
                  Concentration sirop (mg / 5 ml)
                </label>
                <input
                  id="pediatric-concentration"
                  type="text"
                  inputMode="decimal"
                  value={concentrationInput}
                  onChange={(e) => setConcentrationInput(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {activePreset.concentrationChoices && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {activePreset.concentrationChoices.map((c) => (
                      <button
                        key={c.label}
                        type="button"
                        onClick={() => setConcentrationInput(String(c.mgPer5Ml))}
                        className={`min-h-[30px] rounded-md border px-2 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                          concentrationMgPer5Ml === c.mgPer5Ml
                            ? 'border-[#047857] bg-emerald-50 text-[#047857] dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dose adulte max (mg / 24 h) */}
              <div>
                <label
                  htmlFor="pediatric-max-adult"
                  className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300"
                >
                  Plafond adulte (mg / 24 h)
                </label>
                <input
                  id="pediatric-max-adult"
                  type="text"
                  inputMode="decimal"
                  value={maxAdultInput}
                  onChange={(e) => setMaxAdultInput(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {activePreset.note && (
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    {activePreset.note}
                  </p>
                )}
              </div>
            </div>

            {/* Instant Results */}
            <div
              data-testid="pediatric-result-box"
              className={`rounded-2xl border p-4 ${
                pediatricResult.exceedsAdultMax
                  ? 'border-rose-300 bg-rose-50/70 dark:border-rose-800 dark:bg-rose-950/35'
                  : 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/30'
              }`}
            >
              {pediatricResult.isValid ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Dose par prise ({formatNumberFr(dosesPerDay, 0)}×/j)
                      </p>
                      <p
                        data-testid="pediatric-dose-ml"
                        className="mt-0.5 font-mono text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums sm:text-3xl dark:text-white"
                      >
                        {formatNumberFr(pediatricResult.dosePerIntakeMl, 1)}{' '}
                        <span className="text-base font-bold">ml</span>
                      </p>
                      <p
                        data-testid="pediatric-dose-mg"
                        className="font-mono text-xs font-bold text-[#047857] tabular-nums dark:text-emerald-300"
                      >
                        {formatNumberFr(pediatricResult.dosePerIntakeMg, 0)} mg / prise
                      </p>
                    </div>

                    <div className="border-l border-slate-200/80 pl-3 dark:border-slate-700/80">
                      <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        Dose totale sur 24 h
                      </p>
                      <p
                        data-testid="pediatric-total-24h"
                        className="mt-0.5 font-mono text-2xl font-extrabold tracking-tight text-slate-950 tabular-nums sm:text-3xl dark:text-white"
                      >
                        {formatNumberFr(pediatricResult.total24hMg, 0)}{' '}
                        <span className="text-base font-bold">mg</span>
                      </p>
                      <p className="font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                        {formatNumberFr(pediatricResult.total24hMl, 1)} ml / 24 h
                      </p>
                    </div>
                  </div>

                  {pediatricResult.exceedsAdultMax && (
                    <div
                      role="alert"
                      data-testid="pediatric-adult-max-alert"
                      className="mt-3 flex items-start gap-2 rounded-xl border border-rose-300 bg-white/90 px-3 py-2.5 text-xs font-bold text-rose-900 dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-100"
                    >
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300"
                        aria-hidden="true"
                      />
                      <div>
                        <p>
                          Plafond adulte dépassé (max{' '}
                          <span className="font-mono tabular-nums">
                            {formatNumberFr(maxAdultMgPerDay, 0)} mg/24 h
                          </span>
                          ).
                        </p>
                        {pediatricResult.cappedPerIntakeMg !== null &&
                          pediatricResult.cappedPerIntakeMl !== null && (
                            <p className="mt-0.5 font-medium text-rose-800 dark:text-rose-200">
                              Équivalent plafonné adulte :{' '}
                              <span className="font-mono font-bold tabular-nums">
                                {formatNumberFr(pediatricResult.cappedPerIntakeMg, 0)} mg
                              </span>{' '}
                              (
                              <span className="font-mono font-bold tabular-nums">
                                {formatNumberFr(pediatricResult.cappedPerIntakeMl, 1)} ml
                              </span>
                              ) par prise.
                            </p>
                          )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Renseignez un poids, une dose en mg/kg/j, un nombre de prises et une concentration valides.
                </p>
              )}
            </div>

            {/* Mandatory Permanent Disclaimer Banner */}
            <div
              data-testid="pediatric-disclaimer"
              className="flex items-start gap-2 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3.5 py-2.5 text-xs font-semibold text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-100"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                aria-hidden="true"
              />
              <span>
                Aide au calcul uniquement — toujours vérifier la posologie exacte sur l&apos;ordonnance et la notice/RCP.
              </span>
            </div>
          </div>
        </section>

        {/* Right column on desktop: Box Calculator + Local Photo Compressor */}
        <div className="space-y-5 lg:col-span-5">
          {/* ==============================================================
              2. CALCULATEUR DURÉE & NOMBRE DE BOÎTES
              ============================================================== */}
          <section
            id="tool-boites"
            aria-labelledby="tool-boites-title"
            data-testid="tool-boxes-calculator"
            className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#121A26]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-400">
                  <Package className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="tool-boites-title"
                    className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white"
                  >
                    Durée &amp; Nombre de boîtes
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Unités totales, boîtes à délivrer et reste
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3.5 p-4 sm:p-5">
              {/* Unités par prise */}
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="box-units-intake"
                    className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    Unités par prise
                  </label>
                  <div className="mt-1 flex items-center gap-1">
                    {[0.5, 1, 2].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setUnitsPerIntake(val)}
                        className={`min-h-[28px] rounded-md border px-2 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                          unitsPerIntake === val
                            ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                            : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {val === 0.5 ? '½' : val}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Diminuer les unités par prise"
                    onClick={() =>
                      setUnitsPerIntake((v) => Math.max(0.5, Math.round((v - 0.5) * 2) / 2))
                    }
                    className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <input
                    id="box-units-intake"
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={unitsPerIntake}
                    onChange={(e) =>
                      setUnitsPerIntake(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="h-11 w-16 rounded-xl border border-slate-300 bg-white text-center font-mono text-base font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    aria-label="Augmenter les unités par prise"
                    onClick={() =>
                      setUnitsPerIntake((v) => Math.min(20, Math.round((v + 0.5) * 2) / 2))
                    }
                    className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Prises par jour */}
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <label
                  htmlFor="box-intakes-day"
                  className="text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  Prises par jour
                </label>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Diminuer le nombre de prises par jour"
                    onClick={() => setIntakesPerDay((v) => Math.max(1, v - 1))}
                    className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <input
                    id="box-intakes-day"
                    type="number"
                    min={1}
                    step={1}
                    value={intakesPerDay}
                    onChange={(e) =>
                      setIntakesPerDay(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="h-11 w-16 rounded-xl border border-slate-300 bg-white text-center font-mono text-base font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    aria-label="Augmenter le nombre de prises par jour"
                    onClick={() => setIntakesPerDay((v) => Math.min(24, v + 1))}
                    className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Durée du traitement (jours) */}
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="min-w-0">
                  <label
                    htmlFor="box-duration-days"
                    className="block text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    Durée (jours)
                  </label>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {[5, 7, 10, 14, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDurationDays(d)}
                        className={`min-h-[28px] rounded-md border px-2 font-mono text-[11px] font-bold tabular-nums transition-colors ${
                          durationDays === d
                            ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                            : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {d}j
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Diminuer la durée en jours"
                    onClick={() => setDurationDays((v) => Math.max(1, v - 1))}
                    className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <input
                    id="box-duration-days"
                    type="number"
                    min={1}
                    step={1}
                    value={durationDays}
                    onChange={(e) =>
                      setDurationDays(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="h-11 w-16 rounded-xl border border-slate-300 bg-white text-center font-mono text-base font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    aria-label="Augmenter la durée en jours"
                    onClick={() => setDurationDays((v) => Math.min(365, v + 1))}
                    className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Unités par boîte + Raccourcis 10, 12, 16, 20, 30 */}
              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="box-units-per-box"
                    className="text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    Unités par boîte
                  </label>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Diminuer les unités par boîte"
                      onClick={() => setUnitsPerBox((v) => Math.max(1, v - 1))}
                      className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <input
                      id="box-units-per-box"
                      type="number"
                      min={1}
                      step={1}
                      value={unitsPerBox}
                      onChange={(e) =>
                        setUnitsPerBox(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="h-11 w-16 rounded-xl border border-slate-300 bg-white text-center font-mono text-base font-bold text-slate-950 tabular-nums focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <button
                      type="button"
                      aria-label="Augmenter les unités par boîte"
                      onClick={() => setUnitsPerBox((v) => Math.min(500, v + 1))}
                      className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 active:scale-95 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {BOX_SIZE_SHORTCUTS.map((size) => {
                    const active = unitsPerBox === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setUnitsPerBox(size)}
                        aria-pressed={active}
                        className={`min-h-[44px] rounded-xl border font-mono text-xs font-bold tabular-nums transition-colors active:scale-[0.97] ${
                          active
                            ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                            : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Large Monospace Readout */}
              <div
                data-testid="box-result-summary"
                className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-emerald-200 bg-emerald-200/80 dark:border-emerald-900/60 dark:bg-emerald-900/60"
              >
                <div className="bg-emerald-50/90 p-3 text-center dark:bg-emerald-950/50">
                  <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    Boîtes
                  </p>
                  <p
                    data-testid="box-count-value"
                    className="mt-0.5 font-mono text-3xl font-extrabold text-[#047857] tabular-nums dark:text-emerald-400"
                  >
                    {boxResult.isValid ? boxResult.boxesRequired : '—'}
                  </p>
                </div>

                <div className="bg-white p-3 text-center dark:bg-[#121A26]">
                  <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    Unités tot.
                  </p>
                  <p
                    data-testid="box-total-units-value"
                    className="mt-0.5 font-mono text-2xl font-extrabold text-slate-950 tabular-nums dark:text-white"
                  >
                    {boxResult.isValid
                      ? formatNumberFr(boxResult.totalUnitsNeeded, 1)
                      : '—'}
                  </p>
                </div>

                <div className="bg-white p-3 text-center dark:bg-[#121A26]">
                  <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    Restantes
                  </p>
                  <p
                    data-testid="box-remaining-units-value"
                    className="mt-0.5 font-mono text-2xl font-extrabold text-slate-950 tabular-nums dark:text-white"
                  >
                    {boxResult.isValid
                      ? formatNumberFr(boxResult.remainingUnits, 1)
                      : '—'}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ==============================================================
              3. COMPRESSION PHOTO LOCALE (HTML5 Canvas)
              ============================================================== */}
          <section
            id="tool-photo"
            aria-labelledby="tool-photo-title"
            data-testid="tool-photo-compressor"
            className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-[#121A26]"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3.5 sm:px-5 dark:border-slate-800">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#047857] dark:bg-emerald-950/60 dark:text-emerald-400">
                <ImageDown className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="tool-photo-title"
                  className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white"
                >
                  Compression photo locale
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Max 800 px · WebP 0,72 (repli JPEG) · ~40–80 Ko
                </p>
              </div>
            </div>

            <div className="space-y-3.5 p-4 sm:p-5">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handleCompressPhotoChange}
                className="sr-only"
                aria-label="Sélectionner une photo à compresser"
              />

              <button
                type="button"
                disabled={isCompressing}
                onClick={() => photoInputRef.current?.click()}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 text-sm font-bold text-slate-800 transition-colors hover:border-[#047857] hover:bg-emerald-50/50 active:scale-[0.99] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-emerald-400"
              >
                <Camera className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                <span>
                  {isCompressing
                    ? 'Compression Canvas en cours…'
                    : compressedResult
                    ? 'Tester / compresser une autre photo'
                    : 'Prendre ou choisir une photo'}
                </span>
              </button>

              {compressError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-100"
                >
                  {compressError}
                </div>
              )}

              {compressedResult && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="flex items-start gap-3">
                    <img
                      src={compressedResult.dataUrl}
                      alt="Aperçu de la photo compressée"
                      className="h-20 w-20 shrink-0 rounded-xl border border-slate-200 bg-white object-cover dark:border-slate-700"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="font-mono text-xs font-bold text-slate-950 tabular-nums dark:text-white">
                        {formatBytes(compressedResult.originalSizeBytes)} →{' '}
                        <span className="text-[#047857] dark:text-emerald-400">
                          {formatBytes(compressedResult.compressedSizeBytes)}
                        </span>
                        {savingsPct > 0 && ` (-${savingsPct} %)`}
                      </p>
                      <p className="font-mono text-[11px] font-medium text-slate-600 tabular-nums dark:text-slate-400">
                        {compressedResult.width} × {compressedResult.height} px ·{' '}
                        {compressedResult.mimeType === 'image/webp' ? 'WebP' : 'JPEG'}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <a
                          href={compressedResult.dataUrl}
                          download={`officine-photo.${
                            compressedResult.mimeType === 'image/webp' ? 'webp' : 'jpg'
                          }`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Télécharger</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setCompressedResult(null);
                            setAttachSuccessMsg(null);
                          }}
                          aria-label="Effacer l’aperçu photo"
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Effacer</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Direct attach to a medication or zone/meuble */}
                  {(onAttachMedicationPhoto || onAttachZonePhoto) && (
                    <div className="space-y-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setAttachTargetType('med');
                            setAttachSuccessMsg(null);
                          }}
                          className={`min-h-[38px] rounded-lg border text-xs font-bold transition-colors ${
                            attachTargetType === 'med'
                              ? 'border-[#047857] bg-emerald-50 text-[#047857] dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          Fiche médicament
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAttachTargetType('zone');
                            setAttachSuccessMsg(null);
                          }}
                          className={`min-h-[38px] rounded-lg border text-xs font-bold transition-colors ${
                            attachTargetType === 'zone'
                              ? 'border-[#047857] bg-emerald-50 text-[#047857] dark:border-emerald-400 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          Meuble / Rayon
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {attachTargetType === 'med' ? (
                          <select
                            aria-label="Choisir le médicament"
                            value={selectedAttachMedId}
                            onChange={(e) => {
                              setSelectedAttachMedId(e.target.value);
                              setAttachSuccessMsg(null);
                            }}
                            className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          >
                            {sortedMedsForAttach.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.nomCommercial} ({m.dosage})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <select
                            aria-label="Choisir le meuble ou la zone"
                            value={selectedAttachZoneId}
                            onChange={(e) => {
                              setSelectedAttachZoneId(e.target.value);
                              setAttachSuccessMsg(null);
                            }}
                            className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          >
                            {sortedZonesForAttach.map((z) => (
                              <option key={z.id} value={z.id}>
                                {z.nom}
                              </option>
                            ))}
                          </select>
                        )}

                        <button
                          type="button"
                          onClick={handleAttachPhoto}
                          className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#065F46] active:scale-[0.98]"
                        >
                          Associer
                        </button>
                      </div>

                      {attachSuccessMsg && (
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{attachSuccessMsg}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
