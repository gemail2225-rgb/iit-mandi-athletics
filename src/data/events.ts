import type { AthleticsEvent } from '../types/athletics';
import { MEDIA_ASSETS } from './siteConfig';

/**
 * Structured placeholder competition archives across Inter-College sports fests
 * and Intra-College athletics meets. No historical timings, medals, or athlete names
 * are fabricated — coordinators replace these entries with official meet sheets and photos.
 */
export const INITIAL_EVENTS: AthleticsEvent[] = [
  {
    id: 'template-inter-college-rann-neeti',
    name: '[Placeholder] Rann-Neeti — Inter-College Track & Field Meet',
    type: 'inter-college',
    year: 2025,
    date: 'October 2025 (Placeholder)',
    venue: 'IIT Mandi North Campus Athletics Ground',
    description:
      'Flagship inter-college sports fest hosted by IIT Mandi featuring visiting university contingents across track sprints, middle distance, relays, jumps, and throws. Replace medal counts, results, and photos with verified official records.',
    coverImage: MEDIA_ASSETS.relayHandoff,
    medalsGold: 0,
    medalsSilver: 0,
    medalsBronze: 0,
    participants: [
      'Placeholder Athlete A — Sprints',
      'Placeholder Athlete B — Middle Distance',
      'Placeholder Athlete C — Horizontal Jumps',
      'Placeholder Athlete D — Throws',
      'Placeholder Relay Quartet — 4×400m',
    ],
    results: [
      {
        eventName: '100m Sprint (Sample Row)',
        athleteName: 'Placeholder Athlete A',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
      {
        eventName: '1500m Run (Sample Row)',
        athleteName: 'Placeholder Athlete B',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
      {
        eventName: 'Long Jump (Sample Row)',
        athleteName: 'Placeholder Athlete C',
        rank: 'TBD',
        mark: 'Pending Official Distance',
        medal: 'None',
      },
      {
        eventName: '4×400m Relay (Sample Row)',
        athleteName: 'IIT Mandi Relay Team (Placeholder)',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
    ],
    photos: [MEDIA_ASSETS.relayHandoff, MEDIA_ASSETS.longJumpSand, MEDIA_ASSETS.mountainDistance],
    published: true,
    isPlaceholder: true,
  },
  {
    id: 'template-inter-college-invitational-fest',
    name: '[Placeholder] Inter-College Invitational Sports Fest',
    type: 'inter-college',
    year: 2024,
    date: 'November 2024 (Placeholder)',
    venue: 'Host University Athletics Stadium (Placeholder)',
    description:
      'Placeholder entry for an external inter-college sports fest where the IIT Mandi Athletics contingent represented the institute. Coordinators can add the host college name, medals won, event-wise results, and competition photographs.',
    coverImage: MEDIA_ASSETS.interIitStadium,
    medalsGold: 0,
    medalsSilver: 0,
    medalsBronze: 0,
    participants: [
      'Placeholder Sprint Squad',
      'Placeholder Distance Squad',
      'Placeholder Field Events Squad',
    ],
    results: [
      {
        eventName: '400m Run (Sample Row)',
        athleteName: 'Placeholder Athlete',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
      {
        eventName: '4×100m Relay (Sample Row)',
        athleteName: 'IIT Mandi Quartet (Placeholder)',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
    ],
    photos: [MEDIA_ASSETS.interIitStadium, MEDIA_ASSETS.teamContingent, MEDIA_ASSETS.heroTeam],
    published: true,
    isPlaceholder: true,
  },
  {
    id: 'template-intra-college-annual-meet',
    name: '[Placeholder] IIT Mandi Annual Intra-College Athletics Meet',
    type: 'intra-college',
    year: 2025,
    date: 'March 2025 (Placeholder)',
    venue: 'IIT Mandi Athletics Track, Kamand',
    description:
      'Annual intra-college track and field championship contested across institute hostels and batches. Replace participant lists, event-wise timings, podium counts, and photographs with verified meet records.',
    coverImage: MEDIA_ASSETS.longJumpSand,
    medalsGold: 0,
    medalsSilver: 0,
    medalsBronze: 0,
    participants: [
      'Placeholder Sprinter 01',
      'Placeholder Distance Runner 01',
      'Placeholder Field Athlete 01',
      'Placeholder Relay Squad',
    ],
    results: [
      {
        eventName: '400m Run (Sample Row)',
        athleteName: 'Placeholder Sprinter 01',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
      {
        eventName: '5000m Run (Sample Row)',
        athleteName: 'Placeholder Distance Runner 01',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
      {
        eventName: 'Shot Put (Sample Row)',
        athleteName: 'Placeholder Field Athlete 01',
        rank: 'TBD',
        mark: 'Pending Official Distance',
        medal: 'None',
      },
    ],
    photos: [MEDIA_ASSETS.longJumpSand, MEDIA_ASSETS.teamContingent],
    published: true,
    isPlaceholder: true,
  },
  {
    id: 'template-intra-college-freshers-track',
    name: '[Placeholder] Freshers’ Track & Field Induction Meet',
    type: 'intra-college',
    year: 2024,
    date: 'November 2024 (Placeholder)',
    venue: 'IIT Mandi Athletics Track, Kamand',
    description:
      'Annual Freshers’ Athletics Meet introducing incoming students to track and field competition across sprints, middle distance, jumps, and throws.',
    coverImage: MEDIA_ASSETS.mountainDistance,
    medalsGold: 0,
    medalsSilver: 0,
    medalsBronze: 0,
    participants: ['Incoming Batch Participants (Placeholder)'],
    results: [
      {
        eventName: '200m Sprint (Sample Row)',
        athleteName: 'Placeholder First-Year Athlete',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
      {
        eventName: '800m Run (Sample Row)',
        athleteName: 'Placeholder First-Year Runner',
        rank: 'TBD',
        mark: 'Pending Official Time',
        medal: 'None',
      },
    ],
    photos: [MEDIA_ASSETS.mountainDistance, MEDIA_ASSETS.heroTeam],
    published: true,
    isPlaceholder: true,
  },
];
