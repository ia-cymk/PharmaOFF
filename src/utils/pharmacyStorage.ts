import {
  MEDICATIONS,
  ZONES,
  type Medication,
  type MomentPrise,
  type ShelfSection,
  type StatutGrossesse,
  type StatutOrdonnance,
  type TypeMeuble,
  type Zone,
} from '../data/pharmacyData';
import {
  GRID_9X4_UNIT_IDS,
  cloneDefault3DLayout,
  deriveColonneFromLegacy,
  isGridCabinetUnit,
  sanitizeColonne,
  sanitizePharmacy3DLayout,
  type CompartmentType,
  type Pharmacy3DLayoutConfig,
} from '../data/pharmacy3dLayout';
import { normalizeText } from './fuzzySearch';
import { isValidPhotoDataUrl } from './imageCompressor';

export const PHARMACY_STORAGE_KEY = 'officinemap-db-v1';

export const DEFAULT_FAVORITE_IDS: readonly string[] = [
  'doliprane-1000',
  'augmentin-1g',
  'spasfon-lyoc',
  'smecta-3g',
  'fervex-adulte',
];

export interface PharmacyStateData {
  pharmacyName: string;
  zones: Zone[];
  medications: Medication[];
  layout3d: Pharmacy3DLayoutConfig;
  favoriteIds: string[];
}

export interface PharmacyExportPayload {
  version: 1;
  exportedAt: string;
  pharmacyName: string;
  zones: Zone[];
  medications: Medication[];
  layout3d: Pharmacy3DLayoutConfig;
  favoriteIds?: string[];
}

export interface ImportStats {
  zonesAdded: number;
  zonesUpdated: number;
  medsAdded: number;
  medsUpdated: number;
}

export interface QuickMedicationInput {
  id?: string;
  nomCommercial: string;
  dci?: string;
  dosage?: string;
  formeGalenique?: string;
  classeTherapeutique?: string;
  zoneId: string;
  emplacementExact: string;
  furniture3dId?: string;
  compartmentType?: CompartmentType;
  compartmentIndex?: number;
  colonne?: number;
  sectionEtagere?: ShelfSection;
  noteRapide?: string;
  momentPrise?: MomentPrise;
  frigo?: boolean;
  grossesse?: StatutGrossesse;
  ordonnance?: StatutOrdonnance;
  posologie?: string;
  dureeEtRegles?: string;
  effetsIndesirables?: string;
  phraseFr?: string;
  phraseDarija?: string;
  photoDataUrl?: string;
}

export const ZONE_COLOR_PRESETS: Array<{ label: string; hex: string }> = [
  { label: 'Vert officine', hex: '#047857' },
  { label: 'Bleu ATB', hex: '#1D4ED8' },
  { label: 'Ambre dermato', hex: '#B45309' },
  { label: 'Violet sirops', hex: '#7E22CE' },
  { label: 'Turquoise ORL', hex: '#0F766E' },
  { label: 'Cyan frigo', hex: '#0284C7' },
  { label: 'Rouge Tableaux', hex: '#DC2626' },
  { label: 'Rubis urgence', hex: '#BE123C' },
  { label: 'Ardoise comptoir', hex: '#334155' },
];

export function sanitizeFavoriteIds(
  raw: unknown,
  validMedIds?: Set<string>
): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const id = item.trim();
    if (!id || seen.has(id)) continue;
    if (validMedIds && !validMedIds.has(id)) continue;
    seen.add(id);
    result.push(id);
  }

  return result;
}

export function resolveInitialFavoriteIds(
  raw: unknown,
  validMedIds: Set<string>
): string[] {
  if (Array.isArray(raw)) {
    return sanitizeFavoriteIds(raw, validMedIds);
  }
  return DEFAULT_FAVORITE_IDS.filter((id) => validMedIds.has(id));
}

export function cloneDefaultData(): PharmacyStateData {
  const medications = MEDICATIONS.map((m) => ({
    ...m,
    phraseComptoir: { ...m.phraseComptoir },
    conseilComptoir: [...m.conseilComptoir],
    questionsPatient: [...m.questionsPatient],
  }));
  const validMedIds = new Set(medications.map((m) => m.id));

  return {
    pharmacyName: 'Mon Officine',
    zones: ZONES.map((z) => ({ ...z, etageres: [...z.etageres] })),
    medications,
    layout3d: cloneDefault3DLayout(),
    favoriteIds: DEFAULT_FAVORITE_IDS.filter((id) => validMedIds.has(id)),
  };
}

export function slugifyId(text: string, prefix: string = 'item'): string {
  const base = normalizeText(text).replace(/\s+/g, '-').slice(0, 32);
  return base || `${prefix}-${Date.now()}`;
}

function sanitizeZone(raw: unknown, index: number): Zone | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const nom = typeof obj.nom === 'string' ? obj.nom.trim() : '';
  if (!nom) return null;

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : slugifyId(nom, `zone-${index + 1}`);

  const etageres = Array.isArray(obj.etageres)
    ? obj.etageres.filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
    : [];

  const nombreEtageresRaw =
    typeof obj.nombreEtageres === 'number' && Number.isFinite(obj.nombreEtageres)
      ? Math.max(1, Math.min(12, Math.round(obj.nombreEtageres)))
      : Math.max(2, etageres.length || 4);

  const normalizedEtageres =
    etageres.length > 0
      ? etageres
      : Array.from({ length: nombreEtageresRaw }, (_, i) => `Étagère ${i + 1}`);

  const validTypes: TypeMeuble[] = ['Rayonnage', 'Tiroirs', 'Frigo', 'Bacs'];
  const typeMeuble: TypeMeuble = validTypes.includes(obj.typeMeuble as TypeMeuble)
    ? (obj.typeMeuble as TypeMeuble)
    : id === 'frigo'
    ? 'Frigo'
    : 'Rayonnage';

  const couleur =
    typeof obj.couleur === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.couleur.trim())
      ? obj.couleur.trim()
      : '#047857';

  return {
    id,
    nom,
    nomCourt:
      typeof obj.nomCourt === 'string' && obj.nomCourt.trim()
        ? obj.nomCourt.trim()
        : nom.slice(0, 14),
    couleur,
    couleurTexte:
      typeof obj.couleurTexte === 'string' && obj.couleurTexte.trim()
        ? obj.couleurTexte.trim()
        : '#FFFFFF',
    ordre:
      typeof obj.ordre === 'number' && Number.isFinite(obj.ordre)
        ? Math.max(1, Math.round(obj.ordre))
        : index + 1,
    nombreEtageres: nombreEtageresRaw,
    typeMeuble,
    regleClassement:
      typeof obj.regleClassement === 'string' && obj.regleClassement.trim()
        ? obj.regleClassement.trim()
        : 'Alphabétique A-Z',
    estAlphabetique:
      typeof obj.estAlphabetique === 'boolean' ? obj.estAlphabetique : true,
    descriptionPhysique:
      typeof obj.descriptionPhysique === 'string' && obj.descriptionPhysique.trim()
        ? obj.descriptionPhysique.trim()
        : 'Zone de rangement officinale',
    etageres: normalizedEtageres,
    exemplesFormes:
      typeof obj.exemplesFormes === 'string' && obj.exemplesFormes.trim()
        ? obj.exemplesFormes.trim()
        : 'Spécialités pharmaceutiques',
    astuceStagiaire:
      typeof obj.astuceStagiaire === 'string' && obj.astuceStagiaire.trim()
        ? obj.astuceStagiaire.trim()
        : 'Vérifiez l’ordre alphabétique et le dosage exact avant délivrance.',
    photoDataUrl: isValidPhotoDataUrl(obj.photoDataUrl)
      ? obj.photoDataUrl.trim()
      : undefined,
  };
}

function sanitizeMedication(
  raw: unknown,
  fallbackZoneId: string,
  index: number
): Medication | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const nomCommercial =
    typeof obj.nomCommercial === 'string' ? obj.nomCommercial.trim() : '';
  if (!nomCommercial) return null;

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : slugifyId(nomCommercial, `med-${index + 1}`);

  const zoneId =
    typeof obj.zoneId === 'string' && obj.zoneId.trim()
      ? obj.zoneId.trim()
      : fallbackZoneId;

  const dci = typeof obj.dci === 'string' && obj.dci.trim() ? obj.dci.trim() : 'Non précisée';
  const emplacementExact =
    typeof obj.emplacementExact === 'string' && obj.emplacementExact.trim()
      ? obj.emplacementExact.trim()
      : `Lettre ${nomCommercial.charAt(0).toUpperCase()}`;

  const regleParticuliere =
    typeof obj.regleParticuliere === 'string' && obj.regleParticuliere.trim()
      ? obj.regleParticuliere.trim()
      : undefined;

  const momentValues: MomentPrise[] = ['À jeun', 'Pendant repas', 'Indifférent'];
  const momentPrise: MomentPrise = momentValues.includes(obj.momentPrise as MomentPrise)
    ? (obj.momentPrise as MomentPrise)
    : 'Indifférent';

  const grossesseValues: StatutGrossesse[] = ['Autorisé', 'Prudence', 'Contre-indiqué'];
  const grossesse: StatutGrossesse = grossesseValues.includes(
    obj.grossesse as StatutGrossesse
  )
    ? (obj.grossesse as StatutGrossesse)
    : 'Prudence';

  const ordonnanceValues: StatutOrdonnance[] = [
    'Ordonnance obligatoire',
    'Ordonnance / Tableau A',
    'Conseil / Libre',
  ];
  const ordonnance: StatutOrdonnance = ordonnanceValues.includes(
    obj.ordonnance as StatutOrdonnance
  )
    ? (obj.ordonnance as StatutOrdonnance)
    : 'Conseil / Libre';

  const rawPhrase =
    obj.phraseComptoir && typeof obj.phraseComptoir === 'object'
      ? (obj.phraseComptoir as Record<string, unknown>)
      : {};

  const conseilComptoir = Array.isArray(obj.conseilComptoir)
    ? obj.conseilComptoir.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    : [];

  const questionsPatient = Array.isArray(obj.questionsPatient)
    ? obj.questionsPatient.filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
    : [];

  return {
    id,
    nomCommercial,
    dci,
    dosage: typeof obj.dosage === 'string' && obj.dosage.trim() ? obj.dosage.trim() : 'Standard',
    formeGalenique:
      typeof obj.formeGalenique === 'string' && obj.formeGalenique.trim()
        ? obj.formeGalenique.trim()
        : 'Spécialité',
    classeTherapeutique:
      typeof obj.classeTherapeutique === 'string' && obj.classeTherapeutique.trim()
        ? obj.classeTherapeutique.trim()
        : 'Officine',
    zoneId,
    emplacementExact,
    furniture3dId:
      typeof obj.furniture3dId === 'string' && obj.furniture3dId.trim()
        ? obj.furniture3dId.trim()
        : undefined,
    compartmentType:
      obj.compartmentType === 'unit' ||
      obj.compartmentType === 'shelf' ||
      obj.compartmentType === 'drawer'
        ? obj.compartmentType
        : undefined,
    compartmentIndex:
      typeof obj.compartmentIndex === 'number' &&
      Number.isFinite(obj.compartmentIndex) &&
      obj.compartmentIndex >= 1
        ? Math.round(obj.compartmentIndex)
        : undefined,
    colonne: sanitizeColonne(obj.colonne),
    sectionEtagere:
      obj.sectionEtagere === 'gauche' ||
      obj.sectionEtagere === 'milieu' ||
      obj.sectionEtagere === 'droite'
        ? obj.sectionEtagere
        : undefined,
    regleParticuliere,
    momentPrise,
    frigo: typeof obj.frigo === 'boolean' ? obj.frigo : zoneId === 'frigo',
    grossesse,
    ordonnance,
    posologie:
      typeof obj.posologie === 'string' && obj.posologie.trim()
        ? obj.posologie.trim()
        : 'Selon prescription médicale ou notice du laboratoire.',
    dureeEtRegles:
      typeof obj.dureeEtRegles === 'string' && obj.dureeEtRegles.trim()
        ? obj.dureeEtRegles.trim()
        : regleParticuliere || 'Respecter la posologie et vérifier la date de péremption.',
    effetsIndesirables:
      typeof obj.effetsIndesirables === 'string' && obj.effetsIndesirables.trim()
        ? obj.effetsIndesirables.trim()
        : 'Surveiller toute réaction allergique ou gêne digestive inhabituelle.',
    phraseComptoir: {
      fr:
        typeof rawPhrase.fr === 'string' && rawPhrase.fr.trim()
          ? rawPhrase.fr.trim()
          : `« Respectez bien les prises indiquées pour ${nomCommercial} et revenez nous voir si les symptômes persistent. »`,
      darija:
        typeof rawPhrase.darija === 'string' && rawPhrase.darija.trim()
          ? rawPhrase.darija.trim()
          : '« Tebbe3 l-madda w l-weqt li t-teb3ek f l-makla, w ila bqa l-mouchkil rja3 l-3endna. »',
    },
    conseilComptoir:
      conseilComptoir.length > 0
        ? conseilComptoir
        : [regleParticuliere || 'Vérifier le dosage et l’indication au comptoir.'],
    questionsPatient,
    alerteVigilance:
      typeof obj.alerteVigilance === 'string' && obj.alerteVigilance.trim()
        ? obj.alerteVigilance.trim()
        : undefined,
    photoDataUrl: isValidPhotoDataUrl(obj.photoDataUrl)
      ? obj.photoDataUrl.trim()
      : undefined,
  };
}

function migrateMedicationFromPlacard3(med: Medication): Medication {
  const hasLegacyId = med.furniture3dId === 'placard-3';
  const hasLegacyText = /\bplacard\s*3\b/i.test(med.emplacementExact);

  if (!hasLegacyId && !hasLegacyText) {
    return med;
  }

  return {
    ...med,
    furniture3dId: hasLegacyId ? 'placard-2-droite-face-droite' : med.furniture3dId,
    emplacementExact: hasLegacyText
      ? med.emplacementExact.replace(/\bplacard\s*3\b/gi, 'Placard 2-Droite (Face Droite)')
      : med.emplacementExact,
  };
}

function migrateFrigoMedicationTo3DFrigo(med: Medication): Medication {
  if (!med.frigo && med.zoneId !== 'frigo') {
    return med;
  }

  const LEGACY_FRIGO_TEXT_MAP: Record<string, string> = {
    'Bloc Arrière-Gauche · Tiroir 1 · Insulines (Frigo)': 'Frigo (2–8 °C) · Clayette 1 · Insulines',
    'Bloc Arrière-Gauche · Tiroir 2 · Vaccins (Frigo)': 'Frigo (2–8 °C) · Clayette 2 · Vaccins',
  };

  let nextEmplacement = LEGACY_FRIGO_TEXT_MAP[med.emplacementExact] ?? med.emplacementExact;
  if (
    nextEmplacement === med.emplacementExact &&
    /bloc\s+arri[èe]re[-\s]?gauche\s*[·-]\s*tiroir\s+(\d+)/i.test(nextEmplacement)
  ) {
    nextEmplacement = nextEmplacement.replace(
      /bloc\s+arri[èe]re[-\s]?gauche\s*[·-]\s*tiroir\s+(\d+)/i,
      'Frigo (2–8 °C) · Clayette $1'
    );
  }

  const shouldPointToFrigo =
    !med.furniture3dId || med.furniture3dId === 'arriere-gauche' || med.furniture3dId === 'frigo';

  if (!shouldPointToFrigo && nextEmplacement === med.emplacementExact) {
    return med;
  }

  const matchedNum = normalizeText(nextEmplacement).match(/\b(?:clayette|tiroir|etagere|bac)\s+(\d+)\b/);
  const inferredIdx = matchedNum ? parseInt(matchedNum[1], 10) : med.compartmentIndex ?? 1;
  const clampedIdx = Math.max(1, Math.min(4, Number.isFinite(inferredIdx) ? inferredIdx : 1));

  return {
    ...med,
    emplacementExact: nextEmplacement,
    furniture3dId: 'frigo',
    compartmentType: 'shelf',
    compartmentIndex: clampedIdx,
  };
}

function isGridUnitTarget(
  med: Medication,
  layout?: Pharmacy3DLayoutConfig
): boolean {
  if (med.furniture3dId) {
    if (GRID_9X4_UNIT_IDS.has(med.furniture3dId)) return true;
    const unit = layout?.units.find((u) => u.id === med.furniture3dId);
    if (unit && isGridCabinetUnit(unit)) return true;
    return false;
  }
  return (
    med.zoneId === 'atb-az' ||
    (med.zoneId === 'collyres' && !/bloc\s+arri[eè]re[-\s]?gauche\s*[·-]\s*(?:niveau|etagere|tiroir)/i.test(med.emplacementExact)) ||
    /placard\s*1[-\s]?gauche|face\s*droite|placard\s*3|arri[eè]re[-\s]?gauche.*arri[eè]re/i.test(
      med.emplacementExact
    )
  );
}

function applyBackwardCompatibleColonneDefaults(
  med: Medication,
  layout?: Pharmacy3DLayoutConfig
): Medication {
  const validCol = sanitizeColonne(med.colonne);
  if (validCol !== undefined) {
    return validCol === med.colonne ? med : { ...med, colonne: validCol };
  }
  if (!isGridUnitTarget(med, layout)) {
    return med;
  }
  return {
    ...med,
    colonne: deriveColonneFromLegacy(med.sectionEtagere, 1),
  };
}

function migrateGridMedicationsToV5(
  med: Medication,
  defaultMedsById: Map<string, Medication>,
  layout: Pharmacy3DLayoutConfig
): Medication {
  const defaultSample = defaultMedsById.get(med.id);

  // Built-in Sirops samples move cleanly from Placard 2-Droite (Face Droite) / Placard 3 -> Face Arrière du Bloc Arrière-Gauche (9×4)
  if (
    defaultSample &&
    med.zoneId === 'sirops' &&
    defaultSample.furniture3dId === 'arriere-gauche-arriere' &&
    (!med.furniture3dId ||
      med.furniture3dId === 'placard-2-droite-face-droite' ||
      med.furniture3dId === 'placard-3') &&
    /placard\s*2[-\s]?droite|placard\s*3|etagere|arriere[-\s]?gauche/i.test(
      normalizeText(med.emplacementExact)
    )
  ) {
    return {
      ...med,
      furniture3dId: defaultSample.furniture3dId,
      compartmentType: defaultSample.compartmentType,
      compartmentIndex: defaultSample.compartmentIndex,
      colonne: defaultSample.colonne,
      emplacementExact: defaultSample.emplacementExact,
    };
  }

  // Built-in ATB samples on Placard 1-Gauche gain their default 9×4 colonne if untouched
  if (
    defaultSample &&
    med.zoneId === 'atb-az' &&
    med.furniture3dId === 'placard-1-gauche' &&
    med.colonne === undefined
  ) {
    const usesLegacyDefaultText =
      !med.emplacementExact.includes('Col.') &&
      /placard\s*1[-\s]?gauche/i.test(normalizeText(med.emplacementExact));
    return {
      ...med,
      compartmentIndex: usesLegacyDefaultText
        ? defaultSample.compartmentIndex
        : med.compartmentIndex,
      colonne: defaultSample.colonne ?? 1,
      emplacementExact: usesLegacyDefaultText
        ? defaultSample.emplacementExact
        : med.emplacementExact,
    };
  }

  return applyBackwardCompatibleColonneDefaults(med, layout);
}

export function loadPharmacyData(
  storage?: Pick<Storage, 'getItem'> | null
): PharmacyStateData {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;

  if (!targetStorage) return cloneDefaultData();

  try {
    const raw = targetStorage.getItem(PHARMACY_STORAGE_KEY);
    if (!raw) return cloneDefaultData();

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const rawZones = Array.isArray(parsed.zones) ? parsed.zones : [];
    const rawMeds = Array.isArray(parsed.medications) ? parsed.medications : [];

    const zones = rawZones
      .map((z, idx) => sanitizeZone(z, idx))
      .filter((z): z is Zone => z !== null)
      .sort((a, b) => a.ordre - b.ordre);

    if (zones.length === 0) return cloneDefaultData();

    const rawLayoutVersion =
      parsed.layout3d && typeof parsed.layout3d === 'object'
        ? (parsed.layout3d as Record<string, unknown>).version
        : undefined;
    const numericLayoutVersion =
      typeof rawLayoutVersion === 'number' ? rawLayoutVersion : 1;
    const needsV2DemoMigration = numericLayoutVersion < 2;
    const needsV3Migration = numericLayoutVersion < 3;
    const needsV4Migration = numericLayoutVersion < 4;
    const needsV5Migration = numericLayoutVersion < 5;
    const needsV6Migration = numericLayoutVersion < 6;
    const needsV7Migration = numericLayoutVersion < 7;
    const needsV8Migration = numericLayoutVersion < 8;

    // Migrate zones cleanly for v3 (Sirops), v4 (Frigo 3D + Tableaux), v5/v6 (9×4 grids), and v7 (Collyres & Ophtalmo 7×4)
    let migratedZones = zones.map((z) => {
      let nextZone = z;
      if (
        needsV3Migration &&
        nextZone.id === 'sirops' &&
        nextZone.descriptionPhysique === 'Rayonnage bas mural à droite du comptoir, étagères profondes'
      ) {
        nextZone = {
          ...nextZone,
          descriptionPhysique: 'Placard 2-Droite (Face Droite), Allée 3 — étagères côté droit',
        };
      }
      if (needsV4Migration && nextZone.id === 'frigo') {
        const defaultFrigo = ZONES.find((dz) => dz.id === 'frigo');
        if (defaultFrigo) {
          const hasLegacyDesc =
            nextZone.descriptionPhysique ===
            'Réfrigérateur vitré médical (2°C – 8°C) au fond à gauche du comptoir';
          nextZone = {
            ...nextZone,
            couleur: nextZone.couleur === '#0369A1' ? defaultFrigo.couleur : nextZone.couleur,
            descriptionPhysique: hasLegacyDesc
              ? defaultFrigo.descriptionPhysique
              : nextZone.descriptionPhysique,
            etageres: hasLegacyDesc ? [...defaultFrigo.etageres] : nextZone.etageres,
          };
        }
      }
      if ((needsV5Migration || needsV6Migration || needsV7Migration) && nextZone.id === 'sirops') {
        const defaultSirops = ZONES.find((dz) => dz.id === 'sirops');
        if (
          defaultSirops &&
          (nextZone.descriptionPhysique ===
            'Placard 2-Droite (Face Droite), Allée 3 — étagères côté droit' ||
            nextZone.descriptionPhysique ===
              'Rayonnage bas mural à droite du comptoir, étagères profondes' ||
            nextZone.descriptionPhysique ===
              'Face arrière du Bloc Arrière-Gauche — Sirops, Gouttes, Sachets, Suppos, Hygiène')
        ) {
          nextZone = {
            ...nextZone,
            descriptionPhysique: defaultSirops.descriptionPhysique,
          };
        }
      }
      if (needsV5Migration && nextZone.id === 'pommades') {
        const defaultPommades = ZONES.find((dz) => dz.id === 'pommades');
        if (
          defaultPommades &&
          nextZone.descriptionPhysique ===
            'Bloc Arrière-Droite — 6 niveaux + 2 tiroirs bas pour tubes & pommades'
        ) {
          nextZone = {
            ...nextZone,
            descriptionPhysique: defaultPommades.descriptionPhysique,
          };
        }
      }
      if (needsV7Migration && nextZone.id === 'collyres') {
        const defaultCollyres = ZONES.find((dz) => dz.id === 'collyres');
        if (defaultCollyres) {
          const isUntouchedCollyres =
            nextZone.nom === 'Collyres & ORL' || nextZone.couleur === '#0F766E';
          if (isUntouchedCollyres) {
            nextZone = {
              ...defaultCollyres,
              ordre: nextZone.ordre,
              etageres: [...defaultCollyres.etageres],
              photoDataUrl: nextZone.photoDataUrl,
            };
          }
        }
      }
      return nextZone;
    });

    if (needsV4Migration && !migratedZones.some((z) => z.id === 'tableaux')) {
      const defaultTableauxZone = ZONES.find((z) => z.id === 'tableaux');
      if (defaultTableauxZone) {
        const maxOrdre = migratedZones.reduce((max, z) => Math.max(max, z.ordre), 0);
        migratedZones = [
          ...migratedZones,
          {
            ...defaultTableauxZone,
            ordre: Math.max(defaultTableauxZone.ordre, maxOrdre + 1),
            etageres: [...defaultTableauxZone.etageres],
          },
        ].sort((a, b) => a.ordre - b.ordre);
      }
    }

    const validZoneIds = new Set(migratedZones.map((z) => z.id));
    const fallbackZoneId = migratedZones[0].id;
    const sanitizedLayout3d = sanitizePharmacy3DLayout(parsed.layout3d, validZoneIds);
    const defaultMedsById = new Map(MEDICATIONS.map((m) => [m.id, m]));

    const LEGACY_DEMO_LOCATION_MAP: Record<string, string> = {
      'Comptoir 1 · Tiroir rapide 1 · Lettre D': 'Tiroir Comptoir 1 · Module vert · Lettre D',
      'Comptoir 2 · Tiroir rapide 2 · Lettre S': 'Tiroir Comptoir 2 · Module vert · Lettre S',
      'Comptoir 3 · Tiroir rapide 3 · Lettre S': 'Tiroir Comptoir 3 · Module vert · Lettre S',
      'Comptoir 4 · Tiroir rapide 4 · Lettre F': 'Tiroir Comptoir 4 · Module vert · Lettre F',
      'Bloc Arrière-Gauche · Étagère 1 · Lettre M': 'Bloc Arrière-Gauche · Niveau 1 (Plateau bas) · Lettre M',
      'Linéaire Parapharmacie · Étagère 1 · Solaires': 'Linéaire Parapharmacie · Niveau 1 (Plateau bas) · Solaires',
    };

    let medications = rawMeds
      .map((m, idx) => sanitizeMedication(m, fallbackZoneId, idx))
      .filter((m): m is Medication => m !== null)
      .map((m) => {
        let nextMed = validZoneIds.has(m.zoneId) ? m : { ...m, zoneId: fallbackZoneId };
        if (needsV2DemoMigration && LEGACY_DEMO_LOCATION_MAP[nextMed.emplacementExact]) {
          nextMed = {
            ...nextMed,
            emplacementExact: LEGACY_DEMO_LOCATION_MAP[nextMed.emplacementExact],
          };
        }
        if (needsV3Migration) {
          nextMed = migrateMedicationFromPlacard3(nextMed);
        }
        if (needsV4Migration) {
          nextMed = migrateFrigoMedicationTo3DFrigo(nextMed);
        }
        if (needsV5Migration) {
          nextMed = migrateGridMedicationsToV5(nextMed, defaultMedsById, sanitizedLayout3d);
        }
        return applyBackwardCompatibleColonneDefaults(nextMed, sanitizedLayout3d);
      });

    // On v4 upgrade, add the default Moroccan Tableaux examples if missing while preserving all user meds
    if (needsV4Migration && validZoneIds.has('tableaux')) {
      const existingMedIds = new Set(medications.map((m) => m.id));
      const defaultTableauxMeds = MEDICATIONS.filter((m) => m.zoneId === 'tableaux');
      for (const sampleMed of defaultTableauxMeds) {
        if (!existingMedIds.has(sampleMed.id)) {
          medications.push({
            ...sampleMed,
            phraseComptoir: { ...sampleMed.phraseComptoir },
            conseilComptoir: [...sampleMed.conseilComptoir],
            questionsPatient: [...sampleMed.questionsPatient],
          });
          existingMedIds.add(sampleMed.id);
        }
      }
    }

    // On v7 upgrade, replace medications linked to arriere-gauche-arriere with the full Collyres 7×4 inventory
    // while keeping all medications and user modifications on every other furniture unit untouched
    if (needsV7Migration) {
      medications = medications.filter((m) => m.furniture3dId !== 'arriere-gauche-arriere');
      const existingMedIds = new Set(medications.map((m) => m.id));
      const defaultCollyresRearMeds = MEDICATIONS.filter(
        (m) => m.furniture3dId === 'arriere-gauche-arriere'
      );
      for (const collyreMed of defaultCollyresRearMeds) {
        if (!existingMedIds.has(collyreMed.id)) {
          medications.push({
            ...collyreMed,
            zoneId: validZoneIds.has('collyres') ? 'collyres' : fallbackZoneId,
            phraseComptoir: { ...collyreMed.phraseComptoir },
            conseilComptoir: [...collyreMed.conseilComptoir],
            questionsPatient: [...collyreMed.questionsPatient],
          });
          existingMedIds.add(collyreMed.id);
        }
      }
    }

    // On v8 upgrade, replace only medications linked to placard-2-droite-face-droite with the full 4×9 inventory
    // while keeping all medications and user modifications on every other furniture unit untouched
    if (needsV8Migration) {
      medications = medications.filter(
        (m) => m.furniture3dId !== 'placard-2-droite-face-droite'
      );
      const existingMedIds = new Set(medications.map((m) => m.id));
      const defaultPlacard2DroiteFaceDroiteMeds = MEDICATIONS.filter(
        (m) => m.furniture3dId === 'placard-2-droite-face-droite'
      );
      for (const p2dMed of defaultPlacard2DroiteFaceDroiteMeds) {
        if (!existingMedIds.has(p2dMed.id)) {
          medications.push({
            ...p2dMed,
            zoneId: validZoneIds.has('pommades') ? 'pommades' : fallbackZoneId,
            phraseComptoir: { ...p2dMed.phraseComptoir },
            conseilComptoir: [...p2dMed.conseilComptoir],
            questionsPatient: [...p2dMed.questionsPatient],
          });
          existingMedIds.add(p2dMed.id);
        }
      }
    }

    const validMedIds = new Set(medications.map((m) => m.id));

    return {
      pharmacyName:
        typeof parsed.pharmacyName === 'string' && parsed.pharmacyName.trim()
          ? parsed.pharmacyName.trim()
          : 'Mon Officine',
      zones: migratedZones,
      medications,
      layout3d: sanitizedLayout3d,
      favoriteIds: resolveInitialFavoriteIds(parsed.favoriteIds, validMedIds),
    };
  } catch {
    return cloneDefaultData();
  }
}

export function savePharmacyData(
  data: PharmacyStateData,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;

  if (!targetStorage) return;

  try {
    targetStorage.setItem(
      PHARMACY_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        pharmacyName: data.pharmacyName,
        zones: data.zones,
        medications: data.medications,
        layout3d: data.layout3d,
        favoriteIds: data.favoriteIds,
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportPharmacyJson(data: PharmacyStateData): string {
  const payload: PharmacyExportPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    pharmacyName: data.pharmacyName,
    zones: [...data.zones].sort((a, b) => a.ordre - b.ordre),
    medications: data.medications,
    layout3d: data.layout3d,
    favoriteIds: data.favoriteIds,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidatePharmacyImport(
  rawJson: string
):
  | { ok: true; data: Partial<PharmacyStateData> & { zones: Zone[]; medications: Medication[] } }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Fichier JSON invalide : vérifiez la syntaxe.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Le fichier JSON doit contenir un objet avec "zones" et/ou "medications".',
    };
  }

  const obj = parsed as Record<string, unknown>;
  const hasZonesKey = Array.isArray(obj.zones);
  const hasMedsKey = Array.isArray(obj.medications);

  if (!hasZonesKey && !hasMedsKey) {
    return {
      ok: false,
      error: 'Aucune liste "zones" ou "medications" trouvée dans ce fichier JSON.',
    };
  }

  const zones = hasZonesKey
    ? (obj.zones as unknown[])
        .map((z, idx) => sanitizeZone(z, idx))
        .filter((z): z is Zone => z !== null)
        .sort((a, b) => a.ordre - b.ordre)
    : [];

  const validZoneIds = zones.length > 0 ? new Set(zones.map((z) => z.id)) : undefined;
  const layout3d = obj.layout3d
    ? sanitizePharmacy3DLayout(obj.layout3d, validZoneIds)
    : undefined;

  const fallbackZoneId = zones[0]?.id ?? 'general-az';
  const medications = hasMedsKey
    ? (obj.medications as unknown[])
        .map((m, idx) => sanitizeMedication(m, fallbackZoneId, idx))
        .filter((m): m is Medication => m !== null)
        .map((m) =>
          applyBackwardCompatibleColonneDefaults(migrateMedicationFromPlacard3(m), layout3d)
        )
    : [];

  if (zones.length === 0 && medications.length === 0) {
    return {
      ok: false,
      error: 'Le fichier ne contient aucune zone ni aucun médicament valide.',
    };
  }

  const favoriteIds = Array.isArray(obj.favoriteIds)
    ? sanitizeFavoriteIds(obj.favoriteIds)
    : undefined;

  return {
    ok: true,
    data: {
      pharmacyName:
        typeof obj.pharmacyName === 'string' && obj.pharmacyName.trim()
          ? obj.pharmacyName.trim()
          : undefined,
      zones,
      medications,
      layout3d,
      favoriteIds,
    },
  };
}

export function mergePharmacyData(
  current: PharmacyStateData,
  incoming: {
    pharmacyName?: string;
    zones: Zone[];
    medications: Medication[];
    layout3d?: Pharmacy3DLayoutConfig;
    favoriteIds?: string[];
  },
  mode: 'replace' | 'merge'
): PharmacyStateData & { stats: ImportStats } {
  if (mode === 'replace') {
    const nextZones =
      incoming.zones.length > 0
        ? [...incoming.zones].sort((a, b) => a.ordre - b.ordre)
        : current.zones;

    const validZoneIds = new Set(nextZones.map((z) => z.id));
    const fallbackZoneId = nextZones[0]?.id ?? 'general-az';

    const nextLayout3d = sanitizePharmacy3DLayout(
      incoming.layout3d ?? current.layout3d,
      validZoneIds
    );
    const nextMeds = incoming.medications.map((m) => {
      const normalized = validZoneIds.has(m.zoneId) ? m : { ...m, zoneId: fallbackZoneId };
      return applyBackwardCompatibleColonneDefaults(
        migrateMedicationFromPlacard3(normalized),
        nextLayout3d
      );
    });
    const validMedIds = new Set(nextMeds.map((m) => m.id));

    return {
      pharmacyName: incoming.pharmacyName ?? current.pharmacyName,
      zones: nextZones,
      medications: nextMeds,
      layout3d: nextLayout3d,
      favoriteIds: resolveInitialFavoriteIds(incoming.favoriteIds, validMedIds),
      stats: {
        zonesAdded: nextZones.length,
        zonesUpdated: 0,
        medsAdded: nextMeds.length,
        medsUpdated: 0,
      },
    };
  }

  // Merge mode: upsert by id
  const zoneMap = new Map<string, Zone>(current.zones.map((z) => [z.id, z]));
  let zonesAdded = 0;
  let zonesUpdated = 0;

  for (const z of incoming.zones) {
    if (zoneMap.has(z.id)) {
      zonesUpdated += 1;
    } else {
      zonesAdded += 1;
    }
    zoneMap.set(z.id, z);
  }

  const nextZones = Array.from(zoneMap.values()).sort((a, b) => a.ordre - b.ordre);
  const validZoneIds = new Set(nextZones.map((z) => z.id));
  const fallbackZoneId = nextZones[0]?.id ?? 'general-az';

  const medMap = new Map<string, Medication>(current.medications.map((m) => [m.id, m]));
  let medsAdded = 0;
  let medsUpdated = 0;

  const nextLayout3d = sanitizePharmacy3DLayout(
    incoming.layout3d ?? current.layout3d,
    validZoneIds
  );

  for (const m of incoming.medications) {
    const normalizedMed = applyBackwardCompatibleColonneDefaults(
      migrateMedicationFromPlacard3(
        validZoneIds.has(m.zoneId) ? m : { ...m, zoneId: fallbackZoneId }
      ),
      nextLayout3d
    );
    if (medMap.has(normalizedMed.id)) {
      medsUpdated += 1;
    } else {
      medsAdded += 1;
    }
    medMap.set(normalizedMed.id, normalizedMed);
  }

  const nextMeds = Array.from(medMap.values());
  const validMedIds = new Set(nextMeds.map((m) => m.id));
  const mergedFavorites = sanitizeFavoriteIds(
    [...current.favoriteIds, ...(incoming.favoriteIds ?? [])],
    validMedIds
  );

  return {
    pharmacyName: incoming.pharmacyName ?? current.pharmacyName,
    zones: nextZones,
    medications: nextMeds,
    layout3d: nextLayout3d,
    favoriteIds: mergedFavorites,
    stats: {
      zonesAdded,
      zonesUpdated,
      medsAdded,
      medsUpdated,
    },
  };
}

/**
 * Matches a medication's emplacementExact string (e.g. "Étagère 2 · Lettre F",
 * "Tiroir rapide 1 · Lettre D", "Bac 2 · Lettre T") to a 0-based shelf index
 * inside the target Zone so the visual plan highlights the exact row.
 */
export function matchShelfIndex(zone: Zone, emplacementExact: string): number | null {
  const maxShelves = Math.max(1, zone.nombreEtageres, zone.etageres.length);
  const normLoc = normalizeText(emplacementExact);
  if (!normLoc) return 0;

  // 1. Check direct keyword + index match against zone.etageres labels first
  // e.g. "Tiroir rapide 1" or "Tiroir Comptoir 1" matches "Tiroirs Comptoir 1-4"
  if (normLoc.includes('tiroir rapide') || normLoc.includes('tiroir comptoir')) {
    const idx = zone.etageres.findIndex((e) => normalizeText(e).includes('tiroir'));
    if (idx !== -1) return Math.min(idx, maxShelves - 1);
  }

  // 2. Match explicit shelf/drawer/column/tray number: "etagere 2", "tiroir 3", "colonne 4", "bac 2", "clayette 1"
  const explicitMatch = normLoc.match(
    /\b(?:etagere|tiroir|colonne|bac|clayette|niveau|rayon)\s+(\d+)\b/
  );
  if (explicitMatch) {
    const num = parseInt(explicitMatch[1], 10);
    if (num >= 1) {
      return Math.min(num - 1, maxShelves - 1);
    }
  }

  // 3. Fallback: match shared words against zone.etageres entries
  let bestIdx: number | null = null;
  let bestScore = 0;
  const locTokens = normLoc.split(' ').filter((t) => t.length >= 3);

  zone.etageres.forEach((shelfLabel, idx) => {
    const normShelf = normalizeText(shelfLabel);
    let score = 0;
    for (const token of locTokens) {
      if (normShelf.includes(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  });

  if (bestIdx !== null && bestScore > 0) {
    return Math.min(bestIdx, maxShelves - 1);
  }

  return 0;
}

export function createQuickMedication(
  input: QuickMedicationInput,
  existingIds: Set<string>
): Medication {
  const nomCommercial = input.nomCommercial.trim();
  const baseSlug = slugifyId(nomCommercial, 'med');
  let finalId = input.id?.trim() || baseSlug;

  if (!input.id && existingIds.has(finalId)) {
    let counter = 2;
    while (existingIds.has(`${baseSlug}-${counter}`)) {
      counter += 1;
    }
    finalId = `${baseSlug}-${counter}`;
  }

  const note = input.noteRapide?.trim() || '';
  const isFrigo = input.frigo ?? input.zoneId === 'frigo';

  return {
    id: finalId,
    nomCommercial,
    dci: input.dci?.trim() || 'Non précisée',
    dosage: input.dosage?.trim() || 'Standard',
    formeGalenique: input.formeGalenique?.trim() || 'Spécialité',
    classeTherapeutique: input.classeTherapeutique?.trim() || 'Officine',
    zoneId: input.zoneId,
    emplacementExact:
      input.emplacementExact.trim() ||
      `Lettre ${nomCommercial.charAt(0).toUpperCase()}`,
    furniture3dId: input.furniture3dId,
    compartmentType: input.compartmentType,
    compartmentIndex: input.compartmentIndex,
    colonne: sanitizeColonne(input.colonne),
    sectionEtagere:
      input.sectionEtagere === 'gauche' ||
      input.sectionEtagere === 'milieu' ||
      input.sectionEtagere === 'droite'
        ? input.sectionEtagere
        : undefined,
    regleParticuliere: note || undefined,
    momentPrise: input.momentPrise ?? 'Indifférent',
    frigo: isFrigo,
    grossesse: input.grossesse ?? 'Prudence',
    ordonnance: input.ordonnance ?? 'Conseil / Libre',
    posologie:
      input.posologie?.trim() ||
      'Selon prescription médicale ou notice du fabricant.',
    dureeEtRegles:
      input.dureeEtRegles?.trim() ||
      note ||
      'Respecter les prises indiquées et vérifier la date de péremption.',
    effetsIndesirables:
      input.effetsIndesirables?.trim() ||
      'Surveiller toute intolérance digestive ou réaction allergique.',
    phraseComptoir: {
      fr:
        input.phraseFr?.trim() ||
        `« Respectez bien les prises indiquées pour ${nomCommercial} et revenez nous voir si besoin. »`,
      darija:
        input.phraseDarija?.trim() ||
        '« Tebbe3 l-madda w l-weqt dyal d-dwa kifma qal l-tbib aw s-saydali. »',
    },
    conseilComptoir: [
      note ||
        input.dureeEtRegles?.trim() ||
        'Vérifier la posologie et les précautions avant délivrance.',
    ],
    questionsPatient: [],
    photoDataUrl: isValidPhotoDataUrl(input.photoDataUrl)
      ? input.photoDataUrl.trim()
      : undefined,
  };
}
