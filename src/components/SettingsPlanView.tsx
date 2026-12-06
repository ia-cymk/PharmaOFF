import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Cloud,
  Copy,
  Download,
  Edit3,
  FileJson,
  Plus,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Medication, Zone } from '../data/pharmacyData';
import type { Pharmacy3DLayoutConfig } from '../data/pharmacy3dLayout';
import type { ImportStats, PharmacyStateData } from '../utils/pharmacyStorage';
import { exportPharmacyJson } from '../utils/pharmacyStorage';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPlanViewProps {
  pharmacyName: string;
  zones: Zone[];
  medications: Medication[];
  layout3d: Pharmacy3DLayoutConfig;
  countsByZone: Record<string, number>;
  syncCode: string;
  isCloudConfigured: boolean;
  isSyncing: boolean;
  syncFeedback: string | null;
  onUpdateSyncCode: (nextCode: string) => void;
  onSyncNow: () => void;
  onUpdatePharmacyName: (name: string) => void;
  onImportJson: (
    rawJson: string,
    mode: 'merge' | 'replace'
  ) => { ok: true; stats: ImportStats } | { ok: false; error: string };
  onCreateZone: () => void;
  onEditZone: (zone: Zone) => void;
  onDeleteZone: (zoneId: string) => void;
  onResetDefaults: () => void;
  onGoToPlan: () => void;
}

export function SettingsPlanView({
  pharmacyName,
  zones,
  medications,
  layout3d,
  countsByZone,
  syncCode,
  isCloudConfigured,
  isSyncing,
  syncFeedback,
  onUpdateSyncCode,
  onSyncNow,
  onUpdatePharmacyName,
  onImportJson,
  onCreateZone,
  onEditZone,
  onDeleteZone,
  onResetDefaults,
  onGoToPlan,
}: SettingsPlanViewProps) {
  const [nameDraft, setNameDraft] = useState(pharmacyName);
  const [nameSaved, setNameSaved] = useState(false);
  const [syncCodeDraft, setSyncCodeDraft] = useState(syncCode);
  const [syncCodeSaved, setSyncCodeSaved] = useState(false);

  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [pasteJson, setPasteJson] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [importFeedback, setImportFeedback] = useState<
    | { type: 'success'; text: string }
    | { type: 'error'; text: string }
    | null
  >(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [confirmDeleteZoneId, setConfirmDeleteZoneId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sortedZones = [...zones].sort((a, b) => a.ordre - b.ordre);

  const handleSaveName = () => {
    const trimmed = nameDraft.trim() || 'Mon Officine';
    setNameDraft(trimmed);
    onUpdatePharmacyName(trimmed);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 1800);
  };

  const buildCurrentState = (): PharmacyStateData => ({
    pharmacyName,
    zones,
    medications,
    layout3d,
  });

  const handleDownloadJson = () => {
    const jsonString = exportPharmacyJson(buildCurrentState());
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateSlug = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `officinemap-plan-${dateSlug}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    try {
      const jsonString = exportPharmacyJson(buildCurrentState());
      await navigator.clipboard.writeText(jsonString);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      setImportFeedback({
        type: 'error',
        text: 'Impossible de copier automatiquement dans le presse-papiers.',
      });
    }
  };

  const processImportedText = (rawText: string) => {
    const result = onImportJson(rawText, importMode);
    if (!result.ok) {
      setImportFeedback({ type: 'error', text: result.error });
      return;
    }

    const { zonesAdded, zonesUpdated, medsAdded, medsUpdated } = result.stats;
    const modeLabel = importMode === 'replace' ? 'Base remplacée' : 'Base fusionnée';
    setImportFeedback({
      type: 'success',
      text: `${modeLabel} : ${zonesAdded} zone(s) ajoutée(s), ${zonesUpdated} mise(s) à jour · ${medsAdded} médicament(s) ajouté(s), ${medsUpdated} mis à jour.`,
    });
    setPasteJson('');
    setShowPasteBox(false);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        processImportedText(reader.result);
      }
    };
    reader.onerror = () => {
      setImportFeedback({
        type: 'error',
        text: 'Erreur lors de la lecture du fichier JSON.',
      });
    };
    reader.readAsText(file, 'utf-8');
    event.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
            Paramètres & Sauvegarde du Plan
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Sauvegarde automatique locale sur cet appareil, export/import JSON et gestion des
            meubles.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToPlan}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131C2B] dark:text-slate-100"
        >
          <span>Voir le plan interactif</span>
        </button>
      </div>

      {/* 1. Officine Identity */}
      <section
        aria-label="Nom de la pharmacie"
        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B]"
      >
        <div className="mb-3 flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
            Nom de l’officine
          </h2>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            aria-label="Nom de la pharmacie"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Ex : Pharmacie Ibn Sina"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-950 focus:border-[#047857] focus:outline-none sm:flex-1 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={handleSaveName}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-4 text-sm font-bold text-white transition-transform active:scale-[0.98] dark:bg-white dark:text-slate-950"
          >
            {nameSaved ? (
              <>
                <Check className="h-4 w-4 text-emerald-400 dark:text-emerald-700" aria-hidden="true" />
                <span>Enregistré</span>
              </>
            ) : (
              <span>Enregistrer le nom</span>
            )}
          </button>
        </div>
      </section>

      {/* 1b. PWA Install & Cloud Sync */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* PWA Installation */}
        <section
          aria-label="Installation application smartphone PWA"
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B]"
        >
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Smartphone
                className="h-4 w-4 text-[#047857] dark:text-emerald-400"
                aria-hidden="true"
              />
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                Application mobile (Hors ligne)
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Ajoutez OfficineMap sur l’écran d’accueil pour l’ouvrir en plein écran sans
              barre de navigateur et consulter vos fiches même si le Wi-Fi coupe.
            </p>
          </div>
          <div className="mt-4">
            <PWAInstallButton variant="card" />
          </div>
        </section>

        {/* Cloud Sync */}
        <section
          aria-label="Synchronisation Cloud PC et téléphone"
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B]"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud
                className="h-4 w-4 text-[#047857] dark:text-emerald-400"
                aria-hidden="true"
              />
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                Synchronisation Cloud (PC ↔ Téléphone)
              </h2>
            </div>
            <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {isCloudConfigured ? 'Supabase actif' : 'Mode local'}
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {isCloudConfigured
              ? 'Synchronisation automatique activée avec le même Code Officine sur PC et smartphone.'
              : 'Clés Supabase non configurées : sauvegarde instantanée sur localStorage active sans blocage.'}
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              aria-label="Code Officine partagé"
              value={syncCodeDraft}
              onChange={(e) => setSyncCodeDraft(e.target.value)}
              placeholder="mon-officine"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs font-semibold text-slate-950 focus:border-[#047857] focus:outline-none sm:flex-1 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                onUpdateSyncCode(syncCodeDraft);
                setSyncCodeSaved(true);
                setTimeout(() => setSyncCodeSaved(false), 1800);
              }}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {syncCodeSaved ? 'Code appliqué' : 'Appliquer le code'}
            </button>
          </div>

          {isCloudConfigured && (
            <button
              type="button"
              disabled={isSyncing}
              onClick={onSyncNow}
              className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-white dark:text-slate-950"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncing ? 'Synchronisation…' : 'Synchroniser maintenant'}</span>
            </button>
          )}

          {syncFeedback && (
            <p className="mt-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {syncFeedback}
            </p>
          )}
        </section>
      </div>

      {/* 2. Export & Import JSON */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Export */}
        <section
          aria-label="Exporter la base en JSON"
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B]"
        >
          <div>
            <div className="mb-2 flex items-center gap-2">
              <FileJson className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
              <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
                Exporter la base (.json)
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Téléchargez l’ensemble de vos{' '}
              <span className="font-mono font-bold tabular-nums">{zones.length}</span> zones,{' '}
              <span className="font-mono font-bold tabular-nums">{medications.length}</span>{' '}
              médicaments et la maquette 3D ({layout3d.units.length} meubles) en JSON.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#047857] px-4 text-sm font-bold text-white transition-transform hover:bg-[#065F46] active:scale-[0.98]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Télécharger .json</span>
            </button>

            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {copiedJson ? (
                <>
                  <Check className="h-4 w-4 text-[#047857]" aria-hidden="true" />
                  <span>Copié !</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copier</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Import */}
        <section
          aria-label="Importer un fichier JSON"
          className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B]"
        >
          <div className="mb-2 flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              Importer un plan (.json)
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Chargez la carte de votre pharmacie préparée sur PC en choisissant le mode :
          </p>

          {/* Merge vs Replace Mode */}
          <div
            role="radiogroup"
            aria-label="Mode d’importation JSON"
            className="mt-3 grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={importMode === 'merge'}
              onClick={() => setImportMode('merge')}
              className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                importMode === 'merge'
                  ? 'border-[#047857] bg-emerald-50/70 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950/40 dark:text-emerald-100'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <p className="text-xs font-extrabold">Fusionner</p>
              <p className="text-[11px] opacity-80">Ajoute & met à jour sans tout effacer</p>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={importMode === 'replace'}
              onClick={() => setImportMode('replace')}
              className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-left transition-colors ${
                importMode === 'replace'
                  ? 'border-amber-600 bg-amber-50/80 text-amber-950 dark:border-amber-400 dark:bg-amber-950/40 dark:text-amber-100'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <p className="text-xs font-extrabold">Remplacer</p>
              <p className="text-[11px] opacity-80">Remplace toute la base actuelle</p>
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Choisir un fichier JSON à importer"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-bold text-white transition-transform hover:bg-slate-800 active:scale-[0.98] dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Choisir un fichier .json</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPasteBox((prev) => !prev)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {showPasteBox ? 'Masquer collage' : 'Coller JSON'}
            </button>
          </div>

          {showPasteBox && (
            <div className="mt-3 space-y-2">
              <textarea
                rows={4}
                value={pasteJson}
                onChange={(e) => setPasteJson(e.target.value)}
                placeholder='{"pharmacyName": "Ma Pharmacie", "zones": [...], "medications": [...]}'
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                disabled={!pasteJson.trim()}
                onClick={() => processImportedText(pasteJson)}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#047857] text-xs font-bold text-white disabled:opacity-40"
              >
                Importer le texte collé ({importMode === 'replace' ? 'Remplacer' : 'Fusionner'})
              </button>
            </div>
          )}

          {importFeedback && (
            <div
              role={importFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold leading-snug ${
                importFeedback.type === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-100'
              }`}
            >
              {importFeedback.text}
            </div>
          )}
        </section>
      </div>

      {/* 3. Zone & Furniture Management */}
      <section
        aria-label="Gestion des zones et meubles"
        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B]"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-950 dark:text-white">
              Zones & Meubles de l’officine ({sortedZones.length})
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Modifiez l’ordre, les couleurs, les étagères ou ajoutez une nouvelle zone.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateZone}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-white hover:bg-[#065F46] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nouvelle zone</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {sortedZones.map((zone) => {
            const medCount = countsByZone[zone.id] ?? 0;
            const isConfirming = confirmDeleteZoneId === zone.id;

            return (
              <div
                key={zone.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold text-white tabular-nums"
                    style={{ backgroundColor: zone.couleur }}
                  >
                    {zone.ordre}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-slate-950 dark:text-white">
                      {zone.nom}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {zone.typeMeuble} ·{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {zone.nombreEtageres}
                      </span>{' '}
                      niveaux ·{' '}
                      <span className="font-mono font-semibold tabular-nums">
                        {medCount}
                      </span>{' '}
                      méd.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onEditZone(zone)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Modifier</span>
                  </button>

                  {sortedZones.length > 1 &&
                    (isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteZone(zone.id);
                            setConfirmDeleteZoneId(null);
                          }}
                          className="inline-flex min-h-[40px] items-center rounded-xl bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-700"
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteZoneId(null)}
                          className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          Annuler
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Supprimer la zone ${zone.nom}`}
                        onClick={() => setConfirmDeleteZoneId(zone.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Reset to demo defaults */}
      <section
        aria-label="Réinitialisation des données"
        className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131C2B]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-950 dark:text-white">
              Réinitialiser aux données d’exemple
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Restaure les 6 zones et 24 médicaments Maroc d’origine dans le stockage local.
            </p>
          </div>

          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                Tout écraser ?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  setConfirmReset(false);
                  setImportFeedback({
                    type: 'success',
                    text: 'Données d’exemple restaurées avec succès.',
                  });
                }}
                className="inline-flex min-h-[42px] items-center rounded-xl bg-rose-600 px-3.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                Confirmer la réinitialisation
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Annuler
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-bold text-rose-800 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Réinitialiser la base</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
