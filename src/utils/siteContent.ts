import type { SiteContentConfig, SocialLinkItem } from '../types/athletics';

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  footerDescription:
    'The home of track and field at IIT Mandi. Representing Indian Institute of Technology Mandi across inter-college meets, intra-college championships, and the Inter IIT Sports Meet.',
  campusLocation: 'Kamand Valley, Mandi, Himachal Pradesh 175075',
  trainingGround: 'IIT Mandi Athletics Track, North Campus (Kamand)',
  trainingHours: 'Morning 06:00–08:00 · Evening 17:00–19:00',
  contactEmail: 'athletics@iitmandi.ac.in',
  contactBlurb:
    'For inter-college invitations, media inquiries, or trial announcements, reach the IIT Mandi Athletics Coordinator Desk.',
  copyrightText: `© ${new Date().getFullYear()} IIT Mandi Athletics Team.`,
  socialLinks: [
    {
      label: 'Instagram',
      handle: '@iitmandi_athletics',
      url: 'https://instagram.com',
    },
    {
      label: 'YouTube',
      handle: 'IIT Mandi Sports',
      url: 'https://youtube.com',
    },
    {
      label: 'IIT Mandi Sports Council',
      handle: 'Official Institute Portal',
      url: 'https://www.iitmandi.ac.in',
    },
  ],
  heroPrimaryCta: 'Inter IIT Legacy',
  heroSecondaryCta: 'Meet Our Team',
  homeInterIitHeading: 'Inter IIT Sports Meet',
  homeAchievementsHeading: 'Achievements & Meets',
  homeGalleryHeading: 'In Motion',
  interIitEyebrow: 'Flagship Legacy Archive · Since 2009',
  interIitTitle: 'Inter IIT Sports Meet',
  interIitSubtitle:
    'The pinnacle of collegiate track and field across the Indian Institutes of Technology. Preserving IIT Mandi Athletics’ year-by-year history, contingent records, and defining performances.',
  achievementsEyebrow: 'Sports Fests & Championships',
  achievementsTitle: 'Achievements',
  achievementsSubtitle:
    'Every inter-college sports fest and intra-college athletics meet where IIT Mandi Athletics competed — complete with medals won, event-wise results, and competition photographs.',
  teamEyebrow: 'Contingent & Identity',
  teamTitle: 'Our Team',
  teamIntro:
    'IIT Mandi Athletics brings together sprinters, middle and long-distance runners, jumpers, throwers, and relay squads training year-round at 1,044 metres in the Kamand Valley. Built on consistency, discipline, and shared standards, the team represents the institute across intra-college meets, inter-college championships, and the Inter IIT Sports Meet.',
};

export const SOCIAL_PLATFORM_PRESETS: { label: string; handlePlaceholder: string; baseUrl: string }[] = [
  { label: 'Instagram', handlePlaceholder: '@iitmandi_athletics', baseUrl: 'https://instagram.com/' },
  { label: 'YouTube', handlePlaceholder: '@iitmandisports', baseUrl: 'https://youtube.com/' },
  { label: 'LinkedIn', handlePlaceholder: 'IIT Mandi Athletics', baseUrl: 'https://linkedin.com/company/' },
  { label: 'X / Twitter', handlePlaceholder: '@iitmandi_track', baseUrl: 'https://x.com/' },
  { label: 'Strava Club', handlePlaceholder: 'IIT Mandi Track Club', baseUrl: 'https://www.strava.com/clubs/' },
  { label: 'Facebook', handlePlaceholder: 'IIT Mandi Athletics', baseUrl: 'https://facebook.com/' },
  { label: 'Website', handlePlaceholder: 'Official Portal', baseUrl: 'https://' },
];

export const MAX_SOCIAL_LINKS = 12;

export function normalizeSocialUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isSafeSocialUrl(url: string): boolean {
  const clean = url.trim();
  if (!clean) return false;
  if (/^https?:\/\/\S+$/i.test(clean)) return true;
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(clean)) return true;
  return false;
}

function sanitizeSocialLink(item: unknown): SocialLinkItem | null {
  if (!item || typeof item !== 'object') return null;
  const obj = item as Partial<SocialLinkItem>;
  const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 60) : '';
  const handle = typeof obj.handle === 'string' ? obj.handle.trim().slice(0, 80) : '';
  const url = typeof obj.url === 'string' ? normalizeSocialUrl(obj.url).slice(0, 300) : '';
  if (!label || !url) return null;
  return { label, handle, url };
}

/**
 * Normalizes partial Firestore site content while preserving intentional empty strings
 * and intentional empty socialLinks arrays (so removing all social handles stays empty).
 */
export function normalizeSiteContent(raw?: Partial<SiteContentConfig> | null): SiteContentConfig {
  if (!raw) {
    return {
      ...DEFAULT_SITE_CONTENT,
      socialLinks: DEFAULT_SITE_CONTENT.socialLinks.map((s) => ({ ...s })),
    };
  }

  const pickString = (val: unknown, fallback: string): string =>
    typeof val === 'string' ? val : fallback;

  const socialLinks = Array.isArray(raw.socialLinks)
    ? raw.socialLinks
        .map(sanitizeSocialLink)
        .filter((item): item is SocialLinkItem => item !== null)
        .slice(0, MAX_SOCIAL_LINKS)
    : DEFAULT_SITE_CONTENT.socialLinks.map((s) => ({ ...s }));

  return {
    footerDescription: pickString(raw.footerDescription, DEFAULT_SITE_CONTENT.footerDescription),
    campusLocation: pickString(raw.campusLocation, DEFAULT_SITE_CONTENT.campusLocation),
    trainingGround: pickString(raw.trainingGround, DEFAULT_SITE_CONTENT.trainingGround),
    trainingHours: pickString(raw.trainingHours, DEFAULT_SITE_CONTENT.trainingHours),
    contactEmail: pickString(raw.contactEmail, DEFAULT_SITE_CONTENT.contactEmail),
    contactBlurb: pickString(raw.contactBlurb, DEFAULT_SITE_CONTENT.contactBlurb),
    copyrightText: pickString(raw.copyrightText, DEFAULT_SITE_CONTENT.copyrightText),
    socialLinks,
    heroPrimaryCta: pickString(raw.heroPrimaryCta, DEFAULT_SITE_CONTENT.heroPrimaryCta),
    heroSecondaryCta: pickString(raw.heroSecondaryCta, DEFAULT_SITE_CONTENT.heroSecondaryCta),
    homeInterIitHeading: pickString(raw.homeInterIitHeading, DEFAULT_SITE_CONTENT.homeInterIitHeading),
    homeAchievementsHeading: pickString(
      raw.homeAchievementsHeading,
      DEFAULT_SITE_CONTENT.homeAchievementsHeading
    ),
    homeGalleryHeading: pickString(raw.homeGalleryHeading, DEFAULT_SITE_CONTENT.homeGalleryHeading),
    interIitEyebrow: pickString(raw.interIitEyebrow, DEFAULT_SITE_CONTENT.interIitEyebrow),
    interIitTitle: pickString(raw.interIitTitle, DEFAULT_SITE_CONTENT.interIitTitle),
    interIitSubtitle: pickString(raw.interIitSubtitle, DEFAULT_SITE_CONTENT.interIitSubtitle),
    achievementsEyebrow: pickString(
      raw.achievementsEyebrow,
      DEFAULT_SITE_CONTENT.achievementsEyebrow
    ),
    achievementsTitle: pickString(raw.achievementsTitle, DEFAULT_SITE_CONTENT.achievementsTitle),
    achievementsSubtitle: pickString(
      raw.achievementsSubtitle,
      DEFAULT_SITE_CONTENT.achievementsSubtitle
    ),
    teamEyebrow: pickString(raw.teamEyebrow, DEFAULT_SITE_CONTENT.teamEyebrow),
    teamTitle: pickString(raw.teamTitle, DEFAULT_SITE_CONTENT.teamTitle),
    teamIntro: pickString(raw.teamIntro, DEFAULT_SITE_CONTENT.teamIntro),
  };
}

export function validateSiteContentInput(content: SiteContentConfig): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (content.footerDescription.trim().length > 600) {
    errors.push('Footer description must be 600 characters or fewer.');
  }
  if (content.campusLocation.trim().length > 200) {
    errors.push('Campus location must be 200 characters or fewer.');
  }
  if (content.trainingGround.trim().length > 200) {
    errors.push('Training ground must be 200 characters or fewer.');
  }
  if (content.trainingHours.trim().length > 160) {
    errors.push('Training hours must be 160 characters or fewer.');
  }
  if (content.contactEmail.trim().length > 160) {
    errors.push('Contact email must be 160 characters or fewer.');
  }
  if (content.contactBlurb.trim().length > 400) {
    errors.push('Contact description must be 400 characters or fewer.');
  }
  if (content.copyrightText.trim().length > 160) {
    errors.push('Footer copyright line must be 160 characters or fewer.');
  }
  if (content.socialLinks.length > MAX_SOCIAL_LINKS) {
    errors.push(`You can add up to ${MAX_SOCIAL_LINKS} social links.`);
  }
  for (const link of content.socialLinks) {
    const label = link.label.trim();
    const url = normalizeSocialUrl(link.url);
    if (label.length < 1 || label.length > 60) {
      errors.push('Every social link needs a platform name (1–60 characters).');
      break;
    }
    if (link.handle.trim().length > 80) {
      errors.push(`Handle for "${label}" must be 80 characters or fewer.`);
      break;
    }
    if (!isSafeSocialUrl(url) || url.length > 300) {
      errors.push(`Link URL for "${label}" must be a valid https://, http://, or mailto: address.`);
      break;
    }
  }

  const shortFields: [string, string, number][] = [
    ['Hero primary button', content.heroPrimaryCta, 60],
    ['Hero secondary button', content.heroSecondaryCta, 60],
    ['Home Inter IIT heading', content.homeInterIitHeading, 100],
    ['Home Achievements heading', content.homeAchievementsHeading, 100],
    ['Home Gallery heading', content.homeGalleryHeading, 100],
    ['Inter IIT eyebrow', content.interIitEyebrow, 100],
    ['Inter IIT title', content.interIitTitle, 100],
    ['Inter IIT subtitle', content.interIitSubtitle, 500],
    ['Achievements eyebrow', content.achievementsEyebrow, 100],
    ['Achievements title', content.achievementsTitle, 100],
    ['Achievements subtitle', content.achievementsSubtitle, 500],
    ['Team eyebrow', content.teamEyebrow, 100],
    ['Team title', content.teamTitle, 100],
    ['Team intro', content.teamIntro, 800],
  ];

  for (const [label, value, max] of shortFields) {
    if (value.trim().length > max) {
      errors.push(`${label} must be ${max} characters or fewer.`);
    }
  }

  return { valid: errors.length === 0, errors };
}
