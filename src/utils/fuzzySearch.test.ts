import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDICATIONS, MEDICATIONS_BY_ID, ZONES_BY_ID } from '../data/pharmacyData';
import { COUNTER_MOTIVES } from '../data/counselingData';
import {
  damerauLevenshtein,
  extractSearchInitial,
  findSameDciEquivalents,
  getAlphabeticalGuidance,
  inferProbableZoneId,
  normalizeText,
  searchMedications,
} from './fuzzySearch';

test('normalizeText strips accents and punctuation', () => {
  assert.equal(normalizeText('Voltarène Émulgel!'), 'voltarene emulgel');
  assert.equal(normalizeText('  Paracétamol  '), 'paracetamol');
});

test('damerauLevenshtein handles transpositions and substitutions', () => {
  assert.equal(damerauLevenshtein('flagyl', 'flaygl'), 1);
  assert.equal(damerauLevenshtein('doliprane', 'dolipran'), 1);
});

test('fuzzy search tolerates common French spelling typos and counter aliases', () => {
  const ogmantin = searchMedications(MEDICATIONS, 'ogmantin');
  assert.ok(ogmantin.length >= 1, 'Expected Augmentin match for "ogmantin"');
  assert.equal(ogmantin[0].medication.nomCommercial, 'Augmentin');

  const augm = searchMedications(MEDICATIONS, 'augm');
  assert.equal(augm[0].medication.nomCommercial, 'Augmentin');

  const amox = searchMedications(MEDICATIONS, 'amox');
  assert.ok(amox.some((r) => r.medication.nomCommercial === 'Augmentin'));

  const aug1g = searchMedications(MEDICATIONS, 'augmentin 1g');
  assert.equal(aug1g[0].medication.nomCommercial, 'Augmentin');

  const dolipran = searchMedications(MEDICATIONS, 'dolipran');
  assert.equal(dolipran[0].medication.nomCommercial, 'Doliprane');

  const flaygl = searchMedications(MEDICATIONS, 'flaygl');
  assert.equal(flaygl[0].medication.nomCommercial, 'Flagyl');

  const ventolin = searchMedications(MEDICATIONS, 'ventolin');
  assert.equal(ventolin[0].medication.nomCommercial, 'Ventoline');
});

test('search matches DCI (molecule), classe thérapeutique, and forme galénique', () => {
  const paracetamol = searchMedications(MEDICATIONS, 'paracetamol');
  assert.equal(paracetamol[0].medication.nomCommercial, 'Doliprane');
  assert.equal(paracetamol[0].matchedField, 'dci');

  const collyreTypo = searchMedications(MEDICATIONS, 'colire');
  assert.ok(collyreTypo.length >= 2, 'Expected collyres for typo "colire"');
  assert.ok(
    collyreTypo
      .slice(0, 2)
      .every((r) => r.medication.formeGalenique.toLowerCase().includes('collyre'))
  );

  const broncho = searchMedications(MEDICATIONS, 'asthme');
  assert.equal(broncho[0].medication.nomCommercial, 'Ventoline');
});

test('zone filter isolates medications cleanly and composes with search query', () => {
  const frigoMeds = searchMedications(MEDICATIONS, '', 'frigo');
  assert.equal(frigoMeds.length, 2);
  assert.ok(frigoMeds.every((m) => m.medication.zoneId === 'frigo'));

  const tableauxMeds = searchMedications(MEDICATIONS, '', 'tableaux');
  assert.equal(tableauxMeds.length, 3);
  assert.ok(tableauxMeds.every((m) => m.medication.zoneId === 'tableaux'));

  const lexomil = searchMedications(MEDICATIONS, 'bromazepam');
  assert.equal(lexomil[0].medication.id, 'lexomil-6');
  const rivotril = searchMedications(MEDICATIONS, 'rivotril');
  assert.equal(rivotril[0].medication.id, 'rivotril-2');
  const tramadol = searchMedications(MEDICATIONS, 'tramadol');
  assert.equal(tramadol[0].medication.id, 'tramadol-50');

  const atbAugmentin = searchMedications(MEDICATIONS, 'amoxicilline', 'atb-az');
  assert.ok(atbAugmentin.length >= 2);
  assert.ok(atbAugmentin.some((m) => m.medication.nomCommercial === 'Augmentin'));
  assert.ok(atbAugmentin.some((m) => m.medication.nomCommercial === 'Curam'));

  const wrongZone = searchMedications(MEDICATIONS, 'doliprane', 'frigo');
  assert.equal(wrongZone.length, 0);
});

test('unknown medication returns empty array and computes fallback initial letter & probable zone', () => {
  const unknown = searchMedications(MEDICATIONS, 'Ciproxine');
  assert.equal(unknown.length, 0);
  assert.equal(extractSearchInitial('Ciproxine'), 'C');
  assert.equal(extractSearchInitial('  éfferalgan'), 'E');

  const guidance = getAlphabeticalGuidance(ZONES_BY_ID['atb-az'], 'Ciproxine');
  assert.match(guidance, /lettre « C »/);

  const zones = Object.values(ZONES_BY_ID);
  assert.equal(inferProbableZoneId('Sirop toux sèche', zones), 'sirops');
  assert.equal(inferProbableZoneId('Pommade cicatrisante', zones), 'pommades');
  assert.equal(inferProbableZoneId('Cefixime ATB', zones), 'atb-az');
  assert.equal(inferProbableZoneId('Xanax 0.5 mg', zones), 'tableaux');
  assert.equal(inferProbableZoneId('Bepanthen comprimé', zones), 'general-az');
});

test('findSameDciEquivalents finds specialties with identical DCI and excludes self', () => {
  const doliprane = MEDICATIONS_BY_ID['doliprane-1000'];
  const dolipraneEquiv = findSameDciEquivalents(MEDICATIONS, doliprane);
  assert.equal(dolipraneEquiv.length, 1);
  assert.equal(dolipraneEquiv[0].id, 'panadol-1000');

  const augmentin = MEDICATIONS_BY_ID['augmentin-1g'];
  const augmentinEquiv = findSameDciEquivalents(MEDICATIONS, augmentin);
  assert.equal(augmentinEquiv.length, 1);
  assert.equal(augmentinEquiv[0].id, 'curam-1g');
});

test('all Conseil Comptoir motives have 3 questions and valid linked medications', () => {
  assert.equal(COUNTER_MOTIVES.length, 9);
  for (const motive of COUNTER_MOTIVES) {
    assert.equal(motive.questionsCles.length, 3, `Expected 3 questions for ${motive.id}`);
    assert.ok(motive.drapeauxRouges.length >= 2, `Expected red flags for ${motive.id}`);
    assert.ok(motive.optionsDelivrance.length >= 1, `Expected delivery options for ${motive.id}`);
    for (const opt of motive.optionsDelivrance) {
      assert.ok(
        MEDICATIONS_BY_ID[opt.medicationId],
        `Missing medication ${opt.medicationId} for motive ${motive.id}`
      );
    }
  }
});
