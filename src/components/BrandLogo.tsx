import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BizPulseLogo: React.FC<BrandLogoProps> = ({ className = 'h-9 w-9' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-label="BizPulse logo"
      className={className}
    >
      <defs>
        <linearGradient id="bizpulseBg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="55%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#3730A3" />
        </linearGradient>
        <linearGradient id="bizpulsePulse" x1="12" y1="42" x2="52" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0E7FF" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>

      {/* Rounded squircle badge */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#bizpulseBg)" />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="15"
        stroke="rgba(255,255,255,0.18)"
        strokeWidth="1.5"
      />

      {/* Subtle rising equity/EBITDA columns */}
      <rect x="13" y="38" width="6" height="12" rx="2.5" fill="rgba(255,255,255,0.18)" />
      <rect x="23" y="32" width="6" height="18" rx="2.5" fill="rgba(255,255,255,0.22)" />
      <rect x="33" y="25" width="6" height="25" rx="2.5" fill="rgba(255,255,255,0.18)" />
      <rect x="43" y="20" width="6" height="30" rx="2.5" fill="rgba(255,255,255,0.26)" />

      {/* Crisp upward financial pulse line */}
      <path
        d="M11 38H19.5L24.5 28L30.5 43L37.5 22L42.5 31L51 19"
        stroke="url(#bizpulsePulse)"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Live growth terminal dot */}
      <circle cx="51" cy="19" r="4.5" fill="#34D399" stroke="#312E81" strokeWidth="1.5" />
    </svg>
  );
};
