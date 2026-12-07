import type {
  AthleticsEvent,
  CustomLandingSection,
  GalleryPhoto,
  InterIitEdition,
  SiteBranding,
  SiteLandingConfig,
  TeamMember,
} from '../types/athletics';
import { isDataUrlImage } from './imageUpload';

export const DEFAULT_CLOUDINARY_CLOUD_NAME = 'de5patwdt';
export const DEFAULT_CLOUDINARY_UPLOAD_PRESET = 'iit_mandi_upload';

export function isCloudinaryUrl(value: string): boolean {
  return /^https:\/\/res\.cloudinary\.com\/[^/\s]+\/image\/upload\//i.test(value.trim());
}

/**
 * Injects automatic format/quality delivery transformations (f_auto,q_auto,c_limit)
 * into a Cloudinary secure_url so images load fast as WebP/AVIF and save CDN bandwidth.
 */
export function optimizeCloudinaryUrl(secureUrl: string, maxWidth = 1600): string {
  const clean = secureUrl.trim();
  const marker = '/image/upload/';
  const idx = clean.indexOf(marker);
  if (idx === -1 || !clean.startsWith('https://res.cloudinary.com/')) {
    return clean;
  }

  const afterMarker = clean.slice(idx + marker.length);
  if (afterMarker.startsWith('f_auto,')) {
    return clean;
  }

  const clampedWidth = Math.min(2400, Math.max(200, Math.round(maxWidth)));
  const transform = `f_auto,q_auto,c_limit,w_${clampedWidth}`;
  return `${clean.slice(0, idx + marker.length)}${transform}/${afterMarker}`;
}

export function buildCloudinaryUploadEndpoint(cloudName: string): string {
  const clean = cloudName.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return `https://api.cloudinary.com/v1_1/${clean || DEFAULT_CLOUDINARY_CLOUD_NAME}/image/upload`;
}

/**
 * Counts how many base64 data-URL images are still stored directly inside Firestore documents.
 */
export function countEmbeddedFirestoreImages(dataset: {
  branding: SiteBranding;
  landingConfig: SiteLandingConfig;
  events: AthleticsEvent[];
  interIitEditions: InterIitEdition[];
  teamMembers: TeamMember[];
  galleryPhotos: GalleryPhoto[];
  customSections: CustomLandingSection[];
}): number {
  let count = 0;
  if (isDataUrlImage(dataset.branding.logoUrl)) count += 1;
  if (isDataUrlImage(dataset.landingConfig.heroImage)) count += 1;
  if (isDataUrlImage(dataset.landingConfig.interIitImage)) count += 1;
  if (isDataUrlImage(dataset.landingConfig.teamBannerImage)) count += 1;

  for (const ev of dataset.events) {
    if (isDataUrlImage(ev.coverImage)) count += 1;
    for (const p of ev.photos || []) {
      if (isDataUrlImage(p)) count += 1;
    }
  }
  for (const ed of dataset.interIitEditions) {
    if (isDataUrlImage(ed.contingentPhoto)) count += 1;
    for (const p of ed.photos || []) {
      if (isDataUrlImage(p)) count += 1;
    }
  }
  for (const member of dataset.teamMembers) {
    if (isDataUrlImage(member.photoUrl)) count += 1;
  }
  for (const photo of dataset.galleryPhotos) {
    if (isDataUrlImage(photo.imageUrl)) count += 1;
  }
  for (const sec of dataset.customSections) {
    for (const img of sec.images || []) {
      if (isDataUrlImage(img)) count += 1;
    }
  }
  return count;
}

export interface CloudinaryMigrationUiState {
  buttonLabel: string;
  canTrigger: boolean;
  tooltip: string;
  bannerTone: 'ready' | 'quota' | 'synced';
  bannerMessage: string;
}

/**
 * Computes the Coordinator UI state for the always-visible "Move to Cloud"
 * Cloudinary migration controls across quota-exceeded, migrating, pending, and synced states.
 */
export function getCloudinaryMigrationUiState(params: {
  quotaExceeded: boolean;
  embeddedImageCount: number;
  migrating: boolean;
  completed?: number;
  total?: number;
  migrationMsg?: string | null;
}): CloudinaryMigrationUiState {
  const { quotaExceeded, embeddedImageCount, migrating, completed = 0, total, migrationMsg } = params;

  if (migrating) {
    const target = total ?? embeddedImageCount;
    return {
      buttonLabel: `Moving ${completed}/${target}…`,
      canTrigger: false,
      tooltip: 'Uploading existing Firestore photos to Cloudinary CDN…',
      bannerTone: 'ready',
      bannerMessage: `Uploading ${completed} of ${target} embedded photos to Cloudinary CDN…`,
    };
  }

  if (quotaExceeded) {
    return {
      buttonLabel: 'Move to Cloud',
      canTrigger: false,
      tooltip:
        'Cloudinary CDN is connected. One-click migration unlocks automatically once Firestore daily quota resets (midnight Pacific / 1:30 PM IST).',
      bannerTone: 'quota',
      bannerMessage:
        'Cloudinary CDN is connected for new uploads. One-click "Move to Cloud" for existing Firestore photos will unlock automatically once Firestore daily quota resets.',
    };
  }

  if (embeddedImageCount > 0) {
    return {
      buttonLabel: `Move to Cloud (${embeddedImageCount})`,
      canTrigger: true,
      tooltip: `Move ${embeddedImageCount} embedded Firestore photo${embeddedImageCount === 1 ? '' : 's'} to Cloudinary CDN in one click`,
      bannerTone: 'ready',
      bannerMessage: `${embeddedImageCount} existing photo${embeddedImageCount === 1 ? ' is' : 's are'} still stored inside Firestore documents. Move them to Cloudinary CDN in one click to cut database reads by ~95%.`,
    };
  }

  return {
    buttonLabel: 'All on Cloud',
    canTrigger: false,
    tooltip: 'All loaded site photos are already served from Cloudinary or external URLs.',
    bannerTone: 'synced',
    bannerMessage:
      migrationMsg ||
      'All loaded photos are already served outside Firestore. New uploads go directly to Cloudinary CDN.',
  };
}

