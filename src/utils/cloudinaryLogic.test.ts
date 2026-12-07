import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCloudinaryUploadEndpoint,
  countEmbeddedFirestoreImages,
  getCloudinaryMigrationUiState,
  isCloudinaryUrl,
  optimizeCloudinaryUrl,
} from './cloudinaryLogic';
import { DEFAULT_LANDING_CONFIG } from './landingSections';

test('optimizeCloudinaryUrl injects f_auto,q_auto,c_limit once and leaves non-Cloudinary URLs untouched', () => {
  const raw =
    'https://res.cloudinary.com/de5patwdt/image/upload/v1730000000/iit-mandi-athletics/photo.jpg';
  const optimized = optimizeCloudinaryUrl(raw, 1400);
  assert.equal(
    optimized,
    'https://res.cloudinary.com/de5patwdt/image/upload/f_auto,q_auto,c_limit,w_1400/v1730000000/iit-mandi-athletics/photo.jpg'
  );
  // Idempotent if called twice
  assert.equal(optimizeCloudinaryUrl(optimized, 1400), optimized);
  assert.equal(isCloudinaryUrl(optimized), true);

  // Non-Cloudinary URL stays untouched
  assert.equal(optimizeCloudinaryUrl('https://example.com/a.jpg'), 'https://example.com/a.jpg');
  assert.equal(isCloudinaryUrl('https://example.com/a.jpg'), false);
});

test('buildCloudinaryUploadEndpoint sanitizes cloud name cleanly', () => {
  assert.equal(
    buildCloudinaryUploadEndpoint('de5patwdt'),
    'https://api.cloudinary.com/v1_1/de5patwdt/image/upload'
  );
  assert.equal(
    buildCloudinaryUploadEndpoint('  de5patwdt  '),
    'https://api.cloudinary.com/v1_1/de5patwdt/image/upload'
  );
});

test('countEmbeddedFirestoreImages accurately counts base64 images vs hosted URLs', () => {
  const sampleBase64 = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
  const sampleHosted =
    'https://res.cloudinary.com/de5patwdt/image/upload/f_auto,q_auto,c_limit,w_1600/v1/a.jpg';

  const count = countEmbeddedFirestoreImages({
    branding: { logoUrl: sampleBase64, brandTitle: 'IIT Mandi Athletics' },
    landingConfig: {
      ...DEFAULT_LANDING_CONFIG,
      heroImage: sampleBase64,
      interIitImage: sampleHosted,
      teamBannerImage: '',
    },
    events: [
      {
        id: 'e1',
        name: 'Meet',
        type: 'inter-college',
        year: 2026,
        date: '1 Oct 2026',
        venue: 'Mandi',
        description: 'Desc',
        coverImage: sampleBase64,
        medalsGold: 1,
        medalsSilver: 0,
        medalsBronze: 0,
        participants: [],
        results: [],
        photos: [sampleBase64, sampleHosted],
        published: true,
        isPlaceholder: false,
      },
    ],
    interIitEditions: [],
    teamMembers: [
      {
        id: 'm1',
        name: 'Gourav',
        role: 'Athlete',
        eventCategory: 'Middle & Long Distance',
        primaryEvents: '5000m',
        yearOrBatch: 'B.Tech 2027',
        bio: '',
        photoUrl: sampleBase64,
        featured: true,
        sortOrder: 1,
        published: true,
        isPlaceholder: false,
      },
    ],
    galleryPhotos: [],
    customSections: [],
  });

  assert.equal(count, 5);
});

test('getCloudinaryMigrationUiState keeps Move to Cloud visible in all coordinator states', () => {
  const quotaState = getCloudinaryMigrationUiState({
    quotaExceeded: true,
    embeddedImageCount: 0,
    migrating: false,
  });
  assert.equal(quotaState.buttonLabel, 'Move to Cloud');
  assert.equal(quotaState.canTrigger, false);
  assert.equal(quotaState.bannerTone, 'quota');

  const pendingState = getCloudinaryMigrationUiState({
    quotaExceeded: false,
    embeddedImageCount: 12,
    migrating: false,
  });
  assert.equal(pendingState.buttonLabel, 'Move to Cloud (12)');
  assert.equal(pendingState.canTrigger, true);
  assert.equal(pendingState.bannerTone, 'ready');

  const activeState = getCloudinaryMigrationUiState({
    quotaExceeded: false,
    embeddedImageCount: 12,
    migrating: true,
    completed: 4,
    total: 12,
  });
  assert.equal(activeState.buttonLabel, 'Moving 4/12…');
  assert.equal(activeState.canTrigger, false);

  const syncedState = getCloudinaryMigrationUiState({
    quotaExceeded: false,
    embeddedImageCount: 0,
    migrating: false,
  });
  assert.equal(syncedState.buttonLabel, 'All on Cloud');
  assert.equal(syncedState.canTrigger, false);
  assert.equal(syncedState.bannerTone, 'synced');
});
