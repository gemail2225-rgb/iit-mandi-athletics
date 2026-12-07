import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_GENDERED_ATHLETICS_EVENTS,
  ATHLETICS_EVENT_GROUPS,
  formatEventDateRange,
  formatTeamYearOrBatch,
  getInterIitEditionLabelForYear,
  inferCategoryForStandardEvent,
  MANUAL_PROGRAM_OPTION,
  parseLabelToIsoDates,
  parseTeamYearOrBatch,
} from './adminOptions';

test('formatEventDateRange formats single day, same-month range, and cross-month range cleanly', () => {
  assert.deepEqual(formatEventDateRange('2026-10-14'), {
    label: '14 Oct 2026',
    year: 2026,
  });
  assert.deepEqual(formatEventDateRange('2026-10-14', '2026-10-16'), {
    label: '14–16 Oct 2026',
    year: 2026,
  });
  assert.deepEqual(formatEventDateRange('2026-10-30', '2026-11-02'), {
    label: '30 Oct – 2 Nov 2026',
    year: 2026,
  });
});

test('parseLabelToIsoDates round-trips formatted event dates accurately', () => {
  assert.deepEqual(parseLabelToIsoDates('14–16 Oct 2026', 2026), {
    startIso: '2026-10-14',
    endIso: '2026-10-16',
  });
  assert.deepEqual(parseLabelToIsoDates('14 Oct 2026', 2026), {
    startIso: '2026-10-14',
    endIso: '',
  });
  assert.deepEqual(parseLabelToIsoDates('30 Oct – 2 Nov 2026', 2026), {
    startIso: '2026-10-30',
    endIso: '2026-11-02',
  });
});

test('Inter IIT edition label and standard event category inference work deterministically', () => {
  assert.equal(getInterIitEditionLabelForYear(2024), '57th Edition');
  assert.equal(getInterIitEditionLabelForYear(2025), '58th Edition');
  assert.equal(getInterIitEditionLabelForYear(2026), '59th Edition');

  assert.equal(inferCategoryForStandardEvent('100m Sprint'), 'Track');
  assert.equal(inferCategoryForStandardEvent('Long Jump'), 'Field');
  assert.equal(inferCategoryForStandardEvent('4×100m Relay'), 'Relay');
  assert.equal(inferCategoryForStandardEvent('Decathlon'), 'Combined');
});

test('ATHLETICS_EVENT_GROUPS includes Men and Women Track, Field, and Relay events without duplicates', () => {
  assert.ok(ATHLETICS_EVENT_GROUPS.length >= 5);
  assert.ok(ALL_GENDERED_ATHLETICS_EVENTS.includes('1500m (Men)'));
  assert.ok(ALL_GENDERED_ATHLETICS_EVENTS.includes('1500m (Women)'));
  assert.ok(ALL_GENDERED_ATHLETICS_EVENTS.includes('100m (Men)'));
  assert.ok(ALL_GENDERED_ATHLETICS_EVENTS.includes('100m (Women)'));
  assert.ok(ALL_GENDERED_ATHLETICS_EVENTS.includes('4×400m Mixed Relay'));
  assert.ok(ALL_GENDERED_ATHLETICS_EVENTS.includes('Long Jump (Women)'));
  assert.equal(
    new Set(ALL_GENDERED_ATHLETICS_EVENTS).size,
    ALL_GENDERED_ATHLETICS_EVENTS.length
  );
});

test('formatTeamYearOrBatch and parseTeamYearOrBatch stay synced across programs, dual degrees, coaching staff, and manual custom entries', () => {
  assert.equal(formatTeamYearOrBatch('B.Tech', 2027), 'B.Tech 2027');
  assert.equal(formatTeamYearOrBatch('B.Tech-M.Tech Dual', 2028), 'B.Tech-M.Tech Dual 2028');
  assert.equal(formatTeamYearOrBatch('Coaching Staff', 2027), 'Coaching Staff');
  assert.equal(formatTeamYearOrBatch('', 2027), 'B.Tech 2027');
  assert.equal(formatTeamYearOrBatch(MANUAL_PROGRAM_OPTION, 2027, '  MBA 2026  '), 'MBA 2026');

  assert.deepEqual(parseTeamYearOrBatch('B.Tech 2027', 2026), {
    program: 'B.Tech',
    batchYear: 2027,
    manualValue: '',
  });
  assert.deepEqual(parseTeamYearOrBatch('B.Tech-M.Tech Dual 2028', 2026), {
    program: 'B.Tech-M.Tech Dual',
    batchYear: 2028,
    manualValue: '',
  });
  assert.deepEqual(parseTeamYearOrBatch('M.Tech 2026', 2027), {
    program: 'M.Tech',
    batchYear: 2026,
    manualValue: '',
  });
  assert.deepEqual(parseTeamYearOrBatch('Coaching Staff', 2027), {
    program: 'Coaching Staff',
    batchYear: 2027,
    manualValue: '',
  });
  assert.deepEqual(parseTeamYearOrBatch('MBA 2026', 2027), {
    program: MANUAL_PROGRAM_OPTION,
    batchYear: 2026,
    manualValue: 'MBA 2026',
  });
  assert.deepEqual(parseTeamYearOrBatch('I-PhD Scholar', 2027), {
    program: MANUAL_PROGRAM_OPTION,
    batchYear: 2027,
    manualValue: 'I-PhD Scholar',
  });
  assert.deepEqual(parseTeamYearOrBatch('', 2027), {
    program: 'B.Tech',
    batchYear: 2027,
    manualValue: '',
  });
});
