import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDICATIONS, ZONES_BY_ID } from '../data/pharmacyData';
import {
  damerauLevenshtein,
  extractSearchInitial,
  getAlphabeticalGuidance,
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

test('fuzzy search tolerates common French spelling typos on commercial names', () => {
  const ogmantin = searchMedications(MEDICATIONS, 'ogmantin');
  assert.ok(ogmantin.length >= 1, 'Expected Augmentin match for "ogmantin"');
  assert.equal(ogmantin[0].medication.nomCommercial, 'Augmentin');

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
  assert.ok(collyreTypo.every((r) => r.medication.formeGalenique.toLowerCase().includes('collyre')));

  const broncho = searchMedications(MEDICATIONS, 'asthme');
  assert.equal(broncho[0].medication.nomCommercial, 'Ventoline');
});

test('zone filter isolates medications cleanly and composes with search query', () => {
  const frigoMeds = searchMedications(MEDICATIONS, '', 'frigo');
  assert.equal(frigoMeds.length, 2);
  assert.ok(frigoMeds.every((m) => m.medication.zoneId === 'frigo'));

  const atbAugmentin = searchMedications(MEDICATIONS, 'amoxicilline', 'atb-az');
  assert.equal(atbAugmentin.length, 1);
  assert.equal(atbAugmentin[0].medication.nomCommercial, 'Augmentin');

  const wrongZone = searchMedications(MEDICATIONS, 'doliprane', 'frigo');
  assert.equal(wrongZone.length, 0);
});

test('unknown medication returns empty array and computes fallback initial letter', () => {
  const unknown = searchMedications(MEDICATIONS, 'Ciproxine');
  assert.equal(unknown.length, 0);
  assert.equal(extractSearchInitial('Ciproxine'), 'C');
  assert.equal(extractSearchInitial('  éfferalgan'), 'E');

  const guidance = getAlphabeticalGuidance(ZONES_BY_ID['atb-az'], 'Ciproxine');
  assert.match(guidance, /lettre « C »/);
});
