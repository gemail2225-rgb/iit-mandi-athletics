import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeUniqueParticipants,
  parseMedalsAndResultsText,
  parseRecordsText,
  recalculateMedalCounts,
} from './medalTextParser';

test('parses WhatsApp bullet lists, emojis, and flexible column order accurately', () => {
  const text = `
    1. 100m - Rahul Sharma - 11.20s - Gold
    2. Priya Verma - Long Jump - 5.45m - Silver
    🥇 4x100m Relay - IIT Mandi Men (Rahul, Aman, Vikash, Dev) - 43.8s
    • Shot Put: Rohit Kumar (12.40m) - Bronze
    High Jump | Karan Patel | 1.82m | 4th
  `;

  const parsed = parseMedalsAndResultsText(text);
  assert.equal(parsed.rows.length, 5);
  assert.equal(parsed.goldCount, 2);
  assert.equal(parsed.silverCount, 1);
  assert.equal(parsed.bronzeCount, 1);
  assert.equal(parsed.interIitWinners.length, 4);
  assert.equal(parsed.interIitPerformances.length, 5);

  assert.equal(parsed.rows[0].eventName, '100m');
  assert.equal(parsed.rows[0].athleteName, 'Rahul Sharma');
  assert.equal(parsed.rows[0].mark, '11.20s');
  assert.equal(parsed.rows[0].medal, 'Gold');
  assert.equal(parsed.rows[0].rank, '1st');

  // Reversed order ("Priya Verma - Long Jump") should detect Long Jump as event
  assert.equal(parsed.rows[1].eventName, 'Long Jump');
  assert.equal(parsed.rows[1].athleteName, 'Priya Verma');
  assert.equal(parsed.rows[1].medal, 'Silver');

  // Non-medal finalist
  assert.equal(parsed.rows[4].medal, 'None');
  assert.equal(parsed.rows[4].rank, '4th');
});

test('parses section-grouped Gold / Silver / Bronze WhatsApp summaries', () => {
  const text = `
    Gold:
    100m - Aarav Mehta (11.08s)
    Javelin Throw - Kabir Singh - 54.20m

    Silver Medals:
    800m - Ananya Verma - 2:22.4

    Bronze:
    Triple Jump - Devansh - 13.45m
  `;

  const parsed = parseMedalsAndResultsText(text);
  assert.equal(parsed.rows.length, 4);
  assert.equal(parsed.goldCount, 2);
  assert.equal(parsed.silverCount, 1);
  assert.equal(parsed.bronzeCount, 1);
  assert.equal(parsed.participants.length, 4);
});

test('parses Excel/Google Sheets TSV and CSV with header skipping', () => {
  const tsv = [
    'Event\tAthlete\tRank\tTiming\tMedal',
    '200m\tAman Gupta\t1st\t22.40s\tGold',
    '400m\tRiya Joshi\t2nd\t59.10s\tSilver',
    '1500m\tSaurabh Kumar\t5th\t4:18.2\tNone',
  ].join('\n');

  const parsed = parseMedalsAndResultsText(tsv);
  assert.equal(parsed.rows.length, 3);
  assert.deepEqual(recalculateMedalCounts(parsed.rows), { gold: 1, silver: 1, bronze: 0 });
  assert.deepEqual(
    mergeUniqueParticipants(['Aman Gupta'], parsed.participants),
    ['Aman Gupta', 'Riya Joshi', 'Saurabh Kumar']
  );
});

test('parses pasted Institute Records text into structured drafts', () => {
  const raw = `
    100m Sprint Men - Rahul Sharma - 10.95s - Inter IIT 2025
    Long Jump Women | Priya Verma | 5.62m | Rann-Neeti | 2024
  `;

  const { drafts, skippedLines } = parseRecordsText(raw, 2026);
  assert.equal(skippedLines.length, 0);
  assert.equal(drafts.length, 2);
  assert.equal(drafts[0].category, 'Track');
  assert.equal(drafts[0].gender, 'Men');
  assert.equal(drafts[0].year, 2025);
  assert.equal(drafts[1].category, 'Field');
  assert.equal(drafts[1].gender, 'Women');
  assert.equal(drafts[1].year, 2024);
});

test('parses freeform txt lines, tight hyphens, natural sentences, 4th position, and name-only section lines', () => {
  const messyTxt = `
    Nikhil Sharma 1500m Silver
    Priya Verma won Silver medal in High Jump
    Aman Kumar-800m-4th position
    Silver:
    Rohit Negi
    4th Position:
    Karan Thakur (Long Jump)
  `;

  const parsed = parseMedalsAndResultsText(messyTxt);
  assert.equal(parsed.skippedLines.length, 0);
  assert.equal(parsed.rows.length, 5);

  assert.equal(parsed.rows[0].athleteName, 'Nikhil Sharma');
  assert.equal(parsed.rows[0].eventName, '1500m');
  assert.equal(parsed.rows[0].medal, 'Silver');

  assert.equal(parsed.rows[1].athleteName, 'Priya Verma');
  assert.equal(parsed.rows[1].eventName, 'High Jump');
  assert.equal(parsed.rows[1].medal, 'Silver');

  assert.equal(parsed.rows[2].athleteName, 'Aman Kumar');
  assert.equal(parsed.rows[2].eventName, '800m');
  assert.equal(parsed.rows[2].rank, '4th');
  assert.equal(parsed.rows[2].medal, 'None');

  assert.equal(parsed.rows[3].athleteName, 'Rohit Negi');
  assert.equal(parsed.rows[3].medal, 'Silver');

  assert.equal(parsed.rows[4].athleteName, 'Karan Thakur');
  assert.equal(parsed.rows[4].eventName, 'Long Jump');
  assert.equal(parsed.rows[4].rank, '4th');
  assert.equal(parsed.rows[4].medal, 'None');
});

