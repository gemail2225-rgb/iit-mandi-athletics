import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Camera, MapPin } from 'lucide-react';
import type { AthleticsEvent, GalleryPhoto } from '../types/athletics';
import { getEventVisibility } from '../utils/athleticsLogic';
import { MediaImage } from './MediaImage';

interface EventDetailViewProps {
  event: AthleticsEvent;
  onBack: () => void;
  onOpenLightbox: (photos: GalleryPhoto[], startIndex: number) => void;
}

const TYPE_LABELS: Record<AthleticsEvent['type'], string> = {
  upcoming: 'Competition',
  'inter-college': 'Inter-College Event',
  'intra-college': 'Intra-College Event',
};

export function EventDetailView({ event, onBack, onOpenLightbox }: EventDetailViewProps) {
  const [coverBroken, setCoverBroken] = useState(false);

  useEffect(() => {
    setCoverBroken(false);
  }, [event.id, event.coverImage]);

  const visibility = getEventVisibility(event);
  const totalMedals = event.medalsGold + event.medalsSilver + event.medalsBronze;
  const showCover = visibility.hasCoverImage && !coverBroken;

  const eventPhotos: GalleryPhoto[] = visibility.allPhotos.map((url, idx) => ({
    id: `${event.id}-photo-${idx}`,
    title: `${event.name} — Photo ${idx + 1}`,
    caption: `${event.date} · ${event.venue}`,
    category: 'Competitions',
    imageUrl: url,
    date: event.date,
    photographer: 'IIT Mandi Athletics Archive',
    featuredOnHome: false,
    published: true,
    isPlaceholder: event.isPlaceholder,
  }));

  const hasBodyContent = visibility.hasPhotos || visibility.hasResults || visibility.hasParticipants;

  return (
    <article className="bg-[#F8F7F4] min-h-screen">
      {/* Header Banner */}
      <div className="bg-[#0A0A0B] text-[#F8F7F4] border-b border-[#26262A]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#F59E0B] transition-colors mb-8 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Achievements</span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div
              className={`${
                showCover ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl'
              } flex flex-col justify-between`}
            >
              <div>
                <p className="inline-flex items-center gap-3 text-xs font-mono tracking-[0.18em] uppercase text-[#F59E0B] mb-4">
                  <span aria-hidden="true" className="inline-block w-8 h-[2px] bg-[#F59E0B]" />
                  <span>
                    {TYPE_LABELS[event.type]} · {event.year}
                  </span>
                </p>
                <h1 className="font-athletic text-4xl sm:text-6xl font-extrabold uppercase tracking-tight text-balance leading-[0.95]">
                  {event.name}
                </h1>
                {visibility.hasDescription && (
                  <p className="mt-5 text-base text-[#D4D4D8] max-w-2xl leading-relaxed">
                    {event.description}
                  </p>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-[#26262A] flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#A1A1AA]">
                <span className="inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>{event.date}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                  <span>{event.venue}</span>
                </span>
                {eventPhotos.length > 0 && (
                  <span className="inline-flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                    <span>
                      {eventPhotos.length} {eventPhotos.length === 1 ? 'Photo' : 'Photos'}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {showCover && (
              <div className="lg:col-span-5">
                <button
                  type="button"
                  onClick={() => eventPhotos.length > 0 && onOpenLightbox(eventPhotos, 0)}
                  aria-label={`Inspect cover photo of ${event.name}`}
                  className="group relative block aspect-[16/10] lg:h-full w-full overflow-hidden border border-[#26262A] cursor-pointer text-left"
                >
                  <MediaImage
                    src={event.coverImage}
                    alt={event.name}
                    eager
                    fallbackTitle={event.name}
                    onError={() => setCoverBroken(true)}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  {eventPhotos.length > 0 && (
                    <div className="absolute bottom-3 right-3 bg-[#0A0A0B]/85 px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider text-[#F59E0B]">
                      Open Lightbox
                    </div>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Medal Summary Strip (only when medals are logged) */}
      {visibility.hasMedals && (
        <div className="bg-white border-b border-[#E4E2DC]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-7 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#52525B]">
                Gold Medals
              </p>
              <p className="font-athletic text-4xl font-extrabold tabular-nums text-[#D97706] mt-1">
                {String(event.medalsGold).padStart(2, '0')}
              </p>
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#52525B]">
                Silver Medals
              </p>
              <p className="font-athletic text-4xl font-extrabold tabular-nums text-[#0D0D0F] mt-1">
                {String(event.medalsSilver).padStart(2, '0')}
              </p>
            </div>
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#52525B]">
                Bronze Medals
              </p>
              <p className="font-athletic text-4xl font-extrabold tabular-nums text-[#0D0D0F] mt-1">
                {String(event.medalsBronze).padStart(2, '0')}
              </p>
            </div>
            <div className="sm:border-l sm:border-[#E4E2DC] sm:pl-6">
              <p className="text-xs font-mono uppercase tracking-wider text-[#52525B]">
                Total Medals
              </p>
              <p className="font-athletic text-4xl font-extrabold tabular-nums text-[#0D0D0F] mt-1">
                {String(totalMedals).padStart(2, '0')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      {hasBodyContent && (
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
          {/* Competition Photographs */}
          {visibility.hasPhotos && (
            <section aria-labelledby="event-photos-heading">
              <div className="flex items-end justify-between gap-4 pb-4 border-b border-[#E4E2DC] mb-6">
                <div>
                  <h2
                    id="event-photos-heading"
                    className="font-athletic text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#0D0D0F]"
                  >
                    Competition Photos
                  </h2>
                  <p className="text-sm text-[#52525B] mt-1">
                    Select any photograph to view full screen.
                  </p>
                </div>
                <span className="text-xs font-mono text-[#71717A] tabular-nums">
                  {eventPhotos.length} {eventPhotos.length === 1 ? 'frame' : 'frames'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {eventPhotos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => onOpenLightbox(eventPhotos, idx)}
                    aria-label={`Open photograph: ${photo.title}`}
                    className="group relative aspect-[4/3] overflow-hidden border border-[#E4E2DC] bg-[#141416] cursor-pointer text-left"
                  >
                    <MediaImage
                      src={photo.imageUrl}
                      alt={photo.title}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0A0B]/85 to-transparent p-3.5 flex items-center justify-between text-xs text-[#F8F7F4]">
                      <span className="font-mono">Frame {String(idx + 1).padStart(2, '0')}</span>
                      <span className="text-[#F59E0B] font-semibold uppercase tracking-wider">
                        View
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Event-wise Results Table */}
          {visibility.hasResults && (
            <section aria-labelledby="event-results-heading">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#E4E2DC] mb-6">
                <div>
                  <h2
                    id="event-results-heading"
                    className="font-athletic text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#0D0D0F]"
                  >
                    Event-Wise Results &amp; Medalists
                  </h2>
                  <p className="text-sm text-[#52525B] mt-1">
                    Rankings, timings, distances, and medals from this competition.
                  </p>
                </div>
                {event.isPlaceholder && (
                  <p className="text-xs font-mono text-[#B45309]">
                    Placeholder rows — awaiting verified meet sheet
                  </p>
                )}
              </div>

              <div className="overflow-x-auto border border-[#E4E2DC] bg-white">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E2DC] bg-[#F1EFEA] text-xs font-mono uppercase tracking-wider text-[#52525B]">
                      <th className="py-3.5 px-4 font-medium">Event</th>
                      <th className="py-3.5 px-4 font-medium">Athlete / Squad</th>
                      <th className="py-3.5 px-4 font-medium">Rank</th>
                      <th className="py-3.5 px-4 font-medium">Timing / Distance</th>
                      <th className="py-3.5 px-4 font-medium">Medal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E2DC] text-sm">
                    {event.results.map((row, idx) => (
                      <tr
                        key={`${row.eventName}-${idx}`}
                        className="hover:bg-[#F8F7F4] transition-colors"
                      >
                        <td className="py-3.5 px-4 font-semibold text-[#0D0D0F]">
                          {row.eventName}
                        </td>
                        <td className="py-3.5 px-4 text-[#27272A]">{row.athleteName}</td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-[#52525B]">
                          {row.rank}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums font-medium text-[#0D0D0F]">
                          {row.mark}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold">
                          <span
                            className={
                              row.medal === 'Gold'
                                ? 'text-[#B45309]'
                                : row.medal === 'Silver'
                                  ? 'text-[#52525B]'
                                  : row.medal === 'Bronze'
                                    ? 'text-[#9A3412]'
                                    : 'text-[#71717A] font-normal'
                            }
                          >
                            {row.medal === 'None' ? '—' : row.medal}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Participating Athletes */}
          {visibility.hasParticipants && (
            <section aria-labelledby="participants-heading">
              <div className="pb-4 border-b border-[#E4E2DC] mb-6">
                <h2
                  id="participants-heading"
                  className="font-athletic text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#0D0D0F]"
                >
                  Participating Contingent
                </h2>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-3 text-sm text-[#27272A]">
                {event.participants.map((athlete, idx) => (
                  <li
                    key={`${athlete}-${idx}`}
                    className="py-2.5 border-b border-[#E4E2DC] flex items-center justify-between"
                  >
                    <span>{athlete}</span>
                    <span className="text-xs font-mono tabular-nums text-[#71717A]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </article>
  );
}
