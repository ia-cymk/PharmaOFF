import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Plus, Save, Trash2, X } from 'lucide-react';
import type { TypeMeuble, Zone } from '../data/pharmacyData';
import { ZONE_COLOR_PRESETS, slugifyId } from '../utils/pharmacyStorage';
import {
  compressImageFile,
  estimateDataUrlBytes,
  formatBytes,
} from '../utils/imageCompressor';

interface ZoneFormModalProps {
  isOpen: boolean;
  initialZone: Zone | null;
  nextOrder: number;
  existingIds: Set<string>;
  onClose: () => void;
  onSave: (zone: Zone, isEdit: boolean) => void;
}

const FURNITURE_TYPES: Array<{ value: TypeMeuble; label: string }> = [
  { value: 'Rayonnage', label: 'Rayonnage / Étagères' },
  { value: 'Tiroirs', label: 'Bloc Tiroirs' },
  { value: 'Frigo', label: 'Réfrigérateur (2–8°C)' },
  { value: 'Bacs', label: 'Bacs / Compartiments' },
];

export function ZoneFormModal({
  isOpen,
  initialZone,
  nextOrder,
  existingIds,
  onClose,
  onSave,
}: ZoneFormModalProps) {
  const isEditing = Boolean(initialZone);

  const [nom, setNom] = useState('');
  const [nomCourt, setNomCourt] = useState('');
  const [couleur, setCouleur] = useState('#047857');
  const [ordre, setOrdre] = useState(nextOrder);
  const [nombreEtageres, setNombreEtageres] = useState(4);
  const [typeMeuble, setTypeMeuble] = useState<TypeMeuble>('Rayonnage');
  const [regleClassement, setRegleClassement] = useState('');
  const [descriptionPhysique, setDescriptionPhysique] = useState('');
  const [etageresText, setEtageresText] = useState('');
  const [astuceStagiaire, setAstuceStagiaire] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoMetaText, setPhotoMetaText] = useState<string | null>(null);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (initialZone) {
      setNom(initialZone.nom);
      setNomCourt(initialZone.nomCourt);
      setCouleur(initialZone.couleur);
      setOrdre(initialZone.ordre);
      setNombreEtageres(initialZone.nombreEtageres);
      setTypeMeuble(initialZone.typeMeuble);
      setRegleClassement(initialZone.regleClassement);
      setDescriptionPhysique(initialZone.descriptionPhysique);
      setEtageresText(initialZone.etageres.join('\n'));
      setAstuceStagiaire(initialZone.astuceStagiaire);
      setPhotoDataUrl(initialZone.photoDataUrl);
      setPhotoMetaText(
        initialZone.photoDataUrl
          ? `Taille enregistrée : ${formatBytes(
              estimateDataUrlBytes(initialZone.photoDataUrl)
            )}`
          : null
      );
      setPhotoError(null);
      setIsCompressingPhoto(false);
    } else {
      setNom('');
      setNomCourt('');
      setCouleur('#0F766E');
      setOrdre(nextOrder);
      setNombreEtageres(4);
      setTypeMeuble('Rayonnage');
      setRegleClassement('Alphabétique A-Z');
      setDescriptionPhysique('');
      setEtageresText('Étagère 1 : A à G\nÉtagère 2 : H à N\nÉtagère 3 : O à Z');
      setAstuceStagiaire('');
      setPhotoDataUrl(undefined);
      setPhotoMetaText(null);
      setPhotoError(null);
      setIsCompressingPhoto(false);
    }
  }, [isOpen, initialZone, nextOrder]);

  if (!isOpen) return null;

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
    const trimmedNom = nom.trim();
    if (!trimmedNom) {
      setErrorMsg('Le nom de la zone est obligatoire.');
      return;
    }

    const baseId = initialZone?.id ?? slugifyId(trimmedNom, 'zone');
    let finalId = baseId;
    if (!isEditing && existingIds.has(finalId)) {
      let counter = 2;
      while (existingIds.has(`${baseId}-${counter}`)) {
        counter += 1;
      }
      finalId = `${baseId}-${counter}`;
    }

    const parsedLines = etageresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const safeShelfCount = Math.max(1, Math.min(12, Number(nombreEtageres) || 4));
    const finalEtageres =
      parsedLines.length > 0
        ? parsedLines
        : Array.from({ length: safeShelfCount }, (_, idx) => {
            const unit =
              typeMeuble === 'Tiroirs'
                ? 'Tiroir'
                : typeMeuble === 'Bacs'
                ? 'Bac'
                : typeMeuble === 'Frigo'
                ? 'Clayette'
                : 'Étagère';
            return `${unit} ${idx + 1}`;
          });

    const nextZone: Zone = {
      id: finalId,
      nom: trimmedNom,
      nomCourt: nomCourt.trim() || trimmedNom.slice(0, 12),
      couleur,
      couleurTexte: '#FFFFFF',
      ordre: Math.max(1, Number(ordre) || nextOrder),
      nombreEtageres: safeShelfCount,
      typeMeuble,
      regleClassement: regleClassement.trim() || 'Alphabétique A-Z',
      estAlphabetique: (regleClassement || '').toLowerCase().includes('a-z'),
      descriptionPhysique: descriptionPhysique.trim() || 'Meuble officinal',
      etageres: finalEtageres,
      exemplesFormes: initialZone?.exemplesFormes || 'Spécialités de la zone',
      astuceStagiaire:
        astuceStagiaire.trim() ||
        'Vérifiez le dosage exact et l’ordre de rangement dans ce meuble.',
      photoDataUrl,
    };

    onSave(nextZone, isEditing);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? `Modifier la zone ${initialZone?.nom}` : 'Ajouter une zone'}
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
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/90 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
              {isEditing ? 'Modifier la zone / meuble' : 'Nouvelle zone sur le plan'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Configurez la position, le nombre de niveaux et la couleur du meuble.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le formulaire zone"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-900 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-100"
            >
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="zone-nom"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Nom complet <span className="text-rose-600">*</span>
              </label>
              <input
                id="zone-nom"
                type="text"
                required
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder="Ex : Dermocosmétique, Tiroirs Comptoir..."
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="zone-nom-court"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Nom court (filtre)
              </label>
              <input
                id="zone-nom-court"
                type="text"
                value={nomCourt}
                onChange={(e) => setNomCourt(e.target.value)}
                placeholder="Ex : Dermo"
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="zone-type"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Type de meuble
              </label>
              <select
                id="zone-type"
                value={typeMeuble}
                onChange={(e) => setTypeMeuble(e.target.value as TypeMeuble)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {FURNITURE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="zone-ordre"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Position (ordre)
              </label>
              <input
                id="zone-ordre"
                type="number"
                min={1}
                max={30}
                value={ordre}
                onChange={(e) => setOrdre(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm font-bold text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="zone-nb-etageres"
                className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Nb étagères/tiroirs
              </label>
              <input
                id="zone-nb-etageres"
                type="number"
                min={1}
                max={12}
                value={nombreEtageres}
                onChange={(e) => setNombreEtageres(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 font-mono text-sm font-bold text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Color picker */}
          <div>
            <span className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Couleur sur le plan
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {ZONE_COLOR_PRESETS.map((preset) => {
                const isSelected = couleur.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    aria-label={`Couleur ${preset.label}`}
                    aria-pressed={isSelected}
                    onClick={() => setCouleur(preset.hex)}
                    className={`h-11 w-11 rounded-xl border-2 transition-transform active:scale-95 ${
                      isSelected
                        ? 'scale-105 border-slate-950 ring-2 ring-slate-950/30 dark:border-white dark:ring-white/40'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}
              <label className="ml-1 flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span>Perso :</span>
                <input
                  type="color"
                  value={couleur}
                  onChange={(e) => setCouleur(e.target.value)}
                  className="h-10 w-11 cursor-pointer rounded-lg border border-slate-300 bg-transparent p-0.5 dark:border-slate-700"
                />
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor="zone-regle"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Règle de classement
            </label>
            <input
              id="zone-regle"
              type="text"
              value={regleClassement}
              onChange={(e) => setRegleClassement(e.target.value)}
              placeholder="Ex : Alphabétique A-Z par nom commercial"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="zone-description"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Emplacement physique dans l’officine
            </label>
            <input
              id="zone-description"
              type="text"
              value={descriptionPhysique}
              onChange={(e) => setDescriptionPhysique(e.target.value)}
              placeholder="Ex : Mur droit face au comptoir 2"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="zone-etageres"
              className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Libellés des étagères / tiroirs{' '}
              <span className="font-normal text-slate-500">(1 ligne par niveau)</span>
            </label>
            <textarea
              id="zone-etageres"
              rows={4}
              value={etageresText}
              onChange={(e) => setEtageresText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-950 focus:border-[#047857] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {/* Photo du meuble / rayon (optionnelle, compressée localement) */}
          <div>
            <span className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Photo du meuble / rayon{' '}
              <span className="font-normal text-slate-500">(optionnelle)</span>
            </span>

            <input
              ref={photoInputRef}
              id="zone-photo-input"
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="sr-only"
              aria-label="Photo du meuble ou du rayon"
            />

            {photoDataUrl ? (
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                <img
                  src={photoDataUrl}
                  alt="Aperçu compressé du meuble ou du rayon"
                  className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-cover dark:border-slate-700"
                />
                <div className="min-w-0 flex-1">
                  {photoMetaText && (
                    <p
                      data-testid="zone-photo-size-info"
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
                    : 'Ajouter une photo du rayon (compressée ~40–80 Ko)'}
                </span>
              </button>
            )}

            {photoError && (
              <p role="alert" className="mt-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {photoError}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 border-t border-slate-200/90 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-[#121A26] sm:p-4">
          <button
            type="button"
            onClick={onClose}
            className="flex h-12 flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="flex h-12 flex-[1.5] items-center justify-center gap-2 rounded-xl bg-[#047857] text-sm font-bold text-white hover:bg-[#065F46] active:scale-[0.98]"
          >
            {isEditing ? (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>Enregistrer la zone</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Créer la zone</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
