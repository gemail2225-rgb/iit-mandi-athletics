import { MEDIA_ASSETS, SITE_CONFIG } from '../data/siteConfig';
import type {
  BuiltInLandingSectionId,
  CustomLandingSection,
  CustomSectionLayout,
  CustomSectionTheme,
  InterIitSectionId,
  SiteLandingConfig,
} from '../types/athletics';
import {
  computeEventImagePayloadChars,
  isValidImageSource,
  MAX_EVENT_TOTAL_IMAGE_CHARS,
  MAX_IMAGE_STRING_LENGTH,
} from './imageUpload';

export const BUILT_IN_SECTION_IDS: readonly BuiltInLandingSectionId[] = [
  'hero',
  'inter-iit',
  'achievements',
  'gallery',
] as const;

export const BUILT_IN_SECTION_LABELS: Record<BuiltInLandingSectionId, { title: string; description: string }> = {
  hero: {
    title: 'Main Hero Banner',
    description: 'Full-width opening banner with headline, buttons, and background photo.',
  },
  'inter-iit': {
    title: 'Inter IIT Sports Meet Showcase',
    description: 'Live Inter IIT medal tally paired with stadium showcase image.',
  },
  achievements: {
    title: 'Achievements & Meets Highlights',
    description: 'Latest inter-college and intra-college competitions preview.',
  },
  gallery: {
    title: 'In Motion Photo Strip',
    description: 'Homepage visual archive drawn from Gallery photos.',
  },
};

export const INTER_IIT_SECTION_IDS: readonly InterIitSectionId[] = [
  'medalWinners',
  'performances',
  'highlights',
  'photos',
] as const;

export const INTER_IIT_SECTION_LABELS: Record<
  InterIitSectionId,
  { title: string; description: string }
> = {
  medalWinners: {
    title: 'Individual Medal Winners',
    description: 'Podium cards for Gold, Silver, and Bronze winners in this edition.',
  },
  performances: {
    title: 'Event-Wise Performances',
    description: 'Complete table of events, athletes, positions, and timings/distances.',
  },
  highlights: {
    title: 'Memorable Moment & Historic Achievement',
    description: 'Two-column chronicle spotlighting key stories and institute milestones.',
  },
  photos: {
    title: 'Edition Photos Gallery',
    description: 'Scroll-animated photography grid for additional photos uploaded to the edition.',
  },
};

export function isInterIitSectionId(id: string): id is InterIitSectionId {
  return (INTER_IIT_SECTION_IDS as readonly string[]).includes(id);
}

export function normalizeInterIitSectionOrder(raw?: unknown): InterIitSectionId[] {
  const result: InterIitSectionId[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && isInterIitSectionId(item) && !result.includes(item)) {
        result.push(item);
      }
    }
  }
  for (const id of INTER_IIT_SECTION_IDS) {
    if (!result.includes(id)) result.push(id);
  }
  return result;
}

export const DEFAULT_LANDING_CONFIG: SiteLandingConfig = {
  heroImage: MEDIA_ASSETS.heroTeam,
  heroEyebrow: SITE_CONFIG.institute,
  heroHeadingLine1: 'Built for',
  heroHeadingLine2: 'Greater Heights',
  heroSubtitle: SITE_CONFIG.subtitle,
  interIitImage: MEDIA_ASSETS.interIitStadium,
  teamBannerImage: MEDIA_ASSETS.teamContingent,
  showHero: true,
  showInterIit: true,
  showAchievements: true,
  showGallery: true,
  useCustomGalleryOnly: false,
  sectionOrder: [...BUILT_IN_SECTION_IDS],
  interIitSectionOrder: [...INTER_IIT_SECTION_IDS],
};

export const CUSTOM_SECTION_LAYOUTS: { value: CustomSectionLayout; label: string; hint: string }[] = [
  {
    value: 'split-image',
    label: 'Split Text + Photo',
    hint: 'Headline & copy on the left with a featured photo on the right.',
  },
  {
    value: 'full-banner',
    label: 'Full-Width Photo Banner',
    hint: 'Dramatic wide banner with background photo and text overlay.',
  },
  {
    value: 'photo-strip',
    label: 'Photo Grid / Showcase',
    hint: 'Section heading above a multi-photo showcase grid (up to 6 images).',
  },
  {
    value: 'text-only',
    label: 'Editorial Statement (Text Only)',
    hint: 'Clean typography-first announcement or spotlight without images.',
  },
];

export const CUSTOM_SECTION_THEMES: { value: CustomSectionTheme; label: string }[] = [
  { value: 'light', label: 'Light Canvas (#F8F7F4)' },
  { value: 'dark', label: 'Dark Obsidian (#0A0A0B)' },
];

export const MAX_LANDING_COMBINED_IMAGE_CHARS = 650_000;

export function isBuiltInSectionId(id: string): id is BuiltInLandingSectionId {
  return (BUILT_IN_SECTION_IDS as readonly string[]).includes(id);
}

/**
 * Safely normalizes partial Firestore landing settings while preserving explicit
 * empty strings ("") — an empty string means the admin intentionally removed an image.
 */
export function normalizeLandingConfig(
  raw?: Partial<SiteLandingConfig> | null
): SiteLandingConfig {
  if (!raw) {
    return {
      ...DEFAULT_LANDING_CONFIG,
      sectionOrder: [...DEFAULT_LANDING_CONFIG.sectionOrder],
      interIitSectionOrder: [...DEFAULT_LANDING_CONFIG.interIitSectionOrder],
    };
  }

  const rawOrder = Array.isArray(raw.sectionOrder)
    ? raw.sectionOrder.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    : [];

  const dedupedOrder: string[] = [];
  for (const id of rawOrder) {
    if (!dedupedOrder.includes(id)) dedupedOrder.push(id);
  }
  for (const builtIn of BUILT_IN_SECTION_IDS) {
    if (!dedupedOrder.includes(builtIn)) dedupedOrder.push(builtIn);
  }

  return {
    heroImage: typeof raw.heroImage === 'string' ? raw.heroImage : DEFAULT_LANDING_CONFIG.heroImage,
    heroEyebrow:
      typeof raw.heroEyebrow === 'string' ? raw.heroEyebrow : DEFAULT_LANDING_CONFIG.heroEyebrow,
    heroHeadingLine1:
      typeof raw.heroHeadingLine1 === 'string'
        ? raw.heroHeadingLine1
        : DEFAULT_LANDING_CONFIG.heroHeadingLine1,
    heroHeadingLine2:
      typeof raw.heroHeadingLine2 === 'string'
        ? raw.heroHeadingLine2
        : DEFAULT_LANDING_CONFIG.heroHeadingLine2,
    heroSubtitle:
      typeof raw.heroSubtitle === 'string' ? raw.heroSubtitle : DEFAULT_LANDING_CONFIG.heroSubtitle,
    interIitImage:
      typeof raw.interIitImage === 'string' ? raw.interIitImage : DEFAULT_LANDING_CONFIG.interIitImage,
    teamBannerImage:
      typeof raw.teamBannerImage === 'string'
        ? raw.teamBannerImage
        : DEFAULT_LANDING_CONFIG.teamBannerImage,
    showHero: typeof raw.showHero === 'boolean' ? raw.showHero : true,
    showInterIit: typeof raw.showInterIit === 'boolean' ? raw.showInterIit : true,
    showAchievements: typeof raw.showAchievements === 'boolean' ? raw.showAchievements : true,
    showGallery: typeof raw.showGallery === 'boolean' ? raw.showGallery : true,
    useCustomGalleryOnly:
      typeof raw.useCustomGalleryOnly === 'boolean' ? raw.useCustomGalleryOnly : false,
    sectionOrder: dedupedOrder.slice(0, 40),
    interIitSectionOrder: normalizeInterIitSectionOrder(raw.interIitSectionOrder),
  };
}

export interface ResolvedLandingItem {
  id: string;
  kind: 'built-in' | 'custom';
  visible: boolean;
  customSection?: CustomLandingSection;
}

/**
 * Produces the ordered list of landing sections combining built-in blocks and custom
 * sections according to sectionOrder, appending any newly added custom sections by sortOrder.
 */
export function resolveLandingSections(
  config: SiteLandingConfig,
  customSections: CustomLandingSection[],
  includeHidden = false
): ResolvedLandingItem[] {
  const customMap = new Map<string, CustomLandingSection>();
  const sortedCustom = [...customSections].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const sec of sortedCustom) {
    customMap.set(sec.id, sec);
  }

  const isBuiltInVisible = (id: BuiltInLandingSectionId): boolean => {
    if (id === 'hero') return config.showHero;
    if (id === 'inter-iit') return config.showInterIit;
    if (id === 'achievements') return config.showAchievements;
    return config.showGallery;
  };

  const orderedIds: string[] = [];
  for (const id of config.sectionOrder) {
    if (isBuiltInSectionId(id) || customMap.has(id)) {
      if (!orderedIds.includes(id)) orderedIds.push(id);
    }
  }
  for (const builtIn of BUILT_IN_SECTION_IDS) {
    if (!orderedIds.includes(builtIn)) orderedIds.push(builtIn);
  }
  for (const sec of sortedCustom) {
    if (!orderedIds.includes(sec.id)) orderedIds.push(sec.id);
  }

  const items: ResolvedLandingItem[] = [];
  for (const id of orderedIds) {
    if (isBuiltInSectionId(id)) {
      const visible = isBuiltInVisible(id);
      if (includeHidden || visible) {
        items.push({ id, kind: 'built-in', visible });
      }
    } else {
      const custom = customMap.get(id);
      if (custom && (includeHidden || custom.published)) {
        items.push({ id, kind: 'custom', visible: custom.published, customSection: custom });
      }
    }
  }
  return items;
}

export function reorderSectionList(order: string[], id: string, direction: 'up' | 'down'): string[] {
  const idx = order.indexOf(id);
  if (idx < 0) return order;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= order.length) return order;
  const next = [...order];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

export function validateLandingConfigInput(config: SiteLandingConfig): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const imageFields: [string, string][] = [
    ['Hero background image', config.heroImage],
    ['Inter IIT showcase image', config.interIitImage],
    ['Team banner image', config.teamBannerImage],
  ];

  let combinedChars = 0;
  for (const [label, val] of imageFields) {
    const clean = val.trim();
    combinedChars += clean.length;
    if (clean.length > MAX_IMAGE_STRING_LENGTH) {
      errors.push(`${label} exceeds the maximum supported size.`);
    } else if (!isValidImageSource(clean)) {
      errors.push(`${label} must be an uploaded image, http(s) URL, or local asset path.`);
    }
  }

  if (combinedChars > MAX_LANDING_COMBINED_IMAGE_CHARS) {
    errors.push(
      'Combined uploaded landing images exceed the storage budget. Use slightly smaller images or URLs.'
    );
  }
  if (config.heroEyebrow.trim().length > 120) errors.push('Hero eyebrow must be 120 characters or fewer.');
  if (config.heroHeadingLine1.trim().length > 80 || config.heroHeadingLine2.trim().length > 80) {
    errors.push('Hero headline lines must be 80 characters or fewer.');
  }
  if (config.heroSubtitle.trim().length > 240) errors.push('Hero subtitle must be 240 characters or fewer.');
  if (config.sectionOrder.length > 40) errors.push('Section order cannot exceed 40 entries.');
  if (config.interIitSectionOrder.length > 10) {
    errors.push('Inter IIT section order cannot exceed 10 entries.');
  }

  return { valid: errors.length === 0, errors };
}

export function validateCustomLandingSectionInput(
  input: Omit<CustomLandingSection, 'id'>
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (input.title.trim().length < 2 || input.title.trim().length > 140) {
    errors.push('Section title must be between 2 and 140 characters.');
  }
  if (input.eyebrow.trim().length > 100) {
    errors.push('Eyebrow label must be 100 characters or fewer.');
  }
  if (input.body.trim().length > 3000) {
    errors.push('Section text must be 3000 characters or fewer.');
  }
  if (input.ctaLabel.trim().length > 60) {
    errors.push('Button label must be 60 characters or fewer.');
  }
  if (input.ctaTarget.trim().length > 300) {
    errors.push('Button target must be 300 characters or fewer.');
  }
  if (input.images.length > 6) {
    errors.push('A custom section can have up to 6 images.');
  }
  for (const img of input.images) {
    if (img.trim().length > MAX_IMAGE_STRING_LENGTH) {
      errors.push('One of the section images exceeds the maximum size.');
      break;
    }
    if (!isValidImageSource(img)) {
      errors.push('Section images must be uploaded files, http(s) URLs, or local asset paths.');
      break;
    }
  }
  if (computeEventImagePayloadChars('', input.images) > MAX_EVENT_TOTAL_IMAGE_CHARS) {
    errors.push('Combined images in this section exceed the document storage budget.');
  }
  return { valid: errors.length === 0, errors };
}
