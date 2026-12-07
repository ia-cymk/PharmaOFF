import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  COLLYRES_GRID_SHELVES,
  DEFAULT_PHARMACY_3D_LAYOUT,
  GRID_9X4_COLUMNS,
  GRID_9X4_SHELVES,
  applyLayoutStructureParams,
  buildGuidanceRouteInfo,
  cloneDefault3DLayout,
  deriveColonneFromLegacy,
  formatCompact3DLocationBadge,
  formatCompactGridCellLabel,
  formatFull3DLocation,
  formatGridCellLabel,
  formatShelfSectionLabel,
  getCameraViewForUnit,
  getFocusedUnitIds,
  getShelfSectionOffsetRatio,
  getUnitZoneColor,
  inferFallback3DLocation,
  isGridCabinetUnit,
  resolveMedication3DLocation,
  sanitizeColonne,
  sanitizePharmacy3DLayout,
  sanitizeShelfSection,
} from './pharmacy3dLayout.ts';
import { MEDICATIONS, ZONES } from './pharmacyData.ts';

describe('pharmacy3dLayout architecture & medication resolver', () => {
  it('models the exact pharmacy spatial layout requested by the user', () => {
    const layout = cloneDefault3DLayout();

    // 1 counter + 2 back blocks + 1 rear back-block face + 1 parapharmacy + 5 aisle cabinets + Armoire Tableaux + Frigo = 12 units
    assert.equal(layout.units.length, 12);
    assert.equal(layout.version, 8);

    const counter = layout.units.find((u) => u.id === 'comptoir')!;
    assert.equal(counter.drawersCount, 4);
    assert.equal(counter.shelvesCount, 0);

    const backLeft = layout.units.find((u) => u.id === 'arriere-gauche')!;
    const backLeftRear = layout.units.find((u) => u.id === 'arriere-gauche-arriere')!;
    const backRight = layout.units.find((u) => u.id === 'arriere-droite')!;
    assert.equal(backLeft.shelvesCount, 6);
    assert.equal(backLeft.drawersCount, 2);
    assert.equal(isGridCabinetUnit(backLeft), false);
    assert.equal(backLeftRear.shelvesCount, COLLYRES_GRID_SHELVES);
    assert.equal(backLeftRear.columnsCount, 4);
    assert.equal(backLeftRear.drawersCount, 0);
    assert.equal(backLeftRear.zoneId, 'collyres');
    assert.ok(Math.abs(backLeftRear.rotationY - Math.PI) < 0.001);
    assert.equal(isGridCabinetUnit(backLeftRear), true);
    assert.equal(backRight.shelvesCount, 6);
    assert.equal(backRight.drawersCount, 2);
    // Central passage gap between backLeft and backRight
    assert.ok(backLeft.position.x < -1);
    assert.ok(backRight.position.x > 1);

    const para = layout.units.find((u) => u.id === 'parapharmacie')!;
    assert.equal(para.shelvesCount, 6);
    assert.equal(para.drawersCount, 5);
    assert.ok(para.position.x < backLeft.position.x);

    const aisle1 = layout.units.filter((u) => u.aisle === 'allee-1');
    const aisle2 = layout.units.filter((u) => u.aisle === 'allee-2');
    const aisle3 = layout.units.filter((u) => u.aisle === 'allee-3');
    assert.equal(aisle1.length, 2);
    assert.equal(aisle2.length, 2);
    assert.equal(aisle3.length, 1);

    assert.equal(layout.units.some((u) => u.id === 'placard-3'), false);
    const rightFace = layout.units.find((u) => u.id === 'placard-2-droite-face-droite')!;
    assert.ok(rightFace);
    assert.equal(rightFace.aisle, 'allee-3');
    assert.equal(rightFace.zoneId, 'pommades');
    assert.equal(rightFace.shelvesCount, 9);
    assert.equal(rightFace.columnsCount, 4);
    assert.ok(rightFace.rotationY > 0);
    const zonesById = Object.fromEntries(ZONES.map((z) => [z.id, z]));
    assert.equal(getUnitZoneColor(rightFace, zonesById), '#B45309');
    assert.equal(getUnitZoneColor(backLeftRear, zonesById), '#06B6D4');

    for (const cab of [...aisle1, ...aisle2, ...aisle3]) {
      if (isGridCabinetUnit(cab)) {
        assert.equal(cab.shelvesCount, 9);
        assert.equal(cab.columnsCount, 4);
      } else {
        assert.equal(cab.shelvesCount, 7);
      }
    }

    const tableaux = layout.units.find((u) => u.id === 'tableaux')!;
    const frigo = layout.units.find((u) => u.id === 'frigo')!;
    const placard1G = layout.units.find((u) => u.id === 'placard-1-gauche')!;
    assert.ok(tableaux);
    assert.ok(frigo);
    assert.equal(tableaux.type, 'tableaux_cabinet');
    assert.equal(tableaux.aisle, 'tableaux-frigo');
    assert.equal(tableaux.zoneId, 'tableaux');
    assert.equal(tableaux.shelvesCount, 5);
    assert.equal(frigo.type, 'fridge');
    assert.equal(frigo.aisle, 'tableaux-frigo');
    assert.equal(frigo.zoneId, 'frigo');
    assert.equal(frigo.shelvesCount, 4);
    // Positioned behind Placard 1-Gauche (to the left), Armoire Tableaux in front of Frigo
    assert.ok(tableaux.position.x < placard1G.position.x - 1.5);
    assert.ok(frigo.position.x < placard1G.position.x - 1.5);
    assert.ok(tableaux.position.z > frigo.position.z + 1.5);
    assert.equal(getUnitZoneColor(tableaux, zonesById), '#DC2626');
    assert.equal(getUnitZoneColor(frigo, zonesById), '#0284C7');

    // All 8 required camera presets exist, including Tableaux & Frigo
    const presetIds = CAMERA_PRESETS.map((p) => p.id);
    assert.deepEqual(presetIds, [
      'global',
      'comptoir',
      'parapharmacie',
      'allee-1',
      'allee-2',
      'allee-3',
      'tableaux-frigo',
      'top',
    ]);
    const allee3Preset = CAMERA_PRESETS.find((p) => p.id === 'allee-3')!;
    assert.ok(allee3Preset.position.x > 3);
    assert.ok(allee3Preset.target.x < allee3Preset.position.x);
    const rightFaceView = getCameraViewForUnit(rightFace);
    assert.ok(rightFaceView.position.x > 3);
    assert.ok(rightFaceView.target.x < rightFaceView.position.x);

    const tableauxFrigoPreset = CAMERA_PRESETS.find((p) => p.id === 'tableaux-frigo')!;
    assert.ok(tableauxFrigoPreset.position.x > tableaux.position.x);
    assert.ok(tableauxFrigoPreset.target.x < tableauxFrigoPreset.position.x);
  });

  it('updates parapharmacy drawers (4 or 5), placard shelves (6 or 7), tableaux shelves (4 or 5) and frigo clayettes (3-5) cleanly', () => {
    const base = cloneDefault3DLayout();
    const updated = applyLayoutStructureParams(base, {
      parapharmacieDrawers: 4,
      placardsShelves: 6,
      tableauxShelves: 4,
      frigoShelves: 3,
    });

    assert.equal(updated.parapharmacieDrawers, 4);
    assert.equal(updated.placardsShelves, 6);
    assert.equal(updated.tableauxShelves, 4);
    assert.equal(updated.frigoShelves, 3);
    assert.equal(updated.units.find((u) => u.id === 'parapharmacie')!.drawersCount, 4);
    assert.equal(updated.units.find((u) => u.id === 'tableaux')!.shelvesCount, 4);
    assert.equal(updated.units.find((u) => u.id === 'frigo')!.shelvesCount, 3);
    for (const cab of updated.units.filter((u) => u.type === 'aisle_cabinet')) {
      if (isGridCabinetUnit(cab)) {
        assert.equal(cab.shelvesCount, 9);
        assert.equal(cab.columnsCount, 4);
      } else {
        assert.equal(cab.shelvesCount, 6);
      }
    }
  });

  it('isolates opposing cabinets for Allée 1 / Allée 2 and restores all on global view', () => {
    const layout = cloneDefault3DLayout();

    assert.equal(getFocusedUnitIds(layout, null, null), null);

    const aisle1Focused = getFocusedUnitIds(layout, 'allee-1', null)!;
    assert.equal(aisle1Focused.has('placard-1-gauche'), true);
    assert.equal(aisle1Focused.has('placard-1-droite'), true);
    assert.equal(aisle1Focused.has('placard-2-gauche'), false);
    assert.equal(aisle1Focused.has('comptoir'), false);

    const aisle3Focused = getFocusedUnitIds(layout, 'allee-3', null)!;
    assert.equal(aisle3Focused.has('placard-2-droite-face-droite'), true);
    assert.equal(aisle3Focused.has('placard-3'), false);
    assert.equal(aisle3Focused.size, 1);

    const tableauxFrigoFocused = getFocusedUnitIds(layout, 'tableaux-frigo', null)!;
    assert.equal(tableauxFrigoFocused.has('tableaux'), true);
    assert.equal(tableauxFrigoFocused.has('frigo'), true);
    assert.equal(tableauxFrigoFocused.has('placard-1-gauche'), false);
    assert.equal(tableauxFrigoFocused.size, 2);

    // Focusing a specific cabinet keeps its aisle pair visible
    const cabFocused = getFocusedUnitIds(layout, null, 'placard-2-gauche')!;
    assert.equal(cabFocused.has('placard-2-gauche'), true);
    assert.equal(cabFocused.has('placard-2-droite'), true);
    assert.equal(cabFocused.has('placard-1-gauche'), false);

    const tableauxFocused = getFocusedUnitIds(layout, null, 'tableaux')!;
    assert.equal(tableauxFocused.has('tableaux'), true);
    assert.equal(tableauxFocused.has('frigo'), true);
    assert.equal(tableauxFocused.has('placard-1-gauche'), false);
  });

  it('resolves medications to valid 3D compartments and clamps when shelf count shrinks', () => {
    const layout7 = cloneDefault3DLayout();
    const layout6 = applyLayoutStructureParams(layout7, { placardsShelves: 6 });

    for (const med of MEDICATIONS) {
      const resolved = resolveMedication3DLocation(med, layout7);
      assert.ok(resolved, `Medication ${med.nomCommercial} must resolve in 3D`);
      const unit = layout7.units.find((u) => u.id === resolved.unitId)!;
      assert.ok(unit);
      if (resolved.compartmentType === 'shelf') {
        assert.ok(
          resolved.compartmentIndex >= 1 && resolved.compartmentIndex <= unit.shelvesCount
        );
      } else {
        assert.ok(
          resolved.compartmentIndex >= 1 && resolved.compartmentIndex <= unit.drawersCount
        );
      }
    }

    // Counter meds resolve to "Tiroir Comptoir 1..4"
    const doliprane = MEDICATIONS.find((m) => m.id === 'doliprane-1000')!;
    const resolvedDoli = resolveMedication3DLocation(doliprane, layout7)!;
    assert.equal(resolvedDoli.unitId, 'comptoir');
    assert.equal(resolvedDoli.compartmentType, 'unit');
    assert.equal(resolvedDoli.compartmentIndex, 1);
    assert.equal(resolvedDoli.label, 'Tiroir Comptoir 1');

    // Parapharmacy / Back block level 1 resolves to "Niveau 1 (Plateau bas)"
    const anthelios = MEDICATIONS.find((m) => m.id === 'anthelios-uvmune-400')!;
    const resolvedAnthelios = resolveMedication3DLocation(anthelios, layout7)!;
    assert.equal(resolvedAnthelios.label, 'Linéaire Parapharmacie · Niveau 1 (Plateau bas)');

    // Standard placard shelf 7 -> 6 if layout reduced to 6 shelves (9x4 grid cabinets stay 9x4)
    const medOnShelf7 = {
      ...MEDICATIONS[0],
      furniture3dId: 'placard-1-droite',
      compartmentType: 'shelf' as const,
      compartmentIndex: 7,
    };
    const clamped = resolveMedication3DLocation(medOnShelf7, layout6)!;
    assert.equal(clamped.compartmentIndex, 6);

    const gridMedShelf9 = {
      ...MEDICATIONS.find((m) => m.id === 'augmentin-1g')!,
      compartmentIndex: 9,
      colonne: 4,
    };
    const resolvedGrid9 = resolveMedication3DLocation(gridMedShelf9, layout6)!;
    assert.equal(resolvedGrid9.compartmentIndex, 9);
    assert.equal(resolvedGrid9.colonne, 4);

    // Ensure Collyres meds resolve to Bloc Arrière-Gauche (Face Arrière) 7x4 grid, while legacy Placard 3 refs map to Placard 2-Droite (Face Droite)
    const artelac = MEDICATIONS.find((m) => m.id === 'collyre-artelac')!;
    const resolvedArtelac = resolveMedication3DLocation(artelac, layout7)!;
    assert.equal(resolvedArtelac.unitId, 'arriere-gauche-arriere');
    assert.equal(resolvedArtelac.compartmentIndex, 1);
    assert.equal(resolvedArtelac.colonne, 1);

    const virgan = MEDICATIONS.find((m) => m.id === 'collyre-virgan')!;
    const resolvedVirgan = resolveMedication3DLocation(virgan, layout7)!;
    assert.equal(resolvedVirgan.unitId, 'arriere-gauche-arriere');
    assert.equal(resolvedVirgan.compartmentIndex, 7);
    assert.equal(resolvedVirgan.colonne, 4);

    const legacyPlacard3Med = {
      ...artelac,
      zoneId: 'sirops',
      furniture3dId: 'placard-3',
      emplacementExact: 'Placard 3 · Étagère 4 · Lettre M',
      compartmentIndex: 4,
      colonne: undefined,
    };
    const resolvedPlacard3 = resolveMedication3DLocation(legacyPlacard3Med, layout7)!;
    assert.equal(resolvedPlacard3.unitId, 'placard-2-droite-face-droite');
    assert.equal(resolvedPlacard3.colonne, 1);

    const textOnlyRightFaceMed = {
      ...artelac,
      furniture3dId: undefined,
      emplacementExact: 'Placard 2-Droite (Face Droite) · Étagère 2 · Lettre R',
      compartmentIndex: undefined,
      colonne: undefined,
    };
    const resolvedTextOnly = resolveMedication3DLocation(textOnlyRightFaceMed, layout7)!;
    assert.equal(resolvedTextOnly.unitId, 'placard-2-droite-face-droite');
    assert.equal(resolvedTextOnly.compartmentIndex, 2);
    assert.equal(resolvedTextOnly.colonne, 1);

    // Frigo meds resolve directly to Frigo (2-8 °C) clayettes, including legacy arriere-gauche refs
    const lantus = MEDICATIONS.find((m) => m.id === 'lantus-solostar')!;
    const resolvedLantus = resolveMedication3DLocation(lantus, layout7)!;
    assert.equal(resolvedLantus.unitId, 'frigo');
    assert.equal(resolvedLantus.compartmentType, 'shelf');
    assert.equal(resolvedLantus.compartmentIndex, 1);
    assert.equal(resolvedLantus.label, 'Frigo (2–8 °C) · Clayette 1');

    const legacyFrigoMed = {
      ...lantus,
      furniture3dId: 'arriere-gauche',
      compartmentType: 'drawer' as const,
      compartmentIndex: 2,
      emplacementExact: 'Clayette 2 · Vaccins',
    };
    const resolvedLegacyFrigo = resolveMedication3DLocation(legacyFrigoMed, layout7)!;
    assert.equal(resolvedLegacyFrigo.unitId, 'frigo');
    assert.equal(resolvedLegacyFrigo.compartmentType, 'shelf');
    assert.equal(resolvedLegacyFrigo.compartmentIndex, 2);

    // Armoire Tableaux meds resolve to tableaux shelves
    const lexomil = MEDICATIONS.find((m) => m.id === 'lexomil-6')!;
    const resolvedLexomil = resolveMedication3DLocation(lexomil, layout7)!;
    assert.equal(resolvedLexomil.unitId, 'tableaux');
    assert.equal(resolvedLexomil.compartmentType, 'shelf');
    assert.equal(resolvedLexomil.compartmentIndex, 1);
    assert.equal(resolvedLexomil.label, 'Armoire Tableaux · Étagère 1');
  });

  it('sanitizes partial/legacy v1/v2 layout configs, migrates placard-3 and upgrades version to 4', () => {
    const sanitized = sanitizePharmacy3DLayout({
      version: 1,
      parapharmacieDrawers: 4,
      placardsShelves: 6,
      units: [
        { id: 'comptoir', name: 'Comptoir Principal', shelvesCount: 0, drawersCount: 4 },
        { id: 'parapharmacie', name: 'Linéaire Parapharmacie', shelvesCount: 4, drawersCount: 4 },
        { id: 'arriere-gauche', name: 'Bloc Arrière-Gauche', shelvesCount: 4, drawersCount: 2 },
        { id: 'placard-3', name: 'Placard Sirops Custom', zoneId: 'sirops' },
      ],
    });
    assert.equal(sanitized.version, 8);
    assert.equal(sanitized.units.length, DEFAULT_PHARMACY_3D_LAYOUT.units.length);
    assert.equal(sanitized.parapharmacieDrawers, 4);
    assert.equal(sanitized.placardsShelves, 6);
    assert.equal(sanitized.tableauxShelves, 5);
    assert.equal(sanitized.frigoShelves, 4);
    assert.equal(sanitized.units.find((u) => u.id === 'comptoir')!.name, 'Comptoir (Module vert)');
    assert.equal(sanitized.units.find((u) => u.id === 'parapharmacie')!.shelvesCount, 6);
    assert.equal(sanitized.units.find((u) => u.id === 'arriere-gauche')!.shelvesCount, 6);
    assert.equal(sanitized.units.find((u) => u.id === 'placard-3'), undefined);
    assert.ok(sanitized.units.find((u) => u.id === 'tableaux'));
    assert.ok(sanitized.units.find((u) => u.id === 'frigo'));
    const rightFace = sanitized.units.find((u) => u.id === 'placard-2-droite-face-droite')!;
    assert.equal(rightFace.name, 'Placard Sirops Custom');
    assert.equal(rightFace.shelvesCount, 9);
    assert.equal(rightFace.columnsCount, 4);
    assert.equal(rightFace.visualColor, '#047857');
    assert.equal(
      formatFull3DLocation(rightFace, 'shelf', 2, undefined, 3),
      'Placard Sirops Custom · Col. 3 · Ét. 2'
    );

    const v2Default = sanitizePharmacy3DLayout({
      version: 2,
      units: [{ id: 'placard-3', name: 'Placard 3', zoneId: 'sirops' }],
    });
    assert.equal(v2Default.version, 8);
    const upgradedRightFace = v2Default.units.find(
      (u) => u.id === 'placard-2-droite-face-droite'
    )!;
    assert.equal(upgradedRightFace.name, 'Placard 2-Droite (Face Droite)');
    assert.equal(upgradedRightFace.shortLabel, 'Placard 2-D (D)');
    assert.equal(upgradedRightFace.shelvesCount, 9);
    assert.equal(upgradedRightFace.columnsCount, 4);
    assert.match(upgradedRightFace.sortingRule, /gauche → droite/);

    const v6Default = sanitizePharmacy3DLayout({
      version: 6,
      units: [
        {
          id: 'arriere-gauche-arriere',
          name: 'Bloc Arrière-Gauche (Face Arrière)',
          zoneId: 'sirops',
          visualColor: '#7E22CE',
          shelvesCount: 9,
          columnsCount: 4,
          sortingRule:
            'Sirops, Gouttes, Sachets, Suppos, Hygiène · 9 étagères (haut → bas) × 4 colonnes (gauche → droite)',
        },
        {
          id: 'placard-1-gauche',
          sortingRule: 'ATB + Général A–Z · 9 étagères (haut → bas) × 4 colonnes (droite → gauche)',
        },
      ],
    });
    assert.equal(v6Default.version, 8);
    const upgradedRear = v6Default.units.find((u) => u.id === 'arriere-gauche-arriere')!;
    assert.equal(upgradedRear.zoneId, 'collyres');
    assert.equal(upgradedRear.visualColor, '#06B6D4');
    assert.equal(upgradedRear.shelvesCount, 7);
    assert.equal(upgradedRear.columnsCount, 4);
  });

  it('builds compact 3D badges, floor guidance routes from Comptoir, and fallback 3D targets', () => {
    const layout = cloneDefault3DLayout();

    // Augmentin -> Entrée arrière › Allée 1 › Placard 1-Gauche › Col. 2 · Ét. 3
    const placard1G = layout.units.find((u) => u.id === 'placard-1-gauche')!;
    assert.equal(
      formatCompact3DLocationBadge(placard1G, 'shelf', 3, 2),
      'Allée 1 · Placard 1-G · C2 · É3'
    );
    const aisleRoute = buildGuidanceRouteInfo(placard1G, 'shelf', 1, undefined, 4.8, 2);
    assert.equal(
      aisleRoute.routeText,
      'Entrée arrière › Allée 1 › Placard 1-Gauche › Col. 2 · Ét. 1'
    );
    assert.ok(aisleRoute.waypoints.some((w) => w.x === 0 && w.z < 1.4));

    // Parapharmacie route stays in front corridor (does not clip through Entrée arrière)
    const para = layout.units.find((u) => u.id === 'parapharmacie')!;
    const paraRoute = buildGuidanceRouteInfo(para, 'shelf', 1);
    assert.match(paraRoute.routeText, /^Côté Parapharmacie/);
    assert.ok(paraRoute.waypoints.every((w) => w.z >= 1.2));

    // Fallback 3D inference for unknown meds
    const collyreTarget = inferFallback3DLocation('Collyre Hylo', layout, ZONES)!;
    assert.equal(collyreTarget.zoneId, 'collyres');
    assert.equal(collyreTarget.unitId, 'arriere-gauche-arriere');
    assert.ok((collyreTarget.colonne ?? 0) >= 1 && (collyreTarget.colonne ?? 0) <= 4);

    const generalZ = inferFallback3DLocation('Zyrtecine', layout, ZONES)!;
    assert.equal(generalZ.zoneId, 'general-az');
    assert.equal(generalZ.unitId, 'placard-2-droite');
    assert.equal(generalZ.letterHint, 'Z');

    // Guidance route & compact badges for Armoire Tableaux and Frigo (2-8 °C)
    const tableauxUnit = layout.units.find((u) => u.id === 'tableaux')!;
    const frigoUnit = layout.units.find((u) => u.id === 'frigo')!;
    assert.equal(
      formatCompact3DLocationBadge(tableauxUnit, 'shelf', 2),
      'Tableaux · Ét. 2'
    );
    assert.equal(
      formatCompact3DLocationBadge(frigoUnit, 'shelf', 1),
      'Frigo · Clay. 1'
    );

    const tableauxRoute = buildGuidanceRouteInfo(tableauxUnit, 'shelf', 1);
    assert.equal(
      tableauxRoute.routeText,
      'Entrée arrière › Couloir Tableaux & Frigo › Armoire Tableaux › Étagère 1'
    );
    assert.ok(tableauxRoute.waypoints.some((w) => w.x < -4.5));

    const frigoRoute = buildGuidanceRouteInfo(frigoUnit, 'shelf', 2);
    assert.equal(
      frigoRoute.routeText,
      'Entrée arrière › Couloir Tableaux & Frigo › Frigo (2–8 °C) › Clayette 2'
    );
    assert.ok(frigoRoute.waypoints.some((w) => w.z <= -4.0));

    // Fallback inference for Tableaux & Frigo keywords
    const tableauxFallback = inferFallback3DLocation('Xanax 0.5', layout, ZONES)!;
    assert.equal(tableauxFallback.zoneId, 'tableaux');
    assert.equal(tableauxFallback.unitId, 'tableaux');

    const frigoFallback = inferFallback3DLocation('Insuline NovoRapid', layout, ZONES)!;
    assert.equal(frigoFallback.zoneId, 'frigo');
    assert.equal(frigoFallback.unitId, 'frigo');
  });

  it('supports horizontal shelf sections (gauche/milieu/droite) with backward-compatible center defaults', () => {
    const layout = cloneDefault3DLayout();
    const para = layout.units.find((u) => u.id === 'parapharmacie')!;

    assert.equal(sanitizeShelfSection('gauche'), 'gauche');
    assert.equal(sanitizeShelfSection('Milieu'), 'milieu');
    assert.equal(sanitizeShelfSection('DROITE'), 'droite');
    assert.equal(sanitizeShelfSection('invalid'), undefined);
    assert.equal(sanitizeShelfSection(undefined), undefined);

    assert.equal(formatShelfSectionLabel('gauche'), 'Gauche');
    assert.equal(formatShelfSectionLabel('milieu'), 'Milieu');
    assert.equal(formatShelfSectionLabel('droite'), 'Droite');
    assert.equal(formatShelfSectionLabel(undefined), 'Milieu');

    assert.ok(getShelfSectionOffsetRatio('gauche') < -0.3);
    assert.equal(getShelfSectionOffsetRatio('milieu'), 0);
    assert.equal(getShelfSectionOffsetRatio(undefined), 0);
    assert.ok(getShelfSectionOffsetRatio('droite') > 0.3);

    assert.equal(
      formatFull3DLocation(para, 'shelf', 2, 'gauche'),
      'Linéaire Parapharmacie · Étagère 2 · Gauche'
    );
    assert.equal(
      formatFull3DLocation(para, 'shelf', 2),
      'Linéaire Parapharmacie · Étagère 2'
    );

    const medWithSection = {
      ...MEDICATIONS[0],
      zoneId: 'parapharmacie',
      furniture3dId: 'parapharmacie',
      compartmentType: 'shelf' as const,
      compartmentIndex: 3,
      sectionEtagere: 'droite' as const,
    };
    const resolvedWithSec = resolveMedication3DLocation(medWithSection, layout)!;
    assert.equal(resolvedWithSec.sectionEtagere, 'droite');

    // Legacy medication without sectionEtagere resolves normally with undefined section (center)
    const legacyShelfMed = {
      ...MEDICATIONS[0],
      zoneId: 'parapharmacie',
      furniture3dId: 'parapharmacie',
      compartmentType: 'shelf' as const,
      compartmentIndex: 3,
      sectionEtagere: undefined,
    };
    const resolvedLegacy = resolveMedication3DLocation(legacyShelfMed, layout)!;
    assert.equal(resolvedLegacy.sectionEtagere, undefined);
    assert.equal(getShelfSectionOffsetRatio(resolvedLegacy.sectionEtagere), 0);
  });

  it('enforces exact 7x4 grid (28 cells) on arriere-gauche-arriere and 9x4 grid (36 cells) on the two placard grid faces', () => {
    const layout = cloneDefault3DLayout();
    const gridUnits = layout.units.filter((u) => isGridCabinetUnit(u));
    assert.deepEqual(
      gridUnits.map((u) => u.id).sort(),
      ['arriere-gauche-arriere', 'placard-1-gauche', 'placard-2-droite-face-droite']
    );

    for (const unit of gridUnits) {
      const expectedShelves =
        unit.id === 'arriere-gauche-arriere' ? COLLYRES_GRID_SHELVES : GRID_9X4_SHELVES;
      assert.equal(unit.shelvesCount, expectedShelves);
      assert.equal(unit.columnsCount, GRID_9X4_COLUMNS);
      assert.equal(unit.shelvesCount * (unit.columnsCount ?? 0), expectedShelves * 4);
    }

    // Opposing faces stay untouched
    const placard2DFront = layout.units.find((u) => u.id === 'placard-2-droite')!;
    assert.equal(isGridCabinetUnit(placard2DFront), false);
    assert.equal(placard2DFront.shelvesCount, 7);

    const arriereGaucheFront = layout.units.find((u) => u.id === 'arriere-gauche')!;
    assert.equal(isGridCabinetUnit(arriereGaucheFront), false);
    assert.equal(arriereGaucheFront.shelvesCount, 6);
    assert.equal(arriereGaucheFront.drawersCount, 2);

    // Coordinate & label helpers (1 = far left -> 4 = far right)
    assert.equal(sanitizeColonne(1), 1);
    assert.equal(sanitizeColonne(4), 4);
    assert.equal(sanitizeColonne(0), undefined);
    assert.equal(sanitizeColonne(5), undefined);
    assert.equal(deriveColonneFromLegacy('gauche'), 1);
    assert.equal(deriveColonneFromLegacy('milieu'), 2);
    assert.equal(deriveColonneFromLegacy('droite'), 4);
    assert.equal(deriveColonneFromLegacy(undefined, 1), 1);
    assert.equal(formatGridCellLabel(2, 4), 'Col. 2 · Ét. 4');
    assert.equal(formatCompactGridCellLabel(2, 4), 'C2 · É4');

    const backRear = layout.units.find((u) => u.id === 'arriere-gauche-arriere')!;
    const rearView = getCameraViewForUnit(backRear);
    assert.ok(rearView.position.z < backRear.position.z);
    const rearRoute = buildGuidanceRouteInfo(backRear, 'shelf', 6, undefined, 4.8, 3);
    assert.equal(
      rearRoute.routeText,
      'Entrée arrière › Bloc Arrière-Gauche (Face Arrière) › Col. 3 · Ét. 6'
    );

    // Verify all 152 products in Placard 2-Droite (Face Droite) and the 4 empty cells (4-1, 4-7, 4-8, 4-9)
    const p2dMeds = MEDICATIONS.filter(
      (m) => m.furniture3dId === 'placard-2-droite-face-droite'
    );
    assert.equal(p2dMeds.length, 152);
    const cellCounts = new Map<string, number>();
    for (const med of p2dMeds) {
      assert.equal(med.zoneId, 'pommades');
      assert.equal(med.compartmentType, 'shelf');
      assert.ok((med.colonne ?? 0) >= 1 && (med.colonne ?? 0) <= 4);
      assert.ok((med.compartmentIndex ?? 0) >= 1 && (med.compartmentIndex ?? 0) <= 9);
      assert.equal(
        med.emplacementExact,
        `Placard 2-Droite (Face Droite) · Col. ${med.colonne} · Ét. ${med.compartmentIndex}`
      );
      const key = `${med.colonne}-${med.compartmentIndex}`;
      cellCounts.set(key, (cellCounts.get(key) ?? 0) + 1);
    }
    assert.equal(cellCounts.get('4-1') ?? 0, 0);
    assert.equal(cellCounts.get('4-7') ?? 0, 0);
    assert.equal(cellCounts.get('4-8') ?? 0, 0);
    assert.equal(cellCounts.get('4-9') ?? 0, 0);
    assert.equal(cellCounts.size, 32);
  });
});

