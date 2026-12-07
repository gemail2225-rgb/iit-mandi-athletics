import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Eye,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  AnalyticsClickCategory,
  AnalyticsClickRecord,
  AnalyticsDailyRecord,
} from '../../types/athletics';
import { loadSiteAnalytics, resetSiteAnalytics } from '../../services/analyticsService';
import {
  ANALYTICS_CLICK_CATEGORIES,
  computeAnalyticsSummary,
} from '../../utils/analyticsLogic';

type DateRangeOption = 7 | 30 | 'all';

export function AdminAnalyticsPanel() {
  const [daily, setDaily] = useState<AnalyticsDailyRecord[]>([]);
  const [clicks, setClicks] = useState<AnalyticsClickRecord[]>([]);
  const [range, setRange] = useState<DateRangeOption>(30);
  const [categoryFilter, setCategoryFilter] = useState<AnalyticsClickCategory | 'All'>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const fetchStats = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const data = await loadSiteAnalytics();
      setDaily(data.daily);
      setClicks(data.clicks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load site analytics.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchStats(false);
  }, [fetchStats]);

  const summary = useMemo(
    () => computeAnalyticsSummary(daily, clicks, range),
    [daily, clicks, range]
  );

  const filteredClicks = useMemo(
    () =>
      categoryFilter === 'All'
        ? summary.topClicks
        : summary.topClicks.filter((c) => c.category === categoryFilter),
    [summary.topClicks, categoryFilter]
  );

  const maxDailyVisits = useMemo(
    () => Math.max(1, ...summary.dailySeries.map((pt) => pt.totalVisits)),
    [summary.dailySeries]
  );

  const maxClickCount = useMemo(
    () => Math.max(1, ...filteredClicks.map((c) => c.clicks)),
    [filteredClicks]
  );

  const topAction = summary.topClicks[0] ?? null;

  const handleReset = async () => {
    setResetting(true);
    setError(null);
    setStatus(null);
    try {
      await resetSiteAnalytics();
      setDaily([]);
      setClicks([]);
      setConfirmReset(false);
      setStatus('Analytics counters have been cleared.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset analytics.');
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return (
      <div className="border border-[#26262A] bg-[#141416] p-10 text-center">
        <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#A1A1AA]">
          Loading visitor &amp; click analytics…
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header controls */}
      <div className="border border-[#26262A] bg-[#141416] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.16em] text-[#F59E0B]">
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live Public Traffic Insights</span>
          </p>
          <h2 className="font-athletic text-2xl sm:text-3xl font-bold uppercase text-[#F8F7F4] mt-0.5">
            Visitors &amp; Click Activity
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Tracks unique visitors, total site visits, page views, and button clicks (Meet Our Team,
            Inter IIT, Achievements, Instagram, etc.). Signed-in coordinator sessions are excluded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Analytics time range"
            className="inline-flex border border-[#26262A] bg-[#0A0A0B]"
          >
            {(
              [
                { value: 7, label: '7 Days' },
                { value: 30, label: '30 Days' },
                { value: 'all', label: 'All Time' },
              ] as const
            ).map((opt) => {
              const active = range === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setRange(opt.value)}
                  className={`px-3 py-1.5 text-xs font-mono cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#D97706] text-white font-semibold'
                      : 'text-[#A1A1AA] hover:text-[#F8F7F4]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void fetchStats(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#26262A] hover:border-[#F59E0B] bg-[#0A0A0B] text-xs font-mono text-[#D4D4D8] hover:text-[#F59E0B] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#26262A] hover:border-red-500/70 bg-[#0A0A0B] text-xs font-mono text-[#A1A1AA] hover:text-red-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 border border-red-500/50 bg-red-950/30 px-2.5 py-1">
              <span className="text-[11px] font-mono text-red-200">Clear all stats?</span>
              <button
                type="button"
                disabled={resetting}
                onClick={() => void handleReset()}
                className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {resetting ? 'Clearing…' : 'Yes, Reset'}
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={() => setConfirmReset(false)}
                className="px-2 py-0.5 border border-[#3F3F46] text-[#D4D4D8] text-[11px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="border border-red-500/40 bg-red-950/30 p-3.5 text-xs text-red-200">
          {error}
        </div>
      )}
      {status && (
        <p role="status" className="border border-emerald-500/40 bg-emerald-950/30 p-3.5 text-xs text-emerald-200">
          {status}
        </p>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-[#26262A] bg-[#141416] p-5">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
            <span>Unique Visitors</span>
            <Users className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <p className="font-athletic text-5xl font-extrabold tabular-nums text-[#F8F7F4] mt-3 leading-none">
            {summary.uniqueVisitors.toLocaleString()}
          </p>
          <p className="text-xs font-mono text-[#71717A] mt-2">
            Today: <span className="text-[#F59E0B]">{summary.todayUniqueVisitors}</span> new
          </p>
        </div>

        <div className="border border-[#26262A] bg-[#141416] p-5">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
            <span>Total Visits</span>
            <Eye className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <p className="font-athletic text-5xl font-extrabold tabular-nums text-[#F8F7F4] mt-3 leading-none">
            {summary.totalVisits.toLocaleString()}
          </p>
          <p className="text-xs font-mono text-[#71717A] mt-2">
            Today: <span className="text-[#F8F7F4]">{summary.todayVisits}</span> · Returning:{' '}
            <span className="text-[#D4D4D8]">{summary.returningVisits}</span>
          </p>
        </div>

        <div className="border border-[#26262A] bg-[#141416] p-5">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
            <span>Total Button Clicks</span>
            <MousePointerClick className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          <p className="font-athletic text-5xl font-extrabold tabular-nums text-[#F8F7F4] mt-3 leading-none">
            {summary.totalClicks.toLocaleString()}
          </p>
          <p className="text-xs font-mono text-[#71717A] mt-2">
            Today: <span className="text-[#F8F7F4]">{summary.todayClicks}</span> · Avg{' '}
            <span className="text-[#D4D4D8]">{summary.avgClicksPerVisit}</span>/visit
          </p>
        </div>

        <div className="border border-[#F59E0B]/40 bg-[#141416] p-5">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#F59E0B]">
            <span>Most Clicked</span>
            <TrendingUp className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
          </div>
          {topAction ? (
            <>
              <p className="font-athletic text-2xl sm:text-3xl font-extrabold uppercase text-[#F8F7F4] mt-3 leading-tight line-clamp-2">
                {topAction.label}
              </p>
              <p className="text-xs font-mono text-[#A1A1AA] mt-2">
                <span className="text-[#F59E0B] font-semibold">{topAction.clicks}</span> clicks (
                {topAction.sharePct}% of all clicks)
              </p>
            </>
          ) : (
            <>
              <p className="font-athletic text-2xl font-bold uppercase text-[#71717A] mt-3">
                Waiting for clicks
              </p>
              <p className="text-xs font-mono text-[#71717A] mt-2">
                Open the public site in an incognito window to test live tracking.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Daily Trend Chart + Page Views Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 border border-[#26262A] bg-[#141416] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262A]">
            <div>
              <h3 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
                Daily Visitor Trend
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                Last {summary.dailySeries.length} days · Total Visits vs New Unique Visitors
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#D97706] inline-block" />
                <span>Total Visits</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#F8F7F4] inline-block" />
                <span>Unique</span>
              </span>
            </div>
          </div>

          <div className="pt-2 overflow-x-auto">
            <div className={summary.dailySeries.length > 7 ? 'min-w-[460px]' : ''}>
              <div
                className={`grid ${
                  summary.dailySeries.length === 7
                    ? 'grid-cols-7'
                    : 'grid-cols-[repeat(14,minmax(0,1fr))]'
                } gap-1.5 items-end h-44 border-b border-[#26262A] pb-2`}
              >
                {summary.dailySeries.map((pt) => {
                  const totalHeightPct =
                    pt.totalVisits > 0
                      ? Math.max(8, Math.round((pt.totalVisits / maxDailyVisits) * 100))
                      : 2;
                  const uniqueHeightPct =
                    pt.uniqueVisitors > 0
                      ? Math.max(6, Math.round((pt.uniqueVisitors / maxDailyVisits) * 100))
                      : 0;
                  return (
                    <div
                      key={pt.date}
                      title={`${pt.shortLabel}: ${pt.totalVisits} visits, ${pt.uniqueVisitors} unique, ${pt.totalClicks} clicks`}
                      className="h-full flex flex-col justify-end items-center gap-1 group"
                    >
                      <span className="text-[10px] font-mono text-[#71717A] group-hover:text-[#F59E0B] tabular-nums">
                        {pt.totalVisits > 0 ? pt.totalVisits : ''}
                      </span>
                      <div className="w-full flex items-end justify-center gap-0.5 h-32">
                        <div
                          style={{ height: `${totalHeightPct}%` }}
                          className={`w-1/2 transition-colors ${
                            pt.totalVisits > 0
                              ? 'bg-[#D97706] group-hover:bg-[#F59E0B]'
                              : 'bg-[#26262A]'
                          }`}
                        />
                        <div
                          style={{ height: `${uniqueHeightPct}%` }}
                          className="w-1/2 bg-[#F8F7F4]/85"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div
                className={`grid ${
                  summary.dailySeries.length === 7
                    ? 'grid-cols-7'
                    : 'grid-cols-[repeat(14,minmax(0,1fr))]'
                } gap-1.5 pt-2`}
              >
                {summary.dailySeries.map((pt) => (
                  <p
                    key={`${pt.date}-lbl`}
                    className="text-[10px] font-mono text-[#71717A] text-center truncate"
                  >
                    {pt.shortLabel}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 border border-[#26262A] bg-[#141416] p-6 space-y-5">
          <div className="pb-3 border-b border-[#26262A]">
            <h3 className="font-athletic text-2xl font-bold uppercase text-[#F8F7F4]">
              Page Views Breakdown
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Total public page views ({summary.totalPageViews.toLocaleString()})
            </p>
          </div>

          <div className="space-y-4">
            {summary.pageBreakdown.map((pg) => (
              <div key={pg.pageKey} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F8F7F4]">{pg.label}</span>
                  <span className="font-mono text-[#A1A1AA] tabular-nums">
                    <span className="text-[#F59E0B] font-semibold">{pg.views.toLocaleString()}</span>{' '}
                    ({pg.sharePct}%)
                  </span>
                </div>
                <div className="h-2 w-full bg-[#0A0A0B] border border-[#26262A] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(pg.views > 0 ? 4 : 0, pg.sharePct)}%` }}
                    className="h-full bg-[#D97706]"
                  />
                </div>
              </div>
            ))}
          </div>

          {summary.categoryBreakdown.some((c) => c.clicks > 0) && (
            <div className="pt-4 border-t border-[#26262A] space-y-2.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#A1A1AA]">
                Clicks by Area
              </p>
              <div className="grid grid-cols-2 gap-2">
                {summary.categoryBreakdown
                  .filter((c) => c.clicks > 0)
                  .map((cat) => (
                    <div
                      key={cat.category}
                      className="border border-[#26262A] bg-[#0A0A0B] px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <span className="text-xs text-[#D4D4D8] truncate">{cat.category}</span>
                      <span className="text-xs font-mono text-[#F59E0B] tabular-nums shrink-0">
                        {cat.clicks}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Detailed Button & Link Clicks Table */}
      <section className="border border-[#26262A] bg-[#141416] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#26262A]">
          <div>
            <h3 className="font-athletic text-2xl sm:text-3xl font-bold uppercase text-[#F8F7F4]">
              What Visitors Clicked On
            </h3>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Ranked list of every hero button, navigation link, section CTA, social link, and filter
              clicked on the public website.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['All', ...ANALYTICS_CLICK_CATEGORIES] as const).map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 text-[11px] font-mono border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#D97706] border-[#D97706] text-white font-semibold'
                      : 'bg-[#0A0A0B] border-[#26262A] text-[#A1A1AA] hover:border-[#F59E0B] hover:text-[#F8F7F4]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {filteredClicks.length === 0 ? (
          <div className="border border-dashed border-[#26262A] bg-[#0A0A0B] p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-[#F8F7F4]">No clicks recorded in this view yet.</p>
            <p className="text-xs text-[#A1A1AA] max-w-md mx-auto">
              As public visitors click buttons like “Meet Our Team”, “Inter IIT Legacy”, navigation
              links, or your Instagram handle, their click counts will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#26262A]">
            {filteredClicks.map((item, idx) => {
              const barPct = Math.max(4, Math.round((item.clicks / maxClickCount) * 100));
              return (
                <div key={item.id} className="py-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono text-[#71717A] w-7 shrink-0 tabular-nums">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F8F7F4] truncate">
                          {item.label}
                        </p>
                        <p className="text-[11px] font-mono text-[#71717A]">
                          {item.category}
                          {item.lastClickedDate ? ` · Last click ${item.lastClickedDate}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <span className="text-base font-bold text-[#F59E0B]">
                        {item.clicks.toLocaleString()}
                      </span>
                      <span className="text-xs text-[#A1A1AA] ml-1.5">
                        ({item.sharePct}%)
                      </span>
                    </div>
                  </div>
                  <div className="pl-10">
                    <div className="h-1.5 w-full bg-[#0A0A0B] overflow-hidden">
                      <div style={{ width: `${barPct}%` }} className="h-full bg-[#D97706]" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
