export interface ImageCompressionOptions {
  maxWidth?: number;
  quality?: number;
}

export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  originalSizeBytes: number;
  compressedSizeBytes: number;
}

export const DEFAULT_IMAGE_MAX_WIDTH = 800;
export const DEFAULT_IMAGE_QUALITY = 0.72;

export function computeResizedDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidth: number = DEFAULT_IMAGE_MAX_WIDTH
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(originalWidth));
  const safeH = Math.max(1, Math.round(originalHeight));
  const limitW = Math.max(1, Math.round(maxWidth));

  if (safeW <= limitW) {
    return { width: safeW, height: safeH };
  }

  const ratio = limitW / safeW;
  return {
    width: limitW,
    height: Math.max(1, Math.round(safeH * ratio)),
  };
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64 = dataUrl.slice(commaIdx + 1).trim();
  if (!base64) return 0;

  let padding = 0;
  if (base64.endsWith('==')) {
    padding = 2;
  } else if (base64.endsWith('=')) {
    padding = 1;
  }

  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 o';
  if (bytes < 1024) return `${Math.round(bytes)} o`;
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb < 10 ? kb.toFixed(1).replace('.', ',') : Math.round(kb)} Ko`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(2).replace('.', ',')} Mo`;
}

export function isValidPhotoDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  return /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/.test(
    value.trim()
  );
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Impossible de lire ce fichier image.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Lecture du fichier image impossible.'));
      }
    };
    reader.onerror = () =>
      reject(new Error('Erreur lors de la lecture du fichier image.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresse localement une image via HTML5 Canvas (100 % hors-ligne).
 * - Largeur maximale : 800 px (sans agrandissement)
 * - Format cible : image/webp qualité 0.72, repli automatique sur image/jpeg
 */
export async function compressImageFile(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|bmp|heic|avif)$/i.test(file.name)) {
    throw new Error('Veuillez sélectionner un fichier image valide (JPG, PNG, WebP…).');
  }

  const maxWidth = options.maxWidth ?? DEFAULT_IMAGE_MAX_WIDTH;
  const quality = options.quality ?? DEFAULT_IMAGE_QUALITY;

  let objectUrl: string | null = null;
  let img: HTMLImageElement;

  try {
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      objectUrl = URL.createObjectURL(file);
      img = await loadImageElement(objectUrl);
    } else {
      const rawDataUrl = await readFileAsDataUrl(file);
      img = await loadImageElement(rawDataUrl);
    }
  } catch {
    // Fallback to FileReader if ObjectURL failed
    const rawDataUrl = await readFileAsDataUrl(file);
    img = await loadImageElement(rawDataUrl);
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;
  if (!origW || !origH) {
    throw new Error('Dimensions de l’image invalides.');
  }

  const { width, height } = computeResizedDimensions(origW, origH, maxWidth);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexte Canvas 2D indisponible sur cet appareil.');
  }

  // White background prevents transparent PNGs from turning black in JPEG fallback
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  let dataUrl = canvas.toDataURL('image/webp', quality);
  let mimeType: 'image/webp' | 'image/jpeg' = 'image/webp';

  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    mimeType = 'image/jpeg';
  }

  const compressedSizeBytes = estimateDataUrlBytes(dataUrl);

  return {
    dataUrl,
    mimeType,
    width,
    height,
    originalSizeBytes: file.size || compressedSizeBytes,
    compressedSizeBytes,
  };
}
