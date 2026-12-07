import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEventsMedalTally,
  computeInterIitTally,
  filterEvents,
  filterRecords,
  filterTeamMembersByDiscipline,
  formatReadableDate,
  getEventVisibility,
  getFeaturedTeamMembers,
  getInterIitEditionVisibility,
  getMemberEventCategories,
  getNextTeamSortOrder,
  groupTeamMembers,
  isValidFirestoreDocId,
  memberHasEventCategory,
  reorderTeamMembers,
  slugifyDocId,
  sortTeamMembers,
  validateEventInput,
  validateTeamMemberInput,
} from './athleticsLogic';
import type { AthleticsEvent, AthleticsRecord, InterIitEdition, TeamMember } from '../types/athletics';

test('filterEvents and computeEventsMedalTally separate Inter-College and Intra-College achievements accurately', () => {
  const events: AthleticsEvent[] = [
    {
      id: 'e1',
      name: 'Rann-Neeti Inter-College Meet',
      type: 'inter-college',
      year: 2025,
      date: 'Oct 2025',
      venue: 'IIT Mandi Track',
      description: 'Inter-college sports fest.',
      coverImage: '',
      medalsGold: 2,
      medalsSilver: 3,
      medalsBronze: 1,
      participants: [],
      results: [],
      photos: [],
      published: true,
      isPlaceholder: false,
    },
    {
      id: 'e2',
      name: 'Annual Intra-College Meet',
      type: 'intra-college',
      year: 2025,
      date: 'Mar 2025',
      venue: 'North Campus Track',
      description: 'Annual intra-college meet.',
      coverImage: '',
      medalsGold: 4,
      medalsSilver: 4,
      medalsBronze: 4,
      participants: [],
      results: [],
      photos: [],
      published: true,
      isPlaceholder: false,
    },
  ];

  const inter = filterEvents(events, { year: 'All', type: 'inter-college' });
  const intra = filterEvents(events, { year: 'All', type: 'intra-college' });

  assert.equal(inter.length, 1);
  assert.equal(inter[0].id, 'e1');
  assert.equal(intra.length, 1);
  assert.equal(intra[0].id, 'e2');
  assert.deepEqual(computeEventsMedalTally(inter), { gold: 2, silver: 3, bronze: 1, total: 6 });
  assert.deepEqual(computeEventsMedalTally(events), { gold: 6, silver: 7, bronze: 5, total: 18 });
});

test('computeInterIitTally sums gold, silver, bronze and total safely', () => {
  const editions: InterIitEdition[] = [
    {
      id: 'ed1',
      editionNumber: '57th',
      year: 2024,
      hostIit: 'Host IIT [Placeholder]',
      gold: 1,
      silver: 2,
      bronze: 3,
      summary: 'Summary text.',
      memorableMoment: '',
      historicAchievement: '',
      contingentPhoto: '',
      medalWinners: [],
      performances: [],
      published: true,
      isPlaceholder: true,
    },
    {
      id: 'ed2',
      editionNumber: '58th',
      year: 2025,
      hostIit: 'Host IIT [Placeholder]',
      gold: 0,
      silver: 1,
      bronze: 2,
      summary: 'Summary text.',
      memorableMoment: '',
      historicAchievement: '',
      contingentPhoto: '',
      medalWinners: [],
      performances: [],
      published: true,
      isPlaceholder: true,
    },
  ];

  assert.deepEqual(computeInterIitTally(editions), {
    gold: 1,
    silver: 3,
    bronze: 5,
    total: 9,
  });
});

test('filterRecords and groupTeamMembers partition domain collections accurately', () => {
  const records: AthleticsRecord[] = [
    {
      id: 'r1',
      recordType: 'institute-record',
      eventName: '100m Sprint',
      category: 'Track',
      gender: 'Men',
      athleteName: 'Placeholder Athlete',
      mark: 'Pending',
      competition: 'Institute Meet',
      year: 2025,
      notes: '',
      published: true,
      isPlaceholder: true,
    },
    {
      id: 'r2',
      recordType: 'milestone',
      eventName: 'Team Milestone',
      category: 'Team',
      gender: 'Open',
      athleteName: 'Contingent',
      mark: 'Archived',
      competition: 'Inter IIT',
      year: 2024,
      notes: '',
      published: true,
      isPlaceholder: true,
    },
  ];
  assert.equal(filterRecords(records, { recordType: 'institute-record', category: 'Track', gender: 'Men' }).length, 1);
  assert.equal(filterRecords(records, { recordType: 'institute-record', gender: 'Women' }).length, 0);

  const team: TeamMember[] = [
    {
      id: 't1',
      name: 'Captain Placeholder',
      role: 'Captain',
      eventCategory: 'Sprints',
      primaryEvents: '100m, 200m',
      yearOrBatch: 'B.Tech 2026',
      bio: '',
      photoUrl: '',
      featured: true,
      sortOrder: 1,
      published: true,
      isPlaceholder: true,
    },
    {
      id: 't2',
      name: 'Coach Placeholder',
      role: 'Coach',
      eventCategory: 'Coaching Staff',
      primaryEvents: 'Track & Field',
      yearOrBatch: 'Coaching Staff',
      bio: '',
      photoUrl: '',
      featured: false,
      sortOrder: 0,
      published: true,
      isPlaceholder: true,
    },
  ];
  const grouped = groupTeamMembers(team);
  assert.equal(grouped.leadership.length, 1);
  assert.equal(grouped.coaches.length, 1);
  assert.equal(grouped.athletes.length, 1);
});

test('validation helpers reject out-of-bounds payloads and produce valid Firestore doc IDs', () => {
  const badEvent = validateEventInput({
    name: 'Ok Event Name',
    type: 'inter-college',
    year: 1990,
    date: 'Jan',
    venue: 'V',
    description: 'short',
    coverImage: '',
    medalsGold: 0,
    medalsSilver: 0,
    medalsBronze: 0,
    participants: Array.from({ length: 65 }, (_, i) => `P${i}`),
    results: [],
    photos: [],
    published: true,
    isPlaceholder: true,
  });
  assert.equal(badEvent.valid, false);
  assert.ok(badEvent.errors.length >= 4);

  const slug = slugifyDocId('event', 'Rann-Neeti Inter-College Meet 2026!');
  assert.equal(isValidFirestoreDocId(slug), true);
  assert.equal(formatReadableDate('2026-03-04'), '4 March 2026');
});

test('image upload validation accepts optimized data URLs and rejects unsafe schemes or oversized payloads', async () => {
  const {
    isValidImageSource,
    formatImageSourceLabel,
    MAX_IMAGE_STRING_LENGTH,
  } = await import('./imageUpload');

  const sampleJpegDataUrl = `data:image/jpeg;base64,${'A'.repeat(4096)}`;
  assert.equal(isValidImageSource(sampleJpegDataUrl), true);
  assert.equal(isValidImageSource('https://example.com/photo.jpg'), true);
  assert.equal(isValidImageSource('/src/assets/images/relay.jpg'), true);
  assert.equal(isValidImageSource('javascript:alert(1)'), false);
  assert.match(formatImageSourceLabel(sampleJpegDataUrl), /^Uploaded photo \(~\d+ KB\)$/);

  const validEventWithUpload = validateEventInput({
    name: 'Spardha Inter-College 2026',
    type: 'inter-college',
    year: 2026,
    date: '14 Oct 2026',
    venue: 'IIT BHU Track',
    description: 'Contingent won multiple medals across sprint and jump events.',
    coverImage: sampleJpegDataUrl,
    medalsGold: 2,
    medalsSilver: 1,
    medalsBronze: 3,
    participants: ['Athlete A'],
    results: [],
    photos: [sampleJpegDataUrl],
    published: true,
    isPlaceholder: false,
  });
  assert.equal(validEventWithUpload.valid, true);

  const oversizedCover = `data:image/jpeg;base64,${'A'.repeat(MAX_IMAGE_STRING_LENGTH + 100)}`;
  const invalidEvent = validateEventInput({
    name: 'Spardha Inter-College 2026',
    type: 'inter-college',
    year: 2026,
    date: '14 Oct 2026',
    venue: 'IIT BHU Track',
    description: 'Contingent won multiple medals across sprint and jump events.',
    coverImage: oversizedCover,
    medalsGold: 0,
    medalsSilver: 0,
    medalsBronze: 0,
    participants: [],
    results: [],
    photos: [],
    published: true,
    isPlaceholder: false,
  });
  assert.equal(invalidEvent.valid, false);
});

test('getInterIitEditionVisibility hides unfilled sections and photo slots accurately', () => {
  const minimalEdition: InterIitEdition = {
    id: 'ed-empty',
    editionNumber: '59th',
    year: 2026,
    hostIit: 'IIT Delhi',
    gold: 0,
    silver: 0,
    bronze: 0,
    summary: '   ',
    memorableMoment: '',
    historicAchievement: '  ',
    contingentPhoto: '   ',
    photos: [],
    medalWinners: [],
    performances: [],
    published: true,
    isPlaceholder: false,
  };
  const emptyVis = getInterIitEditionVisibility(minimalEdition);
  assert.equal(emptyVis.hasContingentPhoto, false);
  assert.equal(emptyVis.hasSummary, false);
  assert.equal(emptyVis.hasMedalWinners, false);
  assert.equal(emptyVis.hasPerformances, false);
  assert.equal(emptyVis.hasHighlights, false);
  assert.equal(emptyVis.hasGalleryPhotos, false);
  assert.deepEqual(emptyVis.allPhotos, []);

  // Edition with no cover photo, only extra photos + single highlight
  const partialEdition: InterIitEdition = {
    ...minimalEdition,
    id: 'ed-partial',
    summary: 'Strong sprint showing.',
    memorableMoment: 'Photo finish in 4x400m relay.',
    photos: ['https://example.com/a.jpg', 'https://example.com/b.jpg', ''],
  };
  const partialVis = getInterIitEditionVisibility(partialEdition);
  assert.equal(partialVis.hasContingentPhoto, false);
  assert.equal(partialVis.hasSummary, true);
  assert.equal(partialVis.hasMemorableMoment, true);
  assert.equal(partialVis.hasHistoricAchievement, false);
  assert.equal(partialVis.hasHighlights, true);
  assert.equal(partialVis.hasGalleryPhotos, true);
  assert.deepEqual(partialVis.galleryPhotos, [
    'https://example.com/a.jpg',
    'https://example.com/b.jpg',
  ]);
});

test('getEventVisibility hides unfilled cover photo, medals, results, and participants', () => {
  const emptyEvent: AthleticsEvent = {
    id: 'evt-empty',
    name: 'Campus Meet',
    type: 'intra-college',
    year: 2026,
    date: 'Mar 2026',
    venue: 'North Campus Track',
    description: '',
    coverImage: ' ',
    medalsGold: 0,
    medalsSilver: 0,
    medalsBronze: 0,
    participants: [],
    results: [],
    photos: [],
    published: true,
    isPlaceholder: false,
  };
  const vis = getEventVisibility(emptyEvent);
  assert.equal(vis.hasCoverImage, false);
  assert.equal(vis.hasDescription, false);
  assert.equal(vis.hasMedals, false);
  assert.equal(vis.hasPhotos, false);
  assert.equal(vis.hasResults, false);
  assert.equal(vis.hasParticipants, false);
});

test('sortTeamMembers, reorderTeamMembers, and getNextTeamSortOrder maintain explicit admin display order', () => {
  const base = {
    role: 'Athlete' as const,
    eventCategory: 'Sprints' as const,
    primaryEvents: '100m',
    yearOrBatch: 'B.Tech 2027',
    bio: '',
    photoUrl: '',
    featured: false,
    published: true,
    isPlaceholder: false,
  };
  const members: TeamMember[] = [
    { ...base, id: 'm3', name: 'Harsh', sortOrder: 3 },
    { ...base, id: 'm1', name: 'Dev', sortOrder: 1 },
    { ...base, id: 'm2', name: 'Gourav', sortOrder: 2 },
  ];

  const sorted = sortTeamMembers(members);
  assert.deepEqual(
    sorted.map((m) => m.name),
    ['Dev', 'Gourav', 'Harsh']
  );

  const movedToTop = reorderTeamMembers(sorted, 2, 0);
  assert.deepEqual(
    movedToTop.map((m) => ({ name: m.name, sortOrder: m.sortOrder })),
    [
      { name: 'Harsh', sortOrder: 1 },
      { name: 'Dev', sortOrder: 2 },
      { name: 'Gourav', sortOrder: 3 },
    ]
  );

  assert.equal(getNextTeamSortOrder(movedToTop), 4);
  assert.equal(getNextTeamSortOrder([]), 1);
});

test('multi-category team members normalize, filter under every discipline, and validate cleanly', () => {
  const sprinterJumper: TeamMember = {
    id: 'm-sj',
    name: 'Devasya',
    role: 'Athlete',
    eventCategory: 'Sprints',
    eventCategories: ['Sprints', 'Jumps', 'Sprints'],
    primaryEvents: '100m, Pole Vault',
    yearOrBatch: 'B.Tech 2027',
    bio: '',
    photoUrl: '',
    featured: false,
    sortOrder: 1,
    published: true,
    isPlaceholder: false,
  };
  const legacyThrower: TeamMember = {
    id: 'm-th',
    name: 'Gourav',
    role: 'Athlete',
    eventCategory: 'Throws',
    primaryEvents: 'Shot Put',
    yearOrBatch: 'B.Tech 2026',
    bio: '',
    photoUrl: '',
    featured: false,
    sortOrder: 2,
    published: true,
    isPlaceholder: false,
  };

  assert.deepEqual(getMemberEventCategories(sprinterJumper), ['Sprints', 'Jumps']);
  assert.deepEqual(getMemberEventCategories(legacyThrower), ['Throws']);
  assert.equal(memberHasEventCategory(sprinterJumper, 'Jumps'), true);
  assert.equal(memberHasEventCategory(sprinterJumper, 'Throws'), false);

  const roster = [sprinterJumper, legacyThrower];
  assert.equal(filterTeamMembersByDiscipline(roster, 'All').length, 2);
  assert.deepEqual(
    filterTeamMembersByDiscipline(roster, 'Sprints').map((m) => m.id),
    ['m-sj']
  );
  assert.deepEqual(
    filterTeamMembersByDiscipline(roster, 'Jumps').map((m) => m.id),
    ['m-sj']
  );
  assert.deepEqual(
    filterTeamMembersByDiscipline(roster, 'Throws').map((m) => m.id),
    ['m-th']
  );

  const { id: _ignore, ...validPayload } = sprinterJumper;
  assert.equal(validateTeamMemberInput(validPayload).valid, true);
  assert.equal(validateTeamMemberInput({ ...validPayload, eventCategories: [] }).valid, false);

  const featuredList = getFeaturedTeamMembers([
    { ...legacyThrower, featured: true, sortOrder: 1 },
    { ...sprinterJumper, featured: true, sortOrder: 2 },
    { ...sprinterJumper, id: 'm-non', featured: false, sortOrder: 0 },
  ]);
  assert.deepEqual(
    featuredList.map((m) => m.id),
    ['m-th', 'm-sj']
  );
});




