export interface PediatricPreset {
  id: string;
  label: string;
  subtitle: string;
  mgPerKgPerDay: number;
  mgPerKgChoices?: number[];
  dosesPerDay: number;
  dosesPerDayChoices?: number[];
  concentrationMgPer5Ml: number;
  concentrationChoices?: Array<{ label: string; mgPer5Ml: number }>;
  maxAdultMgPerDay: number;
  note?: string;
}

export const PEDIATRIC_WEIGHT_CHIPS = [5, 10, 15, 20, 25, 30] as const;

export const PEDIATRIC_PRESETS: PediatricPreset[] = [
  {
    id: 'paracetamol',
    label: 'Paracétamol',
    subtitle: '60 mg/kg/j · 4 prises',
    mgPerKgPerDay: 60,
    mgPerKgChoices: [60],
    dosesPerDay: 4,
    dosesPerDayChoices: [4],
    concentrationMgPer5Ml: 120,
    concentrationChoices: [
      { label: '120 mg/5 ml', mgPer5Ml: 120 },
      { label: '150 mg/5 ml', mgPer5Ml: 150 },
      { label: '160 mg/5 ml', mgPer5Ml: 160 },
    ],
    maxAdultMgPerDay: 4000,
    note: 'Max 60 mg/kg/j (15 mg/kg toutes les 6 h), plafond adulte 4 000 mg/24 h.',
  },
  {
    id: 'amoxicilline',
    label: 'Amoxicilline',
    subtitle: '50 à 80 mg/kg/j · 2–3 prises',
    mgPerKgPerDay: 80,
    mgPerKgChoices: [50, 80],
    dosesPerDay: 3,
    dosesPerDayChoices: [2, 3],
    concentrationMgPer5Ml: 250,
    concentrationChoices: [
      { label: '125 mg/5 ml', mgPer5Ml: 125 },
      { label: '250 mg/5 ml', mgPer5Ml: 250 },
      { label: '500 mg/5 ml', mgPer5Ml: 500 },
    ],
    maxAdultMgPerDay: 3000,
    note: '50 mg/kg/j (standard) à 80 mg/kg/j (otite/pneumonie), plafond 3 000 mg/24 h.',
  },
  {
    id: 'ibuprofene',
    label: 'Ibuprofène',
    subtitle: '20 à 30 mg/kg/j · 3 prises',
    mgPerKgPerDay: 30,
    mgPerKgChoices: [20, 30],
    dosesPerDay: 3,
    dosesPerDayChoices: [3, 4],
    concentrationMgPer5Ml: 100,
    concentrationChoices: [
      { label: '100 mg/5 ml', mgPer5Ml: 100 },
      { label: '200 mg/5 ml', mgPer5Ml: 200 },
    ],
    maxAdultMgPerDay: 1200,
    note: 'À prendre au repas. Éviter en cas de varicelle, déshydratation ou insuffisance rénale.',
  },
  {
    id: 'amox-clav',
    label: 'Amox / Ac. clav.',
    subtitle: '80 mg/kg/j · 3 prises',
    mgPerKgPerDay: 80,
    mgPerKgChoices: [50, 80],
    dosesPerDay: 3,
    dosesPerDayChoices: [2, 3],
    concentrationMgPer5Ml: 500,
    concentrationChoices: [
      { label: '100 mg/ml (500/5)', mgPer5Ml: 500 },
      { label: '250 mg/5 ml', mgPer5Ml: 250 },
    ],
    maxAdultMgPerDay: 3000,
    note: 'Exprimé en amoxicilline. Prendre en début de repas pour la tolérance digestive.',
  },
  {
    id: 'custom',
    label: 'Saisie libre',
    subtitle: 'Paramètres manuels',
    mgPerKgPerDay: 50,
    dosesPerDay: 3,
    concentrationMgPer5Ml: 125,
    maxAdultMgPerDay: 3000,
  },
];

export interface PediatricCalculationInput {
  weightKg: number;
  mgPerKgPerDay: number;
  dosesPerDay: number;
  concentrationMgPer5Ml: number;
  maxAdultMgPerDay: number;
}

export interface PediatricCalculationResult {
  isValid: boolean;
  total24hMg: number;
  total24hMl: number;
  dosePerIntakeMg: number;
  dosePerIntakeMl: number;
  exceedsAdultMax: boolean;
  cappedPerIntakeMg: number | null;
  cappedPerIntakeMl: number | null;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function calculatePediatricDose(
  input: PediatricCalculationInput
): PediatricCalculationResult {
  const {
    weightKg,
    mgPerKgPerDay,
    dosesPerDay,
    concentrationMgPer5Ml,
    maxAdultMgPerDay,
  } = input;

  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(mgPerKgPerDay) ||
    !Number.isFinite(dosesPerDay) ||
    !Number.isFinite(concentrationMgPer5Ml) ||
    weightKg <= 0 ||
    mgPerKgPerDay <= 0 ||
    dosesPerDay <= 0 ||
    concentrationMgPer5Ml <= 0
  ) {
    return {
      isValid: false,
      total24hMg: 0,
      total24hMl: 0,
      dosePerIntakeMg: 0,
      dosePerIntakeMl: 0,
      exceedsAdultMax: false,
      cappedPerIntakeMg: null,
      cappedPerIntakeMl: null,
    };
  }

  const total24hMg = roundTo(weightKg * mgPerKgPerDay, 1);
  const dosePerIntakeMg = roundTo(total24hMg / dosesPerDay, 1);
  const total24hMl = roundTo((total24hMg * 5) / concentrationMgPer5Ml, 1);
  const dosePerIntakeMl = roundTo((dosePerIntakeMg * 5) / concentrationMgPer5Ml, 1);

  const hasAdultCap = Number.isFinite(maxAdultMgPerDay) && maxAdultMgPerDay > 0;
  const exceedsAdultMax = hasAdultCap && total24hMg > maxAdultMgPerDay;

  return {
    isValid: true,
    total24hMg,
    total24hMl,
    dosePerIntakeMg,
    dosePerIntakeMl,
    exceedsAdultMax,
    cappedPerIntakeMg: exceedsAdultMax ? roundTo(maxAdultMgPerDay / dosesPerDay, 1) : null,
    cappedPerIntakeMl: exceedsAdultMax
      ? roundTo(((maxAdultMgPerDay / dosesPerDay) * 5) / concentrationMgPer5Ml, 1)
      : null,
  };
}

export const BOX_SIZE_SHORTCUTS = [10, 12, 16, 20, 30] as const;

export interface BoxCalculationInput {
  unitsPerIntake: number;
  intakesPerDay: number;
  durationDays: number;
  unitsPerBox: number;
}

export interface BoxCalculationResult {
  isValid: boolean;
  totalUnitsNeeded: number;
  boxesRequired: number;
  totalUnitsDispensed: number;
  remainingUnits: number;
}

export function calculateTreatmentBoxes(
  input: BoxCalculationInput
): BoxCalculationResult {
  const { unitsPerIntake, intakesPerDay, durationDays, unitsPerBox } = input;

  if (
    !Number.isFinite(unitsPerIntake) ||
    !Number.isFinite(intakesPerDay) ||
    !Number.isFinite(durationDays) ||
    !Number.isFinite(unitsPerBox) ||
    unitsPerIntake <= 0 ||
    intakesPerDay <= 0 ||
    durationDays <= 0 ||
    unitsPerBox <= 0
  ) {
    return {
      isValid: false,
      totalUnitsNeeded: 0,
      boxesRequired: 0,
      totalUnitsDispensed: 0,
      remainingUnits: 0,
    };
  }

  const totalUnitsNeeded = roundTo(unitsPerIntake * intakesPerDay * durationDays, 2);
  const boxesRequired = Math.ceil(totalUnitsNeeded / unitsPerBox);
  const totalUnitsDispensed = roundTo(boxesRequired * unitsPerBox, 2);
  const remainingUnits = roundTo(Math.max(0, totalUnitsDispensed - totalUnitsNeeded), 2);

  return {
    isValid: true,
    totalUnitsNeeded,
    boxesRequired,
    totalUnitsDispensed,
    remainingUnits,
  };
}
