import { memo } from 'react';
import type { AppBgTheme } from '../hooks/useAppDisplayPrefs';

interface AppBackdropProps {
  theme: AppBgTheme;
  liteMode: boolean;
}

const THEME_PALETTES: Record<
  AppBgTheme,
  { base: string; grad: string; shape1: string; shape2: string; dot: string }
> = {
  sakura: {
    base: '#fff8f6',
    grad: 'linear-gradient(155deg, #fff1f5 0%, #fff9f5 48%, #f5f0ff 100%)',
    shape1: '#fbcfe8',
    shape2: '#ddd6fe',
    dot: 'rgba(236, 148, 184, 0.22)',
  },
  cloud: {
    base: '#f4faff',
    grad: 'linear-gradient(155deg, #e0f2fe 0%, #f8fbff 52%, #ede9fe 100%)',
    shape1: '#bae6fd',
    shape2: '#c7d2fe',
    dot: 'rgba(96, 165, 250, 0.2)',
  },
  mint: {
    base: '#f4fcf7',
    grad: 'linear-gradient(155deg, #dcfce7 0%, #f6fef9 52%, #fef9c3 100%)',
    shape1: '#a7f3d0',
    shape2: '#fde68a',
    dot: 'rgba(52, 211, 153, 0.2)',
  },
  twilight: {
    base: '#fff6f0',
    grad: 'linear-gradient(155deg, #ffedd5 0%, #fff1f2 50%, #f3e8ff 100%)',
    shape1: '#fed7aa',
    shape2: '#fbcfe8',
    dot: 'rgba(251, 146, 60, 0.18)',
  },
  cream: {
    base: '#fbf7f1',
    grad: 'linear-gradient(155deg, #faf3ea 0%, #fffdf9 55%, #f5ede6 100%)',
    shape1: '#f2dcc4',
    shape2: '#e9d8d0',
    dot: 'rgba(180, 140, 120, 0.16)',
  },
};

export const AppBackdrop = memo(function AppBackdrop({ theme, liteMode }: AppBackdropProps) {
  const pal = THEME_PALETTES[theme] || THEME_PALETTES.sakura;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
      style={{
        backgroundColor: pal.base,
        backgroundImage: liteMode ? undefined : pal.grad,
        contain: 'strict',
        transform: 'translateZ(0)',
      }}
    >
      {!liteMode && (
        <svg
          className="absolute inset-0 w-full h-full opacity-55"
          viewBox="0 0 1200 800"
          preserveAspectRatio="xMidYMid slice"
        >
          {/* Soft pastel vector shapes (zero CSS blur cost!) */}
          <circle cx="110" cy="110" r="190" fill={pal.shape1} opacity="0.34" />
          <circle cx="1090" cy="160" r="220" fill={pal.shape2} opacity="0.28" />
          <circle cx="960" cy="700" r="240" fill={pal.shape1} opacity="0.22" />
          {theme === 'sakura' && (
            <g fill="#f472b6" opacity="0.25">
              <ellipse cx="260" cy="190" rx="8" ry="4" transform="rotate(-24 260 190)" />
              <ellipse cx="890" cy="120" rx="7" ry="3.5" transform="rotate(32 890 120)" />
              <ellipse cx="1040" cy="460" rx="9" ry="4.5" transform="rotate(-16 1040 460)" />
              <ellipse cx="180" cy="540" rx="7" ry="3.5" transform="rotate(28 180 540)" />
            </g>
          )}
          {theme === 'cloud' && (
            <g fill="#ffffff" opacity="0.58">
              <ellipse cx="250" cy="120" rx="54" ry="20" />
              <ellipse cx="280" cy="108" rx="34" ry="18" />
              <ellipse cx="920" cy="240" rx="64" ry="22" />
              <ellipse cx="960" cy="228" rx="40" ry="18" />
            </g>
          )}
          {theme === 'twilight' && (
            <g fill="#fb923c" opacity="0.18">
              <circle cx="620" cy="95" r="56" />
            </g>
          )}
          {theme === 'mint' && (
            <g fill="#34d399" opacity="0.22">
              <path d="M160 220 Q180 200 195 225 Q172 232 160 220 Z" />
              <path d="M1010 340 Q1034 318 1046 348 Q1022 355 1010 340 Z" />
            </g>
          )}
          {/* Delicate dot accent corners */}
          <g fill={pal.dot}>
            <circle cx="70" cy="340" r="3" />
            <circle cx="110" cy="380" r="2.5" />
            <circle cx="1120" cy="340" r="3" />
            <circle cx="1070" cy="390" r="2.5" />
          </g>
        </svg>
      )}
    </div>
  );
});
