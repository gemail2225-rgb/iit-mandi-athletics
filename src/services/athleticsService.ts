import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  FirestoreQuotaError,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { isFirestoreQuotaError } from '../utils/athleticsCache';
import type {
  AdminUser,
  AthleticsEvent,
  AthleticsRecord,
  CustomLandingSection,
  GalleryPhoto,
  InterIitEdition,
  SiteBranding,
  SiteContentConfig,
  SiteLandingConfig,
  TeamMember,
} from '../types/athletics';
import { getMemberEventCategories, slugifyDocId } from '../utils/athleticsLogic';
import {
  DEFAULT_LANDING_CONFIG,
  normalizeLandingConfig,
  validateCustomLandingSectionInput,
  validateLandingConfigInput,
} from '../utils/landingSections';
import {
  DEFAULT_SITE_CONTENT,
  normalizeSiteContent,
  normalizeSocialUrl,
  validateSiteContentInput,
} from '../utils/siteContent';
import {
  computeEventImagePayloadChars,
  isValidImageSource,
  MAX_EVENT_TOTAL_IMAGE_CHARS,
  MAX_IMAGE_STRING_LENGTH,
} from '../utils/imageUpload';
import { INITIAL_EVENTS } from '../data/events';
import { INITIAL_INTER_IIT_EDITIONS } from '../data/interIit';
import { INITIAL_RECORDS } from '../data/records';
import { INITIAL_TEAM_MEMBERS } from '../data/team';
import { INITIAL_GALLERY_PHOTOS } from '../data/gallery';

const PUBLIC_QUERY_LIMIT = 50;
const ADMIN_QUERY_LIMIT = 100;

function requireSignedInUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Administrator sign-in is required to perform this action.');
  }
  return uid;
}

export async function checkIsAuthorizedAdmin(
  uid: string,
  email?: string | null,
  emailVerified?: boolean
): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function fetchCollection<T>(collectionName: string, includeUnpublished: boolean): Promise<T[]> {
  try {
    const colRef = collection(db, collectionName);
    const q = includeUnpublished
      ? query(colRef, limit(ADMIN_QUERY_LIMIT))
      : query(colRef, where('published', '==', true), limit(PUBLIC_QUERY_LIMIT));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Record<string, unknown>),
      id: d.id,
    })) as T[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export const DEFAULT_SITE_BRANDING: SiteBranding = {
  logoUrl: '',
  brandTitle: 'IIT Mandi Athletics',
};

export async function loadSiteBranding(): Promise<SiteBranding> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'branding'));
    if (!snap.exists()) return DEFAULT_SITE_BRANDING;
    const data = snap.data() as Partial<SiteBranding>;
    return {
      logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : '',
      brandTitle:
        typeof data.brandTitle === 'string' && data.brandTitle.trim().length >= 2
          ? data.brandTitle.trim()
          : DEFAULT_SITE_BRANDING.brandTitle,
    };
  } catch (error) {
    if (isFirestoreQuotaError(error)) {
      throw new FirestoreQuotaError(OperationType.GET, 'siteSettings/branding');
    }
    return DEFAULT_SITE_BRANDING;
  }
}

export async function saveSiteBranding(payload: SiteBranding): Promise<void> {
  const uid = requireSignedInUid();
  const cleanLogo = payload.logoUrl.trim();
  const cleanTitle = (payload.brandTitle.trim() || DEFAULT_SITE_BRANDING.brandTitle).slice(0, 80);

  if (cleanLogo.length > MAX_IMAGE_STRING_LENGTH) {
    throw new Error('Logo image exceeds the maximum supported size.');
  }
  if (!isValidImageSource(cleanLogo)) {
    throw new Error('Logo must be an uploaded image, an http(s) URL, or a local asset path.');
  }
  if (cleanTitle.length < 2) {
    throw new Error('Brand title must be at least 2 characters.');
  }

  const ref = doc(db, 'siteSettings', 'branding');
  const path = 'siteSettings/branding';
  const baseFields = {
    logoUrl: cleanLogo,
    brandTitle: cleanTitle,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, baseFields);
    } else {
      await setDoc(ref, {
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadSiteLandingConfig(): Promise<SiteLandingConfig> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'landing'));
    if (!snap.exists()) return normalizeLandingConfig(DEFAULT_LANDING_CONFIG);
    return normalizeLandingConfig(snap.data() as Partial<SiteLandingConfig>);
  } catch (error) {
    if (isFirestoreQuotaError(error)) {
      throw new FirestoreQuotaError(OperationType.GET, 'siteSettings/landing');
    }
    return normalizeLandingConfig(DEFAULT_LANDING_CONFIG);
  }
}

export async function saveSiteLandingConfig(payload: SiteLandingConfig): Promise<void> {
  const uid = requireSignedInUid();
  const normalized = normalizeLandingConfig(payload);
  const check = validateLandingConfigInput(normalized);
  if (!check.valid) {
    throw new Error(check.errors.join(' '));
  }

  const ref = doc(db, 'siteSettings', 'landing');
  const path = 'siteSettings/landing';
  const baseFields = {
    heroImage: normalized.heroImage.trim(),
    heroEyebrow: normalized.heroEyebrow.trim().slice(0, 120),
    heroHeadingLine1: normalized.heroHeadingLine1.trim().slice(0, 80),
    heroHeadingLine2: normalized.heroHeadingLine2.trim().slice(0, 80),
    heroSubtitle: normalized.heroSubtitle.trim().slice(0, 240),
    interIitImage: normalized.interIitImage.trim(),
    teamBannerImage: normalized.teamBannerImage.trim(),
    showHero: Boolean(normalized.showHero),
    showInterIit: Boolean(normalized.showInterIit),
    showAchievements: Boolean(normalized.showAchievements),
    showGallery: Boolean(normalized.showGallery),
    useCustomGalleryOnly: Boolean(normalized.useCustomGalleryOnly),
    sectionOrder: normalized.sectionOrder.slice(0, 40),
    interIitSectionOrder: normalized.interIitSectionOrder.slice(0, 10),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, baseFields);
    } else {
      await setDoc(ref, {
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCustomLandingSection(
  payload: Omit<CustomLandingSection, 'id'>,
  existingId?: string
): Promise<string> {
  const uid = requireSignedInUid();
  const check = validateCustomLandingSectionInput(payload);
  if (!check.valid) {
    throw new Error(check.errors.join(' '));
  }
  const docId = existingId || slugifyDocId('section', payload.title);
  const path = `landingSections/${docId}`;
  const cleanPayload = {
    eyebrow: payload.eyebrow.trim().slice(0, 100),
    title: payload.title.trim().slice(0, 140),
    body: payload.body.trim().slice(0, 3000),
    layout: payload.layout,
    theme: payload.theme,
    images: payload.images.map((img) => img.trim()).filter(Boolean).slice(0, 6),
    ctaLabel: payload.ctaLabel.trim().slice(0, 60),
    ctaTarget: payload.ctaTarget.trim().slice(0, 300),
    sortOrder: Math.min(1000, Math.max(0, Math.floor(Number(payload.sortOrder) || 10))),
    published: Boolean(payload.published),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'landingSections', docId), cleanPayload);
    } else {
      await setDoc(doc(db, 'landingSections', docId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteCustomLandingSection(id: string): Promise<void> {
  requireSignedInUid();
  const path = `landingSections/${id}`;
  try {
    await deleteDoc(doc(db, 'landingSections', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadSiteContentConfig(): Promise<SiteContentConfig> {
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'content'));
    if (!snap.exists()) return normalizeSiteContent(DEFAULT_SITE_CONTENT);
    return normalizeSiteContent(snap.data() as Partial<SiteContentConfig>);
  } catch (error) {
    if (isFirestoreQuotaError(error)) {
      throw new FirestoreQuotaError(OperationType.GET, 'siteSettings/content');
    }
    return normalizeSiteContent(DEFAULT_SITE_CONTENT);
  }
}

export async function saveSiteContentConfig(payload: SiteContentConfig): Promise<void> {
  const uid = requireSignedInUid();
  const check = validateSiteContentInput(payload);
  if (!check.valid) {
    throw new Error(check.errors.join(' '));
  }
  const normalized = normalizeSiteContent({
    ...payload,
    socialLinks: payload.socialLinks.map((s) => ({
      label: s.label.trim().slice(0, 60),
      handle: s.handle.trim().slice(0, 80),
      url: normalizeSocialUrl(s.url).slice(0, 300),
    })),
  });

  const ref = doc(db, 'siteSettings', 'content');
  const path = 'siteSettings/content';
  const baseFields = {
    footerDescription: normalized.footerDescription.trim().slice(0, 600),
    campusLocation: normalized.campusLocation.trim().slice(0, 200),
    trainingGround: normalized.trainingGround.trim().slice(0, 200),
    trainingHours: normalized.trainingHours.trim().slice(0, 160),
    contactEmail: normalized.contactEmail.trim().slice(0, 160),
    contactBlurb: normalized.contactBlurb.trim().slice(0, 400),
    copyrightText: normalized.copyrightText.trim().slice(0, 160),
    socialLinks: normalized.socialLinks.slice(0, 12),
    heroPrimaryCta: normalized.heroPrimaryCta.trim().slice(0, 60),
    heroSecondaryCta: normalized.heroSecondaryCta.trim().slice(0, 60),
    homeInterIitHeading: normalized.homeInterIitHeading.trim().slice(0, 100),
    homeAchievementsHeading: normalized.homeAchievementsHeading.trim().slice(0, 100),
    homeGalleryHeading: normalized.homeGalleryHeading.trim().slice(0, 100),
    interIitEyebrow: normalized.interIitEyebrow.trim().slice(0, 100),
    interIitTitle: normalized.interIitTitle.trim().slice(0, 100),
    interIitSubtitle: normalized.interIitSubtitle.trim().slice(0, 500),
    achievementsEyebrow: normalized.achievementsEyebrow.trim().slice(0, 100),
    achievementsTitle: normalized.achievementsTitle.trim().slice(0, 100),
    achievementsSubtitle: normalized.achievementsSubtitle.trim().slice(0, 500),
    teamEyebrow: normalized.teamEyebrow.trim().slice(0, 100),
    teamTitle: normalized.teamTitle.trim().slice(0, 100),
    teamIntro: normalized.teamIntro.trim().slice(0, 800),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, baseFields);
    } else {
      await setDoc(ref, {
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export type AthleticsDataSection =
  | 'events'
  | 'interIitEditions'
  | 'records'
  | 'teamMembers'
  | 'galleryPhotos'
  | 'branding'
  | 'landingConfig'
  | 'siteContent'
  | 'customSections';

export interface PartialAthleticsData {
  events?: AthleticsEvent[];
  interIitEditions?: InterIitEdition[];
  records?: AthleticsRecord[];
  teamMembers?: TeamMember[];
  galleryPhotos?: GalleryPhoto[];
  branding?: SiteBranding;
  landingConfig?: SiteLandingConfig;
  siteContent?: SiteContentConfig;
  customSections?: CustomLandingSection[];
}

/**
 * Fetches only the requested subset of Firestore collections/settings docs so
 * coordinator edits never trigger a full 9-collection reload.
 */
export async function loadAthleticsSections(
  sections: AthleticsDataSection[],
  includeUnpublished = false
): Promise<PartialAthleticsData> {
  const unique = Array.from(new Set(sections));
  const result: PartialAthleticsData = {};

  await Promise.all(
    unique.map(async (section) => {
      switch (section) {
        case 'events':
          result.events = await fetchCollection<AthleticsEvent>('events', includeUnpublished);
          break;
        case 'interIitEditions':
          result.interIitEditions = await fetchCollection<InterIitEdition>(
            'interIitEditions',
            includeUnpublished
          );
          break;
        case 'records':
          result.records = await fetchCollection<AthleticsRecord>('records', includeUnpublished);
          break;
        case 'teamMembers':
          result.teamMembers = await fetchCollection<TeamMember>('teamMembers', includeUnpublished);
          break;
        case 'galleryPhotos':
          result.galleryPhotos = await fetchCollection<GalleryPhoto>(
            'galleryPhotos',
            includeUnpublished
          );
          break;
        case 'branding':
          result.branding = await loadSiteBranding();
          break;
        case 'landingConfig':
          result.landingConfig = await loadSiteLandingConfig();
          break;
        case 'siteContent':
          result.siteContent = await loadSiteContentConfig();
          break;
        case 'customSections':
          result.customSections = await fetchCollection<CustomLandingSection>(
            'landingSections',
            includeUnpublished
          ).catch((error) => {
            if (isFirestoreQuotaError(error)) {
              throw error;
            }
            return [];
          });
          break;
      }
    })
  );

  return result;
}

export async function loadAllAthleticsData(includeUnpublished = false): Promise<{
  events: AthleticsEvent[];
  interIitEditions: InterIitEdition[];
  records: AthleticsRecord[];
  teamMembers: TeamMember[];
  galleryPhotos: GalleryPhoto[];
  branding: SiteBranding;
  landingConfig: SiteLandingConfig;
  siteContent: SiteContentConfig;
  customSections: CustomLandingSection[];
}> {
  const [
    events,
    interIitEditions,
    records,
    teamMembers,
    galleryPhotos,
    branding,
    landingConfig,
    siteContent,
    customSections,
  ] = await Promise.all([
    fetchCollection<AthleticsEvent>('events', includeUnpublished),
    fetchCollection<InterIitEdition>('interIitEditions', includeUnpublished),
    fetchCollection<AthleticsRecord>('records', includeUnpublished),
    fetchCollection<TeamMember>('teamMembers', includeUnpublished),
    fetchCollection<GalleryPhoto>('galleryPhotos', includeUnpublished),
    loadSiteBranding(),
    loadSiteLandingConfig(),
    loadSiteContentConfig(),
    fetchCollection<CustomLandingSection>('landingSections', includeUnpublished).catch((error) => {
      if (isFirestoreQuotaError(error)) {
        throw error;
      }
      return [];
    }),
  ]);

  return {
    events,
    interIitEditions,
    records,
    teamMembers,
    galleryPhotos,
    branding,
    landingConfig,
    siteContent,
    customSections,
  };
}

export async function saveAthleticsEvent(
  payload: Omit<AthleticsEvent, 'id'>,
  existingId?: string
): Promise<string> {
  const uid = requireSignedInUid();
  const docId = existingId || slugifyDocId('event', payload.name);
  const path = `events/${docId}`;
  const cleanCover = payload.coverImage.trim();
  const cleanPhotos = payload.photos.map((p) => p.trim()).filter(Boolean).slice(0, 15);
  if (cleanCover.length > MAX_IMAGE_STRING_LENGTH) {
    throw new Error('Cover image exceeds the maximum supported size.');
  }
  if (computeEventImagePayloadChars(cleanCover, cleanPhotos) > MAX_EVENT_TOTAL_IMAGE_CHARS) {
    throw new Error('Combined event photos exceed the maximum document storage budget.');
  }

  const cleanPayload = {
    name: payload.name.trim().slice(0, 160),
    type: payload.type,
    year: Math.min(2100, Math.max(2009, Math.floor(Number(payload.year) || 2026))),
    date: payload.date.trim().slice(0, 40),
    venue: payload.venue.trim().slice(0, 160),
    description: payload.description.trim().slice(0, 3000),
    coverImage: cleanCover,
    medalsGold: Math.min(200, Math.max(0, Math.floor(Number(payload.medalsGold) || 0))),
    medalsSilver: Math.min(200, Math.max(0, Math.floor(Number(payload.medalsSilver) || 0))),
    medalsBronze: Math.min(200, Math.max(0, Math.floor(Number(payload.medalsBronze) || 0))),
    participants: payload.participants.map((p) => p.trim()).filter(Boolean).slice(0, 60),
    results: payload.results.slice(0, 60),
    photos: cleanPhotos,
    published: Boolean(payload.published),
    isPlaceholder: Boolean(payload.isPlaceholder),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'events', docId), cleanPayload);
    } else {
      await setDoc(doc(db, 'events', docId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAthleticsEvent(id: string): Promise<void> {
  requireSignedInUid();
  const path = `events/${id}`;
  try {
    await deleteDoc(doc(db, 'events', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveInterIitEdition(
  payload: Omit<InterIitEdition, 'id'>,
  existingId?: string
): Promise<string> {
  const uid = requireSignedInUid();
  const docId = existingId || slugifyDocId('inter-iit', `${payload.year}-${payload.editionNumber}`);
  const path = `interIitEditions/${docId}`;
  const cleanContingentPhoto = payload.contingentPhoto.trim();
  const cleanPhotos = (payload.photos ?? []).map((p) => p.trim()).filter(Boolean).slice(0, 15);
  if (cleanContingentPhoto.length > MAX_IMAGE_STRING_LENGTH) {
    throw new Error('Contingent photo exceeds the maximum supported size.');
  }
  if (computeEventImagePayloadChars(cleanContingentPhoto, cleanPhotos) > MAX_EVENT_TOTAL_IMAGE_CHARS) {
    throw new Error('Combined photos exceed the single-edition storage limit. Remove a photo or link via URL.');
  }
  const cleanPayload = {
    editionNumber: payload.editionNumber.trim().slice(0, 40),
    year: Math.min(2100, Math.max(2009, Math.floor(Number(payload.year) || 2025))),
    hostIit: payload.hostIit.trim().slice(0, 120),
    gold: Math.min(100, Math.max(0, Math.floor(Number(payload.gold) || 0))),
    silver: Math.min(100, Math.max(0, Math.floor(Number(payload.silver) || 0))),
    bronze: Math.min(100, Math.max(0, Math.floor(Number(payload.bronze) || 0))),
    summary: payload.summary.trim().slice(0, 2000),
    memorableMoment: payload.memorableMoment.trim().slice(0, 1000),
    historicAchievement: payload.historicAchievement.trim().slice(0, 1000),
    contingentPhoto: cleanContingentPhoto,
    photos: cleanPhotos,
    medalWinners: payload.medalWinners.slice(0, 40),
    performances: payload.performances.slice(0, 50),
    published: Boolean(payload.published),
    isPlaceholder: Boolean(payload.isPlaceholder),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'interIitEditions', docId), cleanPayload);
    } else {
      await setDoc(doc(db, 'interIitEditions', docId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteInterIitEdition(id: string): Promise<void> {
  requireSignedInUid();
  const path = `interIitEditions/${id}`;
  try {
    await deleteDoc(doc(db, 'interIitEditions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAthleticsRecord(
  payload: Omit<AthleticsRecord, 'id'>,
  existingId?: string
): Promise<string> {
  const uid = requireSignedInUid();
  const docId = existingId || slugifyDocId('record', `${payload.eventName}-${payload.gender}`);
  const path = `records/${docId}`;
  const cleanPayload = {
    recordType: payload.recordType,
    eventName: payload.eventName.trim().slice(0, 100),
    category: payload.category,
    gender: payload.gender,
    athleteName: payload.athleteName.trim().slice(0, 120),
    mark: payload.mark.trim().slice(0, 60),
    competition: payload.competition.trim().slice(0, 160),
    year: Math.min(2100, Math.max(2009, Math.floor(Number(payload.year) || 2025))),
    notes: payload.notes.trim().slice(0, 500),
    published: Boolean(payload.published),
    isPlaceholder: Boolean(payload.isPlaceholder),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'records', docId), cleanPayload);
    } else {
      await setDoc(doc(db, 'records', docId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAthleticsRecord(id: string): Promise<void> {
  requireSignedInUid();
  const path = `records/${id}`;
  try {
    await deleteDoc(doc(db, 'records', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTeamMember(
  payload: Omit<TeamMember, 'id'>,
  existingId?: string
): Promise<string> {
  const uid = requireSignedInUid();
  const docId = existingId || slugifyDocId('member', payload.name);
  const path = `teamMembers/${docId}`;
  const cleanPhotoUrl = payload.photoUrl.trim();
  if (cleanPhotoUrl.length > MAX_IMAGE_STRING_LENGTH) {
    throw new Error('Team member photo exceeds the maximum supported size.');
  }
  const normalizedCategories = getMemberEventCategories({
    eventCategory: payload.eventCategory,
    eventCategories: payload.eventCategories,
  });
  const cleanPayload = {
    name: payload.name.trim().slice(0, 120),
    role: payload.role,
    eventCategory: normalizedCategories[0],
    eventCategories: normalizedCategories,
    primaryEvents: payload.primaryEvents.trim().slice(0, 140),
    yearOrBatch: payload.yearOrBatch.trim().slice(0, 60),
    bio: payload.bio.trim().slice(0, 600),
    photoUrl: cleanPhotoUrl,
    featured: Boolean(payload.featured),
    sortOrder: Math.min(
      1000,
      Math.max(
        0,
        Number.isFinite(Number(payload.sortOrder)) ? Math.floor(Number(payload.sortOrder)) : 10
      )
    ),
    published: Boolean(payload.published),
    isPlaceholder: Boolean(payload.isPlaceholder),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'teamMembers', docId), cleanPayload);
    } else {
      await setDoc(doc(db, 'teamMembers', docId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function reorderTeamMembersOrder(
  orderedMembers: { id: string; sortOrder: number }[]
): Promise<void> {
  const uid = requireSignedInUid();
  if (orderedMembers.length === 0) return;

  const CHUNK_SIZE = 450;
  try {
    for (let i = 0; i < orderedMembers.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      const chunk = orderedMembers.slice(i, i + CHUNK_SIZE);
      for (const item of chunk) {
        const clamped = Math.min(1000, Math.max(0, Math.floor(Number(item.sortOrder) || 0)));
        batch.update(doc(db, 'teamMembers', item.id), {
          sortOrder: clamped,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'teamMembers');
  }
}

export async function deleteTeamMember(id: string): Promise<void> {
  requireSignedInUid();
  const path = `teamMembers/${id}`;
  try {
    await deleteDoc(doc(db, 'teamMembers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveGalleryPhoto(
  payload: Omit<GalleryPhoto, 'id'>,
  existingId?: string
): Promise<string> {
  const uid = requireSignedInUid();
  const docId = existingId || slugifyDocId('photo', payload.title);
  const path = `galleryPhotos/${docId}`;
  const cleanImageUrl = payload.imageUrl.trim();
  if (cleanImageUrl.length < 1 || cleanImageUrl.length > MAX_IMAGE_STRING_LENGTH) {
    throw new Error('Gallery photo is required and must be under the maximum supported size.');
  }
  const cleanPayload = {
    title: payload.title.trim().slice(0, 140),
    caption: payload.caption.trim().slice(0, 400),
    category: payload.category,
    imageUrl: cleanImageUrl,
    date: payload.date.trim().slice(0, 40),
    photographer: payload.photographer.trim().slice(0, 100),
    featuredOnHome: Boolean(payload.featuredOnHome),
    published: Boolean(payload.published),
    isPlaceholder: Boolean(payload.isPlaceholder),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingId) {
      await updateDoc(doc(db, 'galleryPhotos', docId), cleanPayload);
    } else {
      await setDoc(doc(db, 'galleryPhotos', docId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteGalleryPhoto(id: string): Promise<void> {
  requireSignedInUid();
  const path = `galleryPhotos/${id}`;
  try {
    await deleteDoc(doc(db, 'galleryPhotos', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAuthorizedAdmins(): Promise<AdminUser[]> {
  requireSignedInUid();
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<AdminUser, 'id'>),
      id: d.id,
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addAuthorizedAdmin(input: {
  uid: string;
  email: string;
  displayName: string;
  role: 'coordinator' | 'head-coordinator';
}): Promise<void> {
  const actorUid = requireSignedInUid();
  const cleanUid = input.uid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: input.email.trim().slice(0, 200),
      displayName: input.displayName.trim().slice(0, 120),
      role: input.role,
      addedBy: actorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAuthorizedAdmin(uid: string): Promise<void> {
  requireSignedInUid();
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importStarterTemplatesToFirestore(
  target: 'events' | 'interIitEditions' | 'records' | 'teamMembers' | 'galleryPhotos'
): Promise<number> {
  const uid = requireSignedInUid();
  const batch = writeBatch(db);
  let count = 0;

  const itemsMap = {
    events: INITIAL_EVENTS,
    interIitEditions: INITIAL_INTER_IIT_EDITIONS,
    records: INITIAL_RECORDS.slice(0, 10),
    teamMembers: INITIAL_TEAM_MEMBERS,
    galleryPhotos: INITIAL_GALLERY_PHOTOS,
  };

  const rows = itemsMap[target];
  for (const item of rows) {
    const { id, ...rest } = item;
    batch.set(doc(db, target, id), {
      ...rest,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count += 1;
  }

  try {
    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, target);
  }
}
