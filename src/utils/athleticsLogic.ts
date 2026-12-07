import type {
  AthleticsEvent,
  AthleticsRecord,
  CompetitionType,
  EventDiscipline,
  GalleryCategory,
  GalleryPhoto,
  InterIitEdition,
  MedalTally,
  RecordCategory,
  RecordGender,
  RecordType,
  TeamMember,
} from '../types/athletics';
import {
  computeEventImagePayloadChars,
  isValidImageSource,
  MAX_EVENT_TOTAL_IMAGE_CHARS,
  MAX_IMAGE_STRING_LENGTH,
} from './imageUpload';

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'Training Sessions',
  'Competitions',
  'Medal Ceremonies',
  'Team Moments',
];

export const EVENT_DISCIPLINES: EventDiscipline[] = [
  'Sprints',
  'Middle & Long Distance',
  'Jumps',
  'Throws',
  'Relays & Combined',
  'Coaching Staff',
];

/**
 * Filters competitions by optional year and competition type, sorted newest year first.
 */
export function filterEvents(
  events: AthleticsEvent[],
  filters: { year: number | 'All'; type: CompetitionType | 'All' }
): AthleticsEvent[] {
  return [...events]
    .filter((event) => {
      if (filters.year !== 'All' && event.year !== filters.year) return false;
      if (filters.type !== 'All' && event.type !== filters.type) return false;
      return true;
    })
    .sort((a, b) => b.year - a.year || b.date.localeCompare(a.date));
}

export function getAvailableEventYears(events: AthleticsEvent[]): number[] {
  const years = new Set<number>();
  for (const evt of events) {
    years.add(evt.year);
  }
  return Array.from(years).sort((a, b) => b - a);
}

/**
 * Aggregates Gold, Silver, Bronze, and Total medals across a set of events/meets.
 */
export function computeEventsMedalTally(events: AthleticsEvent[]): MedalTally {
  const tally = events.reduce(
    (acc, evt) => ({
      gold: acc.gold + Math.max(0, Math.floor(evt.medalsGold || 0)),
      silver: acc.silver + Math.max(0, Math.floor(evt.medalsSilver || 0)),
      bronze: acc.bronze + Math.max(0, Math.floor(evt.medalsBronze || 0)),
    }),
    { gold: 0, silver: 0, bronze: 0 }
  );
  return {
    ...tally,
    total: tally.gold + tally.silver + tally.bronze,
  };
}

/**
 * Aggregates overall Inter IIT Gold, Silver, Bronze, and Total medals.
 */
export function computeInterIitTally(editions: InterIitEdition[]): MedalTally {
  const tally = editions.reduce(
    (acc, ed) => ({
      gold: acc.gold + Math.max(0, Math.floor(ed.gold || 0)),
      silver: acc.silver + Math.max(0, Math.floor(ed.silver || 0)),
      bronze: acc.bronze + Math.max(0, Math.floor(ed.bronze || 0)),
    }),
    { gold: 0, silver: 0, bronze: 0 }
  );
  return {
    ...tally,
    total: tally.gold + tally.silver + tally.bronze,
  };
}

export function sortInterIitEditionsDesc(editions: InterIitEdition[]): InterIitEdition[] {
  return [...editions].sort((a, b) => b.year - a.year);
}

export interface InterIitEditionVisibility {
  hasContingentPhoto: boolean;
  hasSummary: boolean;
  hasMedalWinners: boolean;
  hasPerformances: boolean;
  hasMemorableMoment: boolean;
  hasHistoricAchievement: boolean;
  hasHighlights: boolean;
  allPhotos: string[];
  galleryPhotos: string[];
  hasGalleryPhotos: boolean;
}

/**
 * Determines which media slots and sections have actual admin-entered content
 * for a given Inter IIT edition so empty/un-uploaded areas are completely hidden.
 */
export function getInterIitEditionVisibility(
  edition: InterIitEdition
): InterIitEditionVisibility {
  const cover = (edition.contingentPhoto || '').trim();
  const seen = new Set<string>();
  const allPhotos: string[] = [];
  for (const raw of [cover, ...(edition.photos ?? [])]) {
    const clean = (raw || '').trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    allPhotos.push(clean);
  }
  const galleryPhotos = cover ? allPhotos.filter((url) => url !== cover) : allPhotos;
  const hasMemorableMoment = (edition.memorableMoment || '').trim().length > 0;
  const hasHistoricAchievement = (edition.historicAchievement || '').trim().length > 0;

  return {
    hasContingentPhoto: cover.length > 0,
    hasSummary: (edition.summary || '').trim().length > 0,
    hasMedalWinners: (edition.medalWinners ?? []).length > 0,
    hasPerformances: (edition.performances ?? []).length > 0,
    hasMemorableMoment,
    hasHistoricAchievement,
    hasHighlights: hasMemorableMoment || hasHistoricAchievement,
    allPhotos,
    galleryPhotos,
    hasGalleryPhotos: galleryPhotos.length > 0,
  };
}

export interface EventVisibility {
  hasCoverImage: boolean;
  hasDescription: boolean;
  hasMedals: boolean;
  allPhotos: string[];
  hasPhotos: boolean;
  hasResults: boolean;
  hasParticipants: boolean;
}

/**
 * Determines which sections and photo slots have real content for a competition.
 */
export function getEventVisibility(event: AthleticsEvent): EventVisibility {
  const cover = (event.coverImage || '').trim();
  const seen = new Set<string>();
  const allPhotos: string[] = [];
  for (const raw of [cover, ...(event.photos ?? [])]) {
    const clean = (raw || '').trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    allPhotos.push(clean);
  }

  return {
    hasCoverImage: cover.length > 0,
    hasDescription: (event.description || '').trim().length > 0,
    hasMedals: (event.medalsGold || 0) + (event.medalsSilver || 0) + (event.medalsBronze || 0) > 0,
    allPhotos,
    hasPhotos: allPhotos.length > 0,
    hasResults: (event.results ?? []).length > 0,
    hasParticipants: (event.participants ?? []).length > 0,
  };
}

export function filterRecords(
  records: AthleticsRecord[],
  filters: {
    recordType?: RecordType | 'All';
    category?: RecordCategory | 'All';
    gender?: RecordGender | 'All';
  }
): AthleticsRecord[] {
  return [...records]
    .filter((rec) => {
      if (filters.recordType && filters.recordType !== 'All' && rec.recordType !== filters.recordType) {
        return false;
      }
      if (filters.category && filters.category !== 'All' && rec.category !== filters.category) {
        return false;
      }
      if (filters.gender && filters.gender !== 'All' && rec.gender !== filters.gender) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.year - a.year || a.eventName.localeCompare(b.eventName));
}

export function sortTeamMembers(members: TeamMember[]): TeamMember[] {
  return [...members].sort((a, b) => {
    const orderA = Number.isFinite(a.sortOrder) ? a.sortOrder : 10;
    const orderB = Number.isFinite(b.sortOrder) ? b.sortOrder : 10;
    return orderA - orderB || a.name.localeCompare(b.name);
  });
}

export function reorderTeamMembers(
  members: TeamMember[],
  fromIndex: number,
  toIndex: number
): TeamMember[] {
  if (
    members.length === 0 ||
    fromIndex < 0 ||
    fromIndex >= members.length ||
    toIndex < 0 ||
    toIndex >= members.length ||
    fromIndex === toIndex
  ) {
    return members.map((m, idx) => ({ ...m, sortOrder: Math.min(1000, idx + 1) }));
  }
  const next = [...members];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next.map((m, idx) => ({ ...m, sortOrder: Math.min(1000, idx + 1) }));
}

export function getNextTeamSortOrder(members: TeamMember[]): number {
  if (members.length === 0) return 1;
  const maxOrder = members.reduce(
    (max, m) => Math.max(max, Number.isFinite(m.sortOrder) ? Math.floor(m.sortOrder) : 0),
    0
  );
  return Math.min(1000, Math.max(1, maxOrder + 1));
}

export function getMemberEventCategories(
  member: Pick<TeamMember, 'eventCategory' | 'eventCategories'>
): EventDiscipline[] {
  const seen = new Set<EventDiscipline>();
  const result: EventDiscipline[] = [];
  if (Array.isArray(member.eventCategories)) {
    for (const raw of member.eventCategories) {
      if (EVENT_DISCIPLINES.includes(raw) && !seen.has(raw)) {
        seen.add(raw);
        result.push(raw);
      }
    }
  }
  if (result.length > 0) return result;
  if (EVENT_DISCIPLINES.includes(member.eventCategory)) {
    return [member.eventCategory];
  }
  return ['Sprints'];
}

export function memberHasEventCategory(
  member: Pick<TeamMember, 'eventCategory' | 'eventCategories'>,
  discipline: EventDiscipline
): boolean {
  return getMemberEventCategories(member).includes(discipline);
}

export function filterTeamMembersByDiscipline(
  members: TeamMember[],
  discipline: EventDiscipline | 'All'
): TeamMember[] {
  if (discipline === 'All') return members;
  return members.filter((m) => memberHasEventCategory(m, discipline));
}

export function getFeaturedTeamMembers(members: TeamMember[]): TeamMember[] {
  return sortTeamMembers(members).filter((m) => Boolean(m.featured));
}

export function groupTeamMembers(members: TeamMember[]): {
  all: TeamMember[];
  leadership: TeamMember[];
  coaches: TeamMember[];
  athletes: TeamMember[];
} {
  const sorted = sortTeamMembers(members);
  return {
    all: sorted,
    leadership: sorted.filter((m) => m.role === 'Captain' || m.role === 'Vice-Captain'),
    coaches: sorted.filter((m) => m.role === 'Coach'),
    athletes: sorted.filter((m) => m.role !== 'Coach'),
  };
}

export function filterGalleryByCategory(
  photos: GalleryPhoto[],
  category: GalleryCategory | 'All'
): GalleryPhoto[] {
  if (category === 'All') return photos;
  return photos.filter((photo) => photo.category === category);
}

export function formatReadableDate(isoDate: string): string {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(isoDate)) return isoDate;
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);
  if (monthIdx < 0 || monthIdx > 11) return isoDate;
  return `${day} ${months[monthIdx]} ${yearStr}`;
}

export function slugifyDocId(prefix: string, label: string): string {
  const clean = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  const stamp = Date.now().toString(36);
  const raw = `${prefix}-${clean || 'item'}-${stamp}`;
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

export function isValidFirestoreDocId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateEventInput(input: Omit<AthleticsEvent, 'id'>): ValidationResult {
  const errors: string[] = [];
  if (input.name.trim().length < 3 || input.name.trim().length > 160) {
    errors.push('Competition name must be between 3 and 160 characters.');
  }
  if (!Number.isInteger(input.year) || input.year < 2009 || input.year > 2100) {
    errors.push('Year must be an integer between 2009 and 2100.');
  }
  if (input.date.trim().length < 4 || input.date.trim().length > 40) {
    errors.push('Date label must be between 4 and 40 characters.');
  }
  if (input.venue.trim().length < 2 || input.venue.trim().length > 160) {
    errors.push('Venue must be between 2 and 160 characters.');
  }
  if (input.description.trim().length < 10 || input.description.trim().length > 3000) {
    errors.push('Description must be between 10 and 3,000 characters.');
  }
  const cleanCover = input.coverImage.trim();
  if (cleanCover.length > MAX_IMAGE_STRING_LENGTH) {
    errors.push('Cover image exceeds the maximum supported size. Try dropping a smaller photo.');
  } else if (!isValidImageSource(cleanCover)) {
    errors.push('Cover image must be an uploaded photo, an http(s) URL, or a local asset path.');
  }
  if (input.participants.length > 60) {
    errors.push('Participants list cannot exceed 60 entries.');
  }
  if (input.results.length > 60) {
    errors.push('Event results cannot exceed 60 rows.');
  }
  if (input.photos.length > 15) {
    errors.push('Event photos cannot exceed 15 references.');
  }
  for (const photo of input.photos) {
    const clean = photo.trim();
    if (clean.length > MAX_IMAGE_STRING_LENGTH || !isValidImageSource(clean)) {
      errors.push('One of the attached event photos is invalid or exceeds the per-photo size limit.');
      break;
    }
  }
  if (computeEventImagePayloadChars(cleanCover, input.photos) > MAX_EVENT_TOTAL_IMAGE_CHARS) {
    errors.push(
      'Combined cover and gallery photos exceed the single-event storage budget. Remove a photo or link extra photos via URL.'
    );
  }
  return { valid: errors.length === 0, errors };
}

export function validateInterIitInput(input: Omit<InterIitEdition, 'id'>): ValidationResult {
  const errors: string[] = [];
  if (input.editionNumber.trim().length < 1 || input.editionNumber.trim().length > 40) {
    errors.push('Edition label must be between 1 and 40 characters.');
  }
  if (!Number.isInteger(input.year) || input.year < 2009 || input.year > 2100) {
    errors.push('Year must be between 2009 and 2100.');
  }
  if (input.hostIit.trim().length < 2 || input.hostIit.trim().length > 120) {
    errors.push('Host IIT name must be between 2 and 120 characters.');
  }
  if (
    !Number.isInteger(input.gold) || input.gold < 0 || input.gold > 100 ||
    !Number.isInteger(input.silver) || input.silver < 0 || input.silver > 100 ||
    !Number.isInteger(input.bronze) || input.bronze < 0 || input.bronze > 100
  ) {
    errors.push('Medal counts must be integers between 0 and 100.');
  }
  if (input.summary.trim().length < 10 || input.summary.trim().length > 2000) {
    errors.push('Summary must be between 10 and 2,000 characters.');
  }
  const cleanContingentPhoto = input.contingentPhoto.trim();
  if (cleanContingentPhoto.length > MAX_IMAGE_STRING_LENGTH) {
    errors.push('Contingent photo exceeds the maximum supported size.');
  } else if (!isValidImageSource(cleanContingentPhoto)) {
    errors.push('Contingent photo must be an uploaded photo, an http(s) URL, or a local asset path.');
  }
  const extraPhotos = input.photos ?? [];
  if (extraPhotos.length > 15) {
    errors.push('Inter IIT edition gallery cannot exceed 15 photos.');
  }
  for (const photo of extraPhotos) {
    const clean = photo.trim();
    if (clean.length > MAX_IMAGE_STRING_LENGTH || !isValidImageSource(clean)) {
      errors.push('One of the attached Inter IIT photos is invalid or exceeds the per-photo size limit.');
      break;
    }
  }
  if (computeEventImagePayloadChars(cleanContingentPhoto, extraPhotos) > MAX_EVENT_TOTAL_IMAGE_CHARS) {
    errors.push(
      'Combined contingent and gallery photos exceed the single-edition storage budget. Remove a photo or link extra photos via URL.'
    );
  }
  return { valid: errors.length === 0, errors };
}

export function validateRecordInput(input: Omit<AthleticsRecord, 'id'>): ValidationResult {
  const errors: string[] = [];
  if (input.eventName.trim().length < 2 || input.eventName.trim().length > 100) {
    errors.push('Event name must be between 2 and 100 characters.');
  }
  if (input.athleteName.trim().length < 2 || input.athleteName.trim().length > 120) {
    errors.push('Athlete name must be between 2 and 120 characters.');
  }
  if (input.mark.trim().length < 1 || input.mark.trim().length > 60) {
    errors.push('Timing, distance, or mark must be between 1 and 60 characters.');
  }
  if (input.competition.trim().length < 2 || input.competition.trim().length > 160) {
    errors.push('Competition name must be between 2 and 160 characters.');
  }
  if (!Number.isInteger(input.year) || input.year < 2009 || input.year > 2100) {
    errors.push('Year must be between 2009 and 2100.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateTeamMemberInput(input: Omit<TeamMember, 'id'>): ValidationResult {
  const errors: string[] = [];
  if (input.name.trim().length < 2 || input.name.trim().length > 120) {
    errors.push('Name must be between 2 and 120 characters.');
  }
  if (!EVENT_DISCIPLINES.includes(input.eventCategory)) {
    errors.push('Please select a valid event category.');
  }
  if (input.eventCategories !== undefined) {
    if (!Array.isArray(input.eventCategories) || input.eventCategories.length < 1) {
      errors.push('Select at least one event category.');
    } else if (
      input.eventCategories.length > EVENT_DISCIPLINES.length ||
      input.eventCategories.some((cat) => !EVENT_DISCIPLINES.includes(cat))
    ) {
      errors.push('One or more selected event categories are invalid.');
    }
  }
  if (input.primaryEvents.trim().length < 2 || input.primaryEvents.trim().length > 140) {
    errors.push('Primary events must be between 2 and 140 characters.');
  }
  if (input.yearOrBatch.trim().length < 2 || input.yearOrBatch.trim().length > 60) {
    errors.push('Year or batch must be between 2 and 60 characters.');
  }
  if (input.bio.trim().length > 600) {
    errors.push('Bio cannot exceed 600 characters.');
  }
  const cleanPhotoUrl = input.photoUrl.trim();
  if (cleanPhotoUrl.length > MAX_IMAGE_STRING_LENGTH) {
    errors.push('Team member photo exceeds the maximum supported size.');
  } else if (!isValidImageSource(cleanPhotoUrl)) {
    errors.push('Team member photo must be an uploaded photo, an http(s) URL, or a local asset path.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateGalleryPhotoInput(input: Omit<GalleryPhoto, 'id'>): ValidationResult {
  const errors: string[] = [];
  if (input.title.trim().length < 2 || input.title.trim().length > 140) {
    errors.push('Photo title must be between 2 and 140 characters.');
  }
  const cleanImageUrl = input.imageUrl.trim();
  if (cleanImageUrl.length < 1) {
    errors.push('Please drop a photo or provide an image URL.');
  } else if (cleanImageUrl.length > MAX_IMAGE_STRING_LENGTH) {
    errors.push('Photo exceeds the maximum supported size. Try dropping a smaller photo.');
  } else if (!isValidImageSource(cleanImageUrl)) {
    errors.push('Photo must be an uploaded image, an http(s) URL, or a local asset path.');
  }
  if (input.date.trim().length < 4 || input.date.trim().length > 40) {
    errors.push('Date label must be between 4 and 40 characters.');
  }
  if (input.caption.trim().length > 400) {
    errors.push('Caption cannot exceed 400 characters.');
  }
  return { valid: errors.length === 0, errors };
}
