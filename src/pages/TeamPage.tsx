import { useEffect, useMemo, useState } from 'react';
import { Expand, ExternalLink, Mail, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useAthleticsData } from '../context/AthleticsDataContext';
import type { EventDiscipline, GalleryCategory, GalleryPhoto, TeamMember } from '../types/athletics';
import {
  EVENT_DISCIPLINES,
  filterGalleryByCategory,
  filterTeamMembersByDiscipline,
  GALLERY_CATEGORIES,
  getMemberEventCategories,
  memberHasEventCategory,
  sortTeamMembers,
} from '../utils/athleticsLogic';
import { isSafeSocialUrl, normalizeSocialUrl } from '../utils/siteContent';
import { MediaImage } from '../components/MediaImage';

interface TeamPageProps {
  onOpenLightbox: (photos: GalleryPhoto[], startIndex: number) => void;
}

interface TeamMemberCardProps {
  member: TeamMember;
  index: number;
  onOpenPhoto?: () => void;
}

function TeamMemberCard({ member, index, onOpenPhoto }: TeamMemberCardProps) {
  const prefersReduced = useReducedMotion();
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    setPhotoFailed(false);
  }, [member.photoUrl]);

  const cleanPhotoUrl = member.photoUrl.trim();
  const hasPhoto = cleanPhotoUrl.length > 0 && !photoFailed;
  const isHighlightedRole =
    member.role === 'Captain' || member.role === 'Vice-Captain' || member.role === 'Coach';

  return (
    <motion.article
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0.92, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.42,
        delay: prefersReduced ? 0 : (index % 3) * 0.05,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`border bg-white flex flex-col overflow-hidden transition-colors hover:border-[#D97706]/70 ${
        isHighlightedRole ? 'border-[#D97706]/40' : 'border-[#E4E2DC]'
      }`}
    >
      {hasPhoto && (
        <button
          type="button"
          onClick={onOpenPhoto}
          aria-label={`View full photo of ${member.name}`}
          className="group relative aspect-[4/5] w-full overflow-hidden bg-[#141416] text-left cursor-pointer border-b border-[#E4E2DC]"
        >
          <MediaImage
            src={cleanPhotoUrl}
            alt={`${member.name} — ${member.role}, IIT Mandi Athletics`}
            onError={() => setPhotoFailed(true)}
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
              {getMemberEventCategories(member).join(' · ')}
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
          <p className="text-xs font-mono text-[#52525B] mt-1.5">{member.primaryEvents}</p>
          {member.bio.trim() && (
            <p className="text-sm text-[#52525B] mt-3 leading-relaxed">{member.bio}</p>
          )}
        </div>
        <p className="mt-5 pt-3 border-t border-[#E4E2DC] text-xs font-mono text-[#71717A]">
          {member.yearOrBatch}
        </p>
      </div>
    </motion.article>
  );
}

export function TeamPage({ onOpenLightbox }: TeamPageProps) {
  const { teamMembers, galleryPhotos, landingConfig, siteContent, trackClick } = useAthleticsData();
  const [disciplineFilter, setDisciplineFilter] = useState<EventDiscipline | 'All'>('All');
  const [galleryCategory, setGalleryCategory] = useState<GalleryCategory | 'All'>('All');

  const safeSocialLinks = useMemo(
    () =>
      siteContent.socialLinks
        .map((social) => ({ ...social, url: normalizeSocialUrl(social.url) }))
        .filter((social) => social.label.trim().length > 0 && isSafeSocialUrl(social.url)),
    [siteContent.socialLinks]
  );

  const locationLine = [siteContent.trainingGround.trim(), siteContent.campusLocation.trim()]
    .filter(Boolean)
    .join(', ');

  const trimmedEmail = siteContent.contactEmail.trim();
  const isDirectEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

  const orderedMembers = useMemo(() => sortTeamMembers(teamMembers), [teamMembers]);

  const hasCoaches = useMemo(
    () => orderedMembers.some((m) => memberHasEventCategory(m, 'Coaching Staff') || m.role === 'Coach'),
    [orderedMembers]
  );

  const availableDisciplines = useMemo(
    () =>
      hasCoaches
        ? EVENT_DISCIPLINES
        : EVENT_DISCIPLINES.filter((d) => d !== 'Coaching Staff'),
    [hasCoaches]
  );

  const filteredMembers = useMemo(
    () => filterTeamMembersByDiscipline(orderedMembers, disciplineFilter),
    [orderedMembers, disciplineFilter]
  );

  const memberLightboxPhotos = useMemo<GalleryPhoto[]>(
    () =>
      filteredMembers
        .filter((m) => m.photoUrl.trim().length > 0)
        .map((m) => ({
          id: `member-photo-${m.id}`,
          title: m.name,
          caption: `${m.role} · ${getMemberEventCategories(m).join(' / ')} · ${m.primaryEvents} (${m.yearOrBatch})${
            m.bio.trim() ? ` — ${m.bio.trim()}` : ''
          }`,
          category: 'Team Moments',
          imageUrl: m.photoUrl.trim(),
          date: m.yearOrBatch,
          photographer: 'IIT Mandi Athletics',
          featuredOnHome: false,
          published: true,
          isPlaceholder: false,
        })),
    [filteredMembers]
  );

  const filteredPhotos = useMemo(
    () => filterGalleryByCategory(galleryPhotos, galleryCategory),
    [galleryPhotos, galleryCategory]
  );

  const handleOpenMemberPhoto = (memberId: string) => {
    const idx = memberLightboxPhotos.findIndex((p) => p.id === `member-photo-${memberId}`);
    if (idx >= 0) {
      onOpenLightbox(memberLightboxPhotos, idx);
    }
  };

  return (
    <div className="bg-[#F8F7F4] min-h-screen py-12 md:py-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* 1. Introduction & Team Portrait */}
        <section aria-labelledby="team-intro-heading">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end pb-10 border-b border-[#E4E2DC]">
            <div className="lg:col-span-7">
              {siteContent.teamEyebrow.trim() && (
                <p className="text-xs font-mono tracking-[0.16em] uppercase text-[#B45309] mb-2">
                  {siteContent.teamEyebrow}
                </p>
              )}
              <h1
                id="team-intro-heading"
                className="font-athletic text-5xl sm:text-6xl font-extrabold uppercase tracking-tight text-[#0D0D0F] leading-[0.96]"
              >
                {siteContent.teamTitle || 'Our Team'}
              </h1>
              {siteContent.teamIntro.trim() && (
                <p className="mt-5 text-base sm:text-lg text-[#52525B] max-w-2xl leading-relaxed whitespace-pre-line">
                  {siteContent.teamIntro}
                </p>
              )}
            </div>
            {(siteContent.trainingGround.trim() ||
              siteContent.campusLocation.trim() ||
              siteContent.trainingHours.trim()) && (
              <div className="lg:col-span-5 text-sm text-[#52525B] space-y-2 lg:text-right">
                {siteContent.trainingGround.trim() && (
                  <p className="font-semibold text-[#0D0D0F]">{siteContent.trainingGround}</p>
                )}
                {siteContent.campusLocation.trim() && <p>{siteContent.campusLocation}</p>}
                {siteContent.trainingHours.trim() && (
                  <p className="font-mono text-xs text-[#B45309]">{siteContent.trainingHours}</p>
                )}
              </div>
            )}
          </div>

          {landingConfig.teamBannerImage.trim() && (
            <div className="mt-8 aspect-[16/8] w-full overflow-hidden border border-[#E4E2DC] bg-[#141416]">
              <MediaImage
                src={landingConfig.teamBannerImage}
                alt="IIT Mandi Athletics contingent banner"
                eager
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </section>

        {/* 2. Event-Wise Athletics Contingent */}
        {orderedMembers.length > 0 && (
          <section aria-labelledby="contingent-heading">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4E2DC] mb-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#B45309]">
                  Squad Roster
                </p>
                <h2
                  id="contingent-heading"
                  className="font-athletic text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#0D0D0F] mt-1"
                >
                  Current Athletics Contingent
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Filter contingent by event discipline"
                className="flex flex-wrap gap-1.5"
              >
                {(['All', ...availableDisciplines] as const).map((disc) => {
                  const active = disciplineFilter === disc;
                  return (
                    <button
                      key={disc}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setDisciplineFilter(disc);
                        if (disc !== 'All') {
                          trackClick({
                            targetId: `team-filter-${disc}`,
                            label: `Team Filter: ${disc}`,
                            category: 'Content & Filters',
                            destination: 'team',
                          });
                        }
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#0A0A0B] text-[#F8F7F4] border-[#0A0A0B]'
                          : 'bg-white text-[#52525B] border-[#E4E2DC] hover:border-[#0A0A0B]'
                      }`}
                    >
                      {disc}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredMembers.length === 0 ? (
              <div className="border border-[#E4E2DC] bg-white p-10 text-sm text-[#52525B]">
                No team members listed in this category yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredMembers.map((member, idx) => (
                  <TeamMemberCard
                    key={member.id}
                    member={member}
                    index={idx}
                    onOpenPhoto={() => handleOpenMemberPhoto(member.id)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* 3. Responsive Photo Gallery with Full-Screen Lightbox */}
        {galleryPhotos.length > 0 && (
          <section id="photo-gallery" aria-labelledby="team-gallery-heading">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4E2DC] mb-8">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#B45309]">02.</p>
                <h2
                  id="team-gallery-heading"
                  className="font-athletic text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#0D0D0F] mt-1"
                >
                  Photo Gallery
                </h2>
                <p className="text-sm text-[#52525B] mt-1">
                  Training sessions, competitions, medal ceremonies, and team moments. Click any
                  photograph to view full-screen.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Filter gallery photographs by category"
                className="flex flex-wrap gap-1.5"
              >
                {(['All', ...GALLERY_CATEGORIES] as const).map((cat) => {
                  const active = galleryCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setGalleryCategory(cat)}
                      className={`px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#0A0A0B] text-[#F8F7F4] border-[#0A0A0B]'
                          : 'bg-white text-[#52525B] border-[#E4E2DC] hover:border-[#0A0A0B]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredPhotos.length === 0 ? (
              <div className="border border-[#E4E2DC] bg-white p-10 text-sm text-[#52525B]">
                No photographs in this category.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPhotos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => onOpenLightbox(filteredPhotos, idx)}
                    aria-label={`Open full-screen photo: ${photo.title}`}
                    className="group text-left border border-[#E4E2DC] bg-white overflow-hidden cursor-pointer"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#141416]">
                      <MediaImage
                        src={photo.imageUrl}
                        alt={photo.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#52525B]">
                        <span className="font-semibold text-[#B45309]">{photo.category}</span>
                        <span>{photo.date}</span>
                      </div>
                      <h3 className="font-athletic text-2xl font-bold text-[#0D0D0F] mt-1 group-hover:text-[#B45309] transition-colors">
                        {photo.title}
                      </h3>
                      {photo.caption && (
                        <p className="text-sm text-[#52525B] mt-1.5 line-clamp-2 leading-relaxed">
                          {photo.caption}
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. Contact Information & Social Media */}
        {(trimmedEmail || locationLine || safeSocialLinks.length > 0) && (
          <section
            aria-labelledby="team-contact-heading"
            className="border border-[#E4E2DC] bg-white p-8 sm:p-10"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#B45309] mb-2">
                  03. Connect
                </p>
                <h2
                  id="team-contact-heading"
                  className="font-athletic text-3xl sm:text-4xl font-bold uppercase tracking-tight text-[#0D0D0F]"
                >
                  Contact &amp; Social Media
                </h2>
                {siteContent.contactBlurb.trim() && (
                  <p className="text-sm text-[#52525B] mt-3 leading-relaxed">
                    {siteContent.contactBlurb}
                  </p>
                )}
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                {(trimmedEmail || locationLine) && (
                  <div className="space-y-2">
                    <p className="text-xs font-mono uppercase tracking-wider text-[#71717A]">
                      Coordinator Desk
                    </p>
                    {trimmedEmail && (
                      <p className="inline-flex items-center gap-2 font-medium text-[#0D0D0F]">
                        <Mail className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
                        {isDirectEmail ? (
                          <a
                            href={`mailto:${trimmedEmail}`}
                            className="hover:text-[#D97706] transition-colors"
                          >
                            {trimmedEmail}
                          </a>
                        ) : (
                          <span>{trimmedEmail}</span>
                        )}
                      </p>
                    )}
                    {locationLine && (
                      <p className="inline-flex items-start gap-2 text-[#52525B]">
                        <MapPin className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{locationLine}</span>
                      </p>
                    )}
                  </div>
                )}

                {safeSocialLinks.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-mono uppercase tracking-wider text-[#71717A]">
                      Official Channels
                    </p>
                    <ul className="space-y-2">
                      {safeSocialLinks.map((social, idx) => (
                        <li key={`${social.label}-${idx}`}>
                          <a
                            href={social.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() =>
                              trackClick({
                                targetId: `team-social-${social.label}`,
                                label: `Team Contact: ${social.label}`,
                                category: 'Social & Contact',
                                destination: 'external',
                              })
                            }
                            className="inline-flex items-center gap-1.5 text-[#0D0D0F] hover:text-[#D97706] transition-colors font-medium"
                          >
                            <span>
                              {social.label}
                              {social.handle.trim() && (
                                <>
                                  {' '}
                                  —{' '}
                                  <span className="text-[#52525B] font-normal">{social.handle}</span>
                                </>
                              )}
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
