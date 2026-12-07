import { useEffect, useMemo, useState } from 'react';
import { Award, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { useAthleticsData } from '../context/AthleticsDataContext';
import type { GalleryPhoto, InterIitSectionId } from '../types/athletics';
import {
  computeInterIitTally,
  getInterIitEditionVisibility,
  sortInterIitEditionsDesc,
} from '../utils/athleticsLogic';
import { normalizeInterIitSectionOrder } from '../utils/landingSections';
import { MediaImage } from '../components/MediaImage';
import { ScrollParallaxCover, ScrollRevealGalleryCard } from '../components/ScrollRevealPhoto';

interface InterIitPageProps {
  onOpenLightbox: (photos: GalleryPhoto[], startIndex: number) => void;
}

export function InterIitPage({ onOpenLightbox }: InterIitPageProps) {
  const { interIitEditions, landingConfig, siteContent } = useAthleticsData();

  const sortedEditions = useMemo(
    () => sortInterIitEditionsDesc(interIitEditions),
    [interIitEditions]
  );

  const [selectedEditionId, setSelectedEditionId] = useState<string>(
    sortedEditions[0]?.id || ''
  );
  const [coverBroken, setCoverBroken] = useState(false);

  const activeEdition =
    sortedEditions.find((e) => e.id === selectedEditionId) || sortedEditions[0];

  useEffect(() => {
    setCoverBroken(false);
  }, [activeEdition?.id, activeEdition?.contingentPhoto]);

  const overallTally = useMemo(
    () => computeInterIitTally(sortedEditions),
    [sortedEditions]
  );

  const sectionOrder = useMemo(
    () => normalizeInterIitSectionOrder(landingConfig.interIitSectionOrder),
    [landingConfig.interIitSectionOrder]
  );

  const allPlaceholders = sortedEditions.every((e) => e.isPlaceholder);

  const visibility = useMemo(
    () => (activeEdition ? getInterIitEditionVisibility(activeEdition) : null),
    [activeEdition]
  );

  const showContingentCover = Boolean(visibility?.hasContingentPhoto && !coverBroken);
  const activeEditionPhotos = visibility?.allPhotos ?? [];
  const extraEditionPhotos = visibility?.galleryPhotos ?? [];

  const openEditionPhotoLightbox = (startIndex = 0) => {
    if (!activeEdition || activeEditionPhotos.length === 0) return;
    const summarySuffix = activeEdition.summary.trim() ? ` — ${activeEdition.summary.trim()}` : '';
    const photos: GalleryPhoto[] = activeEditionPhotos.map((url, idx) => ({
      id: `inter-iit-photo-${activeEdition.id}-${idx}`,
      title:
        idx === 0 && visibility?.hasContingentPhoto
          ? `${activeEdition.editionNumber} Inter IIT Sports Meet (${activeEdition.year})`
          : `${activeEdition.editionNumber} Inter IIT · Photo ${idx + 1}`,
      caption: `Host: ${activeEdition.hostIit}${summarySuffix}`,
      category: 'Team Moments',
      imageUrl: url,
      date: String(activeEdition.year),
      photographer: 'IIT Mandi Contingent Archive',
      featuredOnHome: false,
      published: true,
      isPlaceholder: activeEdition.isPlaceholder,
    }));
    onOpenLightbox(photos, Math.min(Math.max(0, startIndex), photos.length - 1));
  };

  const renderEditionSection = (sectionId: InterIitSectionId) => {
    if (!activeEdition || !visibility) return null;

    if (sectionId === 'medalWinners') {
      if (!visibility.hasMedalWinners) return null;
      return (
        <section key="medalWinners" aria-label="Individual Medal Winners">
          <h4 className="font-athletic text-3xl font-bold uppercase tracking-tight pb-3 border-b border-[#26262A] mb-6">
            Individual Medal Winners
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeEdition.medalWinners.map((winner, idx) => (
              <div
                key={`${winner.athleteName}-${idx}`}
                className="border border-[#26262A] bg-[#141416] p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-[#F59E0B]">
                    {winner.medal} Medal · {winner.eventName}
                  </p>
                  <p className="font-athletic text-2xl font-bold text-[#F8F7F4] mt-1">
                    {winner.athleteName}
                  </p>
                  {winner.mark && winner.mark !== '—' && (
                    <p className="text-xs font-mono tabular-nums text-[#A1A1AA] mt-1">
                      {winner.mark}
                    </p>
                  )}
                </div>
                <Award className="w-5 h-5 text-[#F59E0B] shrink-0" aria-hidden="true" />
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (sectionId === 'performances') {
      if (!visibility.hasPerformances) return null;
      return (
        <section key="performances" aria-label="Event-Wise Performances">
          <h4 className="font-athletic text-3xl font-bold uppercase tracking-tight pb-3 border-b border-[#26262A] mb-6">
            Event-Wise Performances
          </h4>
          <div className="overflow-x-auto border border-[#26262A] bg-[#141416]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#26262A] text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
                  <th className="py-3.5 px-4 font-medium">Event</th>
                  <th className="py-3.5 px-4 font-medium">Athlete / Squad</th>
                  <th className="py-3.5 px-4 font-medium">Position</th>
                  <th className="py-3.5 px-4 font-medium">Timing / Distance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26262A] text-sm">
                {activeEdition.performances.map((perf, idx) => (
                  <tr key={`${perf.eventName}-${idx}`} className="hover:bg-[#1B1B1F]">
                    <td className="py-3.5 px-4 font-semibold text-[#F8F7F4]">
                      {perf.eventName}
                    </td>
                    <td className="py-3.5 px-4 text-[#D4D4D8]">{perf.athleteName}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#F59E0B]">
                      {perf.position}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#F8F7F4]">
                      {perf.mark}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      );
    }

    if (sectionId === 'highlights') {
      if (!visibility.hasHighlights) return null;
      const bothPresent = visibility.hasMemorableMoment && visibility.hasHistoricAchievement;
      return (
        <section
          key="highlights"
          aria-label="Memorable Moment and Historic Achievement"
          className={`grid grid-cols-1 ${bothPresent ? 'md:grid-cols-2' : ''} gap-6`}
        >
          {visibility.hasMemorableMoment && (
            <div className="border border-[#26262A] bg-[#141416] p-6 sm:p-8">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B] mb-2">
                Memorable Moment
              </p>
              <p className="text-sm sm:text-base text-[#D4D4D8] leading-relaxed">
                {activeEdition.memorableMoment.trim()}
              </p>
            </div>
          )}
          {visibility.hasHistoricAchievement && (
            <div className="border border-[#26262A] bg-[#141416] p-6 sm:p-8">
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B] mb-2">
                Historic Achievement
              </p>
              <p className="text-sm sm:text-base text-[#D4D4D8] leading-relaxed">
                {activeEdition.historicAchievement.trim()}
              </p>
            </div>
          )}
        </section>
      );
    }

    if (sectionId === 'photos') {
      if (!visibility.hasGalleryPhotos) return null;
      const photoNumberOffset = showContingentCover ? 2 : 1;
      return (
        <section key="photos" aria-label="Edition Photos Gallery">
          <div className="flex items-end justify-between gap-4 pb-3 border-b border-[#26262A] mb-6">
            <h4 className="font-athletic text-3xl font-bold uppercase tracking-tight">
              Edition Photos
            </h4>
            <span className="text-xs font-mono text-[#A1A1AA]">
              {activeEditionPhotos.length}{' '}
              {activeEditionPhotos.length === 1 ? 'Photo' : 'Photos'} · Click any photo to expand
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {extraEditionPhotos.map((url, idx) => {
              const lightboxIndex = activeEditionPhotos.indexOf(url);
              const displayNumber = idx + photoNumberOffset;
              return (
                <ScrollRevealGalleryCard
                  key={`${activeEdition.id}-extra-${idx}`}
                  src={url}
                  alt={`${activeEdition.editionNumber} Inter IIT photograph ${displayNumber}`}
                  index={idx}
                  photoNumber={displayNumber}
                  ariaLabel={`Open ${activeEdition.editionNumber} photo ${displayNumber} in lightbox`}
                  onClick={() => openEditionPhotoLightbox(lightboxIndex >= 0 ? lightboxIndex : 0)}
                />
              );
            })}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="bg-[#0A0A0B] text-[#F8F7F4] min-h-screen">
      {/* Prestigious Hero */}
      <section className="relative overflow-hidden border-b border-[#26262A]">
        <div
          className={`relative flex items-end ${
            landingConfig.interIitImage.trim() ? 'min-h-[60vh]' : 'min-h-[38vh]'
          }`}
        >
          {landingConfig.interIitImage.trim() && (
            <div className="absolute inset-0">
              <MediaImage
                src={landingConfig.interIitImage}
                alt="Inter IIT Sports Meet stadium banner"
                eager
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B]/70 to-[#0A0A0B]/30"
              />
            </div>
          )}

          <div className="relative z-10 max-w-[1280px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-24 pb-14">
            {siteContent.interIitEyebrow.trim() && (
              <p className="text-xs font-mono tracking-[0.22em] uppercase text-[#F59E0B] mb-3">
                {siteContent.interIitEyebrow}
              </p>
            )}
            <h1 className="font-athletic text-5xl sm:text-7xl font-extrabold uppercase tracking-tight leading-[0.95] text-balance max-w-4xl">
              {siteContent.interIitTitle || 'Inter IIT Sports Meet'}
            </h1>
            {siteContent.interIitSubtitle.trim() && (
              <p className="mt-5 text-base sm:text-lg text-[#D4D4D8] max-w-2xl leading-relaxed">
                {siteContent.interIitSubtitle}
              </p>
            )}
          </div>
        </div>

        {/* Monumental Overall Medal Tally */}
        <div className="border-t border-[#26262A] bg-[#111113]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#F59E0B]">
                  Gold Medals
                </p>
                <p className="font-athletic text-5xl sm:text-6xl font-extrabold tabular-nums text-[#F59E0B] mt-1">
                  {String(overallTally.gold).padStart(2, '0')}
                </p>
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#A1A1AA]">
                  Silver Medals
                </p>
                <p className="font-athletic text-5xl sm:text-6xl font-extrabold tabular-nums text-[#F8F7F4] mt-1">
                  {String(overallTally.silver).padStart(2, '0')}
                </p>
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#A1A1AA]">
                  Bronze Medals
                </p>
                <p className="font-athletic text-5xl sm:text-6xl font-extrabold tabular-nums text-[#D4D4D8] mt-1">
                  {String(overallTally.bronze).padStart(2, '0')}
                </p>
              </div>
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#A1A1AA]">
                  Total Inter IIT Medals
                </p>
                <p className="font-athletic text-5xl sm:text-6xl font-extrabold tabular-nums text-[#F8F7F4] mt-1">
                  {String(overallTally.total).padStart(2, '0')}
                </p>
              </div>
            </div>
            {allPlaceholders && sortedEditions.length > 0 && (
              <p className="mt-5 pt-4 border-t border-[#26262A] text-xs text-[#A1A1AA]">
                Authenticity Notice: No historical Inter IIT medal counts or athlete names have been
                fabricated. Overall and year-wise tallies automatically calculate as authorized
                coordinators publish verified records in the Coordinator Portal.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Year-Wise Timeline */}
      <section
        aria-labelledby="inter-iit-timeline-heading"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20"
      >
        <div className="pb-6 border-b border-[#26262A] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#F59E0B] mb-2">
              Interactive Chronicle
            </p>
            <h2
              id="inter-iit-timeline-heading"
              className="font-athletic text-4xl sm:text-5xl font-bold uppercase tracking-tight"
            >
              Year-Wise Competition History
            </h2>
          </div>
          <p className="text-xs font-mono text-[#A1A1AA]">
            Select an edition below to inspect host campus, medals &amp; performances
          </p>
        </div>

        {/* Horizontal Interactive Timeline Selector */}
        <div
          role="tablist"
          aria-label="Inter IIT Sports Meet Editions"
          className="mt-8 flex overflow-x-auto pb-2 gap-3 border-b border-[#26262A]"
        >
          {sortedEditions.map((ed) => {
            const active = activeEdition?.id === ed.id;
            const edTotal = ed.gold + ed.silver + ed.bronze;
            return (
              <button
                key={ed.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedEditionId(ed.id)}
                className={`relative px-5 py-4 text-left border transition-colors whitespace-nowrap shrink-0 cursor-pointer min-w-[175px] ${
                  active
                    ? 'bg-[#141416] border-[#F59E0B] text-[#F8F7F4]'
                    : 'bg-[#0A0A0B] border-[#26262A] text-[#A1A1AA] hover:border-[#52525B] hover:text-[#F8F7F4]'
                }`}
              >
                <p
                  className={`font-athletic text-3xl font-bold tabular-nums leading-none ${
                    active ? 'text-[#F59E0B]' : 'text-[#F8F7F4]'
                  }`}
                >
                  {ed.year}
                </p>
                <p className="text-xs font-medium mt-1.5">{ed.editionNumber}</p>
                <p className="text-[11px] font-mono tabular-nums text-[#71717A] mt-1">
                  {edTotal} {edTotal === 1 ? 'medal' : 'medals'}
                </p>
              </button>
            );
          })}
        </div>

        {/* Active Edition Detail Panel */}
        {activeEdition && visibility && (
          <motion.div
            key={activeEdition.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            role="tabpanel"
            aria-label={`${activeEdition.editionNumber} Inter IIT Sports Meet ${activeEdition.year}`}
            className="mt-10 space-y-12"
          >
            {/* Edition Overview & Optional Scroll-Animated Contingent Photo */}
            {showContingentCover ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#F59E0B] mb-2">
                      <span>{activeEdition.editionNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{activeEdition.year}</span>
                      {activeEdition.isPlaceholder && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#A1A1AA]">Archival Template</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-athletic text-4xl sm:text-5xl font-bold tracking-tight">
                      {activeEdition.editionNumber} Inter IIT Sports Meet
                    </h3>
                    <p className="mt-2 inline-flex items-center gap-2 text-sm text-[#D4D4D8]">
                      <MapPin className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                      <span>Host Campus: {activeEdition.hostIit}</span>
                    </p>
                    {visibility.hasSummary && (
                      <p className="mt-5 text-base text-[#A1A1AA] leading-relaxed">
                        {activeEdition.summary}
                      </p>
                    )}
                  </div>

                  {/* Year-wise medal tally */}
                  <div className="grid grid-cols-3 gap-4 border border-[#26262A] bg-[#141416] p-5">
                    <div>
                      <p className="text-xs font-mono text-[#A1A1AA]">Gold</p>
                      <p className="font-athletic text-4xl font-bold tabular-nums text-[#F59E0B] mt-1">
                        {String(activeEdition.gold).padStart(2, '0')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-mono text-[#A1A1AA]">Silver</p>
                      <p className="font-athletic text-4xl font-bold tabular-nums text-[#F8F7F4] mt-1">
                        {String(activeEdition.silver).padStart(2, '0')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-mono text-[#A1A1AA]">Bronze</p>
                      <p className="font-athletic text-4xl font-bold tabular-nums text-[#D4D4D8] mt-1">
                        {String(activeEdition.bronze).padStart(2, '0')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <ScrollParallaxCover
                    src={activeEdition.contingentPhoto}
                    alt={`${activeEdition.editionNumber} IIT Mandi Inter IIT contingent`}
                    caption={`Contingent Archive · ${activeEdition.year}`}
                    totalPhotos={activeEditionPhotos.length}
                    ariaLabel={`Inspect ${activeEdition.editionNumber} contingent photograph in lightbox`}
                    onClick={() => openEditionPhotoLightbox(0)}
                    onUnavailable={() => setCoverBroken(true)}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border border-[#26262A] bg-[#111113] p-6 sm:p-8">
                <div className="lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#F59E0B] mb-2">
                    <span>{activeEdition.editionNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{activeEdition.year}</span>
                    {activeEdition.isPlaceholder && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#A1A1AA]">Archival Template</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-athletic text-4xl sm:text-5xl font-bold tracking-tight">
                    {activeEdition.editionNumber} Inter IIT Sports Meet
                  </h3>
                  <p className="mt-2 inline-flex items-center gap-2 text-sm text-[#D4D4D8]">
                    <MapPin className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                    <span>Host Campus: {activeEdition.hostIit}</span>
                  </p>
                  {visibility.hasSummary && (
                    <p className="mt-4 text-base text-[#A1A1AA] leading-relaxed max-w-2xl">
                      {activeEdition.summary}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-5 grid grid-cols-3 gap-4 border border-[#26262A] bg-[#141416] p-5">
                  <div>
                    <p className="text-xs font-mono text-[#A1A1AA]">Gold</p>
                    <p className="font-athletic text-4xl font-bold tabular-nums text-[#F59E0B] mt-1">
                      {String(activeEdition.gold).padStart(2, '0')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[#A1A1AA]">Silver</p>
                    <p className="font-athletic text-4xl font-bold tabular-nums text-[#F8F7F4] mt-1">
                      {String(activeEdition.silver).padStart(2, '0')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[#A1A1AA]">Bronze</p>
                    <p className="font-athletic text-4xl font-bold tabular-nums text-[#D4D4D8] mt-1">
                      {String(activeEdition.bronze).padStart(2, '0')}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Coordinator-Ordered Edition Sections (unfilled sections auto-hidden) */}
            {sectionOrder.map((secId) => renderEditionSection(secId))}
          </motion.div>
        )}
      </section>
    </div>
  );
}
