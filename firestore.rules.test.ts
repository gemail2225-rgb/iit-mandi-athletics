import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve('firestore.rules');
const blueprintPath = path.resolve('firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules declares rules_version 2 and default-deny catch-all', () => {
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('every collection in firebase-blueprint.json has a matching rule block', () => {
  const collectionNames = Object.keys(blueprint.firestore).map((p) => p.split('/')[1]);
  for (const name of collectionNames) {
    assert.match(
      rulesText,
      new RegExp(`match \\/${name}\\/\\{`),
      `Missing rule match block for collection /${name}`
    );
  }
});

test('Dirty Dozen #2 & #3: email verification is enforced before email comparison', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /function isBootstrappedAdmin\(\)\s*\{\s*return isVerified\(\)/);
});

test('Dirty Dozen #4 & #12: /admins collection isolates PII and blocks non-admin writes', () => {
  const adminsBlock = rulesText.slice(rulesText.indexOf('match /admins/{adminUid}'));
  assert.match(adminsBlock, /allow get: if isValidId\(adminUid\) && \(isOwner\(adminUid\) \|\| isAdmin\(\)\);/);
  assert.match(adminsBlock, /allow list: if isAdmin\(\);/);
  assert.match(adminsBlock, /allow create: if isVerified\(\)[\s\S]*?isAdmin\(\);/);
});

test('Dirty Dozen #1, #5, #6, #7, #8, #9, #10, #11: public collections enforce published gate, strict keys, bounds, timestamps, and ID validation', () => {
  const publicCollections = ['news', 'events', 'interIitEditions', 'records', 'teamMembers', 'galleryPhotos'];
  for (const col of publicCollections) {
    const startIdx = rulesText.indexOf(`match /${col}/{`);
    assert.ok(startIdx >= 0, `Match block missing for ${col}`);
    const snippet = rulesText.slice(startIdx, startIdx + 1200);
    assert.match(snippet, /existing\(\)\.published == true \|\| isAdmin\(\)/, `${col} get must check published`);
    assert.match(snippet, /resource\.data\.published == true \|\| isAdmin\(\)/, `${col} list must check published`);
    assert.match(snippet, /incoming\(\)\.createdAt == request\.time/, `${col} create must enforce request.time`);
    assert.match(snippet, /incoming\(\)\.createdAt == existing\(\)\.createdAt/, `${col} update must preserve createdAt`);
    assert.match(snippet, /affectedKeys\(\)\.hasOnly\(/, `${col} update must enforce affectedKeys().hasOnly`);
  }
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /data\.participants\.size\(\) <= 60/);
  assert.match(rulesText, /'contingentPhoto',\s*'photos',\s*'medalWinners'/);
  assert.match(rulesText, /data\.updatedBy == request\.auth\.uid/);
});

test('siteSettings/branding, landing, and content allow public get while restricting writes to verified admins', () => {
  const settingsBlock = rulesText.slice(rulesText.indexOf('match /siteSettings/{settingId}'));
  assert.match(settingsBlock, /allow get: if isValidId\(settingId\) && \(settingId in \['branding', 'landing', 'content'\] \|\| isAdmin\(\)\);/);
  assert.match(settingsBlock, /allow list: if isAdmin\(\);/);
  assert.match(settingsBlock, /isValidSiteSettingDoc\(settingId, incoming\(\)\)/);
  assert.match(settingsBlock, /'logoUrl', 'brandTitle', 'updatedBy', 'updatedAt'/);
  assert.match(settingsBlock, /'heroImage', 'heroEyebrow', 'heroHeadingLine1'/);
  assert.match(rulesText, /'sectionOrder', 'interIitSectionOrder'/);
  assert.match(settingsBlock, /'footerDescription', 'campusLocation', 'trainingGround'/);
});

test('landingSections enforces published gate, bounded images, strict keys, and verified admin writes', () => {
  const landingBlock = rulesText.slice(rulesText.indexOf('match /landingSections/{sectionId}'));
  assert.match(landingBlock, /existing\(\)\.published == true \|\| isAdmin\(\)/);
  assert.match(landingBlock, /resource\.data\.published == true \|\| isAdmin\(\)/);
  assert.match(landingBlock, /isValidLandingSection\(incoming\(\)\)/);
  assert.match(rulesText, /data\.images\.size\(\) <= 6/);
});


