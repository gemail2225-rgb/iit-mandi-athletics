import {
  buildCloudinaryUploadEndpoint,
  DEFAULT_CLOUDINARY_CLOUD_NAME,
  DEFAULT_CLOUDINARY_UPLOAD_PRESET,
  optimizeCloudinaryUrl,
} from '../utils/cloudinaryLogic';
import { isDataUrlImage } from '../utils/imageUpload';
import type {
  AthleticsEvent,
  CustomLandingSection,
  GalleryPhoto,
  InterIitEdition,
  SiteBranding,
  SiteLandingConfig,
  TeamMember,
} from '../types/athletics';
import {
  saveAthleticsEvent,
  saveCustomLandingSection,
  saveGalleryPhoto,
  saveInterIitEdition,
  saveSiteBranding,
  saveSiteLandingConfig,
  saveTeamMember,
} from './athleticsService';

export function getCloudinaryConfig(): { cloudName: string; uploadPreset: string } {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const cloudName = env?.VITE_CLOUDINARY_CLOUD_NAME?.trim() || DEFAULT_CLOUDINARY_CLOUD_NAME;
  const uploadPreset =
    env?.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() || DEFAULT_CLOUDINARY_UPLOAD_PRESET;
  return { cloudName, uploadPreset };
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  width?: number;
  height?: number;
  bytes?: number;
  error?: { message?: string };
}

export interface UploadedCloudinaryImage {
  url: string;
  width: number;
  height: number;
  approxKb: number;
}

async function postToCloudinary(
  fileOrDataUrl: File | string,
  options?: { maxWidth?: number; isLogo?: boolean }
): Promise<UploadedCloudinaryImage> {
  const { cloudName, uploadPreset } = getCloudinaryConfig();
  const endpoint = buildCloudinaryUploadEndpoint(cloudName);

  const formData = new FormData();
  formData.append('file', fileOrDataUrl);
  formData.append('upload_preset', uploadPreset);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new Error(
      'Unable to reach Cloudinary. Check your internet connection and try uploading again.'
    );
  }

  let payload: CloudinaryUploadResponse = {};
  try {
    payload = (await response.json()) as CloudinaryUploadResponse;
  } catch {
    // Fallback below
  }

  if (!response.ok || !payload.secure_url) {
    const detail = payload.error?.message || `HTTP ${response.status}`;
    throw new Error(
      `Cloudinary upload failed (${detail}). Make sure preset "${uploadPreset}" is set to Unsigned in Cloudinary.`
    );
  }

  if (!payload.secure_url.startsWith('https://res.cloudinary.com/')) {
    throw new Error('Unexpected upload URL returned by Cloudinary.');
  }

  const maxWidth = options?.isLogo ? 512 : options?.maxWidth ?? 1600;
  return {
    url: optimizeCloudinaryUrl(payload.secure_url, maxWidth),
    width: Number(payload.width) || 0,
    height: Number(payload.height) || 0,
    approxKb: Math.max(1, Math.round((Number(payload.bytes) || 0) / 1024)),
  };
}

/**
 * Uploads an image File directly to Cloudinary using the configured unsigned preset
 * and returns a fast CDN URL (only ~90 chars stored in Firestore instead of ~150 KB).
 */
export async function uploadFileToCloudinary(
  file: File,
  options?: { maxWidth?: number; isLogo?: boolean }
): Promise<UploadedCloudinaryImage> {
  const isLikelyImage =
    file.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|gif|avif|svg|bmp)$/i.test(file.name);

  if (!isLikelyImage) {
    throw new Error(
      `"${file.name}" is not a supported image file. Please select a JPG, PNG, WebP, or SVG image.`
    );
  }

  if (file.size > 10 * 1024 * 1024) {
    throw new Error(
      `"${file.name}" exceeds Cloudinary's 10 MB single-image limit. Please use a slightly smaller image.`
    );
  }

  return postToCloudinary(file, options);
}

/**
 * Uploads an existing base64 data URL from Firestore directly to Cloudinary CDN.
 */
export async function uploadDataUrlToCloudinary(
  dataUrl: string,
  options?: { maxWidth?: number; isLogo?: boolean }
): Promise<UploadedCloudinaryImage> {
  if (!isDataUrlImage(dataUrl)) {
    throw new Error('Only embedded base64 images can be migrated.');
  }
  return postToCloudinary(dataUrl, options);
}

export interface MigrationProgress {
  completed: number;
  total: number;
  currentLabel: string;
}

/**
 * Migrates all existing embedded base64 photos across Firestore collections and settings
 * to Cloudinary CDN URLs so Firestore read units drop by ~95%.
 */
export async function migrateAllEmbeddedImagesToCloudinary(
  dataset: {
    branding: SiteBranding;
    landingConfig: SiteLandingConfig;
    events: AthleticsEvent[];
    interIitEditions: InterIitEdition[];
    teamMembers: TeamMember[];
    galleryPhotos: GalleryPhoto[];
    customSections: CustomLandingSection[];
  },
  totalImages: number,
  onProgress?: (progress: MigrationProgress) => void
): Promise<{ migratedImages: number; updatedDocs: number }> {
  let completed = 0;
  let updatedDocs = 0;

  const uploadOne = async (
    dataUrl: string,
    label: string,
    options?: { maxWidth?: number; isLogo?: boolean }
  ): Promise<string> => {
    onProgress?.({ completed, total: totalImages, currentLabel: label });
    const uploaded = await uploadDataUrlToCloudinary(dataUrl, options);
    completed += 1;
    onProgress?.({ completed, total: totalImages, currentLabel: label });
    return uploaded.url;
  };

  // 1. Site Branding Logo
  if (isDataUrlImage(dataset.branding.logoUrl)) {
    const nextLogo = await uploadOne(dataset.branding.logoUrl, 'Team Logo', { isLogo: true });
    await saveSiteBranding({ ...dataset.branding, logoUrl: nextLogo });
    updatedDocs += 1;
  }

  // 2. Landing Config Banners
  let landingChanged = false;
  const nextLanding = { ...dataset.landingConfig };
  if (isDataUrlImage(nextLanding.heroImage)) {
    nextLanding.heroImage = await uploadOne(nextLanding.heroImage, 'Hero Banner', {
      maxWidth: 1800,
    });
    landingChanged = true;
  }
  if (isDataUrlImage(nextLanding.interIitImage)) {
    nextLanding.interIitImage = await uploadOne(nextLanding.interIitImage, 'Inter IIT Banner', {
      maxWidth: 1600,
    });
    landingChanged = true;
  }
  if (isDataUrlImage(nextLanding.teamBannerImage)) {
    nextLanding.teamBannerImage = await uploadOne(nextLanding.teamBannerImage, 'Team Banner', {
      maxWidth: 1600,
    });
    landingChanged = true;
  }
  if (landingChanged) {
    await saveSiteLandingConfig(nextLanding);
    updatedDocs += 1;
  }

  // 3. Team Members
  for (const member of dataset.teamMembers) {
    if (!isDataUrlImage(member.photoUrl)) continue;
    const nextPhoto = await uploadOne(member.photoUrl, `Athlete: ${member.name}`, {
      maxWidth: 1200,
    });
    const { id, ...rest } = member;
    await saveTeamMember({ ...rest, photoUrl: nextPhoto }, id);
    updatedDocs += 1;
  }

  // 4. Events
  for (const ev of dataset.events) {
    const hasEmbeddedCover = isDataUrlImage(ev.coverImage);
    const hasEmbeddedGallery = (ev.photos || []).some((p) => isDataUrlImage(p));
    if (!hasEmbeddedCover && !hasEmbeddedGallery) continue;

    const nextCover = hasEmbeddedCover
      ? await uploadOne(ev.coverImage, `Event cover: ${ev.name}`, { maxWidth: 1400 })
      : ev.coverImage;
    const nextPhotos: string[] = [];
    for (let i = 0; i < (ev.photos || []).length; i += 1) {
      const p = ev.photos[i];
      nextPhotos.push(
        isDataUrlImage(p)
          ? await uploadOne(p, `Event photo ${i + 1}: ${ev.name}`, { maxWidth: 1400 })
          : p
      );
    }
    const { id, ...rest } = ev;
    await saveAthleticsEvent({ ...rest, coverImage: nextCover, photos: nextPhotos }, id);
    updatedDocs += 1;
  }

  // 5. Inter IIT Editions
  for (const ed of dataset.interIitEditions) {
    const hasEmbeddedContingent = isDataUrlImage(ed.contingentPhoto);
    const hasEmbeddedPhotos = (ed.photos || []).some((p) => isDataUrlImage(p));
    if (!hasEmbeddedContingent && !hasEmbeddedPhotos) continue;

    const nextContingent = hasEmbeddedContingent
      ? await uploadOne(ed.contingentPhoto, `Inter IIT ${ed.year} Contingent`, { maxWidth: 1600 })
      : ed.contingentPhoto;
    const nextPhotos: string[] = [];
    for (let i = 0; i < (ed.photos || []).length; i += 1) {
      const p = (ed.photos || [])[i];
      nextPhotos.push(
        isDataUrlImage(p)
          ? await uploadOne(p, `Inter IIT ${ed.year} Photo ${i + 1}`, { maxWidth: 1400 })
          : p
      );
    }
    const { id, ...rest } = ed;
    await saveInterIitEdition(
      { ...rest, contingentPhoto: nextContingent, photos: nextPhotos },
      id
    );
    updatedDocs += 1;
  }

  // 6. Gallery Photos
  for (const photo of dataset.galleryPhotos) {
    if (!isDataUrlImage(photo.imageUrl)) continue;
    const nextUrl = await uploadOne(photo.imageUrl, `Gallery: ${photo.title}`, { maxWidth: 1400 });
    const { id, ...rest } = photo;
    await saveGalleryPhoto({ ...rest, imageUrl: nextUrl }, id);
    updatedDocs += 1;
  }

  // 7. Custom Landing Sections
  for (const sec of dataset.customSections) {
    if (!(sec.images || []).some((img) => isDataUrlImage(img))) continue;
    const nextImages: string[] = [];
    for (let i = 0; i < (sec.images || []).length; i += 1) {
      const img = sec.images[i];
      nextImages.push(
        isDataUrlImage(img)
          ? await uploadOne(img, `Section "${sec.title}" Photo ${i + 1}`, { maxWidth: 1400 })
          : img
      );
    }
    const { id, ...rest } = sec;
    await saveCustomLandingSection({ ...rest, images: nextImages }, id);
    updatedDocs += 1;
  }

  return { migratedImages: completed, updatedDocs };
}
