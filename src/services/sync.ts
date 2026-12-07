import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  parseAndValidatePharmacyImport,
  resolveInitialFavoriteIds,
  type PharmacyStateData,
} from '../utils/pharmacyStorage';
import { sanitizePharmacy3DLayout } from '../data/pharmacy3dLayout';

const SYNC_CODE_STORAGE_KEY = 'officinemap-sync-code';
const DEFAULT_SYNC_CODE = 'mon-officine';
const SYNC_TABLE = 'officine_databases';

export type SyncStatusMode = 'local' | 'cloud';

export type SyncResult =
  | {
      ok: true;
      mode: 'cloud';
      action: 'pulled' | 'pushed' | 'unchanged';
      data?: PharmacyStateData;
      updatedAt?: string;
    }
  | {
      ok: false;
      mode: SyncStatusMode;
      error: string;
    };

interface EnvConfig {
  url: string;
  anonKey: string;
  defaultPharmacyId: string;
}

function getEnvConfig(): EnvConfig {
  const metaEnv =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, string | undefined>)
      : {};

  return {
    url: (metaEnv.VITE_SUPABASE_URL ?? '').trim(),
    anonKey: (metaEnv.VITE_SUPABASE_ANON_KEY ?? '').trim(),
    defaultPharmacyId: (metaEnv.VITE_SYNC_PHARMACY_ID ?? DEFAULT_SYNC_CODE).trim(),
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedClientSignature = '';

export function isCloudSyncConfigured(): boolean {
  const { url, anonKey } = getEnvConfig();
  return (
    url.startsWith('https://') &&
    anonKey.length > 20 &&
    !url.includes('YOUR_') &&
    !anonKey.includes('YOUR_')
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isCloudSyncConfigured()) return null;
  const { url, anonKey } = getEnvConfig();
  const signature = `${url}|${anonKey}`;

  if (!cachedClient || cachedClientSignature !== signature) {
    cachedClient = createClient(url, anonKey, {
      auth: { persistSession: false },
    });
    cachedClientSignature = signature;
  }

  return cachedClient;
}

export function getStoredSyncCode(): string {
  const fallback = getEnvConfig().defaultPharmacyId || DEFAULT_SYNC_CODE;
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(SYNC_CODE_STORAGE_KEY)?.trim();
    return saved || fallback;
  } catch {
    return fallback;
  }
}

export function saveStoredSyncCode(code: string): string {
  const normalized =
    code
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || DEFAULT_SYNC_CODE;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SYNC_CODE_STORAGE_KEY, normalized);
    } catch {
      // Ignore storage quota errors
    }
  }
  return normalized;
}

export async function pullPharmacyState(syncCode?: string): Promise<SyncResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      mode: 'local',
      error: 'Synchronisation cloud non configurée (fallback localStorage actif).',
    };
  }

  const code = syncCode?.trim() || getStoredSyncCode();

  try {
    const { data, error } = await client
      .from(SYNC_TABLE)
      .select('payload, updated_at')
      .eq('id', code)
      .maybeSingle();

    if (error) {
      return { ok: false, mode: 'cloud', error: error.message };
    }

    if (!data || !data.payload) {
      return { ok: true, mode: 'cloud', action: 'unchanged' };
    }

    const rawJson =
      typeof data.payload === 'string' ? data.payload : JSON.stringify(data.payload);
    const parsed = parseAndValidatePharmacyImport(rawJson);

    if (!parsed.ok) {
      return { ok: false, mode: 'cloud', error: parsed.error };
    }

    const validMedIds = new Set(parsed.data.medications.map((m) => m.id));

    return {
      ok: true,
      mode: 'cloud',
      action: 'pulled',
      updatedAt: typeof data.updated_at === 'string' ? data.updated_at : undefined,
      data: {
        pharmacyName: parsed.data.pharmacyName || 'Mon Officine',
        zones: parsed.data.zones,
        medications: parsed.data.medications,
        layout3d: sanitizePharmacy3DLayout(
          parsed.data.layout3d,
          new Set(parsed.data.zones.map((z) => z.id))
        ),
        favoriteIds: resolveInitialFavoriteIds(parsed.data.favoriteIds, validMedIds),
      },
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'cloud',
      error: err instanceof Error ? err.message : 'Erreur réseau Supabase.',
    };
  }
}

export async function pushPharmacyState(
  state: PharmacyStateData,
  syncCode?: string
): Promise<SyncResult> {
  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      mode: 'local',
      error: 'Synchronisation cloud non configurée (fallback localStorage actif).',
    };
  }

  const code = syncCode?.trim() || getStoredSyncCode();
  const updatedAt = new Date().toISOString();

  try {
    const { error } = await client.from(SYNC_TABLE).upsert(
      {
        id: code,
        payload: {
          version: 1,
          pharmacyName: state.pharmacyName,
          zones: state.zones,
          medications: state.medications,
          layout3d: state.layout3d,
          favoriteIds: state.favoriteIds,
        },
        updated_at: updatedAt,
      },
      { onConflict: 'id' }
    );

    if (error) {
      return { ok: false, mode: 'cloud', error: error.message };
    }

    return {
      ok: true,
      mode: 'cloud',
      action: 'pushed',
      updatedAt,
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'cloud',
      error: err instanceof Error ? err.message : 'Erreur réseau Supabase.',
    };
  }
}

export function subscribeToPharmacySync(
  syncCode: string,
  onRemoteUpdate: (data: PharmacyStateData, updatedAt?: string) => void
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const channel = client
    .channel(`officine-sync-${syncCode}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: SYNC_TABLE,
        filter: `id=eq.${syncCode}`,
      },
      (payload) => {
        const record = payload.new as { payload?: unknown; updated_at?: string } | null;
        if (!record?.payload) return;
        const rawJson =
          typeof record.payload === 'string'
            ? record.payload
            : JSON.stringify(record.payload);
        const parsed = parseAndValidatePharmacyImport(rawJson);
        if (parsed.ok && parsed.data.zones.length > 0) {
          const validMedIds = new Set(parsed.data.medications.map((m) => m.id));
          onRemoteUpdate(
            {
              pharmacyName: parsed.data.pharmacyName || 'Mon Officine',
              zones: parsed.data.zones,
              medications: parsed.data.medications,
              layout3d: sanitizePharmacy3DLayout(
                parsed.data.layout3d,
                new Set(parsed.data.zones.map((z) => z.id))
              ),
              favoriteIds: resolveInitialFavoriteIds(parsed.data.favoriteIds, validMedIds),
            },
            record.updated_at
          );
        }
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
