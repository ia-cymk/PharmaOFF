import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_PRESETS,
  DEFAULT_PHARMACY_3D_LAYOUT,
  applyLayoutStructureParams,
  cloneDefault3DLayout,
  formatFull3DLocation,
  getFocusedUnitIds,
  resolveMedication3DLocation,
  sanitizePharmacy3DLayout,
} from './pharmacy3dLayout.ts';
import { MEDICATIONS } from './pharmacyData.ts';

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

    for (const cab of [...aisle1, ...aisle2, ...aisle3]) {
      assert.equal(cab.shelvesCount, 7);
    }

    // All 7 required camera presets exist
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
    assert.equal(aisle3Focused.has('placard-3'), true);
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
  });

  it('sanitizes partial/legacy v1 layout configs and upgrades shelvesCount to 6', () => {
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
    assert.equal(sanitized.version, 2);
    assert.equal(sanitized.units.length, DEFAULT_PHARMACY_3D_LAYOUT.units.length);
    assert.equal(sanitized.parapharmacieDrawers, 4);
    assert.equal(sanitized.placardsShelves, 6);
    assert.equal(sanitized.units.find((u) => u.id === 'comptoir')!.name, 'Comptoir (Module vert)');
    assert.equal(sanitized.units.find((u) => u.id === 'parapharmacie')!.shelvesCount, 6);
    assert.equal(sanitized.units.find((u) => u.id === 'arriere-gauche')!.shelvesCount, 6);
    const p3 = sanitized.units.find((u) => u.id === 'placard-3')!;
    assert.equal(p3.name, 'Placard Sirops Custom');
    assert.equal(p3.shelvesCount, 6);
    assert.equal(formatFull3DLocation(p3, 'shelf', 2), 'Placard Sirops Custom · Étagère 2');
  });
});
