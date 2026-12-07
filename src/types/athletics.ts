export type PageKey =
  | 'home'
  | 'inter-iit'
  | 'achievements'
  | 'team'
  | 'admin';

export type CompetitionType = 'intra-college' | 'inter-college' | 'upcoming';

export interface EventResultRow {
  eventName: string;
  athleteName: string;
  rank: string;
  mark: string;
  medal: 'Gold' | 'Silver' | 'Bronze' | 'None';
}

export interface AthleticsEvent {
  id: string;
  name: string;
  type: CompetitionType;
  year: number;
  date: string;
  venue: string;
  description: string;
  coverImage: string;
  medalsGold: number;
  medalsSilver: number;
  medalsBronze: number;
  participants: string[];
  results: EventResultRow[];
  photos: string[];
  published: boolean;
  isPlaceholder: boolean;
}

export interface InterIitMedalWinner {
  athleteName: string;
  eventName: string;
  medal: 'Gold' | 'Silver' | 'Bronze';
  mark: string;
}

export interface InterIitPerformance {
  eventName: string;
  athleteName: string;
  position: string;
  mark: string;
}

export interface InterIitEdition {
  id: string;
  editionNumber: string;
  year: number;
  hostIit: string;
  gold: number;
  silver: number;
  bronze: number;
  summary: string;
  memorableMoment: string;
  historicAchievement: string;
  contingentPhoto: string;
  photos?: string[];
  medalWinners: InterIitMedalWinner[];
  performances: InterIitPerformance[];
  published: boolean;
  isPlaceholder: boolean;
}

export type RecordType =
  | 'institute-record'
  | 'individual-performance'
  | 'inter-college'
  | 'milestone'
  | 'team-achievement';

export type RecordCategory = 'Track' | 'Field' | 'Relay' | 'Combined' | 'Team';
export type RecordGender = 'Men' | 'Women' | 'Mixed' | 'Open';

export interface AthleticsRecord {
  id: string;
  recordType: RecordType;
  eventName: string;
  category: RecordCategory;
  gender: RecordGender;
  athleteName: string;
  mark: string;
  competition: string;
  year: number;
  notes: string;
  published: boolean;
  isPlaceholder: boolean;
}

export type TeamRole = 'Captain' | 'Vice-Captain' | 'Coach' | 'Athlete';
export type EventDiscipline =
  | 'Sprints'
  | 'Middle & Long Distance'
  | 'Jumps'
  | 'Throws'
  | 'Relays & Combined'
  | 'Coaching Staff';

export interface TeamMember {
  id: string;
  name: string;
  role: TeamRole;
  eventCategory: EventDiscipline;
  eventCategories?: EventDiscipline[];
  primaryEvents: string;
  yearOrBatch: string;
  bio: string;
  photoUrl: string;
  featured: boolean;
  sortOrder: number;
  published: boolean;
  isPlaceholder: boolean;
}

export type GalleryCategory =
  | 'Training Sessions'
  | 'Competitions'
  | 'Medal Ceremonies'
  | 'Team Moments';

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  category: GalleryCategory;
  imageUrl: string;
  date: string;
  photographer: string;
  featuredOnHome: boolean;
  published: boolean;
  isPlaceholder: boolean;
}

export interface AdminUser {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: 'coordinator' | 'head-coordinator';
  addedBy: string;
}

export interface MedalTally {
  gold: number;
  silver: number;
  bronze: number;
  total: number;
}

export interface SiteBranding {
  logoUrl: string;
  brandTitle: string;
}

export type BuiltInLandingSectionId = 'hero' | 'inter-iit' | 'achievements' | 'gallery';

export type InterIitSectionId = 'medalWinners' | 'performances' | 'highlights' | 'photos';

export type CustomSectionLayout = 'split-image' | 'full-banner' | 'photo-strip' | 'text-only';
export type CustomSectionTheme = 'light' | 'dark';

export interface CustomLandingSection {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  layout: CustomSectionLayout;
  theme: CustomSectionTheme;
  images: string[];
  ctaLabel: string;
  ctaTarget: string;
  sortOrder: number;
  published: boolean;
}

export interface SiteLandingConfig {
  heroImage: string;
  heroEyebrow: string;
  heroHeadingLine1: string;
  heroHeadingLine2: string;
  heroSubtitle: string;
  interIitImage: string;
  teamBannerImage: string;
  showHero: boolean;
  showInterIit: boolean;
  showAchievements: boolean;
  showGallery: boolean;
  useCustomGalleryOnly: boolean;
  sectionOrder: string[];
  interIitSectionOrder: InterIitSectionId[];
}

export interface SocialLinkItem {
  label: string;
  handle: string;
  url: string;
}

export interface SiteContentConfig {
  footerDescription: string;
  campusLocation: string;
  trainingGround: string;
  trainingHours: string;
  contactEmail: string;
  contactBlurb: string;
  copyrightText: string;
  socialLinks: SocialLinkItem[];
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  homeInterIitHeading: string;
  homeAchievementsHeading: string;
  homeGalleryHeading: string;
  interIitEyebrow: string;
  interIitTitle: string;
  interIitSubtitle: string;
  achievementsEyebrow: string;
  achievementsTitle: string;
  achievementsSubtitle: string;
  teamEyebrow: string;
  teamTitle: string;
  teamIntro: string;
}

export type AnalyticsClickCategory =
  | 'Hero CTA'
  | 'Navigation'
  | 'Homepage Section'
  | 'Social & Contact'
  | 'Content & Filters';

export interface AnalyticsDailyRecord {
  id: string;
  date: string;
  totalVisits: number;
  uniqueVisitors: number;
  totalClicks: number;
  pageHome: number;
  pageInterIit: number;
  pageAchievements: number;
  pageTeam: number;
}

export interface AnalyticsClickRecord {
  id: string;
  targetId: string;
  label: string;
  category: AnalyticsClickCategory;
  destination: string;
  clicks: number;
  lastClickedDate: string;
}




