import type {
  AthleticsRecord,
  EventResultRow,
  InterIitMedalWinner,
  InterIitPerformance,
  RecordCategory,
  RecordGender,
} from '../types/athletics';

export type MedalType = 'Gold' | 'Silver' | 'Bronze' | 'None';

export interface ParsedMedalBundle {
  rows: EventResultRow[];
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  participants: string[];
  interIitWinners: InterIitMedalWinner[];
  interIitPerformances: InterIitPerformance[];
  skippedLines: string[];
}

export interface ParsedRecordDraft {
  eventName: string;
  athleteName: string;
  mark: string;
  competition: string;
  year: number;
  category: RecordCategory;
  gender: RecordGender;
}

const ATHLETICS_EVENT_PATTERN =
  /\b(\d{2,5}\s*m(?:eters?|etres?)?(?:\s*(?:sprint|run|race|hurdles?|steeplechase|walk))?|\d+\s*km(?:\s*(?:run|walk))?|4\s*[x×]\s*\d+\s*m?(?:\s*relay)?|medley\s*relay|relay|sprint|hurdles?|steeplechase|half\s*marathon|marathon|cross[\s-]*country|race\s*walk|walk|long\s*jump|high\s*jump|triple\s*jump|pole\s*vault|shot\s*put|discus(?:\s*throw)?|javelin(?:\s*throw)?|hammer(?:\s*throw)?|decathlon|heptathlon|pentathlon|tug\s*of\s*war|medley)\b/i;

const ATHLETICS_EVENT_EXTRACT_PATTERN =
  /\b(?:(?:men'?s?|women'?s?|mixed|boys'?|girls'?|open)\s+)?(?:4\s*[x×]\s*\d+\s*m?(?:\s*relay)?|\d{2,5}\s*m(?:eters?|etres?)?(?:\s*(?:sprint|run|race|hurdles?|steeplechase|walk))?|\d+\s*km(?:\s*(?:run|walk))?|medley\s*relay|long\s*jump|high\s*jump|triple\s*jump|pole\s*vault|shot\s*put|discus(?:\s*throw)?|javelin(?:\s*throw)?|hammer(?:\s*throw)?|steeplechase|half\s*marathon|marathon|cross[\s-]*country|race\s*walk|decathlon|heptathlon|pentathlon|hurdles?|relay|sprint)(?:\s+(?:men'?s?|women'?s?|mixed|boys'?|girls'?|open))?\b/i;

const TRACK_DISTANCE_EVENT_PATTERN =
  /^(60|100|110|200|300|400|800|1500|3000|5000|10000)\s*m(?:eters?|etres?)?$/i;

const MARK_PATTERN =
  /^(\d{1,2}:\d{2}(?::\d{2})?(?:\.\d{1,3})?|\d{1,3}(?:\.\d{1,3})?\s*(?:s|sec|secs|seconds?|m|mts?|meters?|metres?|cm|min|mins|pts|points?))$/i;

const INLINE_MARK_PATTERN =
  /\b(\d{1,2}:\d{2}(?::\d{2})?(?:\.\d{1,3})?|\d{1,3}\.\d{1,3}\s*(?:s|sec|secs|m|mts?|cm|min|mins|pts))\b/i;

function isMarkToken(token: string): boolean {
  const clean = token.trim();
  if (TRACK_DISTANCE_EVENT_PATTERN.test(clean)) return false;
  return MARK_PATTERN.test(clean);
}

const RANK_PATTERN =
  /^(?:#?\s*(\d+)(?:st|nd|rd|th)?(?:\s*(?:place|pos(?:ition)?|rank))?|pos(?:ition)?\s*[:.#-]?\s*(\d+)(?:st|nd|rd|th)?|rank\s*[:.#-]?\s*(\d+)(?:st|nd|rd|th)?|(?:first|second|third|fourth|fifth|sixth|seventh|eighth)(?:\s*(?:place|pos(?:ition)?))?|winner|runner[\s-]*up|finalist|participated|participant)$/i;

const INLINE_RANK_PATTERN =
  /\b((?:\d+(?:st|nd|rd|th)\s*(?:place|pos(?:ition)?|rank)?)|(?:pos(?:ition)?|rank)\s*[:.#-]?\s*\d+(?:st|nd|rd|th)?|(?:first|second|third|fourth|fifth|sixth|seventh|eighth)\s*(?:place|pos(?:ition)?)|finalist)\b/i;

function normalizeRankLabel(raw: string): string {
  const clean = raw.trim().toLowerCase();
  if (/^(first|winner|1|1st|#1)\b/.test(clean)) return '1st';
  if (/^(second|runner[\s-]*up|2|2nd|#2)\b/.test(clean)) return '2nd';
  if (/^(third|3|3rd|#3)\b/.test(clean)) return '3rd';
  if (/^(fourth|4|4th|#4)\b/.test(clean)) return '4th';
  if (/^(fifth|5|5th|#5)\b/.test(clean)) return '5th';
  if (/^(sixth|6|6th|#6)\b/.test(clean)) return '6th';
  if (/^(seventh|7|7th|#7)\b/.test(clean)) return '7th';
  if (/^(eighth|8|8th|#8)\b/.test(clean)) return '8th';
  if (/^(finalist|participated|participant)$/.test(clean)) return 'Finalist';
  const match = clean.match(/(\d+)/);
  if (match) {
    const n = Number(match[1]);
    if (n % 100 >= 11 && n % 100 <= 13) return `${n}th`;
    if (n % 10 === 1) return `${n}st`;
    if (n % 10 === 2) return `${n}nd`;
    if (n % 10 === 3) return `${n}rd`;
    return `${n}th`;
  }
  return raw.trim();
}

function detectMedalFromToken(token: string): MedalType | null {
  const clean = token.trim().toLowerCase();
  if (!clean) return null;
  if (/^(🥇|gold(?:\s*(?:medal|medalist|winner))?|g|1st\s*(?:place\s*)?gold)$/.test(clean)) {
    return 'Gold';
  }
  if (/^(🥈|silver(?:\s*(?:medal|medalist|winner))?|s|2nd\s*(?:place\s*)?silver)$/.test(clean)) {
    return 'Silver';
  }
  if (/^(🥉|bronze(?:\s*(?:medal|medalist|winner))?|b|3rd\s*(?:place\s*)?bronze)$/.test(clean)) {
    return 'Bronze';
  }
  if (/^(none|no\s*medal|finalist|participated|participant|-|—|n\/a)$/.test(clean)) {
    return 'None';
  }
  return null;
}

function detectSectionHeader(line: string): { medal: MedalType; rank?: string } | null {
  const clean = line
    .replace(/^[*#_•\-–—\s]+/, '')
    .replace(/[*#:\s]+$/, '')
    .trim()
    .toLowerCase();
  if (/^(🥇\s*)?(?:gold(?:\s+(?:medals?|medalists?|winners?))?|1st\s+(?:place|position))$/.test(clean)) {
    return { medal: 'Gold', rank: '1st' };
  }
  if (/^(🥈\s*)?(?:silver(?:\s+(?:medals?|medalists?|winners?))?|2nd\s+(?:place|position))$/.test(clean)) {
    return { medal: 'Silver', rank: '2nd' };
  }
  if (/^(🥉\s*)?(?:bronze(?:\s+(?:medals?|medalists?|winners?))?|3rd\s+(?:place|position))$/.test(clean)) {
    return { medal: 'Bronze', rank: '3rd' };
  }
  const rankHeader = clean.match(/^(\d+(?:st|nd|rd|th))\s*(?:place|pos(?:ition)?|rank)s?$/);
  if (rankHeader) {
    const r = normalizeRankLabel(rankHeader[1]);
    return { medal: inferMedalFromRank(r), rank: r };
  }
  if (/^(other\s+performances?|finalists?|non[-\s]?medalists?|results?|participants?|performances?)$/.test(clean)) {
    return { medal: 'None' };
  }
  return null;
}

function isSummaryOrTitleLine(line: string): boolean {
  const clean = line.trim().toLowerCase();
  if (!clean) return true;
  if (/^(?:total|summary|overall|medal\s*tally)\b/.test(clean)) return true;
  if (/^\d+\s*(?:gold|silver|bronze)\b/.test(clean)) return true;
  if (/^(?:inter\s*iit|rann[\s-]*neeti|convoquer)\b/.test(clean) && !/[-–—|,:\t]/.test(clean)) {
    return true;
  }
  return false;
}

function isHeaderRow(parts: string[]): boolean {
  const joined = parts.map((p) => p.trim().toLowerCase()).join('|');
  const headerKeywords = [
    'event',
    'athlete',
    'name',
    'player',
    'rank',
    'position',
    'mark',
    'timing',
    'distance',
    'medal',
  ];
  let matches = 0;
  for (const kw of headerKeywords) {
    if (parts.some((p) => p.trim().toLowerCase().includes(kw))) {
      matches++;
    }
  }
  return matches >= 3 || /^event\|athlete/.test(joined) || /^name\|event/.test(joined);
}

const PRESERVED_HYPHEN_WORDS = [
  'runner-up',
  'inter-iit',
  'inter-college',
  'intra-college',
  'cross-country',
  'half-marathon',
  'non-medalist',
  'non-medalists',
  'vice-captain',
  'rann-neeti',
];

function splitTightHyphens(text: string): string[] {
  // Temporarily protect known compound words that contain a hyphen
  let masked = text;
  const placeholders: [string, string][] = [];
  for (let i = 0; i < PRESERVED_HYPHEN_WORDS.length; i++) {
    const word = PRESERVED_HYPHEN_WORDS[i];
    const re = new RegExp(word, 'gi');
    masked = masked.replace(re, (match) => {
      const key = `__HYPH_${i}_${placeholders.length}__`;
      placeholders.push([key, match]);
      return key;
    });
  }

  // Split on en/em dashes or hyphens that separate tokens (not inside numbers like 4-5)
  const parts = masked
    .split(/\s*[–—]\s*|\s+-\s+|\s+-(?=\S)|(?<=\S)-\s+|(?<=[a-zA-Z0-9])-(?=[A-Z0-9])/)
    .map((p) => {
      let restored = p;
      for (const [key, original] of placeholders) {
        restored = restored.replace(key, original);
      }
      return restored.trim();
    })
    .filter(Boolean);

  return parts;
}

function splitLineSmart(line: string): string[] {
  // Strip leading bullets or list numbering like "1.", "2)", "•", "-", "*"
  let cleaned = line
    .trim()
    .replace(/^(?:[•●▪▸►*]+|\d+[.)]\s*|-\s+)/, '')
    .trim();

  // Pull out leading medal emojis as their own token
  let prefixMedal = '';
  const emojiMatch = cleaned.match(/^(🥇|🥈|🥉)\s*/);
  if (emojiMatch) {
    prefixMedal = emojiMatch[1];
    cleaned = cleaned.slice(emojiMatch[0].length).trim();
  }

  let tokens: string[];
  if (cleaned.includes('\t')) {
    tokens = cleaned.split('\t');
  } else if (cleaned.includes('|')) {
    tokens = cleaned.split('|');
  } else if (/\s+[–—-]\s+/.test(cleaned)) {
    tokens = cleaned.split(/\s+[–—-]\s+/);
  } else if (cleaned.includes(',')) {
    // Respect quoted CSV cells
    tokens = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        tokens.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    tokens.push(current);
  } else if (cleaned.includes(':') && !/^\d{1,2}:\d{2}/.test(cleaned)) {
    // e.g. "Shot Put: Rohit Kumar (12.40m) Gold" or "Silver: Rahul Sharma"
    const colonIdx = cleaned.indexOf(':');
    const left = cleaned.slice(0, colonIdx).trim();
    const right = cleaned.slice(colonIdx + 1).trim();
    tokens = [left, ...splitTightHyphens(right)];
  } else {
    const hyphenParts = splitTightHyphens(cleaned);
    tokens = hyphenParts.length >= 2 ? hyphenParts : [cleaned];
  }

  // Expand parenthetical marks/medals/events like "Rohit Kumar (12.40m)" or "Rahul Sharma (Long Jump)"
  const expanded: string[] = [];
  if (prefixMedal) expanded.push(prefixMedal);

  for (const raw of tokens) {
    const t = raw.trim().replace(/^"|"$/g, '').trim();
    if (!t) continue;

    // Extract inline trailing emoji if present
    const trailingEmoji = t.match(/\s*(🥇|🥈|🥉)\s*$/);
    const baseText = trailingEmoji ? t.slice(0, trailingEmoji.index).trim() : t;

    // Split "Event: Athlete" or "Silver: Athlete" if colon wasn't top-level splitter
    if (
      expanded.length === 0 &&
      baseText.includes(':') &&
      !/^\d{1,2}:\d{2}/.test(baseText)
    ) {
      const idx = baseText.indexOf(':');
      const left = baseText.slice(0, idx).trim();
      const right = baseText.slice(idx + 1).trim();
      if (left) expanded.push(left);
      if (right) {
        extractParenthetical(right, expanded);
      }
    } else {
      extractParenthetical(baseText, expanded);
    }

    if (trailingEmoji) expanded.push(trailingEmoji[1]);
  }

  return expanded.map((t) => t.trim()).filter(Boolean);
}

function extractParenthetical(segment: string, out: string[]): void {
  // Recursively pull trailing parentheticals when they contain a mark, medal, rank, or event name.
  // Keep team rosters like "IIT Mandi (Rahul, Aman)" intact.
  const parenMatch = segment.match(/^(.+?)\s*\(([^()]+)\)\s*$/);
  if (parenMatch) {
    const before = parenMatch[1].trim();
    const inside = parenMatch[2].trim();
    if (
      isMarkToken(inside) ||
      detectMedalFromToken(inside) !== null ||
      RANK_PATTERN.test(inside) ||
      (!inside.includes(',') && ATHLETICS_EVENT_PATTERN.test(inside))
    ) {
      if (before) extractParenthetical(before, out);
      out.push(inside);
      return;
    }
  }
  out.push(segment);
}

function inferMedalFromRank(rank: string): MedalType {
  if (rank === '1st') return 'Gold';
  if (rank === '2nd') return 'Silver';
  if (rank === '3rd') return 'Bronze';
  return 'None';
}

function inferRankFromMedal(medal: MedalType): string {
  if (medal === 'Gold') return '1st';
  if (medal === 'Silver') return '2nd';
  if (medal === 'Bronze') return '3rd';
  return 'Finalist';
}

function scoreEventLikelihood(token: string): number {
  let score = 0;
  if (ATHLETICS_EVENT_PATTERN.test(token)) score += 5;
  if (/\d/.test(token)) score += 2;
  if (/\b(men'?s?|women'?s?|mixed|boys|girls|open)\b/i.test(token)) score += 2;
  return score;
}

/**
 * Fallback parser for free-form lines without delimiters, e.g.:
 * - "Rahul Sharma won Silver in 1500m"
 * - "Priya Verma 5000m Silver 18:40.2"
 * - "Aman Kumar 4th position in Long Jump"
 * - "Nikhil (under a Silver: section header)"
 */
function parseFreeformTextToken(
  text: string,
  context: { medal: MedalType | null; rank: string; mark: string }
): {
  eventName: string;
  athleteName: string;
  medal: MedalType | null;
  rank: string;
  mark: string;
} | null {
  let working = text.trim();
  if (!working) return null;

  let medal = context.medal;
  let rank = context.rank;
  let mark = context.mark;

  // 1. Extract inline medal keyword or emoji
  const inlineMedalMatch = working.match(
    /(🥇|🥈|🥉|\b(?:gold|silver|bronze)(?:\s*(?:medal|medalist|winner))?\b)/i
  );
  if (inlineMedalMatch && medal === null) {
    const rawM = inlineMedalMatch[1].toLowerCase();
    if (rawM.includes('gold') || rawM === '🥇') medal = 'Gold';
    else if (rawM.includes('silver') || rawM === '🥈') medal = 'Silver';
    else if (rawM.includes('bronze') || rawM === '🥉') medal = 'Bronze';
    working = working.replace(inlineMedalMatch[0], ' ').trim();
  }

  // 2. Extract inline rank like "4th position", "2nd place", "4th"
  if (!rank) {
    const inlineRankMatch = working.match(INLINE_RANK_PATTERN);
    if (inlineRankMatch) {
      rank = normalizeRankLabel(inlineRankMatch[1]);
      working = working.replace(inlineRankMatch[0], ' ').trim();
    }
  }

  // 3. Extract inline mark like "11.20s", "4:12.5", "5.45m"
  if (!mark) {
    const inlineMarkMatch = working.match(INLINE_MARK_PATTERN);
    if (inlineMarkMatch && !TRACK_DISTANCE_EVENT_PATTERN.test(inlineMarkMatch[1].trim())) {
      mark = inlineMarkMatch[1].trim();
      working = working.replace(inlineMarkMatch[0], ' ').trim();
    }
  }

  // 4. Extract inline athletics event name like "1500m", "Long Jump", "4x100m Relay"
  let eventName = '';
  const eventMatch = working.match(ATHLETICS_EVENT_EXTRACT_PATTERN);
  if (eventMatch) {
    eventName = eventMatch[0].trim();
    working = working.replace(eventMatch[0], ' ').trim();
  }

  // Clean connector words and empty parentheses left behind from natural sentences
  const cleanedName = working
    .replace(/\(\s*\)/g, ' ')
    .replace(/\b(?:won|got|secured|achieved|bagged|finished|came|placed|in|for|at|with|a|the|medal)\b/gi, ' ')
    .replace(/^[\s\-–—:,()]+|[\s\-–—:,()]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (cleanedName && eventName) {
    return { eventName, athleteName: cleanedName, medal, rank, mark };
  }

  // Name-only line when we have a medal/rank/section context (e.g. "Silver: Rahul Sharma" or under "Silver:" header)
  if (cleanedName && !eventName) {
    return { eventName: 'Athletics', athleteName: cleanedName, medal, rank, mark };
  }

  return null;
}

/**
 * Converts any arbitrary line (including skipped plain names) into an EventResultRow
 * so coordinators can include unrecognized lines with one click.
 */
export function buildFallbackRowFromLine(
  line: string,
  defaultMedal: MedalType = 'None'
): EventResultRow {
  const freeform = parseFreeformTextToken(line.replace(/^(?:[•●▪▸►*]+|\d+[.)]\s*|-\s+)/, '').trim(), {
    medal: null,
    rank: '',
    mark: '',
  });
  const finalMedal = freeform?.medal ?? defaultMedal;
  const finalRank = freeform?.rank || inferRankFromMedal(finalMedal);
  return {
    eventName: (freeform?.eventName || 'Athletics').slice(0, 100),
    athleteName: (freeform?.athleteName || line.trim()).slice(0, 120),
    rank: finalRank.slice(0, 30),
    mark: (freeform?.mark || '—').slice(0, 50),
    medal: finalMedal,
  };
}

/**
 * Parses messy pasted text (WhatsApp lists, bullet points, Excel/Sheets TSV/CSV,
 * natural sentences, or section-grouped Gold/Silver/Bronze notes) into clean structured
 * event results, automatic medal counts, and deduplicated participant names.
 */
export function parseMedalsAndResultsText(rawText: string): ParsedMedalBundle {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: EventResultRow[] = [];
  const skippedLines: string[] = [];
  let sectionMedal: MedalType | null = null;
  let sectionRank = '';

  for (const line of lines) {
    const header = detectSectionHeader(line);
    if (header !== null) {
      sectionMedal = header.medal;
      sectionRank = header.rank || '';
      continue;
    }

    if (isSummaryOrTitleLine(line)) {
      skippedLines.push(line);
      continue;
    }

    const tokens = splitLineSmart(line);
    if (tokens.length === 0) {
      continue;
    }
    if (tokens.length >= 2 && isHeaderRow(tokens)) {
      continue;
    }

    let medal: MedalType | null = null;
    let rank = '';
    let mark = '';
    const textTokens: string[] = [];

    for (const token of tokens) {
      const m = detectMedalFromToken(token);
      if (m !== null && medal === null) {
        medal = m;
        continue;
      }
      if (!rank && RANK_PATTERN.test(token)) {
        rank = normalizeRankLabel(token);
        continue;
      }
      if (!mark && isMarkToken(token)) {
        mark = token.trim();
        continue;
      }
      // Check if a single text token ends with a medal word e.g. "Rahul Sharma Gold"
      const trailingMedalMatch = token.match(/^(.+?)\s+(gold|silver|bronze)(?:\s*medal)?$/i);
      if (trailingMedalMatch && medal === null) {
        textTokens.push(trailingMedalMatch[1].trim());
        medal = detectMedalFromToken(trailingMedalMatch[2]);
        continue;
      }
      textTokens.push(token);
    }

    let eventName = '';
    let athleteName = '';

    if (textTokens.length >= 2) {
      // Decide which of the first two text tokens is Event vs Athlete
      eventName = textTokens[0];
      athleteName = textTokens[1];

      const score0 = scoreEventLikelihood(textTokens[0]);
      const score1 = scoreEventLikelihood(textTokens[1]);
      if (score1 > score0) {
        eventName = textTokens[1];
        athleteName = textTokens[0];
      }

      // Any remaining text token might be a mark without units or extra context
      if (!mark && textTokens.length >= 3) {
        const extra = textTokens[2];
        if (/\d/.test(extra)) {
          mark = extra;
        }
      }
    } else if (textTokens.length === 1) {
      // Try smart free-form extraction (e.g., "Rahul Sharma won Silver in 1500m" or "Silver: Rahul Sharma")
      const freeform = parseFreeformTextToken(textTokens[0], { medal, rank, mark });
      const hasContextSignal =
        medal !== null ||
        Boolean(rank) ||
        Boolean(mark) ||
        sectionMedal !== null ||
        Boolean(sectionRank) ||
        Boolean(freeform?.medal) ||
        Boolean(freeform?.rank) ||
        (freeform !== null && freeform.eventName !== 'Athletics');

      if (freeform && freeform.athleteName && hasContextSignal) {
        eventName = freeform.eventName;
        athleteName = freeform.athleteName;
        medal = freeform.medal ?? medal;
        rank = freeform.rank || rank;
        mark = freeform.mark || mark;
      } else {
        skippedLines.push(line);
        continue;
      }
    } else {
      skippedLines.push(line);
      continue;
    }

    const finalMedal: MedalType =
      medal !== null
        ? medal
        : rank
          ? inferMedalFromRank(rank)
          : sectionMedal !== null
            ? sectionMedal
            : 'None';

    const finalRank = rank || (sectionRank && medal === null ? sectionRank : inferRankFromMedal(finalMedal));

    rows.push({
      eventName: eventName.slice(0, 100),
      athleteName: athleteName.slice(0, 120),
      rank: finalRank.slice(0, 30),
      mark: (mark || '—').slice(0, 50),
      medal: finalMedal,
    });
  }

  const tally = recalculateMedalCounts(rows);
  const participants = extractParticipantsFromResults(rows);

  const interIitWinners: InterIitMedalWinner[] = rows
    .filter((r) => r.medal !== 'None')
    .map((r) => ({
      athleteName: r.athleteName,
      eventName: r.eventName,
      medal: r.medal as 'Gold' | 'Silver' | 'Bronze',
      mark: r.mark,
    }));

  const interIitPerformances: InterIitPerformance[] = rows.map((r) => ({
    eventName: r.eventName,
    athleteName: r.athleteName,
    position: r.rank,
    mark: r.mark,
  }));

  return {
    rows,
    goldCount: tally.gold,
    silverCount: tally.silver,
    bronzeCount: tally.bronze,
    participants,
    interIitWinners,
    interIitPerformances,
    skippedLines,
  };
}

export function recalculateMedalCounts(rows: EventResultRow[]): {
  gold: number;
  silver: number;
  bronze: number;
} {
  let gold = 0;
  let silver = 0;
  let bronze = 0;
  for (const r of rows) {
    if (r.medal === 'Gold') gold += 1;
    else if (r.medal === 'Silver') silver += 1;
    else if (r.medal === 'Bronze') bronze += 1;
  }
  return { gold, silver, bronze };
}

export function extractParticipantsFromResults(rows: EventResultRow[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const row of rows) {
    const clean = row.athleteName.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

export function mergeUniqueParticipants(existing: string[], incoming: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...existing, ...incoming]) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out.slice(0, 60);
}

function inferRecordCategory(eventName: string): RecordCategory {
  const lower = eventName.toLowerCase();
  if (/relay|4\s*[x×]/.test(lower)) return 'Relay';
  if (/jump|vault|put|discus|javelin|hammer/.test(lower)) return 'Field';
  if (/decathlon|heptathlon|pentathlon|combined/.test(lower)) return 'Combined';
  return 'Track';
}

function inferRecordGender(text: string): RecordGender {
  const lower = text.toLowerCase();
  if (/\b(women|woman|female|girls)\b/.test(lower)) return 'Women';
  if (/\b(mixed)\b/.test(lower)) return 'Mixed';
  if (/\b(men|man|male|boys)\b/.test(lower)) return 'Men';
  return 'Men';
}

/**
 * Parses pasted lines into Institute Record drafts.
 * Supports: "100m Sprint - Rahul Sharma - 10.95s - Inter IIT 2025" or TSV/CSV rows.
 */
export function parseRecordsText(
  rawText: string,
  defaultYear = new Date().getFullYear()
): { drafts: ParsedRecordDraft[]; skippedLines: string[] } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const drafts: ParsedRecordDraft[] = [];
  const skippedLines: string[] = [];

  for (const line of lines) {
    const tokens = splitLineSmart(line);
    if (tokens.length < 3) {
      skippedLines.push(line);
      continue;
    }
    if (isHeaderRow(tokens)) continue;

    let mark = '';
    let year = defaultYear;
    const textParts: string[] = [];

    for (const token of tokens) {
      if (!mark && isMarkToken(token)) {
        mark = token.trim();
        continue;
      }
      if (/^(20\d{2})$/.test(token.trim())) {
        year = Number(token.trim());
        continue;
      }
      textParts.push(token.trim());
    }

    if (textParts.length < 2 || !mark) {
      // Fallback: positional Event | Athlete | Mark | Competition | Year
      const [ev, ath, mk, comp, yr] = tokens;
      if (!ev || !ath || !mk) {
        skippedLines.push(line);
        continue;
      }
      const parsedYear = yr && /20\d{2}/.test(yr) ? Number(yr.match(/20\d{2}/)![0]) : defaultYear;
      drafts.push({
        eventName: ev.slice(0, 100),
        athleteName: ath.slice(0, 120),
        mark: mk.slice(0, 60),
        competition: (comp || 'IIT Mandi Athletics Meet').slice(0, 160),
        year: parsedYear,
        category: inferRecordCategory(ev),
        gender: inferRecordGender(line),
      });
      continue;
    }

    let eventName = textParts[0];
    let athleteName = textParts[1];
    if (scoreEventLikelihood(textParts[1]) > scoreEventLikelihood(textParts[0])) {
      eventName = textParts[1];
      athleteName = textParts[0];
    }

    let competition = textParts[2] || 'IIT Mandi Athletics Meet';
    const yearInsideComp = competition.match(/\b(20\d{2})\b/);
    if (yearInsideComp) {
      year = Number(yearInsideComp[1]);
    }

    drafts.push({
      eventName: eventName.slice(0, 100),
      athleteName: athleteName.slice(0, 120),
      mark: mark.slice(0, 60),
      competition: competition.slice(0, 160),
      year: Math.min(2100, Math.max(2009, year)),
      category: inferRecordCategory(eventName),
      gender: inferRecordGender(line),
    });
  }

  return { drafts, skippedLines };
}

export function buildRecordPayloadFromDraft(
  draft: ParsedRecordDraft
): Omit<AthleticsRecord, 'id'> {
  return {
    recordType: 'institute-record',
    eventName: draft.eventName,
    category: draft.category,
    gender: draft.gender,
    athleteName: draft.athleteName,
    mark: draft.mark,
    competition: draft.competition,
    year: draft.year,
    notes: '',
    published: true,
    isPlaceholder: false,
  };
}
