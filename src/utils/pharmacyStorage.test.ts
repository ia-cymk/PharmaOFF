import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FAVORITE_IDS,
  PHARMACY_STORAGE_KEY,
  cloneDefaultData,
  createQuickMedication,
  exportPharmacyJson,
  loadPharmacyData,
  matchShelfIndex,
  mergePharmacyData,
  parseAndValidatePharmacyImport,
  savePharmacyData,
} from './pharmacyStorage.ts';
import { ZONES } from '../data/pharmacyData.ts';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('pharmacyStorage persistence & JSON import/export', () => {
  it('initializes with default zones and medications when storage is empty or corrupt', () => {
    const emptyStorage = createMemoryStorage();
    const initial = loadPharmacyData(emptyStorage);
    assert.equal(initial.zones.length, ZONES.length);
    assert.ok(initial.medications.length >= 20);
    assert.equal(initial.pharmacyName, 'Mon Officine');

    const corruptStorage = createMemoryStorage({ [PHARMACY_STORAGE_KEY]: '{not-valid-json' });
    const recovered = loadPharmacyData(corruptStorage);
    assert.equal(recovered.zones.length, ZONES.length);
    assert.ok(recovered.medications.length >= 20);
  });

  it('persists edits to storage and reloads them faithfully', () => {
    const storage = createMemoryStorage();
    const state = cloneDefaultData();
    state.pharmacyName = 'Pharmacie Al Amal';
    const quickMed = createQuickMedication(
      {
        nomCommercial: 'Cataflam 50',
        dci: 'Diclofénac potassique',
        zoneId: 'general-az',
        emplacementExact: 'Colonne 1 · Lettre C',
        noteRapide: 'Prendre pendant le repas',
      },
      new Set(state.medications.map((m) => m.id))
    );
    state.medications.unshift(quickMed);

    savePharmacyData(state, storage);
    const reloaded = loadPharmacyData(storage);

    assert.equal(reloaded.pharmacyName, 'Pharmacie Al Amal');
    assert.equal(reloaded.medications[0].nomCommercial, 'Cataflam 50');
    assert.equal(reloaded.medications[0].regleParticuliere, 'Prendre pendant le repas');
  });

  it('exports valid JSON and validates PC-prepared minimal JSON payloads', () => {
    const defaults = cloneDefaultData();
    const exported = exportPharmacyJson(defaults);
    const parsedExport = parseAndValidatePharmacyImport(exported);
    assert.equal(parsedExport.ok, true);
    if (parsedExport.ok) {
      assert.equal(parsedExport.data.zones.length, defaults.zones.length);
      assert.equal(parsedExport.data.medications.length, defaults.medications.length);
    }

    const minimalPcJson = JSON.stringify({
      pharmacyName: 'Pharmacie Atlas',
      zones: [
        {
          id: 'comptoir-express',
          nom: 'Comptoir Express',
          couleur: '#BE123C',
          ordre: 1,
          nombreEtageres: 3,
          typeMeuble: 'Tiroirs',
          regleClassement: 'Par rotation quotidienne',
        },
      ],
      medications: [
        {
          nomCommercial: 'Kardégic 75',
          zoneId: 'comptoir-express',
          emplacementExact: 'Tiroir 2 · Lettre K',
        },
      ],
    });

    const parsedMinimal = parseAndValidatePharmacyImport(minimalPcJson);
    assert.equal(parsedMinimal.ok, true);
    if (parsedMinimal.ok) {
      assert.equal(parsedMinimal.data.pharmacyName, 'Pharmacie Atlas');
      assert.equal(parsedMinimal.data.zones[0].etageres.length, 3);
      assert.equal(parsedMinimal.data.medications[0].dci, 'Non précisée');
    }

    const badJson = parseAndValidatePharmacyImport('{"foo": 123}');
    assert.equal(badJson.ok, false);
  });

  it('merges and replaces pharmacy databases safely with stats', () => {
    const current = cloneDefaultData();
    const incoming = {
      pharmacyName: 'Pharmacie Rabat Centre',
      zones: [
        {
          ...current.zones[0],
          nom: 'Général A-Z (Comptoir)',
        },
        {
          ...current.zones[0],
          id: 'dermo-vitrines',
          nom: 'Dermocosmétique',
          nomCourt: 'Dermo',
          ordre: 7,
        },
      ],
      medications: [
        {
          ...current.medications[0],
          emplacementExact: 'Tiroir rapide 4 · Lettre D',
        },
        createQuickMedication(
          {
            nomCommercial: 'Effaclar Duo+',
            zoneId: 'dermo-vitrines',
            emplacementExact: 'Étagère 2 · La Roche-Posay',
          },
          new Set()
        ),
        createQuickMedication(
          {
            nomCommercial: 'Orphan Med',
            zoneId: 'non-existent-zone',
            emplacementExact: 'Étagère 1',
          },
          new Set()
        ),
      ],
    };

    const merged = mergePharmacyData(current, incoming, 'merge');
    assert.equal(merged.stats.zonesUpdated, 1);
    assert.equal(merged.stats.zonesAdded, 1);
    assert.equal(merged.stats.medsUpdated, 1);
    assert.equal(merged.stats.medsAdded, 2);
    assert.equal(merged.zones.length, current.zones.length + 1);
    // Orphaned zoneId falls back to first valid zone
    const orphan = merged.medications.find((m) => m.nomCommercial === 'Orphan Med');
    assert.ok(orphan);
    assert.equal(orphan.zoneId, merged.zones[0].id);

    const replaced = mergePharmacyData(current, incoming, 'replace');
    assert.equal(replaced.zones.length, 2);
    assert.equal(replaced.medications.length, 3);
    assert.equal(replaced.pharmacyName, 'Pharmacie Rabat Centre');
  });

  it('matches medication emplacementExact to exact shelf index in a zone', () => {
    const generalZone = ZONES.find((z) => z.id === 'general-az')!;
    const atbZone = ZONES.find((z) => z.id === 'atb-az')!;
    const pommadesZone = ZONES.find((z) => z.id === 'pommades')!;
    const collyresZone = ZONES.find((z) => z.id === 'collyres')!;
    const frigoZone = ZONES.find((z) => z.id === 'frigo')!;

    assert.equal(matchShelfIndex(generalZone, 'Tiroir rapide 1 · Lettre D'), 4);
    assert.equal(matchShelfIndex(generalZone, 'Tiroir Comptoir 1 · Module vert · Lettre D'), 4);
    assert.equal(matchShelfIndex(generalZone, 'Colonne 3 · Étagère 1 · Lettre P'), 2);
    assert.equal(matchShelfIndex(atbZone, 'Étagère 2 · Lettre F'), 1);
    assert.equal(matchShelfIndex(pommadesZone, 'Tiroir 3 · Lettre V'), 2);
    assert.equal(matchShelfIndex(collyresZone, 'Bac 2 · Lettre T'), 1);
    assert.equal(matchShelfIndex(frigoZone, 'Clayette 1 (haut) · Insulines'), 0);
  });

  it('persists and exports/imports layout3d configuration cleanly', () => {
    const storage = createMemoryStorage();
    const state = cloneDefaultData();
    state.layout3d = {
      ...state.layout3d,
      parapharmacieDrawers: 4,
      placardsShelves: 6,
      units: state.layout3d.units.map((u) =>
        u.id === 'placard-1-gauche'
          ? { ...u, name: 'Placard ATB Principal', shelvesCount: 6 }
          : u.type === 'parapharmacy'
          ? { ...u, drawersCount: 4 }
          : u.type === 'aisle_cabinet'
          ? { ...u, shelvesCount: 6 }
          : u
      ),
    };

    savePharmacyData(state, storage);
    const reloaded = loadPharmacyData(storage);
    assert.equal(reloaded.layout3d.parapharmacieDrawers, 4);
    assert.equal(reloaded.layout3d.placardsShelves, 6);
    assert.equal(
      reloaded.layout3d.units.find((u) => u.id === 'placard-1-gauche')?.name,
      'Placard ATB Principal'
    );

    const exported = exportPharmacyJson(reloaded);
    const parsed = parseAndValidatePharmacyImport(exported);
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.data.layout3d?.parapharmacieDrawers, 4);
      assert.equal(parsed.data.layout3d?.placardsShelves, 6);
    }
  });

  it('migrates legacy v2 localStorage placard-3 units and products to Placard 2-Droite (Face Droite)', () => {
    const legacyState = cloneDefaultData();
    const legacyV2Payload = {
      version: 1,
      pharmacyName: legacyState.pharmacyName,
      zones: legacyState.zones.map((z) =>
        z.id === 'sirops'
          ? {
              ...z,
              descriptionPhysique:
                'Rayonnage bas mural à droite du comptoir, étagères profondes',
            }
          : z
      ),
      medications: legacyState.medications.map((m) =>
        m.zoneId === 'sirops'
          ? {
              ...m,
              furniture3dId: 'placard-3',
              emplacementExact: m.emplacementExact.replace(
                'Placard 2-Droite (Face Droite)',
                'Placard 3'
              ),
            }
          : m
      ),
      layout3d: {
        version: 2,
        parapharmacieDrawers: 5,
        placardsShelves: 7,
        units: [
          ...legacyState.layout3d.units.filter((u) => u.id !== 'placard-2-droite-face-droite'),
          {
            id: 'placard-3',
            name: 'Placard 3',
            shortLabel: 'Placard 3',
            type: 'aisle_cabinet',
            aisle: 'allee-3',
            zoneId: 'sirops',
            sortingRule: 'Sirops A-Z',
            position: { x: 3.4, y: 0, z: -3.15 },
            rotationY: -Math.PI / 2,
            dimensions: { width: 4.1, height: 2.42, depth: 0.6 },
            shelvesCount: 7,
            drawersCount: 0,
          },
        ],
      },
    };

    const storage = createMemoryStorage({
      [PHARMACY_STORAGE_KEY]: JSON.stringify(legacyV2Payload),
    });

    const migrated = loadPharmacyData(storage);
    assert.equal(migrated.layout3d.version, 8);
    assert.equal(migrated.layout3d.units.some((u) => u.id === 'placard-3'), false);

    const rightFace = migrated.layout3d.units.find(
      (u) => u.id === 'placard-2-droite-face-droite'
    );
    assert.ok(rightFace);
    assert.equal(rightFace.name, 'Placard 2-Droite (Face Droite)');
    assert.equal(rightFace.shelvesCount, 9);
    assert.equal(rightFace.columnsCount, 4);
    assert.equal(rightFace.visualColor, '#047857');

    const backLeftRear = migrated.layout3d.units.find(
      (u) => u.id === 'arriere-gauche-arriere'
    )!;
    assert.equal(backLeftRear.zoneId, 'collyres');
    assert.equal(backLeftRear.visualColor, '#06B6D4');
    assert.equal(backLeftRear.shelvesCount, 7);
    assert.equal(backLeftRear.columnsCount, 4);

    const rearCollyresMeds = migrated.medications.filter(
      (m) => m.furniture3dId === 'arriere-gauche-arriere'
    );
    assert.equal(rearCollyresMeds.length, 69);
    for (const med of rearCollyresMeds) {
      assert.equal(med.zoneId, 'collyres');
      assert.equal(med.compartmentType, 'shelf');
      assert.ok((med.compartmentIndex ?? 0) >= 1 && (med.compartmentIndex ?? 0) <= 7);
      assert.ok((med.colonne ?? 0) >= 1 && (med.colonne ?? 0) <= 4);
    }

    const collyresZone = migrated.zones.find((z) => z.id === 'collyres')!;
    assert.equal(collyresZone.nom, 'Collyres & Ophtalmo');
    assert.equal(collyresZone.couleur, '#06B6D4');
    assert.equal(collyresZone.nombreEtageres, 7);
  });

  it('migrates v3 localStorage to v4 adding Armoire Tableaux, Frigo 3D, Tableaux zone/examples while preserving user medications', () => {
    const base = cloneDefaultData();
    const customUserMed = createQuickMedication(
      {
        nomCommercial: 'Mon Produit Perso',
        dci: 'Molécule Perso',
        zoneId: 'general-az',
        emplacementExact: 'Placard 2-Gauche · Étagère 2 · Lettre M',
      },
      new Set(base.medications.map((m) => m.id))
    );
    const customFrigoMed = createQuickMedication(
      {
        nomCommercial: 'NovoRapid FlexPen',
        dci: 'Insuline asparte',
        zoneId: 'frigo',
        emplacementExact: 'Bloc Arrière-Gauche · Tiroir 1 · Insulines',
      },
      new Set([...base.medications.map((m) => m.id), customUserMed.id])
    );
    customFrigoMed.furniture3dId = 'arriere-gauche';
    customFrigoMed.compartmentType = 'drawer';
    customFrigoMed.compartmentIndex = 1;

    const legacyV3Payload = {
      version: 1,
      pharmacyName: 'Pharmacie Atlas',
      zones: base.zones
        .filter((z) => z.id !== 'tableaux')
        .map((z) =>
          z.id === 'frigo'
            ? {
                ...z,
                couleur: '#0E7490',
                descriptionPhysique:
                  'Réfrigérateur médical vitré en arrière-comptoir avec thermomètre',
              }
            : z
        ),
      medications: [
        customUserMed,
        customFrigoMed,
        ...base.medications
          .filter((m) => m.zoneId !== 'tableaux')
          .map((m) =>
            m.zoneId === 'frigo'
              ? {
                  ...m,
                  furniture3dId: 'arriere-gauche',
                  compartmentType: 'drawer' as const,
                  compartmentIndex: m.id === 'vaxigrip-tetra' ? 2 : 1,
                  emplacementExact:
                    m.id === 'vaxigrip-tetra'
                      ? 'Clayette 2 · Vaccins'
                      : 'Clayette 1 (haut) · Insulines',
                }
              : m
          ),
      ],
      layout3d: {
        version: 3,
        parapharmacieDrawers: 5,
        placardsShelves: 7,
        units: base.layout3d.units.filter((u) => u.id !== 'tableaux' && u.id !== 'frigo'),
      },
    };

    const storage = createMemoryStorage({
      [PHARMACY_STORAGE_KEY]: JSON.stringify(legacyV3Payload),
    });

    const migrated = loadPharmacyData(storage);
    assert.equal(migrated.pharmacyName, 'Pharmacie Atlas');
    assert.equal(migrated.layout3d.version, 8);
    assert.ok(migrated.layout3d.units.find((u) => u.id === 'tableaux'));
    assert.ok(migrated.layout3d.units.find((u) => u.id === 'frigo'));
    assert.ok(migrated.layout3d.units.find((u) => u.id === 'arriere-gauche-arriere'));

    // Preserves custom user medications
    assert.ok(migrated.medications.some((m) => m.nomCommercial === 'Mon Produit Perso'));
    assert.ok(migrated.medications.some((m) => m.nomCommercial === 'NovoRapid FlexPen'));

    // Adds Tableaux zone and 3 Moroccan examples
    const tableauxZone = migrated.zones.find((z) => z.id === 'tableaux');
    assert.ok(tableauxZone);
    assert.equal(tableauxZone.couleur, '#DC2626');
    const tableauxMeds = migrated.medications.filter((m) => m.zoneId === 'tableaux');
    assert.equal(tableauxMeds.length, 3);
    for (const med of tableauxMeds) {
      assert.equal(med.furniture3dId, 'tableaux');
      assert.equal(med.compartmentType, 'shelf');
    }

    // Relinks all Frigo meds (built-in + custom user-added) directly to Frigo 3D clayettes
    const frigoMeds = migrated.medications.filter((m) => m.zoneId === 'frigo');
    assert.equal(frigoMeds.length, 3);
    for (const med of frigoMeds) {
      assert.equal(med.furniture3dId, 'frigo');
      assert.equal(med.compartmentType, 'shelf');
      assert.ok((med.compartmentIndex ?? 0) >= 1 && (med.compartmentIndex ?? 0) <= 4);
    }
  });

  it('seeds default counter favorites on first launch and preserves favorites across localStorage and JSON export/import', () => {
    const emptyStorage = createMemoryStorage();
    const initial = loadPharmacyData(emptyStorage);
    assert.deepEqual(initial.favoriteIds, [...DEFAULT_FAVORITE_IDS]);
    assert.ok(initial.favoriteIds.includes('doliprane-1000'));
    assert.ok(initial.favoriteIds.includes('augmentin-1g'));

    // Unpinning all favorites explicitly persists as [] (does not re-seed defaults)
    const clearedState = { ...initial, favoriteIds: [] };
    savePharmacyData(clearedState, emptyStorage);
    const reloadedCleared = loadPharmacyData(emptyStorage);
    assert.deepEqual(reloadedCleared.favoriteIds, []);

    // Pinning custom favorites persists and exports/imports cleanly
    const customFavState = {
      ...initial,
      favoriteIds: ['doliprane-1000', 'flagyl-500'],
    };
    savePharmacyData(customFavState, emptyStorage);
    const reloadedFavs = loadPharmacyData(emptyStorage);
    assert.deepEqual(reloadedFavs.favoriteIds, ['doliprane-1000', 'flagyl-500']);

    const exported = exportPharmacyJson(reloadedFavs);
    const parsed = parseAndValidatePharmacyImport(exported);
    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.deepEqual(parsed.data.favoriteIds, ['doliprane-1000', 'flagyl-500']);
      const replaced = mergePharmacyData(clearedState, parsed.data, 'replace');
      assert.deepEqual(replaced.favoriteIds, ['doliprane-1000', 'flagyl-500']);

      const merged = mergePharmacyData(
        { ...initial, favoriteIds: ['smecta-3g'] },
        parsed.data,
        'merge'
      );
      assert.deepEqual(merged.favoriteIds, ['smecta-3g', 'doliprane-1000', 'flagyl-500']);
    }
  });

  it('persists and imports/exports sectionEtagere while staying backward-compatible with legacy medications', () => {
    const storage = createMemoryStorage();
    const state = cloneDefaultData();
    const batchMed = createQuickMedication(
      {
        nomCommercial: 'Cicafalte+ Crème',
        dosage: '100 ml',
        dci: 'Sucralfate + Cu/Zn',
        zoneId: 'parapharmacie',
        emplacementExact: 'Linéaire Parapharmacie · Étagère 3 · Droite',
        furniture3dId: 'parapharmacie',
        compartmentType: 'shelf',
        compartmentIndex: 3,
        sectionEtagere: 'droite',
      },
      new Set(state.medications.map((m) => m.id))
    );
    assert.equal(batchMed.sectionEtagere, 'droite');
    state.medications.unshift(batchMed);

    savePharmacyData(state, storage);
    const reloaded = loadPharmacyData(storage);
    assert.equal(reloaded.medications[0].sectionEtagere, 'droite');

    // Legacy medications without sectionEtagere remain cleanly undefined (centered in 3D)
    const legacyDoliprane = reloaded.medications.find((m) => m.id === 'doliprane-1000');
    assert.ok(legacyDoliprane);
    assert.equal(legacyDoliprane.sectionEtagere, undefined);

    // JSON export/import round-trip preserves valid sectionEtagere and ignores invalid values
    const exported = exportPharmacyJson(reloaded);
    const parsedExport = parseAndValidatePharmacyImport(exported);
    assert.equal(parsedExport.ok, true);
    if (parsedExport.ok) {
      assert.equal(parsedExport.data.medications[0].sectionEtagere, 'droite');
    }

    const legacyImportJson = JSON.stringify({
      pharmacyName: 'Officine Rétro',
      zones: [state.zones[0]],
      medications: [
        {
          nomCommercial: 'Ancien Produit',
          zoneId: state.zones[0].id,
          emplacementExact: 'Étagère 2',
        },
        {
          nomCommercial: 'Produit Gauche',
          zoneId: state.zones[0].id,
          emplacementExact: 'Étagère 2 · Gauche',
          sectionEtagere: 'gauche',
        },
        {
          nomCommercial: 'Produit Section Invalide',
          zoneId: state.zones[0].id,
          emplacementExact: 'Étagère 2',
          sectionEtagere: 'nord-ouest',
        },
      ],
    });
    const parsedLegacy = parseAndValidatePharmacyImport(legacyImportJson);
    assert.equal(parsedLegacy.ok, true);
    if (parsedLegacy.ok) {
      assert.equal(parsedLegacy.data.medications[0].sectionEtagere, undefined);
      assert.equal(parsedLegacy.data.medications[1].sectionEtagere, 'gauche');
      assert.equal(parsedLegacy.data.medications[2].sectionEtagere, undefined);
    }
  });

  it('persists 9x4 colonne, auto-migrates v4->v6 without clearing cache, and imports legacy JSON without colonne safely', () => {
    const storage = createMemoryStorage();
    const state = cloneDefaultData();
    const gridMed = createQuickMedication(
      {
        nomCommercial: 'Clamoxyl 1g',
        dci: 'Amoxicilline',
        zoneId: 'atb-az',
        emplacementExact: 'Placard 1-Gauche · Col. 3 · Ét. 7',
        furniture3dId: 'placard-1-gauche',
        compartmentType: 'shelf',
        compartmentIndex: 7,
        colonne: 3,
      },
      new Set(state.medications.map((m) => m.id))
    );
    state.medications.unshift(gridMed);
    savePharmacyData(state, storage);

    const reloaded = loadPharmacyData(storage);
    assert.equal(reloaded.medications[0].colonne, 3);
    assert.equal(reloaded.medications[0].compartmentIndex, 7);

    // Simulate a saved v4 localStorage payload missing 9x4 columns
    const v4Payload = {
      version: 1,
      pharmacyName: 'Pharmacie V4',
      zones: state.zones,
      medications: [
        {
          ...gridMed,
          id: 'custom-atb-v4',
          nomCommercial: 'Mon ATB V4',
          colonne: undefined,
          sectionEtagere: 'droite',
          compartmentIndex: 4,
          emplacementExact: 'Placard 1-Gauche · Étagère 4 · Droite',
        },
        ...state.medications
          .filter((m) => m.zoneId === 'sirops')
          .map((m) => ({
            ...m,
            colonne: undefined,
            furniture3dId: 'placard-2-droite-face-droite',
            emplacementExact: 'Placard 2-Droite (Face Droite) · Étagère 2',
          })),
      ],
      layout3d: {
        version: 4,
        parapharmacieDrawers: 5,
        placardsShelves: 7,
        tableauxShelves: 5,
        frigoShelves: 4,
        units: state.layout3d.units.filter((u) => u.id !== 'arriere-gauche-arriere'),
      },
    };
    const v4Storage = createMemoryStorage({
      [PHARMACY_STORAGE_KEY]: JSON.stringify(v4Payload),
    });
    const autoMigrated = loadPharmacyData(v4Storage);
    assert.equal(autoMigrated.layout3d.version, 8);
    assert.equal(
      autoMigrated.layout3d.units.find((u) => u.id === 'placard-1-gauche')?.columnsCount,
      4
    );
    assert.equal(
      autoMigrated.layout3d.units.find((u) => u.id === 'placard-1-gauche')?.shelvesCount,
      9
    );
    assert.equal(
      autoMigrated.layout3d.units.find((u) => u.id === 'arriere-gauche-arriere')?.shelvesCount,
      7
    );
    assert.equal(
      autoMigrated.layout3d.units.find((u) => u.id === 'arriere-gauche-arriere')?.zoneId,
      'collyres'
    );
    const customV4 = autoMigrated.medications.find((m) => m.id === 'custom-atb-v4')!;
    // Derived cleanly from legacy sectionEtagere: 'droite' -> colonne 4 (left-to-right)
    assert.equal(customV4.colonne, 4);

    // Verify v8 migration populated all 152 products on placard-2-droite-face-droite while leaving 4-1, 4-7, 4-8, 4-9 empty
    const p2dMeds = autoMigrated.medications.filter(
      (m) => m.furniture3dId === 'placard-2-droite-face-droite'
    );
    assert.equal(p2dMeds.length, 152);
    assert.equal(
      p2dMeds.some((m) => m.colonne === 4 && [1, 7, 8, 9].includes(m.compartmentIndex ?? 0)),
      false
    );

    // JSON import without colonne on 9x4 grid cabinets succeeds with clean default
    const importWithoutColonne = JSON.stringify({
      pharmacyName: 'Import Rétro 9x4',
      zones: state.zones,
      medications: [
        {
          nomCommercial: 'Zithromax',
          zoneId: 'atb-az',
          furniture3dId: 'placard-1-gauche',
          compartmentType: 'shelf',
          compartmentIndex: 5,
          emplacementExact: 'Placard 1-Gauche · Étagère 5',
        },
        {
          nomCommercial: 'Voltaren Emulgel 1%',
          zoneId: 'pommades',
          furniture3dId: 'placard-2-droite-face-droite',
          compartmentType: 'shelf',
          compartmentIndex: 3,
          sectionEtagere: 'droite',
          emplacementExact: 'Placard 2-Droite (Face Droite) · Étagère 3',
        },
      ],
    });
    const parsedImport = parseAndValidatePharmacyImport(importWithoutColonne);
    assert.equal(parsedImport.ok, true);
    if (parsedImport.ok) {
      assert.equal(parsedImport.data.medications[0].colonne, 1);
      assert.equal(parsedImport.data.medications[1].colonne, 4);
    }
  });
});


