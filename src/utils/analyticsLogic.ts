import type {
  AnalyticsClickCategory,
  AnalyticsClickRecord,
  AnalyticsDailyRecord,
  PageKey,
} from '../types/athletics';

export const VISITOR_ID_STORAGE_KEY = 'iitmandi_athletics_vid';
export const SESSION_VISIT_STORAGE_KEY = 'iitmandi_athletics_visit_recorded';

export const ANALYTICS_CLICK_CATEGORIES: readonly AnalyticsClickCategory[] = [
  'Hero CTA',
  'Navigation',
  'Homepage Section',
  'Social & Contact',
  'Content & Filters',
] as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Formats a Date into local YYYY-MM-DD for daily analytics bucketing.
 */
export function getLocalIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isTrackablePublicPage(page: PageKey): boolean {
  return page !== 'admin';
}

export function sanitizeAnalyticsTargetId(raw: string): string {
  const clean = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 76);
  if (clean.length >= 2) return clean;
  return 'site-click';
}

export function generateAnonymousVisitorId(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 16; i += 1) {
    token += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `v_${token}`;
}

/**
 * Resolves whether the current browser visit is a new tab session visit and/or a
 * first-time unique visitor, using anonymous localStorage/sessionStorage tokens only.
 */
export function resolveVisitorIdentity(
  persistentStorage: StorageLike | null,
  sessionStorageRef: StorageLike | null
): {
  visitorId: string;
  isNewUniqueVisitor: boolean;
  isNewSessionVisit: boolean;
} {
  let isNewSessionVisit = true;
  if (sessionStorageRef) {
    try {
      if (sessionStorageRef.getItem(SESSION_VISIT_STORAGE_KEY) === '1') {
        isNewSessionVisit = false;
      } else {
        sessionStorageRef.setItem(SESSION_VISIT_STORAGE_KEY, '1');
      }
    } catch {
      // Storage disabled — treat as a single visit
    }
  }

  let visitorId = '';
  let isNewUniqueVisitor = false;
  if (persistentStorage) {
    try {
      const existing = persistentStorage.getItem(VISITOR_ID_STORAGE_KEY);
      if (existing && /^v_[a-z0-9]{8,32}$/.test(existing)) {
        visitorId = existing;
        isNewUniqueVisitor = false;
      } else {
        visitorId = generateAnonymousVisitorId();
        persistentStorage.setItem(VISITOR_ID_STORAGE_KEY, visitorId);
        isNewUniqueVisitor = true;
      }
    } catch {
      visitorId = generateAnonymousVisitorId();
      isNewUniqueVisitor = isNewSessionVisit;
    }
  } else {
    visitorId = generateAnonymousVisitorId();
    isNewUniqueVisitor = isNewSessionVisit;
  }

  return {
    visitorId,
    isNewUniqueVisitor: isNewSessionVisit && isNewUniqueVisitor,
    isNewSessionVisit,
  };
}

export interface PageBreakdownItem {
  pageKey: Exclude<PageKey, 'admin'>;
  label: string;
  views: number;
  sharePct: number;
}

export interface ClickRankedItem extends AnalyticsClickRecord {
  sharePct: number;
}

export interface CategoryClickSummary {
  category: AnalyticsClickCategory;
  clicks: number;
  sharePct: number;
}

export interface DailySeriesPoint {
  date: string;
  shortLabel: string;
  totalVisits: number;
  uniqueVisitors: number;
  totalClicks: number;
}

export interface AnalyticsSummary {
  totalVisits: number;
  uniqueVisitors: number;
  returningVisits: number;
  totalClicks: number;
  avgClicksPerVisit: number;
  todayVisits: number;
  todayUniqueVisitors: number;
  todayClicks: number;
  totalPageViews: number;
  pageBreakdown: PageBreakdownItem[];
  topClicks: ClickRankedItem[];
  categoryBreakdown: CategoryClickSummary[];
  dailySeries: DailySeriesPoint[];
}

function formatShortDateLabel(isoDate: string): string {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(isoDate)) return isoDate;
  const [, monthStr, dayStr] = isoDate.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthIdx = Number(monthStr) - 1;
  return `${Number(dayStr)} ${months[monthIdx] || monthStr}`;
}

function getLastNDates(days: number, anchorDate: Date): string[] {
  const result: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const d = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - offset);
    result.push(getLocalIsoDate(d));
  }
  return result;
}

export function computeAnalyticsSummary(
  dailyRecords: AnalyticsDailyRecord[],
  clickRecords: AnalyticsClickRecord[],
  rangeDays: 7 | 30 | 'all' = 30,
  now = new Date()
): AnalyticsSummary {
  const todayIso = getLocalIsoDate(now);
  const cutoffIso =
    rangeDays === 'all'
      ? null
      : getLocalIsoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (rangeDays - 1)));

  const filteredDaily = dailyRecords.filter((rec) => !cutoffIso || rec.date >= cutoffIso);

  let totalVisits = 0;
  let uniqueVisitors = 0;
  let totalClicksFromDaily = 0;
  let pageHome = 0;
  let pageInterIit = 0;
  let pageAchievements = 0;
  let pageTeam = 0;

  const dailyByDate = new Map<string, AnalyticsDailyRecord>();
  for (const rec of dailyRecords) {
    dailyByDate.set(rec.date, rec);
  }

  for (const rec of filteredDaily) {
    totalVisits += Math.max(0, Number(rec.totalVisits) || 0);
    uniqueVisitors += Math.max(0, Number(rec.uniqueVisitors) || 0);
    totalClicksFromDaily += Math.max(0, Number(rec.totalClicks) || 0);
    pageHome += Math.max(0, Number(rec.pageHome) || 0);
    pageInterIit += Math.max(0, Number(rec.pageInterIit) || 0);
    pageAchievements += Math.max(0, Number(rec.pageAchievements) || 0);
    pageTeam += Math.max(0, Number(rec.pageTeam) || 0);
  }

  const returningVisits = Math.max(0, totalVisits - uniqueVisitors);
  const todayRecord = dailyByDate.get(todayIso);

  const sortedClicksRaw = [...clickRecords]
    .filter((c) => (Number(c.clicks) || 0) > 0)
    .sort((a, b) => b.clicks - a.clicks || a.label.localeCompare(b.label));

  const sumClickRecords = sortedClicksRaw.reduce((sum, c) => sum + (Number(c.clicks) || 0), 0);
  const totalClicks = rangeDays === 'all' ? Math.max(totalClicksFromDaily, sumClickRecords) : totalClicksFromDaily;

  const topClicks: ClickRankedItem[] = sortedClicksRaw.map((c) => ({
    ...c,
    sharePct: sumClickRecords > 0 ? Math.round((c.clicks / sumClickRecords) * 100) : 0,
  }));

  const categoryTotals = new Map<AnalyticsClickCategory, number>();
  for (const cat of ANALYTICS_CLICK_CATEGORIES) {
    categoryTotals.set(cat, 0);
  }
  for (const c of sortedClicksRaw) {
    categoryTotals.set(c.category, (categoryTotals.get(c.category) || 0) + c.clicks);
  }

  const categoryBreakdown: CategoryClickSummary[] = ANALYTICS_CLICK_CATEGORIES.map((category) => {
    const clicks = categoryTotals.get(category) || 0;
    return {
      category,
      clicks,
      sharePct: sumClickRecords > 0 ? Math.round((clicks / sumClickRecords) * 100) : 0,
    };
  }).sort((a, b) => b.clicks - a.clicks);

  const totalPageViews = pageHome + pageInterIit + pageAchievements + pageTeam;
  const pageBreakdown: PageBreakdownItem[] = (
    [
      { pageKey: 'home', label: 'Home', views: pageHome },
      { pageKey: 'inter-iit', label: 'Inter IIT', views: pageInterIit },
      { pageKey: 'achievements', label: 'Achievements', views: pageAchievements },
      { pageKey: 'team', label: 'Our Team', views: pageTeam },
    ] as const
  )
    .map((p) => ({
      ...p,
      sharePct: totalPageViews > 0 ? Math.round((p.views / totalPageViews) * 100) : 0,
    }))
    .sort((a, b) => b.views - a.views);

  const chartDays = rangeDays === 7 ? 7 : 14;
  const seriesDates = getLastNDates(chartDays, now);
  const dailySeries: DailySeriesPoint[] = seriesDates.map((date) => {
    const rec = dailyByDate.get(date);
    return {
      date,
      shortLabel: formatShortDateLabel(date),
      totalVisits: rec ? Math.max(0, Number(rec.totalVisits) || 0) : 0,
      uniqueVisitors: rec ? Math.max(0, Number(rec.uniqueVisitors) || 0) : 0,
      totalClicks: rec ? Math.max(0, Number(rec.totalClicks) || 0) : 0,
    };
  });

  return {
    totalVisits,
    uniqueVisitors,
    returningVisits,
    totalClicks,
    avgClicksPerVisit: totalVisits > 0 ? Number((totalClicks / totalVisits).toFixed(1)) : 0,
    todayVisits: todayRecord ? Math.max(0, Number(todayRecord.totalVisits) || 0) : 0,
    todayUniqueVisitors: todayRecord ? Math.max(0, Number(todayRecord.uniqueVisitors) || 0) : 0,
    todayClicks: todayRecord ? Math.max(0, Number(todayRecord.totalClicks) || 0) : 0,
    totalPageViews,
    pageBreakdown,
    topClicks,
    categoryBreakdown,
    dailySeries,
  };
}
