import type { RecordCategory } from '../types/athletics';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

export const ALL_IITS: string[] = [
  'IIT Bombay',
  'IIT Delhi',
  'IIT Madras',
  'IIT Kanpur',
  'IIT Kharagpur',
  'IIT Roorkee',
  'IIT Guwahati',
  'IIT Hyderabad',
  'IIT Indore',
  'IIT (BHU) Varanasi',
  'IIT Mandi',
  'IIT Gandhinagar',
  'IIT Jodhpur',
  'IIT Patna',
  'IIT Ropar',
  'IIT Bhubaneswar',
  'IIT (ISM) Dhanbad',
  'IIT Tirupati',
  'IIT Palakkad',
  'IIT Dharwad',
  'IIT Bhilai',
  'IIT Goa',
  'IIT Jammu',
];

export const CAMPUS_VENUES: string[] = [
  'IIT Mandi Athletics Track, North Campus',
  'IIT Mandi South Campus Ground, Kamand',
  'IIT Mandi Indoor & Field Complex',
];

export interface StandardEventOption {
  name: string;
  category: RecordCategory;
}

export const STANDARD_ATHLETICS_EVENTS: StandardEventOption[] = [
  { name: '100m Sprint', category: 'Track' },
  { name: '200m Sprint', category: 'Track' },
  { name: '400m', category: 'Track' },
  { name: '800m', category: 'Track' },
  { name: '1500m', category: 'Track' },
  { name: '3000m Steeplechase', category: 'Track' },
  { name: '5000m', category: 'Track' },
  { name: '10000m', category: 'Track' },
  { name: '110m Hurdles', category: 'Track' },
  { name: '100m Hurdles', category: 'Track' },
  { name: '400m Hurdles', category: 'Track' },
  { name: '4×100m Relay', category: 'Relay' },
  { name: '4×400m Relay', category: 'Relay' },
  { name: 'Long Jump', category: 'Field' },
  { name: 'Triple Jump', category: 'Field' },
  { name: 'High Jump', category: 'Field' },
  { name: 'Pole Vault', category: 'Field' },
  { name: 'Shot Put', category: 'Field' },
  { name: 'Discus Throw', category: 'Field' },
  { name: 'Javelin Throw', category: 'Field' },
  { name: 'Hammer Throw', category: 'Field' },
  { name: 'Decathlon', category: 'Combined' },
  { name: 'Heptathlon', category: 'Combined' },
];

export interface EventOptionGroup {
  label: string;
  options: string[];
}

export const ATHLETICS_EVENT_GROUPS: EventOptionGroup[] = [
  {
    label: 'Track — Men',
    options: [
      '100m (Men)',
      '200m (Men)',
      '400m (Men)',
      '800m (Men)',
      '1500m (Men)',
      '3000m Steeplechase (Men)',
      '5000m (Men)',
      '10000m (Men)',
      '110m Hurdles (Men)',
      '400m Hurdles (Men)',
      '5km Walk (Men)',
      '10km Walk (Men)',
    ],
  },
  {
    label: 'Track — Women',
    options: [
      '100m (Women)',
      '200m (Women)',
      '400m (Women)',
      '800m (Women)',
      '1500m (Women)',
      '3000m (Women)',
      '5000m (Women)',
      '100m Hurdles (Women)',
      '400m Hurdles (Women)',
      '5km Walk (Women)',
    ],
  },
  {
    label: 'Relays (Men / Women / Mixed)',
    options: [
      '4×100m Relay (Men)',
      '4×100m Relay (Women)',
      '4×400m Relay (Men)',
      '4×400m Relay (Women)',
      '4×400m Mixed Relay',
    ],
  },
  {
    label: 'Field — Men',
    options: [
      'Long Jump (Men)',
      'Triple Jump (Men)',
      'High Jump (Men)',
      'Pole Vault (Men)',
      'Shot Put (Men)',
      'Discus Throw (Men)',
      'Javelin Throw (Men)',
      'Hammer Throw (Men)',
    ],
  },
  {
    label: 'Field — Women',
    options: [
      'Long Jump (Women)',
      'Triple Jump (Women)',
      'High Jump (Women)',
      'Shot Put (Women)',
      'Discus Throw (Women)',
      'Javelin Throw (Women)',
      'Hammer Throw (Women)',
    ],
  },
  {
    label: 'Combined Events',
    options: ['Decathlon (Men)', 'Heptathlon (Women)'],
  },
];

export const ALL_GENDERED_ATHLETICS_EVENTS: string[] = ATHLETICS_EVENT_GROUPS.flatMap(
  (g) => g.options
);

export const PERFORMANCE_POSITION_OPTIONS: string[] = [
  '1st',
  '2nd',
  '3rd',
  '4th',
  '5th',
  '6th',
  '7th',
  '8th',
  'Finalist',
  'Semi-Finalist',
  'Participant',
];

export const TEAM_EVENT_CHIPS: string[] = [
  '100m',
  '200m',
  '400m',
  '800m',
  '1500m',
  '5000m',
  '10000m',
  'Hurdles',
  '4×100m',
  '4×400m',
  'Long Jump',
  'High Jump',
  'Triple Jump',
  'Shot Put',
  'Discus',
  'Javelin',
  'Hammer',
];

export const DEGREE_PROGRAMS: string[] = [
  'B.Tech',
  'B.Tech-M.Tech Dual',
  'M.Tech',
  'M.Sc',
  'PhD',
  'Coaching Staff',
];

export function getYearOptions(startYear = 2009, endYear = new Date().getFullYear() + 1): number[] {
  const years: number[] = [];
  for (let y = endYear; y >= startYear; y--) {
    years.push(y);
  }
  return years;
}

export function getBatchYearOptions(): number[] {
  const current = new Date().getFullYear();
  const years: number[] = [];
  for (let y = current + 4; y >= current - 2; y--) {
    years.push(y);
  }
  return years;
}

export const MANUAL_PROGRAM_OPTION = '__manual__';

export function formatTeamYearOrBatch(
  program: string,
  batchYear: number,
  manualValue = ''
): string {
  if (program === MANUAL_PROGRAM_OPTION) {
    return manualValue.trim();
  }
  const cleanProgram = program.trim() || DEGREE_PROGRAMS[0];
  if (cleanProgram === 'Coaching Staff') return 'Coaching Staff';
  return `${cleanProgram} ${batchYear}`;
}

export function parseTeamYearOrBatch(
  value: string,
  fallbackYear = new Date().getFullYear() + 1
): { program: string; batchYear: number; manualValue: string } {
  const clean = (value || '').trim();
  if (!clean) return { program: DEGREE_PROGRAMS[0], batchYear: fallbackYear, manualValue: '' };
  if (clean.toLowerCase() === 'coaching staff') {
    return { program: 'Coaching Staff', batchYear: fallbackYear, manualValue: '' };
  }

  const yearMatch = clean.match(/\b(20\d{2})\b/);
  const matchedProgram = [...DEGREE_PROGRAMS]
    .filter((p) => p !== 'Coaching Staff')
    .sort((a, b) => b.length - a.length)
    .find((p) => {
      const lower = clean.toLowerCase();
      const target = p.toLowerCase();
      return lower === target || lower.startsWith(`${target} `);
    });

  if (matchedProgram && yearMatch) {
    const expected = `${matchedProgram} ${yearMatch[1]}`.toLowerCase();
    if (clean.toLowerCase() === expected) {
      return { program: matchedProgram, batchYear: Number(yearMatch[1]), manualValue: '' };
    }
  }

  return {
    program: MANUAL_PROGRAM_OPTION,
    batchYear: yearMatch ? Number(yearMatch[1]) : fallbackYear,
    manualValue: clean,
  };
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } | null {
  const match = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

/**
 * Formats a single ISO date or date range into a crisp, fixed athletics label:
 * - Same day / no end: "14 Oct 2026"
 * - Same month & year: "14–16 Oct 2026"
 * - Same year, diff month: "30 Oct – 2 Nov 2026"
 * - Different years: "29 Dec 2025 – 2 Jan 2026"
 */
export function formatEventDateRange(
  startIso: string,
  endIso?: string
): { label: string; year: number } {
  const start = parseIsoParts(startIso);
  if (!start) {
    return { label: startIso.trim(), year: new Date().getFullYear() };
  }

  const end = endIso ? parseIsoParts(endIso) : null;
  const startMonth = SHORT_MONTHS[start.month - 1];

  if (!end || endIso === startIso) {
    return {
      label: `${start.day} ${startMonth} ${start.year}`,
      year: start.year,
    };
  }

  // Ensure chronological order
  const startKey = start.year * 10000 + start.month * 100 + start.day;
  const endKey = end.year * 10000 + end.month * 100 + end.day;
  const first = startKey <= endKey ? start : end;
  const second = startKey <= endKey ? end : start;

  const m1 = SHORT_MONTHS[first.month - 1];
  const m2 = SHORT_MONTHS[second.month - 1];

  if (first.year === second.year && first.month === second.month) {
    return {
      label: `${first.day}–${second.day} ${m1} ${first.year}`,
      year: first.year,
    };
  }
  if (first.year === second.year) {
    return {
      label: `${first.day} ${m1} – ${second.day} ${m2} ${first.year}`,
      year: first.year,
    };
  }
  return {
    label: `${first.day} ${m1} ${first.year} – ${second.day} ${m2} ${second.year}`,
    year: first.year,
  };
}

/**
 * Attempts to convert a stored display date label back to ISO start/end dates
 * for the calendar date picker when editing an existing meet or photo.
 */
export function parseLabelToIsoDates(
  label: string,
  fallbackYear = new Date().getFullYear()
): { startIso: string; endIso: string } {
  const clean = label.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return { startIso: clean, endIso: '' };
  }

  const monthIdxFromName = (m: string): number => {
    const key = m.slice(0, 3).toLowerCase();
    return SHORT_MONTHS.findIndex((sm) => sm.toLowerCase() === key);
  };

  // Pattern 1: "14–16 Oct 2026"
  const sameMonthRange = clean.match(/^(\d{1,2})\s*[–-]\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (sameMonthRange) {
    const mIdx = monthIdxFromName(sameMonthRange[3]);
    if (mIdx >= 0) {
      const yr = sameMonthRange[4];
      const mm = String(mIdx + 1).padStart(2, '0');
      return {
        startIso: `${yr}-${mm}-${String(Number(sameMonthRange[1])).padStart(2, '0')}`,
        endIso: `${yr}-${mm}-${String(Number(sameMonthRange[2])).padStart(2, '0')}`,
      };
    }
  }

  // Pattern 2: "14 Oct 2026"
  const singleDay = clean.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (singleDay) {
    const mIdx = monthIdxFromName(singleDay[2]);
    if (mIdx >= 0) {
      const mm = String(mIdx + 1).padStart(2, '0');
      const dd = String(Number(singleDay[1])).padStart(2, '0');
      return { startIso: `${singleDay[3]}-${mm}-${dd}`, endIso: '' };
    }
  }

  // Pattern 3: "30 Oct – 2 Nov 2026"
  const crossMonth = clean.match(
    /^(\d{1,2})\s+([A-Za-z]+)\s*[–-]\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/
  );
  if (crossMonth) {
    const m1 = monthIdxFromName(crossMonth[2]);
    const m2 = monthIdxFromName(crossMonth[4]);
    if (m1 >= 0 && m2 >= 0) {
      const yr = crossMonth[5];
      return {
        startIso: `${yr}-${String(m1 + 1).padStart(2, '0')}-${String(Number(crossMonth[1])).padStart(2, '0')}`,
        endIso: `${yr}-${String(m2 + 1).padStart(2, '0')}-${String(Number(crossMonth[3])).padStart(2, '0')}`,
      };
    }
  }

  // Pattern 4: "Oct 2025" or "October 2025"
  const monthYear = clean.match(/^([A-Za-z]+)\s+(\d{4})/);
  if (monthYear) {
    const mIdx = monthIdxFromName(monthYear[1]);
    if (mIdx >= 0) {
      return {
        startIso: `${monthYear[2]}-${String(mIdx + 1).padStart(2, '0')}-01`,
        endIso: '',
      };
    }
  }

  const fallback = `${fallbackYear}-01-01`;
  return { startIso: fallback, endIso: '' };
}

function toOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/**
 * Computes the official Inter IIT Sports Meet edition label from the year.
 * (2024 = 57th Edition, 2025 = 58th Edition, 2026 = 59th Edition)
 */
export function getInterIitEditionLabelForYear(year: number): string {
  const editionNum = Math.max(1, year - 1967);
  return `${toOrdinal(editionNum)} Edition`;
}

export function inferCategoryForStandardEvent(eventName: string): RecordCategory {
  const match = STANDARD_ATHLETICS_EVENTS.find(
    (e) => e.name.toLowerCase() === eventName.trim().toLowerCase()
  );
  if (match) return match.category;
  const lower = eventName.toLowerCase();
  if (/relay|4\s*[x×]/.test(lower)) return 'Relay';
  if (/jump|vault|put|discus|javelin|hammer/.test(lower)) return 'Field';
  if (/decathlon|heptathlon/.test(lower)) return 'Combined';
  return 'Track';
}
