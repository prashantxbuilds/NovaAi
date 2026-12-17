import { useId } from 'react';

interface NovaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES: Record<NonNullable<NovaLogoProps['size']>, string> = {
  sm: 'w-7 h-7',
  md: 'w-8 h-8',
  lg: 'w-14 h-14',
  xl: 'w-20 h-20',
};

export function NovaLogo({ size = 'md' }: NovaLogoProps) {
  const uid = useId().replace(/:/g, '');
  const orbitGradId = `nova-orbit-${uid}`;
  const ribbonGradId = `nova-ribbon-${uid}`;

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} shrink-0`}
    >
      <defs>
        <linearGradient id={orbitGradId} x1="6" y1="28" x2="34" y2="11" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="52%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
        <linearGradient id={ribbonGradId} x1="11" y1="11" x2="29" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D4D4D8" />
        </linearGradient>
      </defs>

      {/* Sculpted dark obsidian badge */}
      <rect x="1" y="1" width="38" height="38" rx="11" fill="#0A0A0A" stroke="#262626" strokeWidth="1.2" />

      {/* Back half of tilted orbital ring */}
      <path
        d="M6.8 24.4C5.4 20.6 10.6 15.6 18.2 13.2C25.8 10.8 32.8 11.9 34.1 15.6"
        stroke={`url(#${orbitGradId})`}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* Sculpted N-prism pillars + diagonal light bridge */}
      <path
        d="M11 28.5V12.8C11 11.8 11.8 11 12.8 11H14.6L25.4 25.4V11.5H29V27.2C29 28.2 28.2 29 27.2 29H25.4L14.6 14.6V28.5H11Z"
        fill={`url(#${ribbonGradId})`}
      />

      {/* Crisp facet highlight on left & right prism edges */}
      <path d="M11 12.8C11 11.8 11.8 11 12.8 11H14.6V28.5H11V12.8Z" fill="#FFFFFF" />
      <path d="M25.4 11.5H29V27.2C29 28.2 28.2 29 27.2 29H25.4V11.5Z" fill="#FFFFFF" />

      {/* Dark eclipse cutout so front orbital arc weaves cleanly in front of the N */}
      <path
        d="M34.1 15.6C35.4 19.4 30.2 24.4 22.6 26.8C15 29.2 8.1 28.1 6.8 24.4"
        stroke="#0A0A0A"
        strokeWidth="3.6"
        strokeLinecap="round"
      />

      {/* Prismatic front orbital arc */}
      <path
        d="M34.1 15.6C35.4 19.4 30.2 24.4 22.6 26.8C15 29.2 8.1 28.1 6.8 24.4"
        stroke={`url(#${orbitGradId})`}
        strokeWidth="1.9"
        strokeLinecap="round"
      />

      {/* Supernova orbital spark node */}
      <circle cx="31.5" cy="10.2" r="2.3" fill="#4ADE80" />
      <circle cx="31.5" cy="10.2" r="1" fill="#FFFFFF" />
    </svg>
  );
}
