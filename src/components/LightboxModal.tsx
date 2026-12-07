import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryPhoto } from '../types/athletics';
import { MediaImage } from './MediaImage';

interface LightboxModalProps {
  photos: GalleryPhoto[];
  activeIndex: number | null;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

export function LightboxModal({
  photos,
  activeIndex,
  onClose,
  onSelectIndex,
}: LightboxModalProps) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < photos.length;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        onSelectIndex((activeIndex + 1) % photos.length);
      } else if (e.key === 'ArrowLeft') {
        onSelectIndex((activeIndex - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeIndex, photos.length, onClose, onSelectIndex]);

  if (!isOpen || activeIndex === null) return null;

  const photo = photos[activeIndex];
  const prevIndex = (activeIndex - 1 + photos.length) % photos.length;
  const nextIndex = (activeIndex + 1) % photos.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photo lightbox: ${photo.title}`}
      className="fixed inset-0 z-50 bg-[#0A0A0B]/98 backdrop-blur-md flex flex-col justify-between p-4 md:p-8"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between text-[#F8F7F4]">
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#A1A1AA]">
          <span className="text-[#F59E0B]">
            {String(activeIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{photo.category}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo lightbox"
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#F8F7F4] border border-[#26262A] hover:border-[#F59E0B] hover:text-[#F59E0B] transition-colors cursor-pointer"
        >
          <span>Close</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main image stage */}
      <div className="relative flex-1 flex items-center justify-center my-4 min-h-0">
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => onSelectIndex(prevIndex)}
            aria-label="Previous photograph"
            className="absolute left-0 md:left-2 z-10 w-11 h-11 flex items-center justify-center bg-[#141416]/90 border border-[#26262A] text-[#F8F7F4] hover:border-[#F59E0B] hover:text-[#F59E0B] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="max-w-5xl max-h-[72vh] w-full flex items-center justify-center px-12 md:px-16">
          <MediaImage
            src={photo.imageUrl}
            alt={photo.title}
            eager
            fallbackTitle={photo.title}
            className="max-h-[70vh] w-auto max-w-full object-contain border border-[#26262A]"
          />
        </div>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => onSelectIndex(nextIndex)}
            aria-label="Next photograph"
            className="absolute right-0 md:right-2 z-10 w-11 h-11 flex items-center justify-center bg-[#141416]/90 border border-[#26262A] text-[#F8F7F4] hover:border-[#F59E0B] hover:text-[#F59E0B] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom caption bar */}
      <div className="max-w-4xl mx-auto w-full border-t border-[#26262A] pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h3 className="font-athletic text-2xl font-bold text-[#F8F7F4] tracking-wide">
            {photo.title}
          </h3>
          {photo.caption && (
            <p className="text-sm text-[#A1A1AA] mt-1 max-w-2xl leading-relaxed">
              {photo.caption}
            </p>
          )}
        </div>
        <div className="text-xs text-[#A1A1AA] shrink-0 flex items-center gap-2">
          <span>{photo.date}</span>
          {photo.photographer && (
            <>
              <span aria-hidden="true">·</span>
              <span>Photo: {photo.photographer}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
