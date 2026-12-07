import { useEffect, useState } from 'react';
import { useAthleticsData } from '../context/AthleticsDataContext';

interface TeamLogoProps {
  variant?: 'dark' | 'light';
  logoUrlOverride?: string;
  brandTitleOverride?: string;
}

export function TeamLogo({
  variant = 'light',
  logoUrlOverride,
  brandTitleOverride,
}: TeamLogoProps) {
  const { branding } = useAthleticsData();
  const activeLogoUrl = logoUrlOverride !== undefined ? logoUrlOverride : branding.logoUrl;
  const activeTitle =
    brandTitleOverride !== undefined
      ? brandTitleOverride
      : branding.brandTitle || 'IIT Mandi Athletics';

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [activeLogoUrl]);

  const strokeColor = variant === 'dark' ? '#F8F7F4' : '#0A0A0B';
  const textColor = variant === 'dark' ? 'text-[#F8F7F4]' : 'text-[#0D0D0F]';

  const showCustomImage = Boolean(activeLogoUrl.trim()) && !imgFailed;

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      {showCustomImage ? (
        <img
          src={activeLogoUrl}
          alt={`${activeTitle} logo`}
          onError={() => setImgFailed(true)}
          className="w-8 h-8 object-contain shrink-0"
        />
      ) : (
        <svg
          width="30"
          height="30"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect x="1.5" y="1.5" width="33" height="33" stroke={strokeColor} strokeWidth="2" />
          {/* Stylized Himalayan peak + 3-lane track arc */}
          <path
            d="M7 24L15.5 11L21 19L24.5 14L29 24"
            stroke={strokeColor}
            strokeWidth="2.1"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
          <path d="M7 28.5H29" stroke="#D97706" strokeWidth="2.5" />
        </svg>
      )}
      <span
        className={`font-athletic text-xl font-bold tracking-[0.04em] uppercase leading-none ${textColor}`}
      >
        {activeTitle}
      </span>
    </span>
  );
}
