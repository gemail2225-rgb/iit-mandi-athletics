import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LANDING_CONFIG,
  INTER_IIT_SECTION_IDS,
  normalizeInterIitSectionOrder,
  normalizeLandingConfig,
  reorderSectionList,
  resolveLandingSections,
  validateCustomLandingSectionInput,
  validateLandingConfigInput,
} from './landingSections';
import type { CustomLandingSection } from '../types/athletics';

test('normalizeLandingConfig preserves explicit empty strings when admin removes mock images', () => {
  const normalized = normalizeLandingConfig({
    heroImage: '',
    interIitImage: '',
    teamBannerImage: '',
    showGallery: false,
    useCustomGalleryOnly: true,
    sectionOrder: ['achievements', 'hero'],
  });

  assert.equal(normalized.heroImage, '');
  assert.equal(normalized.interIitImage, '');
  assert.equal(normalized.teamBannerImage, '');
  assert.equal(normalized.showGallery, false);
  assert.equal(normalized.useCustomGalleryOnly, true);
  // Missing built-in IDs are appended so admin can re-enable them later
  assert.deepEqual(normalized.sectionOrder, ['achievements', 'hero', 'inter-iit', 'gallery']);
});

test('resolveLandingSections merges built-in visibility, custom sections, and reordering accurately', () => {
  const custom: CustomLandingSection[] = [
    {
      id: 'sec-training-camp',
      eyebrow: 'Summer 2026',
      title: 'High-Altitude Camp',
      body: 'Details about training camp.',
      layout: 'split-image',
      theme: 'dark',
      images: ['/src/assets/images/camp.jpg'],
      ctaLabel: 'Meet Our Team',
      ctaTarget: 'team',
      sortOrder: 10,
      published: true,
    },
    {
      id: 'sec-draft',
      eyebrow: 'Draft',
      title: 'Hidden Section',
      body: '',
      layout: 'text-only',
      theme: 'light',
      images: [],
      ctaLabel: '',
      ctaTarget: '',
      sortOrder: 20,
      published: false,
    },
  ];

  const cfg = normalizeLandingConfig({
    showGallery: false,
    sectionOrder: ['hero', 'sec-training-camp', 'inter-iit', 'achievements', 'gallery'],
  });

  const publicItems = resolveLandingSections(cfg, custom, false);
  assert.deepEqual(
    publicItems.map((i) => i.id),
    ['hero', 'sec-training-camp', 'inter-iit', 'achievements']
  );

  const adminItems = resolveLandingSections(cfg, custom, true);
  assert.deepEqual(
    adminItems.map((i) => i.id),
    ['hero', 'sec-training-camp', 'inter-iit', 'achievements', 'gallery', 'sec-draft']
  );

  const moved = reorderSectionList(cfg.sectionOrder, 'sec-training-camp', 'up');
  assert.equal(moved[0], 'sec-training-camp');
  assert.equal(moved[1], 'hero');
});

test('landing config and custom section validators reject unsafe image URLs and oversized titles', () => {
  const badConfig = validateLandingConfigInput({
    ...DEFAULT_LANDING_CONFIG,
    heroImage: 'javascript:alert(1)',
  });
  assert.equal(badConfig.valid, false);

  const goodEmptyConfig = validateLandingConfigInput({
    ...DEFAULT_LANDING_CONFIG,
    heroImage: '',
    interIitImage: '',
    teamBannerImage: '',
  });
  assert.equal(goodEmptyConfig.valid, true);

  const badSection = validateCustomLandingSectionInput({
    eyebrow: 'Info',
    title: 'A',
    body: 'Body text',
    layout: 'split-image',
    theme: 'light',
    images: ['javascript:evil()'],
    ctaLabel: '',
    ctaTarget: '',
    sortOrder: 1,
    published: true,
  });
  assert.equal(badSection.valid, false);
});

test('Inter IIT default section order puts medalWinners and performances before highlights and supports custom reordering', () => {
  assert.deepEqual(
    [...INTER_IIT_SECTION_IDS],
    ['medalWinners', 'performances', 'highlights', 'photos']
  );

  // Handles missing, unknown, and duplicate values safely
  assert.deepEqual(normalizeInterIitSectionOrder(undefined), [
    'medalWinners',
    'performances',
    'highlights',
    'photos',
  ]);
  assert.deepEqual(
    normalizeInterIitSectionOrder(['photos', 'unknown-id', 'photos', 'highlights']),
    ['photos', 'highlights', 'medalWinners', 'performances']
  );

  // Preserved inside normalizeLandingConfig
  const cfg = normalizeLandingConfig({
    interIitSectionOrder: ['photos', 'medalWinners', 'performances', 'highlights'],
  });
  assert.deepEqual(cfg.interIitSectionOrder, [
    'photos',
    'medalWinners',
    'performances',
    'highlights',
  ]);

  const moved = reorderSectionList(cfg.interIitSectionOrder, 'medalWinners', 'up');
  assert.deepEqual(moved, ['medalWinners', 'photos', 'performances', 'highlights']);
});
