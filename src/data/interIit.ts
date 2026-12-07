import type { InterIitEdition } from '../types/athletics';
import { MEDIA_ASSETS } from './siteConfig';

/**
 * Structured Inter IIT Sports Meet timeline templates.
 * Medal tallies are strictly initialized to 0 and labelled as pending
 * official verification so no historical results or athlete names are fabricated.
 */
export const INITIAL_INTER_IIT_EDITIONS: InterIitEdition[] = [
  {
    id: 'inter-iit-58th-template',
    editionNumber: '58th Edition',
    year: 2025,
    hostIit: 'Host IIT (Pending Official Entry)',
    gold: 0,
    silver: 0,
    bronze: 0,
    summary:
      'Placeholder chronicle for the 58th Inter IIT Sports Meet athletics campaign. Authorized coordinators can publish the official Host IIT, verified Gold/Silver/Bronze tallies, contingent roster, and final standings from the Admin Panel.',
    memorableMoment:
      'Placeholder — Add the defining race, relay finish, or field breakthrough from this Inter IIT edition.',
    historicAchievement:
      'Placeholder — Record any institute-best finish, new personal/institute record, or team milestone verified from the official meet book.',
    contingentPhoto: MEDIA_ASSETS.interIitStadium,
    medalWinners: [],
    performances: [
      {
        eventName: 'Track / Field Event (Template Row)',
        athleteName: 'Verified Athlete Name (Pending Entry)',
        position: 'Pending',
        mark: 'Pending Official Mark',
      },
    ],
    published: true,
    isPlaceholder: true,
  },
  {
    id: 'inter-iit-57th-template',
    editionNumber: '57th Edition',
    year: 2024,
    hostIit: 'Host IIT (Pending Official Entry)',
    gold: 0,
    silver: 0,
    bronze: 0,
    summary:
      'Placeholder chronicle for the 57th Inter IIT Sports Meet. Use the Coordinator Admin Panel to populate authentic year-wise medal counts, individual medal winners, and finalist performances.',
    memorableMoment:
      'Placeholder — Document memorable contingent moments and standout track performances from the 57th edition.',
    historicAchievement:
      'Placeholder — Document verified finals appearances, records broken, or milestone team rankings.',
    contingentPhoto: MEDIA_ASSETS.teamContingent,
    medalWinners: [],
    performances: [
      {
        eventName: 'Track / Field Event (Template Row)',
        athleteName: 'Verified Athlete Name (Pending Entry)',
        position: 'Pending',
        mark: 'Pending Official Mark',
      },
    ],
    published: true,
    isPlaceholder: true,
  },
  {
    id: 'inter-iit-56th-template',
    editionNumber: '56th Edition',
    year: 2023,
    hostIit: 'Host IIT (Pending Official Entry)',
    gold: 0,
    silver: 0,
    bronze: 0,
    summary:
      'Placeholder chronicle for the 56th Inter IIT Sports Meet athletics archive. No medal counts or athlete statistics have been fabricated; coordinators can enter verified archives directly.',
    memorableMoment:
      'Placeholder — Add archival highlights and stories from the 56th edition athletics contingent.',
    historicAchievement:
      'Placeholder — Enter verified Inter IIT athletics milestones achieved during this edition.',
    contingentPhoto: MEDIA_ASSETS.relayHandoff,
    medalWinners: [],
    performances: [
      {
        eventName: 'Track / Field Event (Template Row)',
        athleteName: 'Verified Athlete Name (Pending Entry)',
        position: 'Pending',
        mark: 'Pending Official Mark',
      },
    ],
    published: true,
    isPlaceholder: true,
  },
  {
    id: 'inter-iit-55th-template',
    editionNumber: '55th Edition',
    year: 2022,
    hostIit: 'Host IIT (Pending Official Entry)',
    gold: 0,
    silver: 0,
    bronze: 0,
    summary:
      'Placeholder archival slot for the 55th Inter IIT Sports Meet. Coordinators may add as many historical editions back to IIT Mandi’s inaugural Inter IIT appearance as desired.',
    memorableMoment:
      'Placeholder — Preserve contingent photographs, race highlights, and alumni memories from this edition.',
    historicAchievement:
      'Placeholder — Log official points table placements or historic firsts once verified.',
    contingentPhoto: MEDIA_ASSETS.mountainDistance,
    medalWinners: [],
    performances: [
      {
        eventName: 'Track / Field Event (Template Row)',
        athleteName: 'Verified Athlete Name (Pending Entry)',
        position: 'Pending',
        mark: 'Pending Official Mark',
      },
    ],
    published: true,
    isPlaceholder: true,
  },
];
