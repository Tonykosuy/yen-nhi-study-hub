import { memo, useId } from 'react';
import { getSpeciesMeta } from '../data/petCatalog';
import type {
  PetAccessoryId,
  PetAnimType,
  PetMoodKey,
  PetSpeciesId,
  PetStageId,
} from '../types/study';

interface PetSpriteProps {
  species: PetSpeciesId;
  stage: PetStageId;
  level?: number;
  mood?: PetMoodKey;
  accessory?: PetAccessoryId;
  anim?: PetAnimType | null;
  walking?: boolean;
  facing?: 1 | -1;
  size?: 'sm' | 'md' | 'lg';
  liteMode?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 56,
  md: 112,
  lg: 184,
};

function renderTail(species: PetSpeciesId, body: string, accent: string, liteMode: boolean) {
  const tailAnim = liteMode ? '' : 'animate-pet-tail';
  switch (species) {
    case 'cat':
      return (
        <g className={tailAnim} style={{ transformOrigin: '124px 134px' }}>
          <path d="M124 136 Q158 130 152 102" fill="none" stroke={accent} strokeWidth="10" strokeLinecap="round" />
        </g>
      );
    case 'corgi':
      return (
        <g className={tailAnim} style={{ transformOrigin: '126px 128px' }}>
          <circle cx="136" cy="126" r="10" fill={body} stroke={accent} strokeWidth="2" />
        </g>
      );
    case 'red_panda':
      return (
        <g className={tailAnim} style={{ transformOrigin: '126px 132px' }}>
          <path d="M126 134 Q162 126 154 96 Q146 84 134 102 Q126 116 124 130 Z" fill={body} stroke={accent} strokeWidth="2.5" />
          <path d="M142 122 Q154 114 152 104" stroke={accent} strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'fox':
      return (
        <g className={tailAnim} style={{ transformOrigin: '126px 132px' }}>
          <path d="M126 135 Q164 128 156 96 Q146 92 132 114 Z" fill={body} stroke={accent} strokeWidth="2.2" />
          <path d="M148 100 Q156 94 156 96 Q156 108 148 112 Z" fill="#fffaf5" />
        </g>
      );
    case 'dragon':
      return (
        <g className={tailAnim} style={{ transformOrigin: '126px 136px' }}>
          <path d="M128 138 Q154 140 156 124 Q146 124 144 132" fill={body} stroke={accent} strokeWidth="2.2" />
        </g>
      );
    default:
      return null;
  }
}

function renderEarsAndWings(
  species: PetSpeciesId,
  body: string,
  accent: string,
  earInner: string,
  liteMode: boolean
) {
  const earAnim = liteMode ? '' : 'animate-pet-ear';
  switch (species) {
    case 'bunny':
      return (
        <g className={earAnim} style={{ transformOrigin: '90px 62px' }}>
          <ellipse cx="66" cy="40" rx="13" ry="30" transform="rotate(-12 66 40)" fill={body} stroke={accent} strokeWidth="2.5" />
          <ellipse cx="67" cy="42" rx="7" ry="20" transform="rotate(-12 67 42)" fill={earInner} />
          <ellipse cx="114" cy="40" rx="13" ry="30" transform="rotate(12 114 40)" fill={body} stroke={accent} strokeWidth="2.5" />
          <ellipse cx="113" cy="42" rx="7" ry="20" transform="rotate(12 113 42)" fill={earInner} />
        </g>
      );
    case 'corgi':
      return (
        <g className={earAnim} style={{ transformOrigin: '90px 64px' }}>
          <path d="M52 74 L42 32 L78 58 Z" fill={accent} stroke="#8c5424" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M52 66 L48 42 L68 58 Z" fill={earInner} />
          <path d="M128 74 L138 32 L102 58 Z" fill={accent} stroke="#8c5424" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M128 66 L132 42 L112 58 Z" fill={earInner} />
        </g>
      );
    case 'red_panda':
      return (
        <g className={earAnim} style={{ transformOrigin: '90px 62px' }}>
          <circle cx="56" cy="58" r="15" fill={body} stroke={accent} strokeWidth="2.5" />
          <circle cx="56" cy="58" r="9" fill={earInner} />
          <circle cx="124" cy="58" r="15" fill={body} stroke={accent} strokeWidth="2.5" />
          <circle cx="124" cy="58" r="9" fill={earInner} />
        </g>
      );
    case 'fox':
      return (
        <g className={earAnim} style={{ transformOrigin: '90px 62px' }}>
          <path d="M54 72 L46 28 L82 56 Z" fill={body} stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M55 62 L51 39 L71 54 Z" fill={earInner} />
          <path d="M126 72 L134 28 L98 56 Z" fill={body} stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M125 62 L129 39 L109 54 Z" fill={earInner} />
        </g>
      );
    case 'capybara':
      return (
        <g className={earAnim} style={{ transformOrigin: '90px 60px' }}>
          <ellipse cx="58" cy="60" rx="10" ry="8" transform="rotate(-20 58 60)" fill={accent} />
          <ellipse cx="122" cy="60" rx="10" ry="8" transform="rotate(20 122 60)" fill={accent} />
        </g>
      );
    case 'duck':
      return (
        <g>
          <path d="M84 48 Q88 34 94 46 Q99 36 102 50" fill="none" stroke={accent} strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="44" cy="120" rx="12" ry="8" transform="rotate(-18 44 120)" fill={accent} opacity="0.92" />
          <ellipse cx="136" cy="120" rx="12" ry="8" transform="rotate(18 136 120)" fill={accent} opacity="0.92" />
        </g>
      );
    case 'dragon':
      return (
        <g>
          <path d="M46 112 Q18 92 26 118 Q36 124 46 126 Z" fill="#fef3c7" stroke={accent} strokeWidth="2.2" />
          <path d="M134 112 Q162 92 154 118 Q144 124 134 126 Z" fill="#fef3c7" stroke={accent} strokeWidth="2.2" />
          <path d="M64 56 L58 34 L76 49 Z" fill="#fde68a" stroke="#d97706" strokeWidth="2" strokeLinejoin="round" />
          <path d="M116 56 L122 34 L104 49 Z" fill="#fde68a" stroke="#d97706" strokeWidth="2" strokeLinejoin="round" />
        </g>
      );
    case 'cat':
    default:
      return (
        <g className={earAnim} style={{ transformOrigin: '90px 62px' }}>
          <path d="M54 72 L48 34 L82 56 Z" fill={body} stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M56 64 L54 44 L73 57 Z" fill={earInner} />
          <path d="M126 72 L132 34 L98 56 Z" fill={body} stroke={accent} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M124 64 L126 44 L107 57 Z" fill={earInner} />
        </g>
      );
  }
}

function renderFaceDetails(species: PetSpeciesId, mood: PetMoodKey, liteMode: boolean) {
  const isSleep = mood === 'sleeping';
  const isLove = mood === 'love';
  const isEat = mood === 'eating';
  const isHappy = mood === 'happy' || mood === 'bathing';
  const isSad = mood === 'hungry' || mood === 'tired' || mood === 'dirty';

  const eyes = (() => {
    if (isSleep) {
      return (
        <g stroke="#4a303c" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M62 94 Q70 100 78 94" />
          <path d="M102 94 Q110 100 118 94" />
        </g>
      );
    }
    if (isLove) {
      return (
        <g fill="#f43f5e">
          <path d="M70 98 C64 92 61 86 66 84 C69 83 70 86 70 86 C70 86 71 83 74 84 C79 86 76 92 70 98 Z" />
          <path d="M110 98 C104 92 101 86 106 84 C109 83 110 86 110 86 C110 86 111 83 114 84 C119 86 116 92 110 98 Z" />
        </g>
      );
    }
    if (isEat || mood === 'bathing') {
      return (
        <g stroke="#4a303c" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M63 94 Q70 86 77 94" />
          <path d="M103 94 Q110 86 117 94" />
        </g>
      );
    }
    return (
      <g className={liteMode ? '' : 'animate-pet-blink'} style={{ transformOrigin: '90px 92px' }}>
        <circle cx="70" cy="92" r={isSad ? 5.2 : 6.6} fill="#3f2733" />
        <circle cx="72.4" cy="89.4" r="2.5" fill="#ffffff" />
        <circle cx="67.8" cy="94.5" r="1.2" fill="#ffffff" opacity="0.78" />
        <circle cx="110" cy="92" r={isSad ? 5.2 : 6.6} fill="#3f2733" />
        <circle cx="112.4" cy="89.4" r="2.5" fill="#ffffff" />
        <circle cx="107.8" cy="94.5" r="1.2" fill="#ffffff" opacity="0.78" />
        {isSad && (
          <g stroke="#6f4c5c" strokeWidth="2" strokeLinecap="round">
            <line x1="62" y1="81" x2="73" y2="83" />
            <line x1="118" y1="81" x2="107" y2="83" />
          </g>
        )}
      </g>
    );
  })();

  const noseMouth = (() => {
    if (species === 'duck') {
      return (
        <ellipse
          cx="90"
          cy="104"
          rx="11"
          ry={isEat ? 8 : 6}
          fill="#fb923c"
          stroke="#ea580c"
          strokeWidth="1.8"
        />
      );
    }
    if (species === 'capybara') {
      return (
        <g>
          <ellipse cx="90" cy="103" rx="14" ry="9" fill="#9c7352" opacity="0.55" />
          <ellipse cx="90" cy="100" rx="5.5" ry="3.5" fill="#4a3022" />
          <path
            d={isSad ? 'M84 109 Q90 106 96 109' : 'M84 107 Q90 112 96 107'}
            stroke="#4a3022"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    }
    return (
      <g>
        <ellipse cx="90" cy="100" rx="4.5" ry="3" fill={species === 'corgi' || species === 'fox' ? '#3f2733' : '#f472b6'} />
        {isEat ? (
          <ellipse cx="90" cy="108" rx="6" ry="5" fill="#fb7185" />
        ) : isSad ? (
          <path d="M84 110 Q90 105 96 110" stroke="#4a303c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        ) : isHappy || isLove ? (
          <path d="M82 106 Q86 112 90 106 Q94 112 98 106" stroke="#4a303c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M85 107 Q90 110 95 107" stroke="#4a303c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        )}
      </g>
    );
  })();

  const cheeks = (
    <g fill="#fb7185" opacity={isLove ? 0.58 : 0.36}>
      <ellipse cx="56" cy="103" rx="8.5" ry="5" />
      <ellipse cx="124" cy="103" rx="8.5" ry="5" />
    </g>
  );

  const speciesFaceMarks =
    species === 'cat' ? (
      <g stroke="#d89488" strokeWidth="1.8" strokeLinecap="round" opacity="0.8">
        <line x1="42" y1="98" x2="52" y2="100" />
        <line x1="41" y1="105" x2="51" y2="105" />
        <line x1="138" y1="98" x2="128" y2="100" />
        <line x1="139" y1="105" x2="129" y2="105" />
      </g>
    ) : species === 'red_panda' ? (
      <g fill="#fff3ea" opacity="0.9">
        <ellipse cx="70" cy="81" rx="7" ry="4" transform="rotate(-10 70 81)" />
        <ellipse cx="110" cy="81" rx="7" ry="4" transform="rotate(10 110 81)" />
      </g>
    ) : species === 'capybara' ? (
      <g>
        <circle cx="90" cy="48" r="10" fill="#fb923c" stroke="#ea580c" strokeWidth="1.8" />
        <path d="M90 38 Q95 33 99 36 Q94 40 90 38 Z" fill="#22c55e" />
      </g>
    ) : null;

  return (
    <g>
      {speciesFaceMarks}
      {cheeks}
      {eyes}
      {noseMouth}
    </g>
  );
}

function renderAccessory(acc: PetAccessoryId, isEgg: boolean) {
  const yOff = isEgg ? 12 : 0;
  switch (acc) {
    case 'pink_bow':
      return (
        <g transform={`translate(108, ${50 + yOff}) rotate(14)`}>
          <path d="M0 0 L-12 -7 Q-15 0 -12 7 Z" fill="#f472b6" stroke="#be185d" strokeWidth="1.6" />
          <path d="M0 0 L12 -7 Q15 0 12 7 Z" fill="#f472b6" stroke="#be185d" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="4" fill="#fbcfe8" stroke="#be185d" strokeWidth="1.5" />
        </g>
      );
    case 'glasses':
      if (isEgg) return null;
      return (
        <g stroke="#334155" strokeWidth="2.4" fill="rgba(255,255,255,0.22)">
          <circle cx="70" cy="92" r="11" />
          <circle cx="110" cy="92" r="11" />
          <line x1="81" y1="92" x2="99" y2="92" />
        </g>
      );
    case 'scarf':
      if (isEgg) return null;
      return (
        <g>
          <path d="M58 118 Q90 130 122 118 L120 128 Q90 138 60 128 Z" fill="#fb7185" stroke="#be123c" strokeWidth="1.6" />
          <path d="M108 124 L116 146 L104 148 L100 128 Z" fill="#fda4af" stroke="#be123c" strokeWidth="1.6" />
        </g>
      );
    case 'beret':
      return (
        <g transform={`translate(88, ${48 + yOff}) rotate(-8)`}>
          <ellipse cx="0" cy="0" rx="28" ry="12" fill="#f43f5e" stroke="#9f1239" strokeWidth="2" />
          <line x1="0" y1="-11" x2="2" y2="-18" stroke="#9f1239" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'headphones':
      if (isEgg) return null;
      return (
        <g>
          <path d="M48 88 Q48 42 90 42 Q132 42 132 88" fill="none" stroke="#6366f1" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="38" y="80" width="14" height="24" rx="7" fill="#a78bfa" stroke="#4f46e5" strokeWidth="2" />
          <rect x="128" y="80" width="14" height="24" rx="7" fill="#a78bfa" stroke="#4f46e5" strokeWidth="2" />
        </g>
      );
    case 'grad_cap':
      return (
        <g transform={`translate(90, ${46 + yOff})`}>
          <polygon points="0,-16 32,-3 0,8 -32,-3" fill="#1e293b" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="-14" y="3" width="28" height="9" rx="3" fill="#334155" />
          <line x1="22" y1="0" x2="26" y2="16" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="26" cy="18" r="3" fill="#fbbf24" />
        </g>
      );
    case 'crown':
      return (
        <g transform={`translate(90, ${45 + yOff})`}>
          <path d="M-20 8 L-24 -12 L-8 -1 L0 -18 L8 -1 L24 -12 L20 8 Z" fill="#fde047" stroke="#ca8a04" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="-10" cy="2" r="2.5" fill="#f43f5e" />
          <circle cx="0" cy="-3" r="3" fill="#38bdf8" />
          <circle cx="10" cy="2" r="2.5" fill="#f43f5e" />
        </g>
      );
    case 'none':
    default:
      return null;
  }
}

export const PetSprite = memo(function PetSprite({
  species,
  stage,
  level = 1,
  mood = 'happy',
  accessory = 'none',
  anim = null,
  walking = false,
  facing = 1,
  size = 'lg',
  liteMode = false,
  className = '',
}: PetSpriteProps) {
  const gradId = useId().replace(/:/g, '');
  const meta = getSpeciesMeta(species);
  const px = SIZE_MAP[size];
  const isEgg = stage === 'egg';
  const isLegend = stage === 'legend';
  const isAdult = stage === 'adult' || stage === 'legend';

  const animClass = liteMode
    ? ''
    : walking
      ? 'animate-pet-hop'
      : anim === 'eat'
        ? 'animate-pet-eat-bob'
        : anim === 'play' || anim === 'outdoor'
          ? 'animate-pet-hop'
          : anim === 'love' || anim === 'bath'
            ? 'animate-pet-wobble'
            : isEgg
              ? 'animate-pet-wobble'
              : 'animate-pet-idle';

  const bodyScale =
    stage === 'baby'
      ? 0.88
      : stage === 'toddler'
        ? 0.94
        : stage === 'teen'
          ? 0.98
          : stage === 'adult'
            ? 1.03
            : stage === 'legend'
              ? 1.06
              : 1;

  return (
    <svg
      viewBox="0 0 180 180"
      width={px}
      height={px}
      className={`select-none ${animClass} ${className}`}
      style={{
        transform: facing === -1 ? 'scaleX(-1)' : undefined,
        transition: 'transform 0.28s ease',
      }}
      role="img"
      aria-label={meta.name}
    >
      <defs>
        <linearGradient id={`body-${gradId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="35%" stopColor={meta.bodyColor} stopOpacity="1" />
          <stop offset="100%" stopColor={meta.accentColor} stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="90" cy="156" rx="46" ry="10" fill="rgba(120,60,90,0.14)" />

      {/* Legend / Adult radiant aura */}
      {isAdult && (
        <circle
          cx="90"
          cy="102"
          r={isLegend ? 72 : 62}
          fill={isLegend ? 'rgba(253, 224, 71, 0.2)' : 'rgba(249, 168, 212, 0.16)'}
          stroke={isLegend ? 'rgba(250, 204, 21, 0.45)' : 'rgba(244, 114, 182, 0.25)'}
          strokeWidth="2"
          strokeDasharray="6 6"
        />
      )}

      {isEgg ? (
        <g>
          <ellipse cx="90" cy="144" rx="50" ry="14" fill="#e9c89b" stroke="#c89a64" strokeWidth="2.2" />
          <ellipse cx="90" cy="140" rx="38" ry="8" fill="#f3dcba" />
          <path
            d="M90 50 C118 50 132 90 130 120 C128 142 110 148 90 148 C70 148 52 142 50 120 C48 90 62 50 90 50 Z"
            fill={meta.bodyColor}
            stroke={meta.accentColor}
            strokeWidth="3"
          />
          <path
            d="M90 50 C118 50 132 90 130 120 C128 142 110 148 90 148 C70 148 52 142 50 120 C48 90 62 50 90 50 Z"
            fill={`url(#body-${gradId})`}
            opacity="0.5"
          />
          <circle cx="72" cy="86" r="6" fill={meta.accentColor} opacity="0.45" />
          <circle cx="109" cy="78" r="5" fill={meta.accentColor} opacity="0.4" />
          <circle cx="102" cy="116" r="7" fill={meta.accentColor} opacity="0.35" />
          <ellipse cx="73" cy="72" rx="6" ry="11" transform="rotate(20 73 72)" fill="#ffffff" opacity="0.62" />
          {level >= 2 && (
            <g>
              <path
                d="M66 100 L76 94 L86 102 L96 93 L106 101 L114 96"
                fill="none"
                stroke="#8b5e6d"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="81" cy="112" r="3.2" fill="#3f2733" />
              <circle cx="99" cy="112" r="3.2" fill="#3f2733" />
              <ellipse cx="74" cy="117" rx="4" ry="2.5" fill="#fb7185" opacity="0.45" />
              <ellipse cx="106" cy="117" rx="4" ry="2.5" fill="#fb7185" opacity="0.45" />
            </g>
          )}
          {renderAccessory(accessory, true)}
        </g>
      ) : (
        <g transform={`translate(90 152) scale(${bodyScale}) translate(-90 -152)`}>
          {isLegend && (
            <ellipse cx="90" cy="24" rx="22" ry="6" fill="none" stroke="#facc15" strokeWidth="3.5" />
          )}

          {renderTail(species, meta.bodyColor, meta.accentColor, liteMode)}
          {renderEarsAndWings(species, meta.bodyColor, meta.accentColor, meta.earInnerColor, liteMode)}

          {/* Chubby Tamagotchi body with soft highlight gradient */}
          <path
            d="M46 112 C46 72 64 52 90 52 C116 52 134 72 134 112 C134 139 118 152 90 152 C62 152 46 139 46 112 Z"
            fill={meta.bodyColor}
            stroke={meta.accentColor}
            strokeWidth="2.8"
          />
          <path
            d="M46 112 C46 72 64 52 90 52 C116 52 134 72 134 112 C134 139 118 152 90 152 C62 152 46 139 46 112 Z"
            fill={`url(#body-${gradId})`}
            opacity="0.4"
          />

          {/* Soft belly patch */}
          <ellipse cx="90" cy="128" rx="28" ry="18" fill={meta.bellyColor} opacity="0.94" />

          {/* Animated walking paws */}
          <ellipse
            cx="71"
            cy="148"
            rx="10"
            ry="6"
            fill={meta.bodyColor}
            stroke={meta.accentColor}
            strokeWidth="2.2"
            className={walking && !liteMode ? 'animate-pet-paw-l' : ''}
          />
          <ellipse
            cx="109"
            cy="148"
            rx="10"
            ry="6"
            fill={meta.bodyColor}
            stroke={meta.accentColor}
            strokeWidth="2.2"
            className={walking && !liteMode ? 'animate-pet-paw-r' : ''}
          />

          {renderFaceDetails(species, mood, liteMode)}
          {renderAccessory(accessory, false)}
        </g>
      )}
    </svg>
  );
});
