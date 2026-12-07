import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_CACHE_TTL_MS,
  ATHLETICS_CACHE_VERSION,
  isCacheEntryFresh,
  isFirestoreQuotaError,
  parseStaticBackupSnapshot,
  PUBLIC_CACHE_TTL_MS,
  serializeBackupSnapshot,
} from './athleticsCache';
import { DEFAULT_LANDING_CONFIG } from './landingSections';
import { DEFAULT_SITE_CONTENT } from './siteContent';

test('isFirestoreQuotaError detects Firestore free-tier daily quota errors accurately', () => {
  assert.equal(
    isFirestoreQuotaError(
      new Error(
        "Quota limit exceeded. Cause - Quota exceeded for quota metric 'Free daily read units per project (free tier database)'"
      )
    ),
    true
  );
  assert.equal(isFirestoreQuotaError({ code: 'resource-exhausted' }), true);
  const customQuotaErr = new Error('Daily Firestore free-tier read quota reached.');
  customQuotaErr.name = 'FirestoreQuotaError';
  assert.equal(isFirestoreQuotaError(customQuotaErr), true);
  assert.equal(isFirestoreQuotaError(new Error('Missing or insufficient permissions')), false);
  assert.equal(isFirestoreQuotaError(new Error('Network timeout')), false);
});

test('isCacheEntryFresh respects TTL, schema version, and public vs coordinator draft scope', () => {
  const now = 1_700_000_000_000;

  assert.equal(isCacheEntryFresh(null, false, now), false);

  const publicEntry = {
    version: ATHLETICS_CACHE_VERSION,
    savedAt: now - 60_000,
    includeDrafts: false,
  };
  assert.equal(isCacheEntryFresh(publicEntry, false, now), true);
  assert.equal(isCacheEntryFresh(publicEntry, true, now), false);

  assert.equal(
    isCacheEntryFresh(
      { version: ATHLETICS_CACHE_VERSION, savedAt: now - PUBLIC_CACHE_TTL_MS - 1, includeDrafts: false },
      false,
      now
    ),
    false
  );

  const adminEntry = {
    version: ATHLETICS_CACHE_VERSION,
    savedAt: now - ADMIN_CACHE_TTL_MS + 5_000,
    includeDrafts: true,
  };
  assert.equal(isCacheEntryFresh(adminEntry, true, now), true);
  assert.equal(isCacheEntryFresh(adminEntry, false, now), true);

  assert.equal(
    isCacheEntryFresh({ version: ATHLETICS_CACHE_VERSION + 1, savedAt: now, includeDrafts: true }, false, now),
    false
  );
});

test('serializeBackupSnapshot and parseStaticBackupSnapshot round-trip real backups and reject empty placeholders', () => {
  assert.equal(
    parseStaticBackupSnapshot({ version: ATHLETICS_CACHE_VERSION, hasBackup: false, data: null }),
    null
  );

  const json = serializeBackupSnapshot({
    events: [],
    interIitEditions: [],
    records: [],
    teamMembers: [],
    galleryPhotos: [],
    branding: {
      logoUrl: 'https://res.cloudinary.com/de5patwdt/image/upload/v1/logo.png',
      brandTitle: 'IIT Mandi Athletics',
    },
    landingConfig: DEFAULT_LANDING_CONFIG,
    siteContent: DEFAULT_SITE_CONTENT,
    customSections: [],
  });

  const parsed = parseStaticBackupSnapshot(JSON.parse(json));
  assert.ok(parsed);
  assert.equal(parsed.branding.brandTitle, 'IIT Mandi Athletics');
});
