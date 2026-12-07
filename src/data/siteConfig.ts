/**
 * Central site configuration and generated media registry for IIT Mandi Athletics.
 * Coordinators can update contact details, venue information, social URLs,
 * and team photography paths here without modifying layout components.
 */

export const MEDIA_ASSETS = {
  heroTeam: '',
  interIitStadium: '',
  relayHandoff: '',
  longJumpSand: '',
  mountainDistance: '',
  teamContingent: '',
} as const;

export const SITE_CONFIG = {
  teamName: 'IIT Mandi Athletics',
  shortMark: 'IITM',
  tagline: 'Built for Greater Heights.',
  subtitle: 'The home of track and field at IIT Mandi.',
  institute: 'Indian Institute of Technology Mandi',
  campusLocation: 'Kamand Valley, Mandi, Himachal Pradesh 175075',
  trackElevation: '1,044 m Elevation',
  trainingGround: 'IIT Mandi Athletics Track, North Campus (Kamand)',
  contactEmail: 'athletics@iitmandi.ac.in (Placeholder — Update in siteConfig.ts)',
  trainingHours: 'Morning 06:00–08:00 · Evening 17:00–19:00 (Placeholder Schedule)',
  socialLinks: [
    {
      label: 'Instagram',
      handle: '@iitmandi_athletics (Placeholder)',
      url: 'https://instagram.com',
    },
    {
      label: 'YouTube',
      handle: 'IIT Mandi Sports (Placeholder)',
      url: 'https://youtube.com',
    },
    {
      label: 'IIT Mandi Sports Council',
      handle: 'Official Institute Portal',
      url: 'https://www.iitmandi.ac.in',
    },
  ],
} as const;
