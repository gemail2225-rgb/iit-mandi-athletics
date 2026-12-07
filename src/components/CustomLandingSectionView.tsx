import { ArrowRight, ExternalLink } from 'lucide-react';
import { useAthleticsData } from '../context/AthleticsDataContext';
import type { CustomLandingSection, GalleryPhoto, PageKey } from '../types/athletics';
import { MediaImage } from './MediaImage';

interface CustomLandingSectionViewProps {
  section: CustomLandingSection;
  onNavigate: (page: PageKey) => void;
  onOpenLightbox: (photos: GalleryPhoto[], index: number) => void;
}

const INTERNAL_PAGES: readonly PageKey[] = ['home', 'inter-iit', 'achievements', 'team'];

function isInternalPage(target: string): target is PageKey {
  return (INTERNAL_PAGES as readonly string[]).includes(target);
}

function isSafeExternalUrl(target: string): boolean {
  return /^https?:\/\/\S+$/i.test(target.trim());
}

export function CustomLandingSectionView({
  section,
  onNavigate,
  onOpenLightbox,
}: CustomLandingSectionViewProps) {
  const { trackClick } = useAthleticsData();
  const isDark = section.theme === 'dark';
  const images = section.images.filter((url) => url.trim().length > 0);

  const lightboxPhotos: GalleryPhoto[] = images.map((url, idx) => ({
    id: `${section.id}-img-${idx}`,
    title: section.title,
    caption: section.eyebrow || section.body.slice(0, 140),
    category: 'Team Moments',
    imageUrl: url,
    date: '',
    photographer: 'IIT Mandi Athletics',
    featuredOnHome: false,
    published: true,
    isPlaceholder: false,
  }));

  const renderCta = () => {
    const label = section.ctaLabel.trim();
    const target = section.ctaTarget.trim();
    if (!label || !target) return null;

    if (isInternalPage(target)) {
      return (
        <button
          type="button"
          onClick={() => {
            trackClick({
              targetId: `custom-cta-${section.id}`,
              label: `${section.title}: ${label}`,
              category: 'Homepage Section',
              destination: target,
            });
            onNavigate(target);
          }}
          className="group inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#D97706] hover:bg-[#F59E0B] text-[#0A0A0B] text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
        >
          <span>{label}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      );
    }

    if (isSafeExternalUrl(target)) {
      return (
        <a
          href={target}
          target="_blank"
          rel="noreferrer"
          onClick={() =>
            trackClick({
              targetId: `custom-cta-${section.id}`,
              label: `${section.title}: ${label}`,
              category: 'Homepage Section',
              destination: 'external',
            })
          }
          className="group inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#D97706] hover:bg-[#F59E0B] text-[#0A0A0B] text-xs font-bold uppercase tracking-[0.14em] transition-colors"
        >
          <span>{label}</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      );
    }

    return null;
  };

  // Layout 1: Full-Width Photo Banner
  if (section.layout === 'full-banner') {
    const bgImage = images[0] || '';
    return (
      <section
        aria-labelledby={`custom-sec-${section.id}`}
        className="relative bg-[#0A0A0B] text-[#F8F7F4] border-t border-[#1F1F23] overflow-hidden"
      >
        <div className="relative min-h-[420px] flex items-end">
          {bgImage && (
            <div className="absolute inset-0">
              <MediaImage
                src={bgImage}
                alt={section.title}
                className="w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B] via-[#0A0A0B]/65 to-[#0A0A0B]/25"
              />
            </div>
          )}

          <div className="relative z-10 max-w-[1280px] mx-auto w-full px-4 sm:px-6 lg:px-8 py-20 md:py-24">
            <div className="max-w-2xl space-y-5">
              {section.eyebrow && (
                <p className="text-xs font-mono tracking-[0.2em] uppercase text-[#F59E0B]">
                  {section.eyebrow}
                </p>
              )}
              <h2
                id={`custom-sec-${section.id}`}
                className="font-athletic text-4xl sm:text-6xl font-extrabold uppercase tracking-tight leading-[0.94]"
              >
                {section.title}
              </h2>
              {section.body && (
                <p className="text-base sm:text-lg text-[#D4D4D8] leading-relaxed whitespace-pre-line">
                  {section.body}
                </p>
              )}
              <div className="pt-2">{renderCta()}</div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const surfaceClass = isDark
    ? 'bg-[#0A0A0B] text-[#F8F7F4] border-t border-[#1F1F23]'
    : 'bg-[#F8F7F4] text-[#0D0D0F] border-t border-[#E4E2DC]';
  const eyebrowClass = isDark ? 'text-[#F59E0B]' : 'text-[#B45309]';
  const bodyClass = isDark ? 'text-[#D4D4D8]' : 'text-[#52525B]';
  const frameBorder = isDark ? 'border-[#26262A]' : 'border-[#E4E2DC]';

  // Layout 2: Split Text + Photo
  if (section.layout === 'split-image' && images.length > 0) {
    return (
      <section aria-labelledby={`custom-sec-${section.id}`} className={`${surfaceClass} py-20 md:py-24`}>
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div>
              {section.eyebrow && (
                <p className={`text-xs font-mono tracking-[0.2em] uppercase ${eyebrowClass} mb-2.5`}>
                  {section.eyebrow}
                </p>
              )}
              <h2
                id={`custom-sec-${section.id}`}
                className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-[0.95]"
              >
                {section.title}
              </h2>
            </div>
            {section.body && (
              <p className={`text-base leading-relaxed whitespace-pre-line ${bodyClass}`}>
                {section.body}
              </p>
            )}
            <div>{renderCta()}</div>
          </div>

          <div className="lg:col-span-6">
            <button
              type="button"
              onClick={() => onOpenLightbox(lightboxPhotos, 0)}
              aria-label={`Inspect photo for ${section.title}`}
              className={`group block w-full aspect-[16/10] overflow-hidden border ${frameBorder} bg-[#141416] cursor-pointer`}
            >
              <MediaImage
                src={images[0]}
                alt={section.title}
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              />
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Layout 3: Photo Strip / Grid Showcase (or Text-Only fallback when no images)
  return (
    <section aria-labelledby={`custom-sec-${section.id}`} className={`${surfaceClass} py-20 md:py-24`}>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            {section.eyebrow && (
              <p className={`text-xs font-mono tracking-[0.2em] uppercase ${eyebrowClass}`}>
                {section.eyebrow}
              </p>
            )}
            <h2
              id={`custom-sec-${section.id}`}
              className="font-athletic text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-[0.96]"
            >
              {section.title}
            </h2>
            {section.body && (
              <p className={`text-base leading-relaxed whitespace-pre-line ${bodyClass}`}>
                {section.body}
              </p>
            )}
          </div>
          <div className="shrink-0">{renderCta()}</div>
        </div>

        {section.layout !== 'text-only' && images.length > 0 && (
          <div
            className={`grid grid-cols-1 ${
              images.length === 1
                ? 'md:grid-cols-1'
                : images.length === 2
                  ? 'sm:grid-cols-2'
                  : 'sm:grid-cols-2 lg:grid-cols-3'
            } gap-5`}
          >
            {images.map((url, idx) => (
              <button
                key={`${section.id}-photo-${idx}`}
                type="button"
                onClick={() => onOpenLightbox(lightboxPhotos, idx)}
                aria-label={`View photo ${idx + 1} from ${section.title}`}
                className={`group block aspect-[16/10] overflow-hidden border ${frameBorder} bg-[#141416] cursor-pointer`}
              >
                <MediaImage
                  src={url}
                  alt={`${section.title} photo ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
