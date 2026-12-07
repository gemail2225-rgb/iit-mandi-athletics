import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SITE_CONTENT,
  isSafeSocialUrl,
  normalizeSiteContent,
  normalizeSocialUrl,
  validateSiteContentInput,
} from './siteContent';

test('normalizeSiteContent preserves intentionally removed social links and cleared copy', () => {
  const normalized = normalizeSiteContent({
    contactEmail: '',
    trainingHours: '',
    copyrightText: '© 2026 IIT Mandi Track & Field',
    socialLinks: [],
  });

  assert.equal(normalized.contactEmail, '');
  assert.equal(normalized.trainingHours, '');
  assert.equal(normalized.copyrightText, '© 2026 IIT Mandi Track & Field');
  assert.deepEqual(normalized.socialLinks, []);
  // Untouched fields keep defaults
  assert.equal(normalized.teamTitle, DEFAULT_SITE_CONTENT.teamTitle);
});

test('normalizeSocialUrl prepends https:// for bare domains and blocks unsafe protocols', () => {
  assert.equal(
    normalizeSocialUrl('instagram.com/iitmandi_athletics'),
    'https://instagram.com/iitmandi_athletics'
  );
  assert.equal(isSafeSocialUrl('https://youtube.com/@iitmandi'), true);
  assert.equal(isSafeSocialUrl('mailto:athletics@iitmandi.ac.in'), true);
  assert.equal(isSafeSocialUrl('javascript:alert(1)'), false);
});

test('validateSiteContentInput rejects unsafe social URLs and accepts valid custom content', () => {
  const bad = validateSiteContentInput({
    ...DEFAULT_SITE_CONTENT,
    socialLinks: [{ label: 'Bad', handle: '@x', url: 'javascript:alert(1)' }],
  });
  assert.equal(bad.valid, false);

  const good = validateSiteContentInput({
    ...DEFAULT_SITE_CONTENT,
    socialLinks: [
      { label: 'Instagram', handle: '@iitmandi_track', url: 'instagram.com/iitmandi_track' },
    ],
  });
  assert.equal(good.valid, true);
});
