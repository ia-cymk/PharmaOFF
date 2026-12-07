import type { Medication, ShelfSection, Zone } from './pharmacyData';
import {
  extractSearchInitial,
  inferProbableZoneId,
  normalizeText,
} from '../utils/fuzzySearch';

export type { ShelfSection };

export type Furniture3DType =
  | 'counter'
  | 'back_block'
  | 'parapharmacy'
  | 'aisle_cabinet'
  | 'tableaux_cabinet'
  | 'fridge';

export type AisleId =
  | 'comptoir'
  | 'arriere'
  | 'parapharmacie'
  | 'allee-1'
  | 'allee-2'
  | 'allee-3'
  | 'tableaux-frigo';

export type CompartmentType = 'unit' | 'shelf' | 'drawer';

export type CameraPresetId =
  | 'global'
  | 'comptoir'
  | 'parapharmacie'
  | 'allee-1'
  | 'allee-2'
  | 'allee-3'
  | 'tableaux-frigo'
  | 'top';

export interface Vector3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface Furniture3DUnit {
  id: string;
  name: string;
  shortLabel: string;
  type: Furniture3DType;
  aisle: AisleId;
  zoneId: string;
  /** Optional visual hex color override (keeps double-sided cabinet style consistent) */
  visualColor?: string;
  sortingRule: string;
  position: Vector3Tuple;
  /** Y rotation in radians (0 = faces +Z toward front/customer) */
  rotationY: number;
  dimensions: {
    width: number;
    height: number;
    depth: number;
  };
  /** Number of upper shelves (0 for counter) */
  shelvesCount: number;
  /** Number of bottom drawers (or counter units for type === 'counter') */
  drawersCount: number;
  /** Number of vertical columns when organized as an exact grid (e.g. 4 columns × 9 shelves) */
  columnsCount?: number;
}

export interface Pharmacy3DLayoutConfig {
  version: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  parapharmacieDrawers: 4 | 5;
  placardsShelves: 6 | 7;
  tableauxShelves: 4 | 5;
  frigoShelves: 3 | 4 | 5;
  units: Furniture3DUnit[];
}

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
  position: Vector3Tuple;
  target: Vector3Tuple;
  /** Which aisle to isolate when this camera preset is chosen (null = show all opaque) */
  isolateAisle: AisleId | null;
}

export interface Resolved3DTarget {
  unitId: string;
  compartmentType: CompartmentType;
  /** 1-based index (top-to-bottom 1..7 for Collyres 7×4 or 1..9 for 9×4 grid cabinets) */
  compartmentIndex: number;
  /** 1-based column left-to-right (1..4) for 4-column grid cabinets */
  colonne?: number;
  /** Optional horizontal shelf section (defaults visually to center 'milieu') */
  sectionEtagere?: ShelfSection;
  aisle: AisleId;
  label: string;
}

export const GRID_9X4_COLUMNS = 4 as const;
export const GRID_9X4_SHELVES = 9 as const;
export const COLLYRES_GRID_SHELVES = 7 as const;
export const GRID_9X4_UNIT_IDS = new Set<string>([
  'placard-1-gauche',
  'placard-2-droite-face-droite',
  'arriere-gauche-arriere',
]);

export function isGridCabinetUnit(
  unit: Pick<Furniture3DUnit, 'id' | 'columnsCount'> | null | undefined
): boolean {
  if (!unit) return false;
  return (unit.columnsCount ?? 0) === GRID_9X4_COLUMNS || GRID_9X4_UNIT_IDS.has(unit.id);
}

export function getGridCabinetShelvesCount(
  unitOrId: Pick<Furniture3DUnit, 'id'> | string | null | undefined
): number {
  const id = typeof unitOrId === 'string' ? unitOrId : unitOrId?.id;
  if (id === 'arriere-gauche-arriere') {
    return COLLYRES_GRID_SHELVES;
  }
  return GRID_9X4_SHELVES;
}

export function sanitizeColonne(raw: unknown): 1 | 2 | 3 | 4 | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return undefined;
  const rounded = Math.round(n);
  if (rounded >= 1 && rounded <= 4) {
    return rounded as 1 | 2 | 3 | 4;
  }
  return undefined;
}

export function deriveColonneFromLegacy(
  section?: ShelfSection | unknown,
  fallback: 1 | 2 | 3 | 4 = 1
): 1 | 2 | 3 | 4 {
  const sec = sanitizeShelfSection(section);
  // Vue de face : 1 = tout à gauche, 2 = centre-gauche, 3 = centre-droite, 4 = tout à droite
  if (sec === 'gauche') return 1;
  if (sec === 'milieu') return 2;
  if (sec === 'droite') return 4;
  return fallback;
}

export function formatGridCellLabel(colonne: number, etagere: number): string {
  return `Col. ${colonne} · Ét. ${etagere}`;
}

export function formatCompactGridCellLabel(colonne: number, etagere: number): string {
  return `C${colonne} · É${etagere}`;
}

export interface FloorMarkerConfig {
  id: string;
  text: string;
  subtext?: string;
  position: Vector3Tuple;
  rotationY: number;
  width: number;
  depth: number;
  accentColor: string;
  arrowDirection?: 'back' | 'left';
}

export const CAMERA_PRESETS: CameraPresetConfig[] = [
  {
    id: 'global',
    label: 'Vue globale',
    shortLabel: 'Globale',
    position: { x: 6.9, y: 9.2, z: 10.9 },
    target: { x: -1.0, y: 0.9, z: -0.1 },
    isolateAisle: null,
  },
  {
    id: 'comptoir',
    label: 'Comptoir & Arrière',
    shortLabel: 'Comptoir',
    position: { x: 0.55, y: 3.25, z: 7.95 },
    target: { x: 0.2, y: 1.02, z: 2.35 },
    isolateAisle: 'comptoir',
  },
  {
    id: 'parapharmacie',
    label: 'Parapharmacie',
    shortLabel: 'Parapharma',
    position: { x: -0.75, y: 2.35, z: 3.95 },
    target: { x: -5.2, y: 1.12, z: 3.1 },
    isolateAisle: 'parapharmacie',
  },
  {
    id: 'allee-1',
    label: 'Allée 1',
    shortLabel: 'Allée 1',
    position: { x: -3.0, y: 2.25, z: 1.05 },
    target: { x: -3.0, y: 1.18, z: -3.15 },
    isolateAisle: 'allee-1',
  },
  {
    id: 'allee-2',
    label: 'Allée 2',
    shortLabel: 'Allée 2',
    position: { x: 0.0, y: 2.25, z: 1.05 },
    target: { x: 0.0, y: 1.18, z: -3.15 },
    isolateAisle: 'allee-2',
  },
  {
    id: 'allee-3',
    label: 'Allée 3',
    shortLabel: 'Allée 3',
    position: { x: 4.15, y: 2.25, z: -0.35 },
    target: { x: 1.8, y: 1.22, z: -3.15 },
    isolateAisle: 'allee-3',
  },
  {
    id: 'tableaux-frigo',
    label: 'Tableaux & Frigo',
    shortLabel: 'Tableaux/Frigo',
    position: { x: -1.65, y: 2.15, z: -2.05 },
    target: { x: -6.1, y: 1.12, z: -3.18 },
    isolateAisle: 'tableaux-frigo',
  },
  {
    id: 'top',
    label: 'Vue de dessus',
    shortLabel: 'Dessus',
    position: { x: -1.1, y: 19.6, z: 2.1 },
    target: { x: -1.1, y: 0.0, z: 0.0 },
    isolateAisle: null,
  },
];

export const FLOOR_MARKERS: FloorMarkerConfig[] = [
  {
    id: 'marker-comptoir',
    text: 'COMPTOIR',
    subtext: 'Module vert · 4 tiroirs',
    position: { x: 0.0, y: 0.016, z: 5.05 },
    rotationY: 0,
    width: 2.8,
    depth: 0.68,
    accentColor: '#65A30D',
  },
  {
    id: 'marker-entree',
    text: 'ENTRÉE ARRIÈRE',
    position: { x: 0.0, y: 0.016, z: 1.4 },
    rotationY: 0,
    width: 1.65,
    depth: 0.72,
    accentColor: '#0F766E',
    arrowDirection: 'back',
  },
  {
    id: 'marker-parapharmacie',
    text: 'PARAPHARMACIE',
    subtext: '6 niveaux · Tiroirs verts',
    position: { x: -4.25, y: 0.016, z: 3.1 },
    rotationY: Math.PI / 2,
    width: 2.85,
    depth: 0.64,
    accentColor: '#BE185D',
  },
  {
    id: 'marker-allee-1',
    text: 'ALLÉE 1',
    subtext: 'ATB (9×4) · A–L',
    position: { x: -3.0, y: 0.016, z: -0.25 },
    rotationY: 0,
    width: 1.45,
    depth: 0.64,
    accentColor: '#1D4ED8',
  },
  {
    id: 'marker-allee-2',
    text: 'ALLÉE 2',
    subtext: '2 placards',
    position: { x: 0.0, y: 0.016, z: -0.25 },
    rotationY: 0,
    width: 1.45,
    depth: 0.64,
    accentColor: '#047857',
  },
  {
    id: 'marker-allee-3',
    text: 'ALLÉE 3',
    subtext: 'Face droite · 9×4',
    position: { x: 2.85, y: 0.016, z: -0.25 },
    rotationY: 0,
    width: 1.65,
    depth: 0.64,
    accentColor: '#B45309',
  },
  {
    id: 'marker-tableaux',
    text: 'TABLEAUX',
    subtext: 'Zone réglementée',
    position: { x: -5.12, y: 0.016, z: -2.15 },
    rotationY: Math.PI / 2,
    width: 1.55,
    depth: 0.52,
    accentColor: '#DC2626',
  },
  {
    id: 'marker-frigo',
    text: 'FRIGO 2–8 °C',
    subtext: 'Chaîne du froid',
    position: { x: -5.12, y: 0.016, z: -4.18 },
    rotationY: Math.PI / 2,
    width: 1.55,
    depth: 0.52,
    accentColor: '#0284C7',
  },
];

export const DEFAULT_PHARMACY_3D_LAYOUT: Pharmacy3DLayoutConfig = {
  version: 8,
  parapharmacieDrawers: 5,
  placardsShelves: 7,
  tableauxShelves: 5,
  frigoShelves: 4,
  units: [
    // A. Zone Comptoir (avant) : 4 caissons visuels, seul le 3e module vert contient 4 tiroirs empilés
    {
      id: 'comptoir',
      name: 'Comptoir (Module vert)',
      shortLabel: 'Comptoir',
      type: 'counter',
      aisle: 'comptoir',
      zoneId: 'general-az',
      sortingRule:
        '3e caisson vert pomme : 4 tiroirs empilés de haut en bas (Tiroir Comptoir 1 à 4) pour fortes rotations',
      position: { x: 0.0, y: 0, z: 3.85 },
      rotationY: 0,
      dimensions: { width: 4.8, height: 1.06, depth: 0.86 },
      shelvesCount: 0,
      drawersCount: 4,
    },

    // B. Mur Arrière-Comptoir (de part et d'autre du passage central) : face avant 6 niveaux + 2 tiroirs bas verts
    {
      id: 'arriere-gauche',
      name: 'Bloc Arrière-Gauche',
      shortLabel: 'Arrière G.',
      type: 'back_block',
      aisle: 'arriere',
      zoneId: 'collyres',
      sortingRule:
        'Niveau 1 (Plateau bas) + 5 étagères verre (2 à 6) Collyres/ORL + 2 tiroirs bas verts accès rapide',
      position: { x: -2.15, y: 0, z: 1.4 },
      rotationY: 0,
      dimensions: { width: 2.25, height: 2.28, depth: 0.62 },
      shelvesCount: 6,
      drawersCount: 2,
    },
    // Face arrière du Bloc Arrière-Gauche (double face dos à dos, grille 7 étagères × 4 colonnes = 28 cases Collyres & Ophtalmo)
    {
      id: 'arriere-gauche-arriere',
      name: 'Bloc Arrière-Gauche (Face Arrière)',
      shortLabel: 'Arrière-G (Arr.)',
      type: 'back_block',
      aisle: 'arriere',
      zoneId: 'collyres',
      visualColor: '#06B6D4',
      sortingRule:
        'Collyres & Ophtalmo (A–Z) · 7 étagères de haut en bas (1 à 6 verre fin + 7 plateau bas pommades) × 4 colonnes (gauche → droite)',
      position: { x: -2.15, y: 0, z: 0.78 },
      rotationY: Math.PI,
      dimensions: { width: 2.25, height: 2.62, depth: 0.52 },
      shelvesCount: 7,
      drawersCount: 0,
      columnsCount: 4,
    },
    {
      id: 'arriere-droite',
      name: 'Bloc Arrière-Droite',
      shortLabel: 'Arrière D.',
      type: 'back_block',
      aisle: 'arriere',
      zoneId: 'pommades',
      sortingRule:
        'Niveau 1 (Plateau bas) + 5 étagères verre (2 à 6) Pommades & gels + 2 tiroirs bas verts crèmes/gels A-Z',
      position: { x: 2.15, y: 0, z: 1.4 },
      rotationY: 0,
      dimensions: { width: 2.25, height: 2.28, depth: 0.62 },
      shelvesCount: 6,
      drawersCount: 2,
    },

    // C. Espace Parapharmacie (à gauche de l'espace comptoir) : 6 niveaux + 4 ou 5 tiroirs bas verts
    {
      id: 'parapharmacie',
      name: 'Linéaire Parapharmacie',
      shortLabel: 'Parapharma',
      type: 'parapharmacy',
      aisle: 'parapharmacie',
      zoneId: 'parapharmacie',
      sortingRule:
        'Niveau 1 (Plateau bas) + 5 étagères verre (2 à 6) dermocosmétique & solaires + tiroirs bas verts de réserve',
      position: { x: -5.35, y: 0, z: 3.1 },
      rotationY: Math.PI / 2,
      dimensions: { width: 4.5, height: 2.28, depth: 0.62 },
      shelvesCount: 6,
      drawersCount: 5,
    },

    // D. Zone Arrière / Couloirs : Placard 1-Gauche (9×4), Placard 2-Droite Face Droite (9×4) + 3 faces standard
    // Allée 1 (gauche) : Placard 1-Gauche (9 étagères × 4 colonnes) face à Placard 1-Droite
    {
      id: 'placard-1-gauche',
      name: 'Placard 1-Gauche',
      shortLabel: 'Placard 1-G',
      type: 'aisle_cabinet',
      aisle: 'allee-1',
      zoneId: 'atb-az',
      sortingRule:
        'ATB + Général A–Z · 9 étagères (haut → bas) × 4 colonnes (gauche → droite)',
      position: { x: -4.15, y: 0, z: -3.15 },
      rotationY: Math.PI / 2,
      dimensions: { width: 4.1, height: 2.66, depth: 0.6 },
      shelvesCount: 9,
      drawersCount: 0,
      columnsCount: 4,
    },
    {
      id: 'placard-1-droite',
      name: 'Placard 1-Droite',
      shortLabel: 'Placard 1-D',
      type: 'aisle_cabinet',
      aisle: 'allee-1',
      zoneId: 'general-az',
      sortingRule: 'Général A-Z · Spécialités A à L par ordre alphabétique',
      position: { x: -1.85, y: 0, z: -3.15 },
      rotationY: -Math.PI / 2,
      dimensions: { width: 4.1, height: 2.42, depth: 0.6 },
      shelvesCount: 7,
      drawersCount: 0,
    },

    // Allée 2 (milieu) : 2 grands placards face à face (face opposée intacte)
    {
      id: 'placard-2-gauche',
      name: 'Placard 2-Gauche',
      shortLabel: 'Placard 2-G',
      type: 'aisle_cabinet',
      aisle: 'allee-2',
      zoneId: 'general-az',
      sortingRule: 'Général A-Z · Spécialités M à R par ordre alphabétique',
      position: { x: -1.15, y: 0, z: -3.15 },
      rotationY: Math.PI / 2,
      dimensions: { width: 4.1, height: 2.42, depth: 0.6 },
      shelvesCount: 7,
      drawersCount: 0,
    },
    {
      id: 'placard-2-droite',
      name: 'Placard 2-Droite',
      shortLabel: 'Placard 2-D',
      type: 'aisle_cabinet',
      aisle: 'allee-2',
      zoneId: 'general-az',
      sortingRule: 'Général A-Z · Spécialités S à Z & réserve chronique',
      position: { x: 1.15, y: 0, z: -3.15 },
      rotationY: -Math.PI / 2,
      dimensions: { width: 4.1, height: 2.42, depth: 0.6 },
      shelvesCount: 7,
      drawersCount: 0,
    },

    // Allée 3 (droite) : face droite du Placard 2-Droite (grille 9 étagères × 4 colonnes, sans modifier la face opposée)
    {
      id: 'placard-2-droite-face-droite',
      name: 'Placard 2-Droite (Face Droite)',
      shortLabel: 'Placard 2-D (D)',
      type: 'aisle_cabinet',
      aisle: 'allee-3',
      zoneId: 'pommades',
      visualColor: '#B45309',
      sortingRule:
        'Pommades, ORL, Gynéco, Injectables · 9 étagères (haut → bas) × 4 colonnes (gauche → droite)',
      position: { x: 1.8, y: 0, z: -3.15 },
      rotationY: Math.PI / 2,
      dimensions: { width: 4.1, height: 2.66, depth: 0.6 },
      shelvesCount: 9,
      drawersCount: 0,
      columnsCount: 4,
    },

    // E. Couloir Gauche (derrière Placard 1-Gauche) : Armoire Tableaux (devant) puis Frigo (derrière)
    {
      id: 'tableaux',
      name: 'Armoire Tableaux',
      shortLabel: 'Tableaux',
      type: 'tableaux_cabinet',
      aisle: 'tableaux-frigo',
      zoneId: 'tableaux',
      visualColor: '#DC2626',
      sortingRule:
        'Zone réglementée sous clé : Tableaux & ordonnances sécurisées (A-Z + registre obligatoire)',
      position: { x: -6.15, y: 0, z: -2.15 },
      rotationY: Math.PI / 2,
      dimensions: { width: 1.65, height: 2.24, depth: 0.64 },
      shelvesCount: 5,
      drawersCount: 0,
    },
    {
      id: 'frigo',
      name: 'Frigo (2–8 °C)',
      shortLabel: 'Frigo',
      type: 'fridge',
      aisle: 'tableaux-frigo',
      zoneId: 'frigo',
      visualColor: '#0284C7',
      sortingRule:
        'Chaîne du froid 2–8 °C : Clayette 1 Insulines · Clayette 2 Vaccins · Clayette 3 Collyres · Clayette 4 Probiotiques',
      position: { x: -6.13, y: 0, z: -4.18 },
      rotationY: Math.PI / 2,
      dimensions: { width: 1.7, height: 2.18, depth: 0.68 },
      shelvesCount: 4,
      drawersCount: 0,
    },
  ],
};

export function cloneDefault3DLayout(): Pharmacy3DLayoutConfig {
  return {
    version: 8,
    parapharmacieDrawers: DEFAULT_PHARMACY_3D_LAYOUT.parapharmacieDrawers,
    placardsShelves: DEFAULT_PHARMACY_3D_LAYOUT.placardsShelves,
    tableauxShelves: DEFAULT_PHARMACY_3D_LAYOUT.tableauxShelves,
    frigoShelves: DEFAULT_PHARMACY_3D_LAYOUT.frigoShelves,
    units: DEFAULT_PHARMACY_3D_LAYOUT.units.map((u) => ({
      ...u,
      position: { ...u.position },
      dimensions: { ...u.dimensions },
    })),
  };
}

/**
 * Applies structural parameters (parapharmacie drawers 4|5, placards shelves 6|7,
 * tableaux shelves 4|5, frigo clayettes 3|4|5) cleanly across the matching units in a layout config.
 * The dedicated 4-column grid cabinets always retain their fixed grid (7×4 for Collyres rear block, 9×4 for placards).
 */
export function applyLayoutStructureParams(
  layout: Pharmacy3DLayoutConfig,
  params: {
    parapharmacieDrawers?: 4 | 5;
    placardsShelves?: 6 | 7;
    tableauxShelves?: 4 | 5;
    frigoShelves?: 3 | 4 | 5;
  }
): Pharmacy3DLayoutConfig {
  const nextParaDrawers: 4 | 5 =
    params.parapharmacieDrawers === 4 || params.parapharmacieDrawers === 5
      ? params.parapharmacieDrawers
      : layout.parapharmacieDrawers;
  const nextPlacardShelves: 6 | 7 =
    params.placardsShelves === 6 || params.placardsShelves === 7
      ? params.placardsShelves
      : layout.placardsShelves;
  const nextTableauxShelves: 4 | 5 =
    params.tableauxShelves === 4 || params.tableauxShelves === 5
      ? params.tableauxShelves
      : layout.tableauxShelves ?? 5;
  const nextFrigoShelves: 3 | 4 | 5 =
    params.frigoShelves === 3 || params.frigoShelves === 4 || params.frigoShelves === 5
      ? params.frigoShelves
      : layout.frigoShelves ?? 4;

  return {
    ...layout,
    version: 8,
    parapharmacieDrawers: nextParaDrawers,
    placardsShelves: nextPlacardShelves,
    tableauxShelves: nextTableauxShelves,
    frigoShelves: nextFrigoShelves,
    units: layout.units.map((u) => {
      if (isGridCabinetUnit(u)) {
        return {
          ...u,
          shelvesCount: getGridCabinetShelvesCount(u),
          columnsCount: GRID_9X4_COLUMNS,
        };
      }
      if (u.type === 'parapharmacy') {
        return { ...u, drawersCount: nextParaDrawers };
      }
      if (u.type === 'aisle_cabinet') {
        return { ...u, shelvesCount: nextPlacardShelves };
      }
      if (u.type === 'tableaux_cabinet') {
        return { ...u, shelvesCount: nextTableauxShelves };
      }
      if (u.type === 'fridge') {
        return { ...u, shelvesCount: nextFrigoShelves };
      }
      return u;
    }),
  };
}

const LEGACY_V1_RULES_BY_ID: Record<string, string> = {
  comptoir: 'Fortes rotations comptoir (Doliprane, Spasfon, Smecta, Fervex)',
  'arriere-gauche': '4 étagères Collyres/ORL & sprays + 2 tiroirs bas chaîne du froid / accès rapide',
  'arriere-droite': '4 étagères Pommades & gels topiques + 2 tiroirs bas crèmes/gels buccaux A-Z',
  parapharmacie: '4 longues étagères dermocosmétique & solaires + 5 tiroirs de réserve en bas',
};

const LEGACY_PRE_V4_ARRIERE_GAUCHE_RULE =
  'Niveau 1 (Plateau bas) + 5 étagères verre (2 à 6) Collyres/ORL + 2 tiroirs bas verts chaîne du froid';

const LEGACY_PRE_V5_RULES_BY_ID: Record<string, string> = {
  'placard-1-gauche': 'Antibiotiques oraux A-Z (étages 1 à 7, de haut en bas)',
  'placard-2-droite-face-droite':
    'Sirops, solutions buvables & pédiatrie classés par indication puis A-Z',
};

const LEGACY_PRE_V6_RULES_BY_ID: Record<string, string> = {
  'arriere-gauche-arriere':
    'Sirops, Gouttes, Sachets, Suppos, Hygiène · 9 étagères (haut → bas) × 4 colonnes (droite → gauche)',
  'placard-1-gauche':
    'ATB + Général A–Z · 9 étagères (haut → bas) × 4 colonnes (droite → gauche)',
  'placard-2-droite-face-droite':
    'Pommades, ORL, Gynéco, Injectables · 9 étagères (haut → bas) × 4 colonnes (droite → gauche)',
};

const LEGACY_PRE_V7_ARRIERE_GAUCHE_ARRIERE_RULE =
  'Sirops, Gouttes, Sachets, Suppos, Hygiène · 9 étagères (haut → bas) × 4 colonnes (gauche → droite)';

/**
 * Sanitizes a raw persisted/imported 3D layout object, merging cleanly with
 * the architectural blueprint so every required unit always exists and has valid geometry.
 */
export function sanitizePharmacy3DLayout(
  raw: unknown,
  validZoneIds?: Set<string>
): Pharmacy3DLayoutConfig {
  const defaults = cloneDefault3DLayout();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }

  const obj = raw as Record<string, unknown>;
  const rawVersion = typeof obj.version === 'number' ? obj.version : 1;
  const isLegacyV1 = rawVersion < 2;
  const isLegacyBeforeV3 = rawVersion < 3;
  const isLegacyBeforeV4 = rawVersion < 4;
  const isLegacyBeforeV5 = rawVersion < 5;
  const isLegacyBeforeV6 = rawVersion < 6;
  const isLegacyBeforeV7 = rawVersion < 7;
  const parapharmacieDrawers: 4 | 5 =
    obj.parapharmacieDrawers === 4 ? 4 : 5;
  const placardsShelves: 6 | 7 =
    obj.placardsShelves === 6 ? 6 : 7;
  const tableauxShelves: 4 | 5 =
    obj.tableauxShelves === 4 ? 4 : 5;
  const frigoShelves: 3 | 4 | 5 =
    obj.frigoShelves === 3 || obj.frigoShelves === 5 ? obj.frigoShelves : 4;

  const incomingUnits = Array.isArray(obj.units) ? obj.units : [];
  const incomingById = new Map<string, Record<string, unknown>>();
  for (const item of incomingUnits) {
    if (item && typeof item === 'object' && typeof (item as Record<string, unknown>).id === 'string') {
      incomingById.set((item as Record<string, unknown>).id as string, item as Record<string, unknown>);
    }
  }

  const fallbackZoneId = validZoneIds ? Array.from(validZoneIds)[0] ?? 'general-az' : 'general-az';

  const units = defaults.units.map((baseUnit) => {
    // Migrate legacy v1/v2 `placard-3` customizations onto `placard-2-droite-face-droite`
    const legacyPlacard3 =
      isLegacyBeforeV3 && baseUnit.id === 'placard-2-droite-face-droite'
        ? incomingById.get('placard-3')
        : undefined;
    const inc = incomingById.get(baseUnit.id) ?? legacyPlacard3;

    let zoneId = baseUnit.zoneId;
    if (inc && typeof inc.zoneId === 'string' && inc.zoneId.trim()) {
      zoneId = inc.zoneId.trim();
    }
    if (validZoneIds && validZoneIds.size > 0 && !validZoneIds.has(zoneId)) {
      zoneId = validZoneIds.has(baseUnit.zoneId) ? baseUnit.zoneId : fallbackZoneId;
    }

    const rawName =
      inc && typeof inc.name === 'string' && inc.name.trim()
        ? inc.name.trim()
        : baseUnit.name;

    // Upgrade untouched pre-v5 default Placard 2-Droite (Face Droite) from Sirops -> Pommades/ORL/Gynéco/Injectables
    const isUntouchedLegacyRightFace =
      isLegacyBeforeV5 &&
      !isLegacyBeforeV3 &&
      baseUnit.id === 'placard-2-droite-face-droite' &&
      zoneId === 'sirops' &&
      rawName === baseUnit.name;
    if (isUntouchedLegacyRightFace) {
      zoneId = baseUnit.zoneId;
    }

    // Upgrade untouched pre-v7 default Bloc Arrière-Gauche (Face Arrière) from Sirops -> Collyres & Ophtalmo (7×4)
    const isUntouchedLegacyBackLeftRear =
      isLegacyBeforeV7 &&
      baseUnit.id === 'arriere-gauche-arriere' &&
      zoneId === 'sirops' &&
      rawName === baseUnit.name;
    if (isUntouchedLegacyBackLeftRear) {
      zoneId = baseUnit.zoneId;
    }

    // Upgrade legacy v1 counter name & legacy v2 "Placard 3" default name smoothly
    const isLegacyPlacard3DefaultName =
      legacyPlacard3 !== undefined &&
      !incomingById.has(baseUnit.id) &&
      /^placard\s*3$/i.test(rawName);
    const name =
      (isLegacyV1 && baseUnit.id === 'comptoir' && rawName === 'Comptoir Principal') ||
      isLegacyPlacard3DefaultName
        ? baseUnit.name
        : rawName;

    const shortLabel =
      isLegacyPlacard3DefaultName
        ? baseUnit.shortLabel
        : inc && typeof inc.shortLabel === 'string' && inc.shortLabel.trim()
        ? inc.shortLabel.trim()
        : name.slice(0, 14);

    const rawRule =
      inc && typeof inc.sortingRule === 'string' && inc.sortingRule.trim()
        ? inc.sortingRule.trim()
        : baseUnit.sortingRule;

    const sortingRule =
      (isLegacyV1 && LEGACY_V1_RULES_BY_ID[baseUnit.id] === rawRule) ||
      (isLegacyBeforeV4 &&
        baseUnit.id === 'arriere-gauche' &&
        rawRule === LEGACY_PRE_V4_ARRIERE_GAUCHE_RULE) ||
      (isLegacyBeforeV5 && LEGACY_PRE_V5_RULES_BY_ID[baseUnit.id] === rawRule) ||
      (isLegacyBeforeV6 && LEGACY_PRE_V6_RULES_BY_ID[baseUnit.id] === rawRule) ||
      (isLegacyBeforeV7 &&
        baseUnit.id === 'arriere-gauche-arriere' &&
        (rawRule === LEGACY_PRE_V7_ARRIERE_GAUCHE_ARRIERE_RULE ||
          rawRule === LEGACY_PRE_V6_RULES_BY_ID['arriere-gauche-arriere']))
        ? baseUnit.sortingRule
        : rawRule;

    // Keep distinctive colors on grid cabinets, Armoire Tableaux & Frigo
    // when linked to their default zones (or legacy Placard 3 sirops green), or respect user-reassigned zone color
    const visualColor =
      typeof inc?.visualColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(inc.visualColor)
        ? isUntouchedLegacyRightFace || isUntouchedLegacyBackLeftRear
          ? baseUnit.visualColor
          : inc.visualColor
        : baseUnit.visualColor && zoneId === baseUnit.zoneId
        ? baseUnit.visualColor
        : legacyPlacard3 && zoneId === 'sirops'
        ? '#047857'
        : undefined;

    // Enforce grid geometry on the 3 dedicated grid faces (7×4 on arriere-gauche-arriere, 9×4 on placards)
    const isGrid = isGridCabinetUnit(baseUnit);
    const shelvesCount = isGrid
      ? getGridCabinetShelvesCount(baseUnit)
      : baseUnit.type === 'aisle_cabinet'
      ? placardsShelves
      : baseUnit.type === 'tableaux_cabinet'
      ? tableauxShelves
      : baseUnit.type === 'fridge'
      ? frigoShelves
      : baseUnit.shelvesCount;
    const drawersCount = isGrid
      ? 0
      : baseUnit.type === 'parapharmacy'
      ? parapharmacieDrawers
      : baseUnit.drawersCount;

    return {
      ...baseUnit,
      name,
      shortLabel,
      zoneId,
      visualColor,
      sortingRule,
      shelvesCount,
      drawersCount,
      columnsCount: isGrid ? GRID_9X4_COLUMNS : undefined,
    };
  });

  return {
    version: 8,
    parapharmacieDrawers,
    placardsShelves,
    tableauxShelves,
    frigoShelves,
    units,
  };
}

export function isGlassDisplayUnit(
  unitType: Furniture3DType,
  unitOrId?: Pick<Furniture3DUnit, 'id' | 'columnsCount'> | null
): boolean {
  if (unitOrId && isGridCabinetUnit(unitOrId)) {
    return false;
  }
  return unitType === 'parapharmacy' || unitType === 'back_block';
}

export function formatCompartmentName(
  unit: Furniture3DUnit,
  type: CompartmentType,
  index: number,
  colonne?: number
): string {
  if (unit.type === 'counter' || type === 'unit') {
    return `Tiroir Comptoir ${index}`;
  }
  if (type === 'drawer') {
    return `Tiroir ${index}`;
  }
  if (unit.type === 'fridge') {
    return `Clayette ${index}`;
  }
  if (isGridCabinetUnit(unit) && type === 'shelf') {
    const validCol = sanitizeColonne(colonne);
    if (validCol !== undefined) {
      return formatGridCellLabel(validCol, index);
    }
    return `Étagère ${index}`;
  }
  if (isGlassDisplayUnit(unit.type, unit) && index === 1) {
    return 'Niveau 1 (Plateau bas)';
  }
  return `Étagère ${index}`;
}

export function sanitizeShelfSection(raw: unknown): ShelfSection | undefined {
  if (typeof raw !== 'string') return undefined;
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'gauche' || normalized === 'milieu' || normalized === 'droite') {
    return normalized;
  }
  return undefined;
}

export function formatShelfSectionLabel(section?: ShelfSection): string {
  if (section === 'gauche') return 'Gauche';
  if (section === 'droite') return 'Droite';
  return 'Milieu';
}

/**
 * Returns the normalized horizontal offset along a furniture unit's local X axis
 * when facing the unit's front face (-1/3 = Gauche, 0 = Milieu, +1/3 = Droite).
 */
export function getShelfSectionOffsetRatio(section?: ShelfSection): number {
  if (section === 'gauche') return -1 / 3;
  if (section === 'droite') return 1 / 3;
  return 0;
}

export function formatFull3DLocation(
  unit: Furniture3DUnit,
  type: CompartmentType,
  index: number,
  section?: ShelfSection,
  colonne?: number
): string {
  const validCol = isGridCabinetUnit(unit) && type === 'shelf' ? sanitizeColonne(colonne) : undefined;
  const base =
    unit.type === 'counter' || type === 'unit'
      ? `Tiroir Comptoir ${index}`
      : `${unit.name} · ${formatCompartmentName(unit, type, index, validCol)}`;
  if (section && type === 'shelf' && !isGridCabinetUnit(unit)) {
    return `${base} · ${formatShelfSectionLabel(section)}`;
  }
  return base;
}

/**
 * Returns the camera preset id best suited to inspect a given furniture unit or aisle.
 */
export function getCameraPresetForUnit(unit: Furniture3DUnit): CameraPresetId {
  switch (unit.aisle) {
    case 'comptoir':
    case 'arriere':
      return 'comptoir';
    case 'parapharmacie':
      return 'parapharmacie';
    case 'allee-1':
      return 'allee-1';
    case 'allee-2':
      return 'allee-2';
    case 'allee-3':
      return 'allee-3';
    case 'tableaux-frigo':
      return 'tableaux-frigo';
  }
}

/**
 * Computes which furniture unit IDs remain fully opaque (100%) when isolating an aisle
 * or a specific furniture unit. All other units become semi-transparent (~15% opacity).
 */
export function getFocusedUnitIds(
  layout: Pharmacy3DLayoutConfig,
  isolatedAisle: AisleId | null,
  focusedUnitId: string | null
): Set<string> | null {
  if (!isolatedAisle && !focusedUnitId) {
    return null; // null means ALL units are fully opaque
  }

  // If isolating an aisle, show all furniture belonging to that aisle
  if (isolatedAisle) {
    const matching = new Set<string>();
    for (const unit of layout.units) {
      if (isolatedAisle === 'comptoir' || isolatedAisle === 'arriere') {
        if (unit.aisle === 'comptoir' || unit.aisle === 'arriere') {
          matching.add(unit.id);
        }
      } else if (unit.aisle === isolatedAisle) {
        matching.add(unit.id);
      }
    }
    if (focusedUnitId) {
      matching.add(focusedUnitId);
    }
    return matching;
  }

  if (focusedUnitId) {
    const unit = layout.units.find((u) => u.id === focusedUnitId);
    if (!unit) return null;
    // When focusing an aisle cabinet, also keep its opposing cabinet in the same aisle visible
    const matching = new Set<string>();
    for (const u of layout.units) {
      if (u.aisle === unit.aisle) {
        matching.add(u.id);
      }
    }
    return matching;
  }

  return null;
}

/**
 * Computes the X offset of the 3rd green drawer bay inside the main counter (4 bays total).
 */
export function getCounterActiveModuleCenterX(counterWidth: number): number {
  const gap = 0.04;
  const bayCount = 4;
  const cellW = (counterWidth - gap * (bayCount + 1)) / bayCount;
  return -counterWidth / 2 + gap + cellW / 2 + 2 * (cellW + gap);
}

/**
 * Computes an ideal camera position + lookAt target focused closely on a specific furniture unit
 * (with unobstructed sightline into the aisle or toward the front face).
 */
export function getCameraViewForUnit(unit: Furniture3DUnit): {
  position: Vector3Tuple;
  target: Vector3Tuple;
} {
  // Forward normal of the unit's front face:
  // rotationY = 0 => front faces +Z (0, 0, 1)
  // rotationY = +PI/2 => front faces +X (1, 0, 0)
  // rotationY = -PI/2 => front faces -X (-1, 0, 0)
  const fx = Math.sin(unit.rotationY);
  const fz = Math.cos(unit.rotationY);

  const centerY = unit.dimensions.height * 0.52;
  const target: Vector3Tuple = {
    x: unit.position.x,
    y: centerY,
    z: unit.position.z,
  };

  if (unit.type === 'aisle_cabinet') {
    if (unit.aisle === 'allee-3') {
      // View from Allée 3 looking left toward the green right face of Placard 2-Droite
      return {
        position: {
          x: 4.05,
          y: 2.25,
          z: -0.35,
        },
        target: {
          x: unit.position.x + fx * 0.25,
          y: 1.2,
          z: unit.position.z + 0.1,
        },
      };
    }
    // View diagonally from the aisle entrance looking at the cabinet face
    const aisleCenterX = unit.aisle === 'allee-1' ? -3.0 : 0.0;
    return {
      position: {
        x: aisleCenterX + fx * 0.35,
        y: 2.55,
        z: 1.45,
      },
      target: {
        x: unit.position.x + fx * 0.25,
        y: 1.2,
        z: unit.position.z + 0.2,
      },
    };
  }

  if (unit.type === 'parapharmacy') {
    return {
      position: { x: -1.1, y: 2.45, z: 4.35 },
      target: { x: unit.position.x, y: 1.15, z: unit.position.z },
    };
  }

  if (unit.type === 'tableaux_cabinet' || unit.type === 'fridge') {
    return {
      position: {
        x: -2.45,
        y: 1.95,
        z: unit.position.z + 0.55,
      },
      target: {
        x: unit.position.x + fx * 0.2,
        y: 1.12,
        z: unit.position.z,
      },
    };
  }

  if (unit.type === 'counter') {
    // Frame the 3rd apple-green module (4 stacked drawers) front & center
    const greenBayX = unit.position.x + getCounterActiveModuleCenterX(unit.dimensions.width);
    return {
      position: { x: greenBayX + 0.35, y: 2.35, z: 6.85 },
      target: { x: greenBayX, y: 0.56, z: unit.position.z },
    };
  }

  // Back-counter blocks (Arrière-Gauche / Arrière-Droite & Face Arrière)
  if (fz < -0.5) {
    // Rear face looking out toward Allée 1 / rear corridor (-Z)
    return {
      position: {
        x: unit.position.x - 0.28,
        y: 2.08,
        z: unit.position.z - 2.95,
      },
      target: {
        x: unit.position.x,
        y: 1.32,
        z: unit.position.z,
      },
    };
  }
  return {
    position: {
      x: unit.position.x + (unit.position.x < 0 ? 0.45 : -0.45),
      y: 2.6,
      z: unit.position.z + fz * 4.3,
    },
    target,
  };
}

/**
 * Resolves any Medication to its exact 3D Furniture unit + compartment (shelf/drawer/unit).
 * Works with both explicit 3D fields and legacy/custom text `emplacementExact` strings.
 */
export function resolveMedication3DLocation(
  med: Medication,
  layout: Pharmacy3DLayoutConfig
): Resolved3DTarget | null {
  if (layout.units.length === 0) return null;
  const unitsById = new Map(layout.units.map((u) => [u.id, u]));

  const normLoc = normalizeText(med.emplacementExact || '');
  const extractColonneFromText = (): 1 | 2 | 3 | 4 | undefined => {
    const match = normLoc.match(/\b(?:colonne|col\.?|travee|c)\s*([1-4])\b/);
    if (!match) return undefined;
    return sanitizeColonne(parseInt(match[1], 10));
  };
  const explicitColonne = sanitizeColonne(med.colonne) ?? extractColonneFromText();

  const clampCompartment = (
    unit: Furniture3DUnit,
    preferredType: CompartmentType,
    preferredIndex: number
  ): Resolved3DTarget => {
    let compType: CompartmentType = preferredType;
    if (unit.type === 'counter') {
      compType = 'unit';
    } else if (isGridCabinetUnit(unit)) {
      compType = 'shelf';
    } else if (compType === 'drawer' && unit.drawersCount === 0) {
      compType = 'shelf';
    } else if (compType === 'shelf' && unit.shelvesCount === 0) {
      compType = unit.drawersCount > 0 ? 'drawer' : 'unit';
    } else if (compType === 'unit') {
      compType = unit.shelvesCount > 0 ? 'shelf' : 'drawer';
    }

    const maxCount = isGridCabinetUnit(unit)
      ? getGridCabinetShelvesCount(unit)
      : compType === 'shelf'
      ? Math.max(1, unit.shelvesCount)
      : Math.max(1, unit.drawersCount);
    const clampedIndex = Math.max(1, Math.min(maxCount, Math.round(preferredIndex || 1)));

    const isGrid = isGridCabinetUnit(unit) && compType === 'shelf';
    const resolvedColonne = isGrid
      ? explicitColonne ?? deriveColonneFromLegacy(med.sectionEtagere, 1)
      : undefined;
    const resolvedSection =
      !isGrid && compType === 'shelf' ? sanitizeShelfSection(med.sectionEtagere) : undefined;

    return {
      unitId: unit.id,
      compartmentType: compType,
      compartmentIndex: clampedIndex,
      colonne: resolvedColonne,
      sectionEtagere: resolvedSection,
      aisle: unit.aisle,
      label: formatFull3DLocation(unit, compType, clampedIndex, resolvedSection, resolvedColonne),
    };
  };

  // 1. Direct explicit 3D assignment (with automatic fallback for legacy placard-3 and pre-v4 frigo IDs)
  const isLegacyFrigoInBackLeft =
    med.furniture3dId === 'arriere-gauche' &&
    (med.frigo || med.zoneId === 'frigo') &&
    unitsById.has('frigo');
  const resolvedExplicitId = isLegacyFrigoInBackLeft
    ? 'frigo'
    : med.furniture3dId === 'placard-3'
    ? 'placard-2-droite-face-droite'
    : med.furniture3dId;
  if (resolvedExplicitId && unitsById.has(resolvedExplicitId)) {
    const unit = unitsById.get(resolvedExplicitId)!;
    const compType: CompartmentType = isLegacyFrigoInBackLeft
      ? 'shelf'
      : med.compartmentType ??
        (unit.type === 'counter' ? 'unit' : unit.shelvesCount > 0 ? 'shelf' : 'drawer');
    return clampCompartment(unit, compType, med.compartmentIndex ?? 1);
  }

  // 2. Parse text emplacementExact for known furniture names & compartment numbers
  const extractNumber = (pattern: RegExp, fallback = 1): number => {
    const match = normLoc.match(pattern);
    if (!match) return fallback;
    const n = parseInt(match[1], 10);
    return Number.isFinite(n) && n >= 1 ? n : fallback;
  };

  const explicitIsPlateau = normLoc.includes('plateau bas') || normLoc.includes('niveau 1');
  const explicitIsDrawer =
    !explicitIsPlateau && (normLoc.includes('tiroir') || normLoc.includes('bac bas'));
  const explicitNum = explicitIsPlateau
    ? 1
    : extractNumber(
        /\b(?:tiroir\s+comptoir|comptoir|etagere|et\.?|tiroir(?:\s+rapide)?|bac|clayette|etage|niveau|unite)\s*(\d+)\b/,
        1
      );

  // Match explicit counter references inside emplacementExact
  if (normLoc.includes('comptoir') || normLoc.includes('tiroir rapide')) {
    const counter = unitsById.get('comptoir') ?? layout.units.find((u) => u.type === 'counter');
    if (counter) {
      return clampCompartment(counter, 'unit', explicitNum);
    }
  }

  // Map legacy "Placard 3" text references directly to Placard 2-Droite (Face Droite)
  if (/\bplacard\s*3\b/.test(normLoc)) {
    const rightFace = unitsById.get('placard-2-droite-face-droite');
    if (rightFace) {
      return clampCompartment(rightFace, 'shelf', explicitNum);
    }
  }

  // Match explicit Frigo / Clayette or Armoire Tableaux text references directly
  if (normLoc.includes('frigo') || normLoc.includes('clayette')) {
    const frigoUnit = unitsById.get('frigo') ?? layout.units.find((u) => u.type === 'fridge');
    if (frigoUnit) {
      return clampCompartment(frigoUnit, 'shelf', explicitNum);
    }
  }
  if (normLoc.includes('tableaux') || normLoc.includes('armoire tableau')) {
    const tableauxUnit =
      unitsById.get('tableaux') ?? layout.units.find((u) => u.type === 'tableaux_cabinet');
    if (tableauxUnit) {
      return clampCompartment(tableauxUnit, 'shelf', explicitNum);
    }
  }

  // Check longer unit names first so "Placard 2-Droite (Face Droite)" / "Bloc Arrière-Gauche (Face Arrière)" match before shorter names
  const unitsBySpecificity = [...layout.units].sort(
    (a, b) => normalizeText(b.name).length - normalizeText(a.name).length
  );
  for (const unit of unitsBySpecificity) {
    const normUnitName = normalizeText(unit.name);
    const normUnitId = normalizeText(unit.id.replace(/-/g, ' '));
    if (
      (normUnitName && normLoc.includes(normUnitName)) ||
      (normUnitId && normLoc.includes(normUnitId))
    ) {
      const compType: CompartmentType =
        unit.type === 'counter'
          ? 'unit'
          : explicitIsDrawer && unit.drawersCount > 0
          ? 'drawer'
          : 'shelf';
      return clampCompartment(unit, compType, explicitNum);
    }
  }

  // 3. Fallback: match by med.zoneId against layout units
  const zoneUnits = layout.units.filter((u) => u.zoneId === med.zoneId);
  if (zoneUnits.length > 0) {
    // If multiple cabinets share a zone, pick the primary cabinet or distribute alphabetically
    let chosenUnit = zoneUnits[0];
    if (zoneUnits.length > 1) {
      const collyresRearGrid =
        med.zoneId === 'collyres'
          ? zoneUnits.find((u) => u.id === 'arriere-gauche-arriere')
          : undefined;
      if (collyresRearGrid && (explicitColonne !== undefined || !explicitIsDrawer)) {
        chosenUnit = collyresRearGrid;
      } else {
        const aisleCabs = zoneUnits.filter((u) => u.type === 'aisle_cabinet');
        if (aisleCabs.length > 0) {
          const firstChar = normalizeText(med.nomCommercial).charAt(0);
          if (firstChar >= 's' && aisleCabs.length >= 3) {
            chosenUnit = aisleCabs[2];
          } else if (firstChar >= 'm' && aisleCabs.length >= 2) {
            chosenUnit = aisleCabs[1];
          } else {
            chosenUnit = aisleCabs[0];
          }
        }
      }
    }
    const compType: CompartmentType =
      chosenUnit.type === 'counter'
        ? 'unit'
        : explicitIsDrawer && chosenUnit.drawersCount > 0
        ? 'drawer'
        : chosenUnit.shelvesCount > 0
        ? 'shelf'
        : 'drawer';
    return clampCompartment(chosenUnit, compType, explicitNum);
  }

  // 4. Special fallback for frigo medications
  if (med.frigo || med.zoneId === 'frigo') {
    const frigoUnit = unitsById.get('frigo') ?? layout.units.find((u) => u.type === 'fridge');
    if (frigoUnit) {
      return clampCompartment(frigoUnit, 'shelf', explicitNum);
    }
    const backLeft = unitsById.get('arriere-gauche');
    if (backLeft) {
      return clampCompartment(backLeft, 'drawer', explicitNum);
    }
  }

  return clampCompartment(layout.units[0], 'unit', 1);
}

/**
 * Helper to look up the visual color of a furniture unit from the current Zone dictionary.
 */
export function getUnitZoneColor(
  unit: Furniture3DUnit,
  zonesById: Record<string, Zone>
): string {
  if (unit.visualColor) return unit.visualColor;
  const linked = zonesById[unit.zoneId];
  if (linked?.couleur) return linked.couleur;
  if (unit.type === 'tableaux_cabinet') return '#DC2626';
  if (unit.type === 'fridge') return '#0284C7';
  if (unit.type === 'parapharmacy') return '#BE185D';
  if (unit.type === 'counter') return '#65A30D';
  return '#334155';
}

export function formatAisleLabel(aisle: AisleId): string {
  switch (aisle) {
    case 'comptoir':
      return 'Comptoir';
    case 'arriere':
      return 'Arrière';
    case 'parapharmacie':
      return 'Parapharmacie';
    case 'allee-1':
      return 'Allée 1';
    case 'allee-2':
      return 'Allée 2';
    case 'allee-3':
      return 'Allée 3';
    case 'tableaux-frigo':
      return 'Couloir Tableaux & Frigo';
  }
}

export function formatCompactCompartment(
  unit: Furniture3DUnit,
  type: CompartmentType,
  index: number,
  colonne?: number
): string {
  if (unit.type === 'counter' || type === 'unit') {
    return `Tir. ${index}`;
  }
  if (type === 'drawer') {
    return `Tir. ${index}`;
  }
  if (unit.type === 'fridge') {
    return `Clay. ${index}`;
  }
  if (isGridCabinetUnit(unit) && type === 'shelf') {
    const validCol = sanitizeColonne(colonne);
    if (validCol !== undefined) {
      return formatCompactGridCellLabel(validCol, index);
    }
  }
  if (isGlassDisplayUnit(unit.type, unit) && index === 1) {
    return 'Niv. 1';
  }
  return `Ét. ${index}`;
}

/**
 * Formats a compact location badge such as "Allée 1 · Placard 1-G · C2 · É4"
 * for instant dropdown results inside the 3D view.
 */
export function formatCompact3DLocationBadge(
  unit: Furniture3DUnit,
  type: CompartmentType,
  index: number,
  colonne?: number
): string {
  const compShort = formatCompactCompartment(unit, type, index, colonne);
  if (unit.type === 'counter') {
    return `Comptoir · ${compShort}`;
  }
  if (unit.aisle === 'parapharmacie') {
    return `Parapharma · ${compShort}`;
  }
  if (unit.aisle === 'tableaux-frigo') {
    return `${unit.shortLabel} · ${compShort}`;
  }
  if (unit.aisle === 'arriere') {
    return `Arrière · ${unit.shortLabel} · ${compShort}`;
  }
  return `${formatAisleLabel(unit.aisle)} · ${unit.shortLabel} · ${compShort}`;
}

export interface GuidanceRouteInfo {
  steps: string[];
  routeText: string;
  compactBadge: string;
  waypoints: Vector3Tuple[];
}

/**
 * Builds both the 1-line human-readable counter route ("Entrée arrière › Allée 1 › Placard 1-Gauche › Col. 2 · Ét. 4")
 * and collision-free 3D floor waypoints from the Comptoir green drawer bay to the target compartment.
 */
export function buildGuidanceRouteInfo(
  unit: Furniture3DUnit,
  compartmentType: CompartmentType,
  compartmentIndex: number,
  compartmentWorldPos?: Vector3Tuple,
  counterWidth = 4.8,
  colonne?: number
): GuidanceRouteInfo {
  const pathY = 0.026;
  const counterStartX = getCounterActiveModuleCenterX(counterWidth);
  const validCol =
    isGridCabinetUnit(unit) && compartmentType === 'shelf' ? sanitizeColonne(colonne) : undefined;
  const compName = formatCompartmentName(unit, compartmentType, compartmentIndex, validCol);
  const compactBadge = formatCompact3DLocationBadge(
    unit,
    compartmentType,
    compartmentIndex,
    validCol
  );

  const fx = Math.sin(unit.rotationY);
  const fz = Math.cos(unit.rotationY);
  const targetX = compartmentWorldPos?.x ?? unit.position.x;
  const targetZ = compartmentWorldPos?.z ?? unit.position.z;

  if (unit.aisle === 'comptoir') {
    const steps = ['Comptoir', 'Module vert', compName];
    return {
      steps,
      routeText: steps.join(' › '),
      compactBadge,
      waypoints: [
        { x: counterStartX, y: pathY, z: 2.48 },
        { x: targetX, y: pathY, z: 3.16 },
      ],
    };
  }

  if (unit.aisle === 'arriere') {
    const clampedX = Math.max(
      unit.position.x - unit.dimensions.width / 2 + 0.25,
      Math.min(unit.position.x + unit.dimensions.width / 2 - 0.25, targetX)
    );
    if (fz < -0.5) {
      // Rear face of Bloc Arrière-Gauche: route via Entrée arrière into rear corridor (z = -0.35)
      const steps = ['Entrée arrière', unit.name, compName];
      return {
        steps,
        routeText: steps.join(' › '),
        compactBadge,
        waypoints: [
          { x: counterStartX, y: pathY, z: 3.05 },
          { x: 0.0, y: pathY, z: 2.35 },
          { x: 0.0, y: pathY, z: -0.35 },
          { x: clampedX, y: pathY, z: -0.35 },
          { x: clampedX, y: pathY, z: unit.position.z + fz * 0.65 },
        ],
      };
    }
    const steps = ['Côté comptoir', unit.name, compName];
    return {
      steps,
      routeText: steps.join(' › '),
      compactBadge,
      waypoints: [
        { x: counterStartX, y: pathY, z: 3.05 },
        { x: counterStartX, y: pathY, z: 2.55 },
        { x: clampedX, y: pathY, z: 2.55 },
        { x: clampedX, y: pathY, z: unit.position.z + fz * 0.65 },
      ],
    };
  }

  if (unit.aisle === 'parapharmacie') {
    const steps = ['Côté Parapharmacie', unit.name, compName];
    const clampedZ = Math.max(1.3, Math.min(4.9, targetZ));
    return {
      steps,
      routeText: steps.join(' › '),
      compactBadge,
      waypoints: [
        { x: counterStartX, y: pathY, z: 3.05 },
        { x: -1.8, y: pathY, z: 2.85 },
        { x: -4.25, y: pathY, z: 2.85 },
        { x: -4.25, y: pathY, z: clampedZ },
        { x: unit.position.x + fx * 0.68, y: pathY, z: clampedZ },
      ],
    };
  }

  if (unit.aisle === 'tableaux-frigo') {
    const steps = ['Entrée arrière', 'Couloir Tableaux & Frigo', unit.name, compName];
    const corridorX = -5.12;
    const clampedZ = Math.max(-4.85, Math.min(-1.55, targetZ));
    return {
      steps,
      routeText: steps.join(' › '),
      compactBadge,
      waypoints: [
        { x: counterStartX, y: pathY, z: 3.05 },
        { x: 0.0, y: pathY, z: 2.35 },
        { x: 0.0, y: pathY, z: 0.08 },
        { x: corridorX, y: pathY, z: 0.08 },
        { x: corridorX, y: pathY, z: clampedZ },
        { x: unit.position.x + fx * 0.62, y: pathY, z: clampedZ },
      ],
    };
  }

  // Aisle cabinets: route from Comptoir -> Entrée arrière (x=0, z=1.4) -> rear corridor (z=0.22) -> target aisle
  const aisleLabel = formatAisleLabel(unit.aisle);
  const steps = ['Entrée arrière', aisleLabel, unit.name, compName];
  const aisleCenterX =
    unit.aisle === 'allee-1' ? -3.0 : unit.aisle === 'allee-2' ? 0.0 : 2.85;
  const clampedZ = Math.max(-4.85, Math.min(-1.35, targetZ));
  const stopX =
    unit.aisle === 'allee-3'
      ? Math.min(aisleCenterX, unit.position.x + fx * 0.72)
      : aisleCenterX + fx * 0.45;

  return {
    steps,
    routeText: steps.join(' › '),
    compactBadge,
    waypoints: [
      { x: counterStartX, y: pathY, z: 3.05 },
      { x: 0.0, y: pathY, z: 2.35 },
      { x: 0.0, y: pathY, z: 0.22 },
      { x: aisleCenterX, y: pathY, z: 0.22 },
      { x: aisleCenterX, y: pathY, z: clampedZ },
      { x: stopX, y: pathY, z: clampedZ },
    ],
  };
}

export interface Fallback3DTarget {
  query: string;
  zoneId: string;
  unitId: string;
  compartmentType: CompartmentType;
  compartmentIndex: number;
  colonne?: number;
  letterHint: string | null;
  reason: string;
}

function mapLetterRangeToShelf(
  letter: string | null,
  rangeStart: string,
  rangeEnd: string,
  shelvesCount: number
): number {
  if (!letter || shelvesCount <= 1) return 1;
  const code = letter.toUpperCase().charCodeAt(0);
  const start = rangeStart.charCodeAt(0);
  const end = rangeEnd.charCodeAt(0);
  if (code < start || code > end || end === start) return 1;
  const ratio = (code - start) / (end - start);
  return Math.max(1, Math.min(shelvesCount, 1 + Math.floor(ratio * shelvesCount * 0.99)));
}

/**
 * Computes a probable 3D cabinet + shelf/drawer target for a medication not yet in the database,
 * based on galenic form keywords (sirop, pommade, ATB, frigo, collyre, parapharma) and A–Z letter.
 */
export function inferFallback3DLocation(
  query: string,
  layout: Pharmacy3DLayoutConfig,
  zones: Zone[],
  preferredZoneId?: string | null
): Fallback3DTarget | null {
  if (layout.units.length === 0) return null;
  const cleanQuery = query.trim() || 'Médicament';
  const letterHint = extractSearchInitial(cleanQuery);
  const zoneId =
    preferredZoneId && zones.some((z) => z.id === preferredZoneId)
      ? preferredZoneId
      : inferProbableZoneId(cleanQuery, zones);
  const unitsById = new Map(layout.units.map((u) => [u.id, u]));

  if (zoneId === 'frigo') {
    const unit =
      unitsById.get('frigo') ??
      layout.units.find((u) => u.type === 'fridge') ??
      unitsById.get('arriere-gauche') ??
      layout.units[0];
    return {
      query: cleanQuery,
      zoneId,
      unitId: unit.id,
      compartmentType: unit.shelvesCount > 0 ? 'shelf' : 'drawer',
      compartmentIndex: 1,
      letterHint,
      reason: 'Chaîne du froid (2–8 °C) · Clayettes Frigo',
    };
  }

  if (zoneId === 'tableaux') {
    const unit =
      unitsById.get('tableaux') ??
      layout.units.find((u) => u.type === 'tableaux_cabinet') ??
      layout.units[0];
    const shelfIdx = mapLetterRangeToShelf(letterHint, 'A', 'Z', unit.shelvesCount || 5);
    return {
      query: cleanQuery,
      zoneId,
      unitId: unit.id,
      compartmentType: 'shelf',
      compartmentIndex: shelfIdx,
      letterHint,
      reason: letterHint
        ? `Armoire Tableaux (registre) · Lettre ${letterHint}`
        : 'Armoire Tableaux · Zone réglementée',
    };
  }

  if (zoneId === 'collyres') {
    const unit =
      unitsById.get('arriere-gauche-arriere') ??
      unitsById.get('arriere-gauche') ??
      layout.units.find((u) => u.zoneId === 'collyres') ??
      layout.units[0];
    const isOphthalmicOintment = /\b(pommade|gel|tube|blepha|virgan|vita[\s-]?pos|epigel)\b/i.test(
      cleanQuery
    );
    const totalShelves = unit.shelvesCount || COLLYRES_GRID_SHELVES;
    const shelfIdx = isGridCabinetUnit(unit)
      ? isOphthalmicOintment
        ? totalShelves
        : mapLetterRangeToShelf(letterHint, 'A', 'Z', Math.max(1, totalShelves - 1))
      : Math.min(totalShelves, 2);
    const colIdx = isGridCabinetUnit(unit)
      ? mapLetterRangeToShelf(letterHint, 'A', 'Z', GRID_9X4_COLUMNS)
      : undefined;
    return {
      query: cleanQuery,
      zoneId,
      unitId: unit.id,
      compartmentType: 'shelf',
      compartmentIndex: shelfIdx,
      colonne: colIdx,
      letterHint,
      reason: letterHint
        ? `Collyres & Ophtalmo · Lettre ${letterHint}`
        : 'Collyres & Ophtalmo',
    };
  }

  if (zoneId === 'pommades') {
    const prefersGridRightFace = /\b(orl|gyneco|ovule|vagin|inject|ampoule|suppo)\b/i.test(
      cleanQuery
    );
    const unit = prefersGridRightFace
      ? unitsById.get('placard-2-droite-face-droite') ??
        unitsById.get('arriere-droite') ??
        layout.units[0]
      : unitsById.get('arriere-droite') ??
        unitsById.get('placard-2-droite-face-droite') ??
        layout.units[0];
    return {
      query: cleanQuery,
      zoneId,
      unitId: unit.id,
      compartmentType: 'shelf',
      compartmentIndex: Math.min(unit.shelvesCount || 1, 2),
      colonne: isGridCabinetUnit(unit) ? 1 : undefined,
      letterHint,
      reason: letterHint ? `Forme Pommade/Gel · Lettre ${letterHint}` : 'Forme Pommade / Crème',
    };
  }

  if (zoneId === 'sirops') {
    const unit =
      layout.units.find((u) => u.zoneId === 'sirops') ??
      unitsById.get('placard-2-droite-face-droite') ??
      unitsById.get('arriere-gauche-arriere') ??
      layout.units[0];
    return {
      query: cleanQuery,
      zoneId,
      unitId: unit.id,
      compartmentType: 'shelf',
      compartmentIndex: Math.min(unit.shelvesCount || 1, 3),
      colonne: isGridCabinetUnit(unit) ? 1 : undefined,
      letterHint,
      reason: letterHint ? `Forme Sirop/Buvable · Lettre ${letterHint}` : 'Forme Sirop / Buvable',
    };
  }

  if (zoneId === 'parapharmacie') {
    const unit =
      unitsById.get('parapharmacie') ??
      layout.units.find((u) => u.zoneId === 'parapharmacie') ??
      layout.units[0];
    return {
      query: cleanQuery,
      zoneId,
      unitId: unit.id,
      compartmentType: 'shelf',
      compartmentIndex: Math.min(unit.shelvesCount || 1, 2),
      letterHint,
      reason: 'Rayon Parapharmacie / Dermocosmétique',
    };
  }

  if (zoneId === 'atb-az') {
    const unit =
      unitsById.get('placard-1-gauche') ??
      layout.units.find((u) => u.zoneId === 'atb-az') ??
      layout.units[0];
    const shelfIdx = mapLetterRangeToShelf(letterHint, 'A', 'Z', unit.shelvesCount || 9);
    const colIdx = mapLetterRangeToShelf(letterHint, 'A', 'Z', GRID_9X4_COLUMNS);
    return {
      query: cleanQuery,
      zoneId,
      unitId: unit.id,
      compartmentType: 'shelf',
      compartmentIndex: shelfIdx,
      colonne: isGridCabinetUnit(unit) ? colIdx : undefined,
      letterHint,
      reason: letterHint ? `Antibiotiques A–Z · Lettre ${letterHint}` : 'Antibiotiques A–Z',
    };
  }

  // General A–Z across aisle cabinets (A-L -> placard-1-droite, M-R -> placard-2-gauche, S-Z -> placard-2-droite)
  const aisleGeneral = layout.units.filter(
    (u) => u.zoneId === 'general-az' && u.type === 'aisle_cabinet'
  );
  if (aisleGeneral.length > 0) {
    const ch = (letterHint ?? 'A').toUpperCase();
    let unit = aisleGeneral[0];
    let shelfIdx = 1;
    let rangeLabel = 'A–L';

    if (ch >= 'S' && aisleGeneral.length >= 3) {
      unit = aisleGeneral[2];
      shelfIdx = mapLetterRangeToShelf(ch, 'S', 'Z', unit.shelvesCount || 6);
      rangeLabel = 'S–Z';
    } else if (ch >= 'M' && aisleGeneral.length >= 2) {
      unit = aisleGeneral[1];
      shelfIdx = mapLetterRangeToShelf(ch, 'M', 'R', unit.shelvesCount || 6);
      rangeLabel = 'M–R';
    } else {
      unit = aisleGeneral[0];
      shelfIdx = mapLetterRangeToShelf(ch, 'A', 'L', unit.shelvesCount || 6);
      rangeLabel = 'A–L';
    }

    return {
      query: cleanQuery,
      zoneId,
      unitId: unit.id,
      compartmentType: 'shelf',
      compartmentIndex: shelfIdx,
      letterHint,
      reason: letterHint
        ? `Règle A–Z (${rangeLabel}) · Lettre ${letterHint}`
        : `Règle A–Z (${rangeLabel})`,
    };
  }

  const fallbackUnit = layout.units.find((u) => u.zoneId === zoneId) ?? layout.units[0];
  const compType: CompartmentType =
    fallbackUnit.type === 'counter'
      ? 'unit'
      : fallbackUnit.shelvesCount > 0
      ? 'shelf'
      : 'drawer';
  return {
    query: cleanQuery,
    zoneId,
    unitId: fallbackUnit.id,
    compartmentType: compType,
    compartmentIndex: 1,
    letterHint,
    reason: letterHint ? `Classement A–Z · Lettre ${letterHint}` : 'Zone probable',
  };
}
