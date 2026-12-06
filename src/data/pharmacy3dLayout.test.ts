import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  DEFAULT_PHARMACY_3D_LAYOUT,
  applyLayoutStructureParams,
  buildGuidanceRouteInfo,
  cloneDefault3DLayout,
  formatCompact3DLocationBadge,
  formatFull3DLocation,
  getCameraViewForUnit,
  getFocusedUnitIds,
  getUnitZoneColor,
  inferFallback3DLocation,
  resolveMedication3DLocation,
  sanitizePharmacy3DLayout,
} from './pharmacy3dLayout.ts';
import { MEDICATIONS, ZONES } from './pharmacyData.ts';

describe('pharmacy3dLayout architecture & medication resolver', () => {
  it('models the exact pharmacy spatial layout requested by the user', () => {
    const layout = cloneDefault3DLayout();

    // 1 counter + 2 back blocks + 1 parapharmacy + 5 aisle cabinets = 9 units
    assert.equal(layout.units.length, 9);

    const counter = layout.units.find((u) => u.id === 'comptoir')!;
    assert.equal(counter.drawersCount, 4);
    assert.equal(counter.shelvesCount, 0);

    const backLeft = layout.units.find((u) => u.id === 'arriere-gauche')!;
    const backRight = layout.units.find((u) => u.id === 'arriere-droite')!;
    assert.equal(backLeft.shelvesCount, 6);
    assert.equal(backLeft.drawersCount, 2);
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
    assert.equal(rightFace.zoneId, 'sirops');
    assert.ok(rightFace.rotationY > 0);
    const zonesById = Object.fromEntries(ZONES.map((z) => [z.id, z]));
    assert.equal(getUnitZoneColor(rightFace, zonesById), '#047857');

    for (const cab of [...aisle1, ...aisle2, ...aisle3]) {
      assert.equal(cab.shelvesCount, 7);
    }

    // All 7 required camera presets exist, and Allée 3 views right face from the right looking left
    const presetIds = CAMERA_PRESETS.map((p) => p.id);
    assert.deepEqual(presetIds, [
      'global',
      'comptoir',
      'parapharmacie',
      'allee-1',
      'allee-2',
      'allee-3',
      'top',
    ]);
    const allee3Preset = CAMERA_PRESETS.find((p) => p.id === 'allee-3')!;
    assert.ok(allee3Preset.position.x > 3);
    assert.ok(allee3Preset.target.x < allee3Preset.position.x);
    const rightFaceView = getCameraViewForUnit(rightFace);
    assert.ok(rightFaceView.position.x > 3);
    assert.ok(rightFaceView.target.x < rightFaceView.position.x);
  });

  it('updates parapharmacy drawers (4 or 5) and placard shelves (6 or 7) cleanly', () => {
    const base = cloneDefault3DLayout();
    const updated = applyLayoutStructureParams(base, {
      parapharmacieDrawers: 4,
      placardsShelves: 6,
    });

    assert.equal(updated.parapharmacieDrawers, 4);
    assert.equal(updated.placardsShelves, 6);
    assert.equal(updated.units.find((u) => u.id === 'parapharmacie')!.drawersCount, 4);
    for (const cab of updated.units.filter((u) => u.type === 'aisle_cabinet')) {
      assert.equal(cab.shelvesCount, 6);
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

    // Focusing a specific cabinet keeps its aisle pair visible
    const cabFocused = getFocusedUnitIds(layout, null, 'placard-2-gauche')!;
    assert.equal(cabFocused.has('placard-2-gauche'), true);
    assert.equal(cabFocused.has('placard-2-droite'), true);
    assert.equal(cabFocused.has('placard-1-gauche'), false);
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

    // Clamp shelf 7 -> 6 if layout reduced to 6 shelves
    const medOnShelf7 = {
      ...MEDICATIONS[0],
      furniture3dId: 'placard-1-gauche',
      compartmentType: 'shelf' as const,
      compartmentIndex: 7,
    };
    const clamped = resolveMedication3DLocation(medOnShelf7, layout6)!;
    assert.equal(clamped.compartmentIndex, 6);

    // Ensure Sirops meds & legacy Placard 3 refs resolve to Placard 2-Droite (Face Droite), not Face Gauche
    const maxilase = MEDICATIONS.find((m) => m.id === 'maxilase-sirop')!;
    const resolvedMaxilase = resolveMedication3DLocation(maxilase, layout7)!;
    assert.equal(resolvedMaxilase.unitId, 'placard-2-droite-face-droite');

    const legacyPlacard3Med = {
      ...maxilase,
      furniture3dId: 'placard-3',
      emplacementExact: 'Placard 3 · Étagère 4 · Lettre M',
      compartmentIndex: 4,
    };
    assert.equal(
      resolveMedication3DLocation(legacyPlacard3Med, layout7)!.unitId,
      'placard-2-droite-face-droite'
    );

    const textOnlyRightFaceMed = {
      ...maxilase,
      furniture3dId: undefined,
      emplacementExact: 'Placard 2-Droite (Face Droite) · Étagère 2 · Lettre R',
      compartmentIndex: undefined,
    };
    const resolvedTextOnly = resolveMedication3DLocation(textOnlyRightFaceMed, layout7)!;
    assert.equal(resolvedTextOnly.unitId, 'placard-2-droite-face-droite');
    assert.equal(resolvedTextOnly.compartmentIndex, 2);
  });

  it('sanitizes partial/legacy v1/v2 layout configs, migrates placard-3 and upgrades version to 3', () => {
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
    assert.equal(sanitized.version, 3);
    assert.equal(sanitized.units.length, DEFAULT_PHARMACY_3D_LAYOUT.units.length);
    assert.equal(sanitized.parapharmacieDrawers, 4);
    assert.equal(sanitized.placardsShelves, 6);
    assert.equal(sanitized.units.find((u) => u.id === 'comptoir')!.name, 'Comptoir (Module vert)');
    assert.equal(sanitized.units.find((u) => u.id === 'parapharmacie')!.shelvesCount, 6);
    assert.equal(sanitized.units.find((u) => u.id === 'arriere-gauche')!.shelvesCount, 6);
    assert.equal(sanitized.units.find((u) => u.id === 'placard-3'), undefined);
    const rightFace = sanitized.units.find((u) => u.id === 'placard-2-droite-face-droite')!;
    assert.equal(rightFace.name, 'Placard Sirops Custom');
    assert.equal(rightFace.shelvesCount, 6);
    assert.equal(rightFace.visualColor, '#047857');
    assert.equal(formatFull3DLocation(rightFace, 'shelf', 2), 'Placard Sirops Custom · Étagère 2');

    const v2Default = sanitizePharmacy3DLayout({
      version: 2,
      units: [{ id: 'placard-3', name: 'Placard 3', zoneId: 'sirops' }],
    });
    assert.equal(v2Default.version, 3);
    const upgradedRightFace = v2Default.units.find(
      (u) => u.id === 'placard-2-droite-face-droite'
    )!;
    assert.equal(upgradedRightFace.name, 'Placard 2-Droite (Face Droite)');
    assert.equal(upgradedRightFace.shortLabel, 'Placard 2-D (D)');
  });

  it('builds compact 3D badges, floor guidance routes from Comptoir, and fallback 3D targets', () => {
    const layout = cloneDefault3DLayout();

    // Augmentin -> Entrée arrière › Allée 1 › Placard 1-Gauche › Étagère 1
    const placard1G = layout.units.find((u) => u.id === 'placard-1-gauche')!;
    assert.equal(
      formatCompact3DLocationBadge(placard1G, 'shelf', 3),
      'Allée 1 · Placard 1-G · Ét. 3'
    );
    const aisleRoute = buildGuidanceRouteInfo(placard1G, 'shelf', 1);
    assert.equal(
      aisleRoute.routeText,
      'Entrée arrière › Allée 1 › Placard 1-Gauche › Étagère 1'
    );
    assert.ok(aisleRoute.waypoints.some((w) => w.x === 0 && w.z < 1.4));

    // Parapharmacie route stays in front corridor (does not clip through Entrée arrière)
    const para = layout.units.find((u) => u.id === 'parapharmacie')!;
    const paraRoute = buildGuidanceRouteInfo(para, 'shelf', 1);
    assert.match(paraRoute.routeText, /^Côté Parapharmacie/);
    assert.ok(paraRoute.waypoints.every((w) => w.z >= 1.2));

    // Fallback 3D inference for unknown meds
    const siropTarget = inferFallback3DLocation('Sirop Touplex', layout, ZONES)!;
    assert.equal(siropTarget.zoneId, 'sirops');
    assert.equal(siropTarget.unitId, 'placard-2-droite-face-droite');

    const generalZ = inferFallback3DLocation('Zyrtecine', layout, ZONES)!;
    assert.equal(generalZ.zoneId, 'general-az');
    assert.equal(generalZ.unitId, 'placard-2-droite');
    assert.equal(generalZ.letterHint, 'Z');
  });
});
