import type { Medication, Zone } from '../data/pharmacyData';

export interface SearchMatch {
  medication: Medication;
  score: number;
  matchedField: 'nomCommercial' | 'dci' | 'classeTherapeutique' | 'formeGalenique' | 'all';
}

/**
 * Normalizes French/medical strings by lowercasing, stripping diacritics,
 * and collapsing punctuation/whitespace for tolerant matching.
 */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Applies light French phonetic normalization so common counter typos
 * like "ogmantin" -> "augmentin", "colire" -> "collyre", "sirop" -> "syrop" match reliably.
 */
export function phoneticNormalize(input: string): string {
  return normalizeText(input)
    .replace(/au|eau/g, 'o')
    .replace(/ph/g, 'f')
    .replace(/qu|ck|k/g, 'c')
    .replace(/y/g, 'i')
    .replace(/([a-z])\1+/g, '$1');
}

/**
 * Optimal string alignment (Damerau-Levenshtein) distance for typo tolerance
 * including adjacent character transpositions (e.g. "flaygl" -> "flagyl").
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }

  return dp[m][n];
}

const MEDICATION_ALIASES: Record<string, string[]> = {
  'doliprane-1000': ['paracetamol', 'doli', 'dolipran', 'efferalgan', 'dafalgan', 'fievre', 'douleur'],
  'panadol-1000': ['paracetamol', 'panadol extra', 'panadol advance', 'cafeine'],
  'augmentin-1g': ['amoxicilline', 'amox', 'augm', 'amox clav', 'clavulanique', 'atb'],
  'curam-1g': ['amoxicilline', 'amox', 'amox clav', 'generique augmentin', 'atb'],
  'flagyl-500': ['metronidazole', 'flaygl', 'dentaire', 'abces dentaire'],
  'zithromax-250': ['azithromycine', 'zithro', 'macrolide', 'atb'],
  'fucidine-creme': ['acide fusidique', 'fucidin', 'creme antibiotique', 'impetigo'],
  'voltarene-emulgel': ['diclofenac', 'voltaren', 'emulgel', 'entorse', 'tendinite', 'ains'],
  'pansoral-gel': ['aphte', 'gel buccal', 'douleur gencive'],
  'maxilase-sirop': ['alpha amylase', 'mal de gorge', 'angine'],
  'rhinathiol-sirop': ['carbocisteine', 'toux grasse', 'glaires', 'mucolytique'],
  'toplexil-sirop': ['oxomemazine', 'toux seche', 'antitussif'],
  'gaviscon-suspension': ['alginate', 'reflux', 'rgo', 'brulure estomac', 'aigreur'],
  'duphalac-sirop': ['lactulose', 'constipation', 'laxatif'],
  'smecta-3g': ['diosmectite', 'diarrhee', 'gastro', 'argile'],
  'ultra-levure-200': ['saccharomyces', 'probiotique', 'flore intestinale', 'ultra levure'],
  'fervex-adulte': ['rhume', 'etat grippal', 'nez qui coule'],
  'zyrtec-10': ['cetirizine', 'allergie', 'rhinite allergique', 'urticaire', 'eternuement'],
  'ventoline-spray': ['salbutamol', 'ventolin', 'asthme', 'crise asthme', 'bouffee', 'inhalateur'],
  'spasfon-lyoc': ['phloroglucinol', 'spasme', 'crampe', 'regles douloureuses', 'colique', 'lyoc'],
  'tobrex-collyre': ['tobramycine', 'conjonctivite', 'oeil rouge', 'collyre'],
  'maxidrol-collyre': ['dexamethasone', 'neomycine', 'corticoide oeil', 'collyre'],
  'lantus-solostar': ['insuline', 'glargine', 'stylo insuline', 'diabete'],
  'vaxigrip-tetra': ['vaccin grippe', 'antigrippal', 'grippe'],
  'anthelios-uvmune-400': ['la roche posay', 'lrp', 'ecran solaire', 'creme solaire', 'spf 50'],
  'bioderma-crealine-h2o': ['eau micellaire', 'demaquillant', 'bioderma', 'crealine'],
  'serum-physio-gilbert': ['chlorure de sodium', 'nacl', 'unidose', 'lavage nez', 'serum phy'],
  'lexomil-6': ['bromazepam', 'baguette', 'anxiolytique', 'benzodiazepine', 'tableau', 'somnifere', 'stress'],
  'rivotril-2': ['clonazepam', 'rivotril', 'antiepileptique', 'benzodiazepine', 'tableau', 'psychotrope'],
  'tramadol-50': ['tramadol', 'opioide', 'antalgique fort', 'palier 2', 'tableau', 'douleur forte'],
};

function scoreField(queryNorm: string, queryPhonetic: string, rawField: string, weight: number): number {
  const fieldNorm = normalizeText(rawField);
  if (!fieldNorm) return 0;

  // Exact match
  if (fieldNorm === queryNorm) {
    return 100 * weight;
  }

  // Starts with query
  if (fieldNorm.startsWith(queryNorm)) {
    return 88 * weight;
  }

  // Word-prefix match inside field
  const fieldWords = fieldNorm.split(' ');
  if (fieldWords.some((w) => w.startsWith(queryNorm))) {
    return 82 * weight;
  }

  // Substring match
  if (fieldNorm.includes(queryNorm)) {
    return 76 * weight;
  }

  const fieldPhonetic = phoneticNormalize(rawField);
  if (fieldPhonetic === queryPhonetic) {
    return 82 * weight;
  }
  if (fieldPhonetic.startsWith(queryPhonetic) || fieldPhonetic.includes(queryPhonetic)) {
    return 70 * weight;
  }

  // Token-level fuzzy matching (handles multi-word queries and typos per token)
  const queryTokens = queryNorm.split(' ').filter(Boolean);
  const fieldTokens = fieldNorm.split(' ').filter(Boolean);
  const fieldPhoneticTokens = fieldPhonetic.split(' ').filter(Boolean);

  let matchedTokenScore = 0;
  let matchedCount = 0;

  for (const qToken of queryTokens) {
    if (qToken.length < 2) continue;
    const qPhon = phoneticNormalize(qToken);
    let bestToken = 0;

    for (let i = 0; i < fieldTokens.length; i++) {
      const fToken = fieldTokens[i];
      const fPhon = fieldPhoneticTokens[i] ?? fToken;

      if (fToken.startsWith(qToken)) {
        bestToken = Math.max(bestToken, 78);
        continue;
      }
      if (fToken.includes(qToken)) {
        bestToken = Math.max(bestToken, 66);
        continue;
      }
      if (fPhon.startsWith(qPhon) || fPhon.includes(qPhon)) {
        bestToken = Math.max(bestToken, 62);
        continue;
      }

      // Compare against full token and prefix of same length to support partial typing with typos
      const maxEdits = qToken.length <= 3 ? 1 : qToken.length <= 6 ? 2 : 3;
      const distFull = damerauLevenshtein(qToken, fToken);
      const prefixSlice = fToken.slice(0, Math.min(fToken.length, qToken.length + 1));
      const distPrefix = qToken.length >= 4 ? damerauLevenshtein(qToken, prefixSlice) : distFull;
      const distPhon = damerauLevenshtein(qPhon, fPhon);
      const distPhonPrefix =
        qPhon.length >= 4
          ? damerauLevenshtein(qPhon, fPhon.slice(0, Math.min(fPhon.length, qPhon.length + 1)))
          : distPhon;

      const bestDist = Math.min(distFull, distPrefix, distPhon, distPhonPrefix);
      const effectiveLen = Math.max(qToken.length, 3);
      const ratio = bestDist / effectiveLen;

      if (bestDist <= maxEdits && ratio <= 0.42) {
        const fuzzyScore = Math.max(36, 65 - bestDist * 14);
        bestToken = Math.max(bestToken, fuzzyScore);
      }
    }

    if (bestToken > 0) {
      matchedCount += 1;
      matchedTokenScore += bestToken;
    }
  }

  if (matchedCount === 0) return 0;

  // Require all meaningful query tokens to match when user types multiple words
  const meaningfulTokens = queryTokens.filter((t) => t.length >= 2);
  if (meaningfulTokens.length > 1 && matchedCount < meaningfulTokens.length) {
    return 0;
  }

  return (matchedTokenScore / Math.max(1, meaningfulTokens.length)) * weight;
}

/**
 * Searches medications across nomCommercial, DCI, aliases, dosage, classeTherapeutique,
 * and formeGalenique, optionally filtered by zoneId ('all' for no zone filter).
 */
export function searchMedications(
  medications: Medication[],
  query: string,
  activeZoneId: string = 'all'
): SearchMatch[] {
  const zoneFiltered =
    activeZoneId === 'all'
      ? medications
      : medications.filter((med) => med.zoneId === activeZoneId);

  const queryNorm = normalizeText(query);
  if (!queryNorm) {
    return zoneFiltered.map((medication) => ({
      medication,
      score: 100,
      matchedField: 'all',
    }));
  }

  const queryPhonetic = phoneticNormalize(query);
  const results: SearchMatch[] = [];

  for (const med of zoneFiltered) {
    const aliasList = [
      ...(med.aliases ?? []),
      ...(MEDICATION_ALIASES[med.id] ?? []),
    ];

    let bestAliasScore = 0;
    for (const alias of aliasList) {
      bestAliasScore = Math.max(
        bestAliasScore,
        scoreField(queryNorm, queryPhonetic, alias, 1.02)
      );
    }

    const combinedNameAndDosage = `${med.nomCommercial} ${med.dosage} ${med.dci}`;

    const scores: Array<{
      field: 'nomCommercial' | 'dci' | 'classeTherapeutique' | 'formeGalenique';
      score: number;
    }> = [
      { field: 'nomCommercial', score: scoreField(queryNorm, queryPhonetic, med.nomCommercial, 1.35) },
      { field: 'dci', score: scoreField(queryNorm, queryPhonetic, med.dci, 1.15) },
      { field: 'nomCommercial', score: scoreField(queryNorm, queryPhonetic, combinedNameAndDosage, 1.08) },
      { field: 'dci', score: bestAliasScore },
      { field: 'classeTherapeutique', score: scoreField(queryNorm, queryPhonetic, med.classeTherapeutique, 0.95) },
      { field: 'formeGalenique', score: scoreField(queryNorm, queryPhonetic, med.formeGalenique, 0.9) },
    ];

    scores.sort((a, b) => b.score - a.score);
    const best = scores[0];

    if (best.score >= 32) {
      results.push({
        medication: med,
        score: best.score,
        matchedField: best.field,
      });
    }
  }

  return results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.medication.nomCommercial.localeCompare(b.medication.nomCommercial, 'fr');
  });
}

/**
 * Extracts the uppercase initial letter from an unknown medication query
 * so the "Règles de Secours" module can tell the intern which shelf letter to check.
 */
export function extractSearchInitial(query: string): string | null {
  const norm = normalizeText(query);
  const match = norm.match(/[a-z]/);
  return match ? match[0].toUpperCase() : null;
}

/**
 * Suggests a specific shelf/drawer hint inside an alphabetical zone given an initial letter.
 */
export function getAlphabeticalGuidance(zone: Zone, query: string): string {
  const initial = extractSearchInitial(query);
  if (!zone.estAlphabetique || !initial) {
    return zone.regleClassement;
  }
  return `Classement alphabétique : cherchez directement à la lettre « ${initial} »`;
}

/**
 * Infers the most likely pharmacy zone ID from an unknown medication query
 * based on galenic keywords or common therapeutic prefixes.
 */
export function inferProbableZoneId(query: string, zones: Zone[]): string {
  const norm = normalizeText(query);
  const available = new Set(zones.map((z) => z.id));
  const pickIfExists = (id: string) => (available.has(id) ? id : zones[0]?.id ?? 'general-az');

  if (!norm) return pickIfExists('general-az');

  if (/\b(sirop|buvable|suspension|solut|toux|mucolyt|antituss|gaviscon|duphalac)\b/.test(norm)) {
    return pickIfExists('sirops');
  }
  if (/\b(pommade|creme|gel|baume|ovule|suppo|dermo|mycos|cutane|topique)\b/.test(norm)) {
    return pickIfExists('pommades');
  }
  if (/\b(collyre|ophtal|oeil|yeux|auricul|oreille|nasal|larmes|goutte)\b/.test(norm)) {
    return pickIfExists('collyres');
  }
  if (/\b(frigo|vaccin|insuline|stylo|froid|ovitrelle|glargine)\b/.test(norm)) {
    return pickIfExists('frigo');
  }
  if (
    /\b(tableau|tableaux|lexomil|bromazepam|rivotril|clonazepam|tramadol|xanax|alprazolam|temesta|lorazepam|stilnox|zolpidem|imovane|zopiclone|valium|diazepam|morphine|opioide|benzodiazepine|psychotrope|stupefiant|somnifere)\b/.test(
      norm
    )
  ) {
    return pickIfExists('tableaux');
  }
  if (/\b(solaire|spf|ecran|micellaire|demaquill|parapharma|bioderma|avene|cerave|uriage|roche posay)\b/.test(norm)) {
    return pickIfExists('parapharmacie');
  }
  if (
    /\b(atb|antibio|amox|clav|cefix|cefuro|ceftri|cipro|oflox|levo|azithro|clarithro|josac|rovamyc|peni|clamoxyl|orelox|pyostacine|bactrim)\b/.test(
      norm
    )
  ) {
    return pickIfExists('atb-az');
  }

  return pickIfExists('general-az');
}

/**
 * Returns other medications in the database that share the exact same DCI (active ingredient).
 */
export function findSameDciEquivalents(
  medications: Medication[],
  target: Medication
): Medication[] {
  const targetDci = normalizeText(target.dci);
  if (!targetDci) return [];

  return medications.filter(
    (med) => med.id !== target.id && normalizeText(med.dci) === targetDci
  );
}

