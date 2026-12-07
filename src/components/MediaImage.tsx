import { useEffect, useState } from 'react';

interface MediaImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  eager?: boolean;
  onError?: () => void;
}

export function MediaImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle = 'IIT Mandi Athletics',
  fallbackSubtitle = '',
  eager = false,
  onError,
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#141416] text-[#F8F7F4] p-6 text-center select-none ${className}`}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 36 36"
          fill="none"
          aria-hidden="true"
          className="mb-3 opacity-70"
        >
          <path d="M5 24L14 11L20 19L24 14L31 24" stroke="#F8F7F4" strokeWidth="1.75" />
          <path d="M5 29H31" stroke="#D97706" strokeWidth="2" />
        </svg>
        <span className="font-athletic text-lg font-semibold tracking-wide uppercase text-[#F8F7F4]">
          {fallbackTitle}
        </span>
        {fallbackSubtitle && <span className="text-xs text-[#A1A1AA] mt-1">{fallbackSubtitle}</span>}
      </div>
    );
  }

  const isInlineDataUrl = src.startsWith('data:');
  const shouldEagerLoad = eager || isInlineDataUrl;

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={shouldEagerLoad ? 'eager' : 'lazy'}
      decoding={shouldEagerLoad ? 'sync' : 'async'}
      onError={() => {
        setFailed(true);
        onError?.();
      }}
      className={className}
    />
  );
}
