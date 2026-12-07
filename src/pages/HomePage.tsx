import { Fragment, useMemo } from 'react';
import { ArrowRight, ArrowUpRight, Camera, Expand } from 'lucide-react';
import { motion } from 'motion/react';
import { useAthleticsData } from '../context/AthleticsDataContext';
import type { AthleticsEvent, GalleryPhoto, PageKey } from '../types/athletics';
import {
  computeInterIitTally,
  getFeaturedTeamMembers,
  getMemberEventCategories,
} from '../utils/athleticsLogic';
import { resolveLandingSections } from '../utils/landingSections';
import { MediaImage } from '../components/MediaImage';
import { CustomLandingSectionView } from '../components/CustomLandingSectionView';

interface HomePageProps {
  onNavigate: (page: PageKey) => void;
  onOpenEvent: (event: AthleticsEvent) => void;
  onOpenLightbox: (photos: GalleryPhoto[], index: number) => void;
}

export function HomePage({ onNavigate, onOpenEvent, onOpenLightbox }: HomePageProps) {
  const {
    events,
    interIitEditions,
    teamMembers,
    galleryPhotos,
    landingConfig,
    siteContent,
    customSections,
    trackClick,
  } = useAthleticsData();

  const interIitTally = computeInterIitTally(interIitEditions);
  const featuredMeets = events.filter((e) => e.type !== 'upcoming').slice(0, 3);
  const featuredMembers = useMemo(() => getFeaturedTeamMembers(teamMembers), [teamMembers]);
  const homeGallery = galleryPhotos.filter((p) => p.featuredOnHome).slice(0, 8);

  const featuredMemberLightboxPhotos = useMemo<GalleryPhoto[]>(
    () =>
      featuredMembers
        .filter((m) => m.photoUrl.trim().length > 0)
        .map((m) => ({
          id: `home-featured-member-${m.id}`,
          title: m.name,
          caption: `${m.role} · ${getMemberEventCategories(m).join(' / ')} · ${m.primaryEvents} (${m.yearOrBatch})${
            m.bio.trim() ? ` — ${m.bio.trim()}` : ''
          }`,
          category: 'Team Moments',
          imageUrl: m.photoUrl.trim(),
          date: m.yearOrBatch,
          photographer: 'IIT Mandi Athletics',
          featuredOnHome: true,
          published: true,
          isPlaceholder: false,
        })),
    [featuredMembers]
  );

  const orderedSections = useMemo(
    () => resolveLandingSections(landingConfig, customSections, false),
    [landingConfig, customSections]
  );

  const hasHeroImage = landingConfig.heroImage.trim().length > 0;
  const hasInterIitImage = landingConfig.interIitImage.trim().length > 0;

  const renderHeroSection = () => (
    <section className="relative bg-[#0A0A0B] text-[#F8F7F4] overflow-hidden">
      <div
        className={`relative flex items-end ${
          hasHeroImage ? 'min-h-[86vh] max-h-[900px]' : 'min-h-[68vh]'
        }`}
      >
        {hasHeroImage && (
          <div className="absolute inset-0">
            <MediaImage
              src={landingConfig.heroImage}
              alt="IIT Mandi Athletics team hero banner"
              eager
              className="w-full h-full object-cover object-center scale-[1.01]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B]/60 to-[#0A0A0B]/20"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0A0A0B]/75 via-[#0A0A0B]/30 to-transparent"
            />
          </div>
        )}

        <div className="relative z-10 max-w-[1280px] mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 pb-16 md:pb-24">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            {landingConfig.heroEyebrow && (
              <p className="font-athletic text-base sm:text-xl font-bold tracking-[0.18em] uppercase text-[#F59E0B] mb-3.5 [text-shadow:0_2px_14px_rgba(10,10,11,0.85)]">
                {landingConfig.heroEyebrow}
              </p>
            )}

            <h1 className="font-athletic text-[3.75rem] sm:text-[5.5rem] lg:text-[7rem] font-extrabold uppercase tracking-[-0.015em] leading-[0.88] text-[#F8F7F4] [text-shadow:0_6px_28px_rgba(10,10,11,0.6)]">
              {landingConfig.heroHeadingLine1 && (
                <span className="block">{landingConfig.heroHeadingLine1}</span>
              )}
              {landingConfig.heroHeadingLine2 && (
                <span className="block">
                  {landingConfig.heroHeadingLine2}
                  <span className="text-[#F59E0B]">.</span>
                </span>
              )}
            </h1>

            {landingConfig.heroSubtitle && (
              <p className="mt-6 pl-4 border-l-2 border-[#D97706] text-base sm:text-xl text-[#E4E4E7] max-w-lg leading-relaxed [text-shadow:0_2px_12px_rgba(10,10,11,0.75)]">
                {landingConfig.heroSubtitle}
              </p>
            )}

            {(siteContent.heroPrimaryCta.trim() || siteContent.heroSecondaryCta.trim()) && (
              <div className="mt-9 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-4">
                {siteContent.heroPrimaryCta.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      trackClick({
                        targetId: 'hero-primary-cta',
                        label: `Hero: ${siteContent.heroPrimaryCta.trim()}`,
                        category: 'Hero CTA',
                        destination: 'inter-iit',
                      });
                      onNavigate('inter-iit');
                    }}
                    className="group inline-flex items-center justify-center gap-3 px-7 py-4 bg-[#D97706] hover:bg-[#F59E0B] text-[#0A0A0B] text-xs sm:text-[13px] font-bold uppercase tracking-[0.14em] transition-colors duration-200 cursor-pointer"
                  >
                    <span>{siteContent.heroPrimaryCta}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                )}
                {siteContent.heroSecondaryCta.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      trackClick({
                        targetId: 'hero-secondary-cta',
                        label: `Hero: ${siteContent.heroSecondaryCta.trim()}`,
                        category: 'Hero CTA',
                        destination: 'team',
                      });
                      onNavigate('team');
                    }}
                    className="group inline-flex items-center justify-center gap-2.5 px-7 py-4 border border-[#F8F7F4]/40 hover:border-[#F59E0B] bg-[#0A0A0B]/60 hover:bg-[#0A0A0B]/90 text-[#F8F7F4] hover:text-[#F59E0B] text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] transition-all duration-200 cursor-pointer"
                  >
                    <span>{siteContent.heroSecondaryCta}</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );

  const renderInterIitSection = () => (
    <section
      aria-labelledby="home-inter-iit-heading"
      className="bg-[#0A0A0B] text-[#F8F7F4] border-t border-[#1F1F23] py-20 md:py-24"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className={`${hasInterIitImage ? 'lg:col-span-6' : 'lg:col-span-12 max-w-3xl'} space-y-8`}>
          <div>
            <p className="text-xs font-mono tracking-[0.2em] uppercase text-[#F59E0B] mb-3">
              Flagship Championship
            </p>
            <h2
              id="home-inter-iit-heading"
              className="font-athletic text-5xl sm:text-6xl font-extrabold uppercase tracking-tight leading-[0.94]"
            >
              {siteContent.homeInterIitHeading || 'Inter IIT Sports Meet'}
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-6 py-6 border-y border-[#26262A]">
            <div>
              <p className="font-athletic text-5xl sm:text-6xl font-extrabold tabular-nums text-[#F59E0B]">
                {String(interIitTally.gold).padStart(2, '0')}
              </p>
              <p className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mt-1">
                Gold
              </p>
            </div>
            <div>
              <p className="font-athletic text-5xl sm:text-6xl font-extrabold tabular-nums text-[#F8F7F4]">
                {String(interIitTally.silver).padStart(2, '0')}
              </p>
              <p className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mt-1">
                Silver
              </p>
            </div>
            <div>
              <p className="font-athletic text-5xl sm:text-6xl font-extrabold tabular-nums text-[#D4D4D8]">
                {String(interIitTally.bronze).padStart(2, '0')}
              </p>
              <p className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mt-1">
                Bronze
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              trackClick({
                targetId: 'home-inter-iit-timeline',
                label: 'Inter IIT: View Full Timeline',
                category: 'Homepage Section',
                destination: 'inter-iit',
              });
              onNavigate('inter-iit');
            }}
            className="group inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#D97706] hover:bg-[#F59E0B] text-[#0A0A0B] text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
          >
            <span>View Full Timeline</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>

        {hasInterIitImage && (
          <div className="lg:col-span-6">
            <div className="aspect-[16/10] w-full overflow-hidden border border-[#26262A]">
              <MediaImage
                src={landingConfig.interIitImage}
                alt="Inter IIT championship stadium showcase"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );

  const renderFeaturedTeamSection = () => {
    if (featuredMembers.length === 0) return null;
    return (
      <section
        aria-labelledby="home-featured-team-heading"
        className="bg-[#F8F7F4] border-t border-[#E4E2DC] py-20 md:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E2DC] mb-10">
            <div>
              <p className="text-xs font-mono tracking-[0.18em] uppercase text-[#B45309] mb-2">
                Squad Spotlight
              </p>
              <h2
                id="home-featured-team-heading"
                className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#0D0D0F] leading-none"
              >
                Featured Athletes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                trackClick({
                  targetId: 'home-featured-meet-squad',
                  label: 'Featured Athletes: Meet Full Squad',
                  category: 'Homepage Section',
                  destination: 'team',
                });
                onNavigate('team');
              }}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0D0D0F] hover:text-[#D97706] transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span>Meet Full Squad</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredMembers.map((member) => {
              const cleanPhoto = member.photoUrl.trim();
              const isHighlightedRole =
                member.role === 'Captain' || member.role === 'Vice-Captain' || member.role === 'Coach';
              const categoriesLabel = getMemberEventCategories(member).join(' · ');

              return (
                <article
                  key={member.id}
                  className={`border bg-white flex flex-col overflow-hidden transition-colors hover:border-[#D97706]/70 ${
                    isHighlightedRole ? 'border-[#D97706]/40' : 'border-[#E4E2DC]'
                  }`}
                >
                  {cleanPhoto && (
                    <button
                      type="button"
                      onClick={() => {
                        const idx = featuredMemberLightboxPhotos.findIndex(
                          (p) => p.id === `home-featured-member-${member.id}`
                        );
                        trackClick({
                          targetId: 'home-featured-athlete-photo',
                          label: 'Featured Athletes: Athlete Photo',
                          category: 'Content & Filters',
                          destination: 'lightbox',
                        });
                        if (idx >= 0) {
                          onOpenLightbox(featuredMemberLightboxPhotos, idx);
                        }
                      }}
                      aria-label={`View full photo of ${member.name}`}
                      className="group relative aspect-[4/5] w-full overflow-hidden bg-[#141416] text-left cursor-pointer border-b border-[#E4E2DC]"
                    >
                      <MediaImage
                        src={cleanPhoto}
                        alt={`${member.name} — ${member.role}, IIT Mandi Athletics`}
                        className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      {isHighlightedRole && (
                        <span className="absolute top-3 left-3 bg-[#0A0A0B]/90 border border-[#F59E0B]/60 text-[#F59E0B] px-2.5 py-0.5 text-[10px] font-mono uppercase tracking-[0.14em]">
                          {member.role}
                        </span>
                      )}
                      <span className="absolute bottom-3 right-3 bg-[#0A0A0B]/90 border border-[#26262A] text-[#F8F7F4] px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider inline-flex items-center gap-1 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                        <Expand className="w-3 h-3 text-[#F59E0B]" aria-hidden="true" />
                        <span>Full View</span>
                      </span>
                    </button>
                  )}

                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 text-xs text-[#52525B]">
                        <span className="font-semibold text-[#B45309] leading-snug">
                          {categoriesLabel}
                        </span>
                        <span
                          className={`font-mono text-[11px] uppercase tracking-wider shrink-0 ${
                            isHighlightedRole ? 'text-[#0D0D0F] font-semibold' : 'text-[#71717A]'
                          }`}
                        >
                          {member.role}
                        </span>
                      </div>
                      <h3 className="font-athletic text-2xl sm:text-[1.65rem] font-extrabold uppercase tracking-tight text-[#0D0D0F] mt-1.5 leading-tight">
                        {member.name}
                      </h3>
                      <p className="text-xs font-mono text-[#52525B] mt-1.5">
                        {member.primaryEvents}
                      </p>
                      {member.bio.trim() && (
                        <p className="text-sm text-[#52525B] mt-3 leading-relaxed">{member.bio}</p>
                      )}
                    </div>
                    <p className="mt-5 pt-3 border-t border-[#E4E2DC] text-xs font-mono text-[#71717A]">
                      {member.yearOrBatch}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    );
  };

  const renderAchievementsSection = () => {
    if (featuredMeets.length === 0) return null;
    return (
      <section
        aria-labelledby="home-achievements-heading"
        className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E2DC] mb-10">
          <div>
            <p className="text-xs font-mono tracking-[0.18em] uppercase text-[#B45309] mb-2">
              Inter-College &amp; Intra-College
            </p>
            <h2
              id="home-achievements-heading"
              className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#0D0D0F] leading-none"
            >
              {siteContent.homeAchievementsHeading || 'Achievements & Meets'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              trackClick({
                targetId: 'home-view-all-achievements',
                label: 'Achievements: View All Achievements',
                category: 'Homepage Section',
                destination: 'achievements',
              });
              onNavigate('achievements');
            }}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0D0D0F] hover:text-[#D97706] transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>View All Achievements</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredMeets.map((meet) => {
            const hasCover = meet.coverImage.trim().length > 0;
            const meetTypeLabel =
              meet.type === 'inter-college' ? 'Inter-College' : 'Intra-College';
            return (
              <button
                key={meet.id}
                type="button"
                onClick={() => {
                  trackClick({
                    targetId: `home-meet-${meet.id}`,
                    label: `Meet Card: ${meet.name}`,
                    category: 'Content & Filters',
                    destination: 'achievements',
                  });
                  onOpenEvent(meet);
                }}
                className="group text-left bg-white border border-[#E4E2DC] hover:border-[#0A0A0B] transition-colors flex flex-col overflow-hidden cursor-pointer"
              >
                {hasCover && (
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#141416]">
                    <MediaImage
                      src={meet.coverImage}
                      alt={meet.name}
                      fallbackTitle={meet.name}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 bg-[#0A0A0B]/90 text-[#F59E0B] px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em]">
                      {meetTypeLabel}
                    </div>
                    {meet.photos.length > 0 && (
                      <div className="absolute bottom-3 right-3 bg-[#0A0A0B]/85 text-[#F8F7F4] px-2 py-1 text-[10px] font-mono inline-flex items-center gap-1">
                        <Camera className="w-3 h-3 text-[#F59E0B]" aria-hidden="true" />
                        <span>{meet.photos.length}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    {!hasCover && (
                      <span className="inline-block bg-[#0A0A0B] text-[#F59E0B] px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em] mb-3">
                        {meetTypeLabel}
                      </span>
                    )}
                    <p className="text-xs font-mono text-[#71717A]">{meet.date}</p>
                    <h3 className="font-athletic text-2xl font-bold text-[#0D0D0F] group-hover:text-[#B45309] transition-colors mt-1 leading-tight">
                      {meet.name}
                    </h3>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#E4E2DC] flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-[#0D0D0F] font-semibold">
                      <span className="text-[#D97706]">{meet.medalsGold}G</span> ·{' '}
                      {meet.medalsSilver}S · {meet.medalsBronze}B
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#52525B] group-hover:text-[#D97706] uppercase tracking-wider font-sans font-semibold">
                      <span>Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  const renderGallerySection = () => {
    if (homeGallery.length === 0) return null;
    return (
      <section
        aria-labelledby="home-gallery-heading"
        className="bg-white border-t border-[#E4E2DC] py-20 md:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E2DC] mb-10">
            <div>
              <p className="text-xs font-mono tracking-[0.18em] uppercase text-[#B45309] mb-2">
                Track &amp; Field
              </p>
              <h2
                id="home-gallery-heading"
                className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#0D0D0F] leading-none"
              >
                {siteContent.homeGalleryHeading || 'In Motion'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                trackClick({
                  targetId: 'home-gallery-team-link',
                  label: 'Gallery: Our Team & Gallery',
                  category: 'Homepage Section',
                  destination: 'team',
                });
                onNavigate('team');
              }}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0D0D0F] hover:text-[#D97706] transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span>Our Team &amp; Gallery</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {homeGallery.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => {
                  trackClick({
                    targetId: 'home-gallery-photo',
                    label: 'Gallery: Homepage Photo Zoom',
                    category: 'Content & Filters',
                    destination: 'lightbox',
                  });
                  onOpenLightbox(homeGallery, idx);
                }}
                aria-label={`Open gallery photo: ${photo.title}`}
                className="group relative aspect-[4/3] overflow-hidden bg-[#141416] border border-[#E4E2DC] cursor-pointer text-left"
              >
                <MediaImage
                  src={photo.imageUrl}
                  alt={photo.title}
                  className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform duration-300"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0A0B]/85 via-[#0A0A0B]/30 to-transparent p-4">
                  <p className="font-athletic text-lg font-bold text-[#F8F7F4] truncate">
                    {photo.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  };

  // Determine where Featured Athletes should appear (after Achievements, or after Inter IIT, or after Hero)
  const featuredAnchorId = useMemo(() => {
    const ids = orderedSections.map((s) => s.id);
    if (ids.includes('achievements')) return 'achievements';
    if (ids.includes('inter-iit')) return 'inter-iit';
    if (ids.includes('hero')) return 'hero';
    return null;
  }, [orderedSections]);

  return (
    <div className="bg-[#F8F7F4]">
      {!featuredAnchorId && renderFeaturedTeamSection()}
      {orderedSections.map((item) => {
        if (item.kind === 'built-in') {
          if (item.id === 'hero') {
            return (
              <Fragment key="hero">
                {renderHeroSection()}
                {featuredAnchorId === 'hero' && renderFeaturedTeamSection()}
              </Fragment>
            );
          }
          if (item.id === 'inter-iit') {
            return (
              <Fragment key="inter-iit">
                {renderInterIitSection()}
                {featuredAnchorId === 'inter-iit' && renderFeaturedTeamSection()}
              </Fragment>
            );
          }
          if (item.id === 'achievements') {
            return (
              <Fragment key="achievements">
                {renderAchievementsSection()}
                {featuredAnchorId === 'achievements' && renderFeaturedTeamSection()}
              </Fragment>
            );
          }
          if (item.id === 'gallery') {
            return <Fragment key="gallery">{renderGallerySection()}</Fragment>;
          }
          return null;
        }
        if (item.customSection) {
          return (
            <CustomLandingSectionView
              key={item.id}
              section={item.customSection}
              onNavigate={onNavigate}
              onOpenLightbox={onOpenLightbox}
            />
          );
        }
        return null;
      })}
    </div>
  );
}

