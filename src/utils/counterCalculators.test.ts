import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PEDIATRIC_PRESETS,
  calculatePediatricDose,
  calculateTreatmentBoxes,
} from './counterCalculators.ts';
import {
  computeResizedDimensions,
  estimateDataUrlBytes,
  formatBytes,
  isValidPhotoDataUrl,
} from './imageCompressor.ts';
import {
  cloneDefaultData,
  createQuickMedication,
  loadPharmacyData,
  savePharmacyData,
} from './pharmacyStorage.ts';

describe('counterCalculators & imageCompressor utilities', () => {
  it('computes pediatric dose per intake (mg & ml), 24h total, and adult ceiling alert', () => {
    // 15 kg child, Paracetamol 60 mg/kg/j in 4 doses, syrup 120 mg / 5 ml, adult max 4000 mg
    const res15 = calculatePediatricDose({
      weightKg: 15,
      mgPerKgPerDay: 60,
      dosesPerDay: 4,
      concentrationMgPer5Ml: 120,
      maxAdultMgPerDay: 4000,
    });
    assert.equal(res15.isValid, true);
    assert.equal(res15.total24hMg, 900);
    assert.equal(res15.dosePerIntakeMg, 225);
    assert.equal(res15.dosePerIntakeMl, 9.4); // 225 * 5 / 120 = 9.375 -> 9.4
    assert.equal(res15.exceedsAdultMax, false);

    // 70 kg patient with 60 mg/kg/j -> 4200 mg > 4000 mg adult max
    const res70 = calculatePediatricDose({
      weightKg: 70,
      mgPerKgPerDay: 60,
      dosesPerDay: 4,
      concentrationMgPer5Ml: 120,
      maxAdultMgPerDay: 4000,
    });
    assert.equal(res70.exceedsAdultMax, true);
    assert.equal(res70.total24hMg, 4200);
    assert.equal(res70.cappedPerIntakeMg, 1000);

    // Presets cover Paracetamol, Amoxicilline, Ibuprofene
    assert.ok(PEDIATRIC_PRESETS.some((p) => p.id === 'paracetamol'));
    assert.ok(PEDIATRIC_PRESETS.some((p) => p.id === 'amoxicilline'));
    assert.ok(PEDIATRIC_PRESETS.some((p) => p.id === 'ibuprofene'));
  });

  it('computes total units, exact boxes rounded up, and remaining units', () => {
    // 1 unit * 3/day * 7 days = 21 units, boxes of 20 -> 2 boxes, 19 remaining
    const res = calculateTreatmentBoxes({
      unitsPerIntake: 1,
      intakesPerDay: 3,
      durationDays: 7,
      unitsPerBox: 20,
    });
    assert.equal(res.isValid, true);
    assert.equal(res.totalUnitsNeeded, 21);
    assert.equal(res.boxesRequired, 2);
    assert.equal(res.remainingUnits, 19);

    // Half tablet: 0.5 * 2/day * 10 days = 10 units, box of 10 -> 1 box, 0 remaining
    const halfRes = calculateTreatmentBoxes({
      unitsPerIntake: 0.5,
      intakesPerDay: 2,
      durationDays: 10,
      unitsPerBox: 10,
    });
    assert.equal(halfRes.totalUnitsNeeded, 10);
    assert.equal(halfRes.boxesRequired, 1);
    assert.equal(halfRes.remainingUnits, 0);
  });

  it('computes resized canvas dimensions, data URL byte size, and persists medication/zone photos', () => {
    assert.deepEqual(computeResizedDimensions(4000, 3000, 800), {
      width: 800,
      height: 600,
    });
    assert.deepEqual(computeResizedDimensions(640, 480, 800), {
      width: 640,
      height: 480,
    });

    const sampleDataUrl = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=';
    assert.equal(isValidPhotoDataUrl(sampleDataUrl), true);
    assert.equal(isValidPhotoDataUrl('javascript:alert(1)'), false);
    assert.ok(estimateDataUrlBytes(sampleDataUrl) > 30);
    assert.equal(formatBytes(51200), '50 Ko');

    // Storage round-trip for medication & zone photoDataUrl
    const store = new Map<string, string>();
    const memoryStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    const state = cloneDefaultData();
    state.zones[0] = { ...state.zones[0], photoDataUrl: sampleDataUrl };
    const med = createQuickMedication(
      {
        nomCommercial: 'Test Photo',
        zoneId: 'general-az',
        emplacementExact: 'Étagère 1 · Lettre T',
        photoDataUrl: sampleDataUrl,
      },
      new Set(state.medications.map((m) => m.id))
    );
    state.medications.unshift(med);
    savePharmacyData(state, memoryStorage);

    const loaded = loadPharmacyData(memoryStorage);
    assert.equal(loaded.zones[0].photoDataUrl, sampleDataUrl);
    assert.equal(loaded.medications[0].photoDataUrl, sampleDataUrl);
  });
});
