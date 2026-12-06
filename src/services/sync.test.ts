import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isCloudSyncConfigured,
  pullPharmacyState,
  pushPharmacyState,
  saveStoredSyncCode,
} from './sync.ts';
import { cloneDefaultData } from '../utils/pharmacyStorage.ts';

describe('Cloud Sync service fallback & sync code normalization', () => {
  it('falls back cleanly to local mode when Supabase env vars are not configured', async () => {
    assert.equal(isCloudSyncConfigured(), false);

    const pullRes = await pullPharmacyState('mon-officine');
    assert.equal(pullRes.ok, false);
    if (!pullRes.ok) {
      assert.equal(pullRes.mode, 'local');
    }

    const pushRes = await pushPharmacyState(cloneDefaultData(), 'mon-officine');
    assert.equal(pushRes.ok, false);
    if (!pushRes.ok) {
      assert.equal(pushRes.mode, 'local');
    }
  });

  it('normalizes shared pharmacy sync codes safely', () => {
    assert.equal(saveStoredSyncCode(' Pharmacie Atlas 01! '), 'pharmacie-atlas-01');
    assert.equal(saveStoredSyncCode('   '), 'mon-officine');
  });
});
