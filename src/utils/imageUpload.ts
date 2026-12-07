export const MAX_IMAGE_STRING_LENGTH = 220_000;
export const MAX_EVENT_GALLERY_ITEM_LENGTH = 110_000;
export const MAX_EVENT_TOTAL_IMAGE_CHARS = 780_000;

export function isDataUrlImage(value: string): boolean {
  return /^data:image\/(jpeg|jpg|png|webp|gif|avif);base64,[a-zA-Z0-9+/=\s]+$/i.test(
    value.trim()
  );
}

/**
 * Validates that an image reference is either empty (when optional), a safe http(s) URL,
 * a relative asset path starting with "/", or a base64 image data URL.
 */
export function isValidImageSource(value: string): boolean {
  const clean = value.trim();
  if (!clean) return true;
  if (clean.startsWith('/') && !clean.startsWith('//')) return true;
  if (/^https?:\/\/\S+$/i.test(clean)) return true;
  if (isDataUrlImage(clean)) return true;
  return false;
}

/**
 * Estimates decoded byte size in kilobytes for display badges.
 */
export function estimateImageCharsKb(value: string): number {
  const clean = value.trim();
  if (!clean) return 0;
  if (isDataUrlImage(clean)) {
    const commaIdx = clean.indexOf(',');
    const base64Len = commaIdx >= 0 ? clean.length - commaIdx - 1 : clean.length;
    return Math.max(1, Math.round((base64Len * 0.75) / 1024));
  }
  return Math.max(1, Math.round(clean.length / 1024));
}

export function computeEventImagePayloadChars(coverImage: string, photos: string[]): number {
  let total = coverImage.trim().length;
  for (const photo of photos) {
    total += photo.trim().length;
  }
  return total;
}

export function formatImageSourceLabel(value: string): string {
  const clean = value.trim();
  if (!clean) return 'No photo selected';
  if (isDataUrlImage(clean)) {
    return `Uploaded photo (~${estimateImageCharsKb(clean)} KB)`;
  }
  return clean;
}

export interface CompressedImageResult {
  dataUrl: string;
  approxKb: number;
  width: number;
  height: number;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read this image file. Try a JPG, PNG, or WebP photo.'));
    img.src = src;
  });
}

/**
 * Resizes and compresses a local image File into a compact JPEG data URL that
 * stays well within Firestore document size limits while remaining crisp on screen.
 */
export async function compressImageFileToDataUrl(
  file: File,
  options?: {
    maxDimension?: number;
    maxChars?: number;
  }
): Promise<CompressedImageResult> {
  const maxDimension = options?.maxDimension ?? 1080;
  const maxChars = options?.maxChars ?? 130_000;

  const isLikelyImage =
    file.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(file.name);

  if (!isLikelyImage) {
    throw new Error(`"${file.name}" is not a supported image file. Please drop a JPG, PNG, or WebP photo.`);
  }

  if (file.size > 25 * 1024 * 1024) {
    throw new Error(`"${file.name}" is over 25 MB. Please choose a smaller image file.`);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;

    if (!naturalW || !naturalH) {
      throw new Error('Image dimensions could not be determined.');
    }

    const baseScale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
    let targetW = Math.max(1, Math.round(naturalW * baseScale));
    let targetH = Math.max(1, Math.round(naturalH * baseScale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image optimization.');
    }

    const qualitySteps = [0.84, 0.74, 0.64, 0.54, 0.44];
    let bestDataUrl = '';
    let bestW = targetW;
    let bestH = targetH;

    for (let pass = 0; pass < 3; pass++) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.fillStyle = '#0A0A0B';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of qualitySteps) {
        const candidate = canvas.toDataURL('image/jpeg', quality);
        bestDataUrl = candidate;
        bestW = targetW;
        bestH = targetH;
        if (candidate.length <= maxChars) {
          return {
            dataUrl: candidate,
            approxKb: estimateImageCharsKb(candidate),
            width: targetW,
            height: targetH,
          };
        }
      }

      targetW = Math.max(320, Math.round(targetW * 0.75));
      targetH = Math.max(240, Math.round(targetH * 0.75));
    }

    if (bestDataUrl.length <= maxChars) {
      return {
        dataUrl: bestDataUrl,
        approxKb: estimateImageCharsKb(bestDataUrl),
        width: bestW,
        height: bestH,
      };
    }

    throw new Error(
      'This image is still too large after optimization. Please crop or choose a smaller photo.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Resizes a logo (PNG, SVG, WebP, JPG) onto a transparent canvas and encodes as
 * a crisp transparent PNG data URL suitable for both light and dark headers.
 */
export async function compressLogoFileToDataUrl(
  file: File,
  maxDimension = 280,
  maxChars = 180_000
): Promise<CompressedImageResult> {
  const isLikelyImage =
    file.type.startsWith('image/') ||
    /\.(png|svg|webp|jpe?g|gif|avif)$/i.test(file.name);

  if (!isLikelyImage) {
    throw new Error(`"${file.name}" is not a supported logo image. Please drop a PNG, SVG, WebP, or JPG file.`);
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error(`"${file.name}" is over 15 MB. Please choose a smaller logo file.`);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const naturalW = img.naturalWidth || img.width || 256;
    const naturalH = img.naturalHeight || img.height || 256;

    const baseScale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
    let targetW = Math.max(32, Math.round(naturalW * baseScale));
    let targetH = Math.max(32, Math.round(naturalH * baseScale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for logo optimization.');
    }

    for (let pass = 0; pass < 3; pass++) {
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const pngCandidate = canvas.toDataURL('image/png');
      if (pngCandidate.length <= maxChars) {
        return {
          dataUrl: pngCandidate,
          approxKb: estimateImageCharsKb(pngCandidate),
          width: targetW,
          height: targetH,
        };
      }

      const webpCandidate = canvas.toDataURL('image/webp', 0.88);
      if (webpCandidate.startsWith('data:image/webp') && webpCandidate.length <= maxChars) {
        return {
          dataUrl: webpCandidate,
          approxKb: estimateImageCharsKb(webpCandidate),
          width: targetW,
          height: targetH,
        };
      }

      targetW = Math.max(64, Math.round(targetW * 0.72));
      targetH = Math.max(64, Math.round(targetH * 0.72));
    }

    throw new Error('This logo file is too complex to optimize. Please use a simpler PNG or WebP logo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

