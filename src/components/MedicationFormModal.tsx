import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Check, ChevronDown, ChevronUp, Plus, Save, Trash2, X } from 'lucide-react';
import type {
  Medication,
  MomentPrise,
  ShelfSection,
  StatutGrossesse,
  StatutOrdonnance,
  Zone,
} from '../data/pharmacyData';
import {
  GRID_9X4_SHELVES,
  GRID_9X4_UNIT_IDS,
  deriveColonneFromLegacy,
  formatGridCellLabel,
  formatShelfSectionLabel,
  getGridCabinetShelvesCount,
  sanitizeColonne,
} from '../data/pharmacy3dLayout';
import type { QuickMedicationInput } from '../utils/pharmacyStorage';
import type { PlaceMedication3DPrefill } from './Pharmacy3DMap';
import {
  compressImageFile,
  estimateDataUrlBytes,
  formatBytes,
} from '../utils/imageCompressor';

interface MedicationFormModalProps {
  isOpen: boolean;
  zones: Zone[];
  initialMedication: Medication | null;
  defaultZoneId?: string;
  defaultNomCommercial?: string;
  default3DPrefill?: PlaceMedication3DPrefill | null;
  onClose: () => void;
  onSave: (input: QuickMedicationInput, existingId?: string) => void;
}

export function MedicationFormModal({
  isOpen,
  zones,
  initialMedication,
  defaultZoneId,
  defaultNomCommercial,
  default3DPrefill,
  onClose,
  onSave,
}: MedicationFormModalProps) {
  const isEditing = Boolean(initialMedication);
  const sortedZones = [...zones].sort((a, b) => a.ordre - b.ordre);
  const preferredZoneId = default3DPrefill?.zoneId ?? defaultZoneId;
  const fallbackZone =
    preferredZoneId && zones.some((z) => z.id === preferredZoneId)
      ? preferredZoneId
      : sortedZones[0]?.id ?? 'general-az';

  const [nomCommercial, setNomCommercial] = useState('');
  const [dci, setDci] = useState('');
  const [zoneId, setZoneId] = useState(fallbackZone);
  const [emplacementExact, setEmplacementExact] = useState('');
  const [furniture3dId, setFurniture3dId] = useState<string | undefined>(undefined);
  const [colonne, setColonne] = useState<1 | 2 | 3 | 4>(1);
  const [compartmentIndex, setCompartmentIndex] = useState<number>(1);
  const [sectionEtagere, setSectionEtagere] = useState<ShelfSection | undefined>(undefined);
  const [noteRapide, setNoteRapide] = useState('');

  // Optional advanced counseling details
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [dosage, setDosage] = useState('');
  const [formeGalenique, setFormeGalenique] = useState('');
  const [classeTherapeutique, setClasseTherapeutique] = useState('');
  const [momentPrise, setMomentPrise] = useState<MomentPrise>('Indifférent');
  const [frigo, setFrigo] = useState(false);
  const [grossesse, setGrossesse] = useState<StatutGrossesse>('Prudence');
  const [ordonnance, setOrdonnance] = useState<StatutOrdonnance>('Conseil / Libre');
  const [posologie, setPosologie] = useState('');
  const [dureeEtRegles, setDureeEtRegles] = useState('');
  const [effetsIndesirables, setEffetsIndesirables] = useState('');
  const [phraseFr, setPhraseFr] = useState('');
  const [phraseDarija, setPhraseDarija] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoMetaText, setPhotoMetaText] = useState<string | null>(null);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const GRID_UNIT_LABELS: Record<string, string> = {
    'placard-1-gauche': 'Placard 1-Gauche',
    'placard-2-droite-face-droite': 'Placard 2-Droite (Face Droite)',
    'arriere-gauche-arriere': 'Bloc Arrière-Gauche (Face Arrière)',
  };

  const resolveDefaultUnitForZone = (targetZoneId: string, preferredUnitId?: string) => {
    if (preferredUnitId) return preferredUnitId;
    if (targetZoneId === 'atb-az') return 'placard-1-gauche';
    if (targetZoneId === 'collyres') return 'arriere-gauche-arriere';
    return undefined;
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (initialMedication) {
      setNomCommercial(initialMedication.nomCommercial);
      setDci(initialMedication.dci === 'Non précisée' ? '' : initialMedication.dci);
      setZoneId(initialMedication.zoneId);
      setEmplacementExact(initialMedication.emplacementExact);
      const initUnit = resolveDefaultUnitForZone(
        initialMedication.zoneId,
        initialMedication.furniture3dId
      );
      setFurniture3dId(initUnit);
      setColonne(
        sanitizeColonne(initialMedication.colonne) ??
          deriveColonneFromLegacy(initialMedication.sectionEtagere, 1)
      );
      setCompartmentIndex(
        Math.max(
          1,
          Math.min(
            getGridCabinetShelvesCount(initUnit),
            initialMedication.compartmentIndex ?? 1
          )
        )
      );
      setSectionEtagere(initialMedication.sectionEtagere);
      setNoteRapide(initialMedication.regleParticuliere ?? '');
      setDosage(initialMedication.dosage === 'Standard' ? '' : initialMedication.dosage);
      setFormeGalenique(
        initialMedication.formeGalenique === 'Spécialité'
          ? ''
          : initialMedication.formeGalenique
      );
      setClasseTherapeutique(
        initialMedication.classeTherapeutique === 'Officine'
          ? ''
          : initialMedication.classeTherapeutique
      );
      setMomentPrise(initialMedication.momentPrise);
      setFrigo(initialMedication.frigo);
      setGrossesse(initialMedication.grossesse);
      setOrdonnance(initialMedication.ordonnance);
      setPosologie(initialMedication.posologie);
      setDureeEtRegles(initialMedication.dureeEtRegles);
      setEffetsIndesirables(initialMedication.effetsIndesirables);
      setPhraseFr(initialMedication.phraseComptoir.fr);
      setPhraseDarija(initialMedication.phraseComptoir.darija);
      setPhotoDataUrl(initialMedication.photoDataUrl);
      setPhotoMetaText(
        initialMedication.photoDataUrl
          ? `Taille enregistrée : ${formatBytes(
              estimateDataUrlBytes(initialMedication.photoDataUrl)
            )}`
          : null
      );
      setPhotoError(null);
      setIsCompressingPhoto(false);
      setShowAdvanced(false);
    } else {
      setNomCommercial(defaultNomCommercial?.trim() ?? '');
      setDci('');
      setZoneId(fallbackZone);
      setEmplacementExact(default3DPrefill?.emplacementExact ?? '');
      const initUnit = resolveDefaultUnitForZone(fallbackZone, default3DPrefill?.furniture3dId);
      setFurniture3dId(initUnit);
      setColonne(sanitizeColonne(default3DPrefill?.colonne) ?? 1);
      setCompartmentIndex(
        Math.max(
          1,
          Math.min(
            getGridCabinetShelvesCount(initUnit),
            default3DPrefill?.compartmentIndex ?? 1
          )
        )
      );
      setSectionEtagere(default3DPrefill?.sectionEtagere);
      setNoteRapide('');
      setDosage('');
      setFormeGalenique('');
      setClasseTherapeutique('');
      setMomentPrise('Indifférent');
      setFrigo(fallbackZone === 'frigo');
      setGrossesse('Prudence');
      setOrdonnance(
        fallbackZone === 'tableaux' ? 'Ordonnance / Tableau A' : 'Conseil / Libre'
      );
      setPosologie('');
      setDureeEtRegles('');
      setEffetsIndesirables('');
      setPhraseFr('');
      setPhraseDarija('');
      setPhotoDataUrl(undefined);
      setPhotoMetaText(null);
      setPhotoError(null);
      setIsCompressingPhoto(false);
      setShowAdvanced(false);
    }
  }, [isOpen, initialMedication, fallbackZone, defaultNomCommercial, default3DPrefill]);

  if (!isOpen) return null;

  const selectedZone = sortedZones.find((z) => z.id === zoneId) ?? sortedZones[0];
  const isGridTarget = Boolean(furniture3dId && GRID_9X4_UNIT_IDS.has(furniture3dId));
  const activeGridShelvesCount = isGridTarget
    ? getGridCabinetShelvesCount(furniture3dId)
    : GRID_9X4_SHELVES;

  const syncGridEmplacement = (unitId: string, nextCol: 1 | 2 | 3 | 4, nextEt: number) => {
    const unitLabel = GRID_UNIT_LABELS[unitId] ?? 'Rayon 9×4';
    const cellLabel = formatGridCellLabel(nextCol, nextEt);
    if (unitId === 'arriere-gauche-arriere') {
      setEmplacementExact(`${unitLabel} · ${cellLabel}`);
      return;
    }
    const initialLetter = nomCommercial.trim().charAt(0).toUpperCase();
    setEmplacementExact(
      initialLetter ? `${unitLabel} · ${cellLabel} · Lettre ${initialLetter}` : `${unitLabel} · ${cellLabel}`
    );
  };

  const handleSelectZone = (nextZone: Zone) => {
    setZoneId(nextZone.id);
    if (!isEditing && nextZone.id === 'frigo') {
      setFrigo(true);
    }
    if (!isEditing && nextZone.id === 'tableaux') {
      setOrdonnance('Ordonnance / Tableau A');
    }
    if (nextZone.id === 'atb-az') {
      setFurniture3dId('placard-1-gauche');
      if (!emplacementExact.trim() || emplacementExact.includes('Col.')) {
        syncGridEmplacement('placard-1-gauche', colonne, compartmentIndex);
      }
    } else if (nextZone.id === 'collyres') {
      const clampedEt = Math.min(getGridCabinetShelvesCount('arriere-gauche-arriere'), compartmentIndex);
      setCompartmentIndex(clampedEt);
      setFurniture3dId('arriere-gauche-arriere');
      if (!emplacementExact.trim() || emplacementExact.includes('Col.')) {
        syncGridEmplacement('arriere-gauche-arriere', colonne, clampedEt);
      }
    } else if (nextZone.id === 'pommades') {
      const keepRightFace =
        furniture3dId === 'placard-2-droite-face-droite' ||
        default3DPrefill?.furniture3dId === 'placard-2-droite-face-droite';
      setFurniture3dId(keepRightFace ? 'placard-2-droite-face-droite' : 'arriere-droite');
    } else if (initialMedication && nextZone.id === initialMedication.zoneId) {
      setFurniture3dId(initialMedication.furniture3dId);
    } else if (default3DPrefill && nextZone.id === default3DPrefill.zoneId) {
      setFurniture3dId(default3DPrefill.furniture3dId);
    } else {
      setFurniture3dId(undefined);
    }
  };

  const handleApplyShelfSuggestion = (shelfLabel: string) => {
    // Extract short prefix like "Étagère 2" or "Tiroir 1" or "Bac 2" before ":"
    const shortPart = shelfLabel.split(':')[0]?.trim() || shelfLabel.trim();
    const initialLetter = nomCommercial.trim().charAt(0).toUpperCase();
    const suggestion = initialLetter ? `${shortPart} · Lettre ${initialLetter}` : shortPart;
    setEmplacementExact(suggestion);
  };

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setIsCompressingPhoto(true);
    try {
      const compressed = await compressImageFile(file);
      setPhotoDataUrl(compressed.dataUrl);
      const formatLabel = compressed.mimeType === 'image/webp' ? 'WebP' : 'JPEG';
      setPhotoMetaText(
        `Taille réduite : ${formatBytes(compressed.compressedSizeBytes)} (${formatLabel}, ${compressed.width}×${compressed.height} px · original ${formatBytes(compressed.originalSizeBytes)})`
      );
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Impossible de compresser cette photo.'
      );
    } finally {
      setIsCompressingPhoto(false);
      event.target.value = '';
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!nomCommercial.trim()) {
      setErrorMsg('Le nom commercial est obligatoire.');
      return;
    }

    const zoneChanged = Boolean(initialMedication && zoneId !== initialMedication.zoneId);
    const resolvedUnitId = isGridTarget
      ? furniture3dId
      : zoneChanged
      ? furniture3dId
      : initialMedication
      ? initialMedication.furniture3dId
      : default3DPrefill?.furniture3dId;
    const resolvedCompartmentType = isGridTarget
      ? ('shelf' as const)
      : zoneChanged
      ? undefined
      : initialMedication
      ? initialMedication.compartmentType
      : default3DPrefill?.compartmentType;
    const resolvedCompartmentIndex = isGridTarget
      ? compartmentIndex
      : zoneChanged
      ? undefined
      : initialMedication
      ? initialMedication.compartmentIndex
      : default3DPrefill?.compartmentIndex;

    onSave(
      {
        id: initialMedication?.id,
        nomCommercial: nomCommercial.trim(),
        dci: dci.trim() || undefined,
        dosage: dosage.trim() || undefined,
        formeGalenique: formeGalenique.trim() || undefined,
        classeTherapeutique: classeTherapeutique.trim() || undefined,
        zoneId,
        emplacementExact: emplacementExact.trim(),
        furniture3dId: resolvedUnitId,
        compartmentType: resolvedCompartmentType,
        compartmentIndex: resolvedCompartmentIndex,
        colonne: isGridTarget ? colonne : undefined,
        sectionEtagere: isGridTarget ? undefined : sectionEtagere,
        noteRapide: noteRapide.trim() || undefined,
        momentPrise,
        frigo,
        grossesse,
        ordonnance,
        posologie: posologie.trim() || undefined,
        dureeEtRegles: dureeEtRegles.trim() || undefined,
        effetsIndesirables: effetsIndesirables.trim() || undefined,
        phraseFr: phraseFr.trim() || undefined,
        phraseDarija: phraseDarija.trim() || undefined,
        photoDataUrl,
      },
      initialMedication?.id
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? `Modifier ${initialMedication?.nomCommercial}` : 'Ajout rapide d’un médicament'}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Fermer la fenêtre"
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-[#121A26] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/90 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
              {isEditing ? 'Modifier le médicament' : 'Ajouter un médicament'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {isEditing
                ? 'Mettez à jour l’emplacement ou les conseils au comptoir.'
                : 'Enregistré immédiatement sur cet appareil.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le formulaire"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-100"
            >
              {errorMsg}
            </div>
          )}

          {/* Nom commercial */}
          <div>
            <label
              htmlFor="med-nom-commercial"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Nom commercial <span className="text-rose-600">*</span>
            </label>
            <input
              id="med-nom-commercial"
              type="text"
              required
              autoFocus={!isEditing}
              value={nomCommercial}
              onChange={(e) => setNomCommercial(e.target.value)}
              placeholder="Ex : Doliprane 1000, Clamyde, Dexeryl..."
              className="h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-950 placeholder:font-normal placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400"
            />
          </div>

          {/* DCI (optionnelle) */}
          <div>
            <label
              htmlFor="med-dci"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              DCI / Molécule <span className="font-normal text-slate-500">(optionnelle)</span>
            </label>
            <input
              id="med-dci"
              type="text"
              value={dci}
              onChange={(e) => setDci(e.target.value)}
              placeholder="Ex : Paracétamol, Amoxicilline..."
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400"
            />
          </div>

          {/* Zone selection via colored buttons */}
          <div>
            <span className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Zone de rangement <span className="text-rose-600">*</span>
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {sortedZones.map((zone) => {
                const isSelected = zone.id === zoneId;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectZone(zone)}
                    className={`flex min-h-[46px] items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition-all active:scale-[0.98] ${
                      isSelected
                        ? 'border-slate-950 bg-slate-50 text-slate-950 shadow-xs dark:border-white dark:bg-slate-800 dark:text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: zone.couleur }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{zone.nomCourt}</span>
                    </span>
                    {isSelected && (
                      <Check
                        className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Étagère / Tiroir + clickable shelf suggestions */}
          <div>
            <label
              htmlFor="med-emplacement"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Étagère / Tiroir exact
            </label>
            <input
              id="med-emplacement"
              type="text"
              value={emplacementExact}
              onChange={(e) => setEmplacementExact(e.target.value)}
              placeholder={
                selectedZone
                  ? `Ex : ${selectedZone.etageres[0]?.split(':')[0]?.trim() || 'Étagère 1'} · Lettre ${nomCommercial.trim().charAt(0).toUpperCase() || 'A'}`
                  : 'Ex : Étagère 2 · Lettre C'
              }
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm font-semibold text-slate-950 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400"
            />
            {selectedZone && selectedZone.etageres.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selectedZone.etageres.slice(0, 7).map((shelf) => {
                  const shortLabel = shelf.split(':')[0]?.trim() || shelf;
                  return (
                    <button
                      key={shelf}
                      type="button"
                      onClick={() => handleApplyShelfSuggestion(shelf)}
                      className="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Optional cabinet face selector when Zone = Pommades (Bloc Arrière-Droite vs Placard 2-Droite Face Droite 9×4) */}
          {zoneId === 'pommades' && (
            <div>
              <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Meuble en 3D
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'arriere-droite', label: 'Bloc Arrière-Droite' },
                    {
                      id: 'placard-2-droite-face-droite',
                      label: 'Placard 2-D (Face Droite 9×4)',
                    },
                  ] as const
                ).map((opt) => {
                  const selected =
                    opt.id === 'placard-2-droite-face-droite'
                      ? furniture3dId === 'placard-2-droite-face-droite'
                      : furniture3dId !== 'placard-2-droite-face-droite';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setFurniture3dId(opt.id);
                        if (opt.id === 'placard-2-droite-face-droite') {
                          syncGridEmplacement(opt.id, colonne, compartmentIndex);
                        }
                      }}
                      className={`min-h-[42px] rounded-xl border-2 px-2.5 text-xs font-bold transition-colors ${
                        selected
                          ? 'border-[#B45309] bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950/50 dark:text-amber-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tactile 7×4 / 9×4 Grid Selector (Colonne 1..4 Left->Right & Étagère 1..7/9 Top->Bottom) or Standard Shelf Section */}
          {isGridTarget && furniture3dId ? (
            <div
              data-testid="med-form-grid-9x4-selector"
              className="space-y-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/20"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Case exacte (Grille {activeGridShelvesCount} × 4)
                </span>
                <span className="font-mono text-xs font-extrabold text-[#047857] tabular-nums dark:text-emerald-400">
                  {formatGridCellLabel(colonne, compartmentIndex)}
                </span>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  Colonne (de gauche 1 → droite 4 face au meuble)
                </span>
                <div
                  role="group"
                  aria-label="Colonne 1 à 4 de gauche à droite"
                  className="grid grid-cols-4 gap-1.5"
                >
                  {([1, 2, 3, 4] as const).map((col) => {
                    const active = colonne === col;
                    return (
                      <button
                        key={`form-col-${col}`}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setColonne(col);
                          syncGridEmplacement(furniture3dId, col, compartmentIndex);
                        }}
                        className={`min-h-[44px] rounded-xl border-2 font-mono text-xs font-extrabold tabular-nums transition-colors active:scale-[0.98] ${
                          active
                            ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {col === 1 ? 'Col. 1 (G)' : col === 4 ? 'Col. 4 (D)' : `Col. ${col}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  Étagère (de haut 1 → bas {activeGridShelvesCount})
                </span>
                <div
                  role="group"
                  aria-label={`Étagère 1 à ${activeGridShelvesCount} de haut en bas`}
                  className={
                    activeGridShelvesCount === 7
                      ? 'grid grid-cols-4 gap-1.5 sm:grid-cols-7'
                      : 'grid grid-cols-5 gap-1.5 sm:grid-cols-9'
                  }
                >
                  {Array.from({ length: activeGridShelvesCount }, (_, i) => i + 1).map((shelf) => {
                    const active = compartmentIndex === shelf;
                    return (
                      <button
                        key={`form-et-${shelf}`}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setCompartmentIndex(shelf);
                          syncGridEmplacement(furniture3dId, colonne, shelf);
                        }}
                        className={`min-h-[44px] rounded-xl border-2 font-mono text-xs font-extrabold tabular-nums transition-colors active:scale-[0.98] ${
                          active
                            ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        Ét. {shelf}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div>
              <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Position sur l’étagère en 3D{' '}
                <span className="font-normal text-slate-500">(optionnelle)</span>
              </span>
              <div
                role="group"
                aria-label="Position horizontale sur l'étagère en 3D"
                className="grid grid-cols-3 gap-2"
              >
                {(['gauche', 'milieu', 'droite'] as const).map((sec) => {
                  const isSelected = sectionEtagere === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setSectionEtagere((prev) => (prev === sec ? undefined : sec))
                      }
                      className={`min-h-[42px] rounded-xl border-2 text-xs font-extrabold transition-colors active:scale-[0.98] ${
                        isSelected
                          ? 'border-[#047857] bg-[#047857] text-white dark:border-emerald-400 dark:bg-emerald-500 dark:text-slate-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {formatShelfSectionLabel(sec)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Note rapide */}
          <div>
            <label
              htmlFor="med-note-rapide"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Note rapide au comptoir{' '}
              <span className="font-normal text-slate-500">(optionnelle)</span>
            </label>
            <input
              id="med-note-rapide"
              type="text"
              value={noteRapide}
              onChange={(e) => setNoteRapide(e.target.value)}
              placeholder="Ex : Au frigo, ordonnance obligatoire, agiter avant emploi..."
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-emerald-400"
            />
          </div>

          {/* Photo de la boîte / du rayon (optionnelle, compressée localement) */}
          <div>
            <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Photo de la boîte / du rayon{' '}
              <span className="font-normal text-slate-500">(optionnelle)</span>
            </span>

            <input
              ref={photoInputRef}
              id="med-photo-input"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="sr-only"
              aria-label="Photo de la boîte ou du rayon"
            />

            {photoDataUrl ? (
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                <img
                  src={photoDataUrl}
                  alt="Aperçu compressé de la boîte ou du rayon"
                  className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-cover dark:border-slate-700"
                />
                <div className="min-w-0 flex-1">
                  {photoMetaText && (
                    <p
                      data-testid="med-photo-size-info"
                      className="font-mono text-[11px] font-bold text-[#047857] tabular-nums dark:text-emerald-400"
                    >
                      {photoMetaText}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isCompressingPhoto}
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Changer</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoDataUrl(undefined);
                        setPhotoMetaText(null);
                        setPhotoError(null);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Retirer</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isCompressingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 text-xs font-bold text-slate-700 transition-colors hover:border-[#047857] hover:bg-emerald-50/40 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:border-emerald-400"
              >
                <Camera className="h-4 w-4 text-[#047857] dark:text-emerald-400" aria-hidden="true" />
                <span>
                  {isCompressingPhoto
                    ? 'Compression locale en cours…'
                    : 'Ajouter une photo (compressée ~40–80 Ko)'}
                </span>
              </button>
            )}

            {photoError && (
              <p role="alert" className="mt-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {photoError}
              </p>
            )}
          </div>

          {/* Expandable advanced section */}
          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <button
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-bold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Détails comptoir & posologie (optionnel)</span>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="med-dosage"
                      className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                    >
                      Dosage
                    </label>
                    <input
                      id="med-dosage"
                      type="text"
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      placeholder="Ex : 500 mg"
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="med-forme"
                      className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                    >
                      Forme galénique
                    </label>
                    <input
                      id="med-forme"
                      type="text"
                      value={formeGalenique}
                      onChange={(e) => setFormeGalenique(e.target.value)}
                      placeholder="Ex : Comprimé, Sirop..."
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="med-classe"
                    className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                  >
                    Classe thérapeutique
                  </label>
                  <input
                    id="med-classe"
                    type="text"
                    value={classeTherapeutique}
                    onChange={(e) => setClasseTherapeutique(e.target.value)}
                    placeholder="Ex : Antalgique, Antibiotique..."
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="med-moment"
                      className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                    >
                      Moment de prise
                    </label>
                    <select
                      id="med-moment"
                      value={momentPrise}
                      onChange={(e) => setMomentPrise(e.target.value as MomentPrise)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="Indifférent">Indifférent</option>
                      <option value="À jeun">À jeun</option>
                      <option value="Pendant repas">Pendant repas</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="med-grossesse"
                      className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                    >
                      Grossesse
                    </label>
                    <select
                      id="med-grossesse"
                      value={grossesse}
                      onChange={(e) => setGrossesse(e.target.value as StatutGrossesse)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="Autorisé">Autorisé</option>
                      <option value="Prudence">Prudence</option>
                      <option value="Contre-indiqué">Contre-indiqué</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="med-ordonnance"
                      className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                    >
                      Délivrance
                    </label>
                    <select
                      id="med-ordonnance"
                      value={ordonnance}
                      onChange={(e) => setOrdonnance(e.target.value as StatutOrdonnance)}
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="Conseil / Libre">Conseil / Libre</option>
                      <option value="Ordonnance obligatoire">Ordonnance obligatoire</option>
                      <option value="Ordonnance / Tableau A">Ordonnance / Tableau A</option>
                    </select>
                  </div>
                </div>

                <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={frigo}
                    onChange={(e) => setFrigo(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#047857] focus:ring-[#047857]"
                  />
                  <span>Conservation au réfrigérateur (2°C – 8°C)</span>
                </label>

                <div>
                  <label
                    htmlFor="med-posologie"
                    className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                  >
                    Posologie usuelle
                  </label>
                  <textarea
                    id="med-posologie"
                    rows={2}
                    value={posologie}
                    onChange={(e) => setPosologie(e.target.value)}
                    placeholder="Adulte / Enfant..."
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="med-duree"
                    className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                  >
                    Durée & règles de prise
                  </label>
                  <textarea
                    id="med-duree"
                    rows={2}
                    value={dureeEtRegles}
                    onChange={(e) => setDureeEtRegles(e.target.value)}
                    placeholder="Ex : Finir toute la boîte, agiter avant emploi..."
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="med-phrase-fr"
                    className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                  >
                    Phrase comptoir (FR)
                  </label>
                  <input
                    id="med-phrase-fr"
                    type="text"
                    value={phraseFr}
                    onChange={(e) => setPhraseFr(e.target.value)}
                    placeholder="Formulation prête à dire au patient..."
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="med-phrase-darija"
                    className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-400"
                  >
                    Phrase comptoir (Darija)
                  </label>
                  <input
                    id="med-phrase-darija"
                    type="text"
                    value={phraseDarija}
                    onChange={(e) => setPhraseDarija(e.target.value)}
                    placeholder="Ex : Khoud 7ebba m3a l-makla..."
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Action Footer */}
        <div className="flex items-center gap-2.5 border-t border-slate-200/90 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-[#121A26] sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="flex h-12 flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="flex h-12 flex-[1.6] items-center justify-center gap-2 rounded-xl bg-[#047857] text-sm font-bold text-white transition-transform hover:bg-[#065F46] active:scale-[0.98]"
          >
            {isEditing ? (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Mettre à jour</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Enregistrer</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
