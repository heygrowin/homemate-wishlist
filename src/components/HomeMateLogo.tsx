import React from 'react';

interface HomeMateLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const HomeMateLogo: React.FC<HomeMateLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const iconSizes = {
    sm: 28,
    md: 32,
    lg: 38,
  };
  const px = iconSizes[size];

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 shadow-sm rounded-[9px]"
      >
        <rect width="64" height="64" rx="16" fill="#217261" />
        <circle cx="40.5" cy="20.5" r="7.5" fill="#E8B44B" stroke="#C9922A" strokeWidth="1.5" />
        <path
          d="M18 22.5C18 21.1193 19.1193 20 20.5 20H43.5C44.8807 20 46 21.1193 46 22.5V34.5C46 42.5 39.8 48.5 32 49.5C24.2 48.5 18 42.5 18 34.5V22.5Z"
          fill="#F2F4EE"
        />
        <path
          d="M21 24.5H43"
          stroke="#217261"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="2.5 3.5"
        />
        <circle cx="27" cy="32.5" r="2" fill="#172421" />
        <circle cx="37" cy="32.5" r="2" fill="#172421" />
        <path
          d="M27.5 37.5C29 39.4 35 39.4 36.5 37.5"
          stroke="#172421"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight text-[#e4e6e1] ${
            size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-[17px]'
          }`}
        >
          Home<span className="text-[#67c4b1]">Mate</span>
        </span>
      )}
    </span>
  );
};
