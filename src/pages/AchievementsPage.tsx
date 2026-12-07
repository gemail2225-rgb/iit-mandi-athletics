import { useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, Camera, MapPin, Trophy } from 'lucide-react';
import { useAthleticsData } from '../context/AthleticsDataContext';
import type { AthleticsEvent, GalleryPhoto } from '../types/athletics';
import {
  computeEventsMedalTally,
  filterEvents,
  getAvailableEventYears,
} from '../utils/athleticsLogic';
import { MediaImage } from '../components/MediaImage';
import { EventDetailView } from '../components/EventDetailView';

interface AchievementsPageProps {
  selectedEvent: AthleticsEvent | null;
  onSelectEvent: (event: AthleticsEvent | null) => void;
  onOpenLightbox: (photos: GalleryPhoto[], startIndex: number) => void;
}

type AchievementViewFilter = 'all' | 'inter-college' | 'intra-college';

function CompetitionShowcaseCard({
  event,
  badgeLabel,
  onSelect,
}: {
  event: AthleticsEvent;
  badgeLabel: string;
  onSelect: (evt: AthleticsEvent) => void;
}) {
  const totalMedals = event.medalsGold + event.medalsSilver + event.medalsBronze;
  const hasCover = event.coverImage.trim().length > 0;

  return (
    <article className="bg-white border border-[#E4E2DC] hover:border-[#0A0A0B] transition-colors flex flex-col overflow-hidden group">
      <button
        type="button"
        onClick={() => onSelect(event)}
        className="text-left flex flex-col h-full cursor-pointer"
      >
        {/* Cover Image (only rendered when uploaded) */}
        {hasCover && (
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#141416]">
            <MediaImage
              src={event.coverImage}
              alt={event.name}
              fallbackTitle={event.name}
              className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B]/70 via-transparent to-transparent"
            />
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="bg-[#0A0A0B]/90 text-[#F59E0B] px-3 py-1 text-[11px] font-mono uppercase tracking-[0.16em]">
                {badgeLabel}
              </span>
              <span className="bg-[#0A0A0B]/80 text-[#F8F7F4] px-2.5 py-1 text-[11px] font-mono tabular-nums">
                {event.year}
              </span>
            </div>

            {event.photos.length > 0 && (
              <div className="absolute bottom-3.5 right-4 bg-[#0A0A0B]/85 text-[#F8F7F4] px-2.5 py-1 text-[11px] font-mono inline-flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>
                  {event.photos.length} {event.photos.length === 1 ? 'Photo' : 'Photos'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Card Body */}
        <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
          <div>
            {!hasCover && (
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="bg-[#0A0A0B] text-[#F59E0B] px-2.5 py-1 text-[11px] font-mono uppercase tracking-[0.16em]">
                    {badgeLabel}
                  </span>
                  <span className="bg-[#F1EFEA] text-[#0D0D0F] px-2.5 py-1 text-[11px] font-mono tabular-nums">
                    {event.year}
                  </span>
                </div>
                {event.photos.length > 0 && (
                  <span className="text-[11px] font-mono text-[#52525B] inline-flex items-center gap-1">
                    <Camera className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                    <span>
                      {event.photos.length} {event.photos.length === 1 ? 'Photo' : 'Photos'}
                    </span>
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#52525B] mb-2.5">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Calendar className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                <span>{event.date}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                <span>{event.venue}</span>
              </span>
            </div>

            <h3 className="font-athletic text-3xl font-bold text-[#0D0D0F] group-hover:text-[#B45309] transition-colors leading-tight">
              {event.name}
            </h3>

            {event.description.trim() && (
              <p className="mt-3 text-sm text-[#52525B] line-clamp-2 leading-relaxed">
                {event.description}
              </p>
            )}
          </div>

          {/* Medal Breakdown + Details CTA */}
          <div className="mt-6 pt-5 border-t border-[#E4E2DC] space-y-4">
            {totalMedals > 0 && (
              <div className="grid grid-cols-4 gap-3 bg-[#F8F7F4] border border-[#E4E2DC] px-4 py-3">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#71717A]">
                    Gold
                  </p>
                  <p className="font-athletic text-2xl font-bold tabular-nums text-[#D97706] leading-tight">
                    {String(event.medalsGold).padStart(2, '0')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#71717A]">
                    Silver
                  </p>
                  <p className="font-athletic text-2xl font-bold tabular-nums text-[#0D0D0F] leading-tight">
                    {String(event.medalsSilver).padStart(2, '0')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#71717A]">
                    Bronze
                  </p>
                  <p className="font-athletic text-2xl font-bold tabular-nums text-[#0D0D0F] leading-tight">
                    {String(event.medalsBronze).padStart(2, '0')}
                  </p>
                </div>
                <div className="border-l border-[#E4E2DC] pl-3">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[#71717A]">
                    Total
                  </p>
                  <p className="font-athletic text-2xl font-bold tabular-nums text-[#0D0D0F] leading-tight">
                    {String(totalMedals).padStart(2, '0')}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.14em] text-[#0D0D0F] group-hover:text-[#D97706] transition-colors">
              <span>View Full Details</span>
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </div>
        </div>
      </button>
    </article>
  );
}

export function AchievementsPage({
  selectedEvent,
  onSelectEvent,
  onOpenLightbox,
}: AchievementsPageProps) {
  const { events, siteContent } = useAthleticsData();
  const [sectionFilter, setSectionFilter] = useState<AchievementViewFilter>('all');
  const [yearFilter, setYearFilter] = useState<number | 'All'>('All');

  const participatedEvents = useMemo(
    () => events.filter((e) => e.type === 'inter-college' || e.type === 'intra-college'),
    [events]
  );

  const availableYears = useMemo(
    () => getAvailableEventYears(participatedEvents),
    [participatedEvents]
  );

  const interCollegeEvents = useMemo(
    () => filterEvents(participatedEvents, { year: yearFilter, type: 'inter-college' }),
    [participatedEvents, yearFilter]
  );

  const intraCollegeEvents = useMemo(
    () => filterEvents(participatedEvents, { year: yearFilter, type: 'intra-college' }),
    [participatedEvents, yearFilter]
  );

  const interCollegeTally = useMemo(
    () => computeEventsMedalTally(interCollegeEvents),
    [interCollegeEvents]
  );

  const intraCollegeTally = useMemo(
    () => computeEventsMedalTally(intraCollegeEvents),
    [intraCollegeEvents]
  );

  if (selectedEvent) {
    return (
      <EventDetailView
        event={selectedEvent}
        onBack={() => onSelectEvent(null)}
        onOpenLightbox={onOpenLightbox}
      />
    );
  }

  return (
    <div className="bg-[#F8F7F4] min-h-screen py-12 md:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Page Header + Filter Bar */}
        <header className="pb-8 border-b border-[#E4E2DC] space-y-6">
          <div>
            {siteContent.achievementsEyebrow.trim() && (
              <p className="text-xs font-mono tracking-[0.18em] uppercase text-[#B45309] mb-2">
                {siteContent.achievementsEyebrow}
              </p>
            )}
            <h1 className="font-athletic text-5xl sm:text-6xl font-extrabold uppercase tracking-tight text-[#0D0D0F] leading-none">
              {siteContent.achievementsTitle || 'Achievements'}
            </h1>
            {siteContent.achievementsSubtitle.trim() && (
              <p className="mt-4 text-base text-[#52525B] max-w-2xl leading-relaxed">
                {siteContent.achievementsSubtitle}
              </p>
            )}
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
            {/* Section Switcher */}
            <div
              role="tablist"
              aria-label="Filter achievements sections"
              className="flex flex-wrap items-center gap-2"
            >
              {(
                [
                  { key: 'all', label: 'All Achievements' },
                  { key: 'inter-college', label: `Inter-College (${interCollegeEvents.length})` },
                  { key: 'intra-college', label: `Intra-College (${intraCollegeEvents.length})` },
                ] as const
              ).map((tab) => {
                const active = sectionFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSectionFilter(tab.key)}
                    className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#0A0A0B] text-[#F8F7F4] border-[#0A0A0B]'
                        : 'bg-white text-[#52525B] border-[#E4E2DC] hover:border-[#0A0A0B] hover:text-[#0D0D0F]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Year Filter */}
            <div className="flex items-center gap-2.5 self-start md:self-auto">
              <label
                htmlFor="achievements-year-filter"
                className="text-xs font-mono uppercase tracking-wider text-[#52525B]"
              >
                Year
              </label>
              <select
                id="achievements-year-filter"
                value={yearFilter}
                onChange={(e) =>
                  setYearFilter(e.target.value === 'All' ? 'All' : Number(e.target.value))
                }
                className="bg-white border border-[#E4E2DC] px-3.5 py-2 text-xs font-mono font-medium text-[#0D0D0F] cursor-pointer"
              >
                <option value="All">All Years</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* SECTION 1: INTER-COLLEGE COMPETITIONS & SPORTS FESTS */}
        {(sectionFilter === 'inter-college' ||
          (sectionFilter === 'all' && interCollegeEvents.length > 0)) && (
          <section aria-labelledby="inter-college-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E2DC] mb-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#B45309]">
                  External &amp; Hosted Sports Fests
                </p>
                <h2
                  id="inter-college-heading"
                  className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#0D0D0F] mt-1 leading-none"
                >
                  Inter-College Events
                </h2>
              </div>

              <div className="inline-flex items-center gap-3 bg-[#0A0A0B] text-[#F8F7F4] px-4 py-2.5 text-xs font-mono tabular-nums self-start sm:self-auto">
                <Trophy className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span>
                  <span className="text-[#F59E0B] font-semibold">{interCollegeTally.gold}G</span> ·{' '}
                  {interCollegeTally.silver}S · {interCollegeTally.bronze}B
                </span>
              </div>
            </div>

            {interCollegeEvents.length === 0 ? (
              <div className="border border-[#E4E2DC] bg-white p-10 text-sm text-[#52525B]">
                No inter-college competitions recorded for the selected year.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {interCollegeEvents.map((evt) => (
                  <CompetitionShowcaseCard
                    key={evt.id}
                    event={evt}
                    badgeLabel="Inter-College"
                    onSelect={onSelectEvent}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* SECTION 2: INTRA-COLLEGE COMPETITIONS */}
        {(sectionFilter === 'intra-college' ||
          (sectionFilter === 'all' && intraCollegeEvents.length > 0)) && (
          <section aria-labelledby="intra-college-heading">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E2DC] mb-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#B45309]">
                  Institute Track &amp; Field Championships
                </p>
                <h2
                  id="intra-college-heading"
                  className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#0D0D0F] mt-1 leading-none"
                >
                  Intra-College Events
                </h2>
              </div>

              <div className="inline-flex items-center gap-3 bg-white border border-[#E4E2DC] text-[#0D0D0F] px-4 py-2.5 text-xs font-mono tabular-nums self-start sm:self-auto">
                <Trophy className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                <span>
                  <span className="text-[#D97706] font-semibold">{intraCollegeTally.gold}G</span> ·{' '}
                  {intraCollegeTally.silver}S · {intraCollegeTally.bronze}B
                </span>
              </div>
            </div>

            {intraCollegeEvents.length === 0 ? (
              <div className="border border-[#E4E2DC] bg-white p-10 text-sm text-[#52525B]">
                No intra-college competitions recorded for the selected year.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {intraCollegeEvents.map((evt) => (
                  <CompetitionShowcaseCard
                    key={evt.id}
                    event={evt}
                    badgeLabel="Intra-College"
                    onSelect={onSelectEvent}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {sectionFilter === 'all' &&
          interCollegeEvents.length === 0 &&
          intraCollegeEvents.length === 0 && (
            <div className="border border-[#E4E2DC] bg-white p-10 text-sm text-[#52525B]">
              No competitions recorded for the selected year.
            </div>
          )}
      </div>
    </div>
  );
}
