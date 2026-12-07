import { useEffect, useRef, useState } from 'react';
import { Camera, Expand } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { MediaImage } from './MediaImage';

interface ScrollParallaxCoverProps {
  src: string;
  alt: string;
  caption: string;
  totalPhotos: number;
  ariaLabel: string;
  onClick: () => void;
  onUnavailable?: () => void;
}

/**
 * Editorial contingent cover frame with smooth scroll-linked vertical parallax
 * and compositor-only entrance settle. Honors prefers-reduced-motion.
 */
export function ScrollParallaxCover({
  src,
  alt,
  caption,
  totalPhotos,
  ariaLabel,
  onClick,
  onUnavailable,
}: ScrollParallaxCoverProps) {
  const frameRef = useRef<HTMLButtonElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    setLoadFailed(false);
  }, [src]);

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start end', 'end start'],
  });

  const parallaxY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : [-16, 16]);
  const parallaxScale = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    prefersReduced ? [1, 1, 1] : [1.07, 1.03, 1.07]
  );

  if (!src.trim() || loadFailed) return null;

  return (
    <motion.button
      ref={frameRef}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0.85, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="group relative block w-full h-[300px] sm:h-[360px] lg:h-[400px] overflow-hidden border border-[#26262A] hover:border-[#F59E0B] bg-[#141416] cursor-pointer text-left transition-colors"
    >
      <motion.div
        style={{ y: parallaxY, scale: parallaxScale }}
        className="w-full h-full will-change-transform"
      >
        <MediaImage
          src={src}
          alt={alt}
          onError={() => {
            setLoadFailed(true);
            onUnavailable?.();
          }}
          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </motion.div>

      {totalPhotos > 1 && (
        <div className="absolute top-3.5 right-3.5 z-10 bg-[#0A0A0B]/90 border border-[#26262A] text-[#F8F7F4] px-2.5 py-1 text-[11px] font-mono inline-flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
          <span>{totalPhotos} Photos</span>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#0A0A0B]/90 via-[#0A0A0B]/45 to-transparent p-4 flex items-center justify-between text-xs">
        <span className="text-[#D4D4D8]">{caption}</span>
        <span className="text-[#F59E0B] font-semibold inline-flex items-center gap-1.5">
          <span>Open Lightbox</span>
          <Expand className="w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
        </span>
      </div>
    </motion.button>
  );
}

interface ScrollRevealGalleryCardProps {
  src: string;
  alt: string;
  index: number;
  photoNumber: number;
  ariaLabel: string;
  onClick: () => void;
}

/**
 * Scroll-animated Inter IIT gallery tile: staggered vertical glide + scale settle
 * on scroll entry, subtle continuous inner parallax drift while scrolling, and
 * crisp editorial hover framing.
 */
export function ScrollRevealGalleryCard({
  src,
  alt,
  index,
  photoNumber,
  ariaLabel,
  onClick,
}: ScrollRevealGalleryCardProps) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    setLoadFailed(false);
  }, [src]);

  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start end', 'end start'],
  });

  // Alternating slight parallax direction across columns for organic editorial depth
  const driftRange = index % 2 === 0 ? [-14, 14] : [-10, 18];
  const innerY = useTransform(scrollYProgress, [0, 1], prefersReduced ? [0, 0] : driftRange);

  if (!src.trim() || loadFailed) return null;

  return (
    <motion.button
      ref={cardRef}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      initial={prefersReduced ? { opacity: 1 } : { opacity: 0.85, y: 26, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.55,
        delay: prefersReduced ? 0 : (index % 3) * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative aspect-[16/10] overflow-hidden border border-[#26262A] bg-[#141416] hover:border-[#F59E0B] transition-colors cursor-pointer text-left"
    >
      <motion.div
        style={{ y: innerY }}
        className="w-full h-[114%] -mt-[7%] will-change-transform"
      >
        <MediaImage
          src={src}
          alt={alt}
          onError={() => setLoadFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0A0A0B]/85 via-[#0A0A0B]/10 to-transparent opacity-70 group-hover:opacity-95 transition-opacity duration-300"
      />

      <div className="absolute inset-x-0 bottom-0 p-3.5 flex items-center justify-between gap-2 text-[11px] font-mono">
        <span className="text-[#D4D4D8] tabular-nums">
          {String(photoNumber).padStart(2, '0')}
        </span>
        <span className="text-[#F59E0B] inline-flex items-center gap-1 translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-200">
          <span>View Fullscreen</span>
          <Expand className="w-3 h-3" aria-hidden="true" />
        </span>
      </div>
    </motion.button>
  );
}
