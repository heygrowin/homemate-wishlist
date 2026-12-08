import React from 'react';
import { HomeMateScreen } from '../data/screens';

interface ScreenFrameProps {
  screen: HomeMateScreen;
  className?: string;
  style?: React.CSSProperties;
  priority?: boolean;
  accentRing?: boolean;
  labelBadge?: string;
}

/**
 * Renders an authentic HomeMate screenshot inside a subtle frame locked to the
 * original image's exact aspect ratio so the artwork is never stretched or clipped.
 */
export const ScreenFrame: React.FC<ScreenFrameProps> = ({
  screen,
  className = '',
  style,
  priority = false,
  accentRing = false,
  labelBadge,
}) => {
  return (
    <div
      className={`screen-shell relative select-none ${className}`}
      style={{
        aspectRatio: `${screen.width} / ${screen.height}`,
        boxShadow: accentRing
          ? `0 24px 60px -15px rgba(0,0,0,0.8), 0 0 0 1px ${screen.colorHex}66, 0 0 28px -8px ${screen.colorGlow}`
          : undefined,
        ...style,
      }}
    >
      <img
        src={screen.imageSrc}
        alt={screen.alt}
        width={screen.width}
        height={screen.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        className="block w-full h-full object-contain pointer-events-none"
      />
      {labelBadge && (
        <span
          className="font-mono-label absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#161b1a]/88 px-2 py-0.5 text-[10px] font-medium tracking-wide text-[#e4e6e1] backdrop-blur-sm"
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: screen.colorHex }}
          />
          {labelBadge}
        </span>
      )}
    </div>
  );
};
