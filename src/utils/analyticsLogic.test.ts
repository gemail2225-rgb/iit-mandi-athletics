import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnalyticsSummary,
  getLocalIsoDate,
  isTrackablePublicPage,
  resolveVisitorIdentity,
  sanitizeAnalyticsTargetId,
  type StorageLike,
} from './analyticsLogic';
import type { AnalyticsClickRecord, AnalyticsDailyRecord } from '../types/athletics';

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
  };
}

test('resolveVisitorIdentity distinguishes first-time unique visitors, returning sessions, and same-tab reloads', () => {
  const local = makeMemoryStorage();
  const tab1 = makeMemoryStorage();

  // First visit ever on this browser
  const first = resolveVisitorIdentity(local, tab1);
  assert.equal(first.isNewSessionVisit, true);
  assert.equal(first.isNewUniqueVisitor, true);
  assert.match(first.visitorId, /^v_[a-z0-9]{16}$/);

  // Same-tab reload should not recount visit or unique visitor
  const reload = resolveVisitorIdentity(local, tab1);
  assert.equal(reload.isNewSessionVisit, false);
  assert.equal(reload.isNewUniqueVisitor, false);
  assert.equal(reload.visitorId, first.visitorId);

  // Returning visitor in a brand-new tab/day counts as total visit, not new unique visitor
  const tab2 = makeMemoryStorage();
  const returning = resolveVisitorIdentity(local, tab2);
  assert.equal(returning.isNewSessionVisit, true);
  assert.equal(returning.isNewUniqueVisitor, false);
  assert.equal(returning.visitorId, first.visitorId);
});

test('sanitizeAnalyticsTargetId and isTrackablePublicPage enforce safe IDs and exclude admin routes', () => {
  assert.equal(sanitizeAnalyticsTargetId('Hero: Meet Our Team!'), 'hero-meet-our-team');
  assert.equal(sanitizeAnalyticsTargetId('   '), 'site-click');
  assert.equal(isTrackablePublicPage('home'), true);
  assert.equal(isTrackablePublicPage('team'), true);
  assert.equal(isTrackablePublicPage('admin'), false);
  assert.equal(getLocalIsoDate(new Date(2026, 11, 6)), '2026-12-06');
});

test('computeAnalyticsSummary aggregates unique visitors, total visits, page views, and ranked clicks accurately', () => {
  const anchor = new Date(2026, 11, 6); // 2026-12-06
  const daily: AnalyticsDailyRecord[] = [
    {
      id: '2026-12-05',
      date: '2026-12-05',
      totalVisits: 25,
      uniqueVisitors: 18,
      totalClicks: 40,
      pageHome: 20,
      pageInterIit: 12,
      pageAchievements: 6,
      pageTeam: 15,
    },
    {
      id: '2026-12-06',
      date: '2026-12-06',
      totalVisits: 15,
      uniqueVisitors: 10,
      totalClicks: 22,
      pageHome: 14,
      pageInterIit: 9,
      pageAchievements: 4,
      pageTeam: 11,
    },
  ];
  const clicks: AnalyticsClickRecord[] = [
    {
      id: 'hero-meet-our-team',
      targetId: 'hero-meet-our-team',
      label: 'Hero: Meet Our Team',
      category: 'Hero CTA',
      destination: 'team',
      clicks: 24,
      lastClickedDate: '2026-12-06',
    },
    {
      id: 'hero-inter-iit',
      targetId: 'hero-inter-iit',
      label: 'Hero: Inter IIT Legacy',
      category: 'Hero CTA',
      destination: 'inter-iit',
      clicks: 16,
      lastClickedDate: '2026-12-06',
    },
    {
      id: 'footer-instagram',
      targetId: 'footer-instagram',
      label: 'Footer: Instagram',
      category: 'Social & Contact',
      destination: 'external',
      clicks: 10,
      lastClickedDate: '2026-12-05',
    },
  ];

  const summary = computeAnalyticsSummary(daily, clicks, 7, anchor);
  assert.equal(summary.totalVisits, 40);
  assert.equal(summary.uniqueVisitors, 28);
  assert.equal(summary.returningVisits, 12);
  assert.equal(summary.todayVisits, 15);
  assert.equal(summary.todayUniqueVisitors, 10);
  assert.equal(summary.topClicks[0].label, 'Hero: Meet Our Team');
  assert.equal(summary.topClicks[0].sharePct, 48);
  assert.equal(summary.pageBreakdown[0].pageKey, 'home');
  assert.equal(summary.dailySeries.length, 7);
  assert.equal(summary.dailySeries[6].date, '2026-12-06');
  assert.equal(summary.dailySeries[6].totalVisits, 15);
});
