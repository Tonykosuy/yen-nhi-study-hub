import { memo, useRef } from 'react';
import { getSceneDef } from '../data/petCatalog';
import { PetItemArt } from './PetItemArt';
import type { PetAnimType, PetSceneId } from '../types/study';

interface PetSceneBackgroundProps {
  sceneId: PetSceneId;
  activeAnim?: PetAnimType | null;
  activePropId?: string | null;
  petPosX?: number; // 18..82 (%)
  liteMode?: boolean;
  onFloorTap?: (targetPctX: number) => void;
  children: React.ReactNode;
}

const PARTICLE_MAP: Record<PetAnimType, string[]> = {
  eat: ['🍰', '✨', '😋', '💖'],
  bath: ['🫧', '✨', '💧', '🫧'],
  love: ['💖', '💕', '✨', '🥰'],
  play: ['⭐', '🎾', '✨', '🎵'],
  study: ['📚', '💡', '✏️', '⭐'],
  outdoor: ['🌸', '🦋', '☀️', '✨'],
  sleep: ['💤', '🌙', '✨', '💤'],
};

function renderSceneSvg(sceneId: PetSceneId) {
  const def = getSceneDef(sceneId);
  switch (sceneId) {
    case 'sakura_park':
      return (
        <svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <rect width="640" height="280" fill={def.skyTop} />
          <rect y="110" width="640" height="170" fill={def.skyBottom} opacity="0.55" />
          <circle cx="530" cy="58" r="28" fill="#fef08a" opacity="0.85" />
          <ellipse cx="140" cy="60" rx="52" ry="18" fill="#ffffff" opacity="0.8" />
          <ellipse cx="170" cy="52" rx="34" ry="16" fill="#ffffff" opacity="0.85" />
          <path d="M0 198 Q180 148 360 192 Q520 226 640 176 L640 280 L0 280 Z" fill="#86efac" opacity="0.65" />
          <path d="M0 218 Q240 186 480 212 Q570 222 640 202 L640 280 L0 280 Z" fill={def.groundColor} />
          <rect x="64" y="128" width="22" height="86" rx="8" fill="#9a6b52" />
          <circle cx="74" cy="108" r="50" fill="#fbcfe8" />
          <circle cx="44" cy="120" r="34" fill="#f9a8d4" opacity="0.85" />
          <circle cx="106" cy="116" r="32" fill="#fce7f3" />
          <circle cx="220" cy="130" r="4" fill="#f472b6" opacity="0.65" />
          <circle cx="410" cy="102" r="4.5" fill="#f9a8d4" opacity="0.7" />
          <circle cx="470" cy="160" r="3.5" fill="#f472b6" opacity="0.6" />
          <circle cx="290" cy="235" r="3" fill="#fb7185" opacity="0.55" />
          <circle cx="495" cy="238" r="4" fill="#f472b6" opacity="0.55" />
        </svg>
      );
    case 'classroom':
      return (
        <svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <rect width="640" height="280" fill="#fefce8" />
          <rect x="170" y="34" width="300" height="118" rx="10" fill="#166534" stroke="#a16207" strokeWidth="8" />
          <text x="320" y="84" textAnchor="middle" fill="#dcfce7" fontSize="16" fontWeight="700">
            Cố lên nhé! 10/10
          </text>
          <text x="320" y="112" textAnchor="middle" fill="#bbf7d0" fontSize="12">
            Phúc &amp; Nhi Study Club
          </text>
          <rect x="26" y="42" width="96" height="112" rx="8" fill="#bae6fd" stroke="#f59e0b" strokeWidth="5" />
          <line x1="74" y1="42" x2="74" y2="154" stroke="#f59e0b" strokeWidth="4" />
          <line x1="26" y1="98" x2="122" y2="98" stroke="#f59e0b" strokeWidth="4" />
          <rect y="206" width="640" height="74" fill={def.groundColor} />
          <line x1="0" y1="206" x2="640" y2="206" stroke="#c8ad8d" strokeWidth="3" />
          <rect x="498" y="162" width="106" height="14" rx="4" fill="#d97706" />
          <rect x="512" y="176" width="10" height="36" fill="#92400e" />
          <rect x="580" y="176" width="10" height="36" fill="#92400e" />
        </svg>
      );
    case 'sunset_beach':
      return (
        <svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <rect width="640" height="170" fill="#fed7aa" />
          <rect y="95" width="640" height="75" fill="#fbcfe8" opacity="0.7" />
          <circle cx="320" cy="148" r="46" fill="#fef08a" opacity="0.92" />
          <rect y="156" width="640" height="58" fill="#38bdf8" opacity="0.65" />
          <path d="M0 176 Q100 168 200 176 T400 176 T640 176" stroke="#e0f2fe" strokeWidth="3" fill="none" />
          <path d="M40 192 Q140 185 240 192 T440 192 T640 192" stroke="#bae6fd" strokeWidth="2.5" fill="none" />
          <path d="M0 208 Q320 194 640 212 L640 280 L0 280 Z" fill={def.groundColor} />
          <path d="M72 220 Q60 150 48 92" stroke="#92400e" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M48 92 Q16 80 8 106" stroke="#16a34a" strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M48 92 Q78 68 104 92" stroke="#22c55e" strokeWidth="8" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'starry_garden':
      return (
        <svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <rect width="640" height="280" fill="#1e1b4b" />
          <rect y="110" width="640" height="100" fill="#312e81" opacity="0.65" />
          <circle cx="525" cy="62" r="28" fill="#fef08a" />
          <circle cx="536" cy="54" r="24" fill="#1e1b4b" />
          <circle cx="80" cy="48" r="2.5" fill="#fef9c3" />
          <circle cx="152" cy="84" r="2" fill="#e0e7ff" />
          <circle cx="240" cy="42" r="3" fill="#fde047" />
          <circle cx="340" cy="70" r="2" fill="#fef9c3" />
          <circle cx="420" cy="36" r="2.5" fill="#fbcfe8" />
          <circle cx="600" cy="112" r="2" fill="#fef9c3" />
          <circle cx="110" cy="126" r="2" fill="#fde047" />
          <path d="M0 202 Q180 166 360 198 Q520 220 640 186 L640 280 L0 280 Z" fill="#14532d" opacity="0.85" />
          <rect y="218" width="640" height="62" fill={def.groundColor} />
          <circle cx="150" cy="196" r="4" fill="#fde047" opacity="0.8" />
          <circle cx="490" cy="204" r="3.5" fill="#fde047" opacity="0.75" />
          <circle cx="290" cy="184" r="3" fill="#bef264" opacity="0.75" />
        </svg>
      );
    case 'milk_tea_cafe':
      return (
        <svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <rect width="640" height="280" fill="#fef3c7" />
          <rect x="0" y="0" width="640" height="44" fill="#fb7185" />
          {[0, 80, 160, 240, 320, 400, 480, 560].map((x) => (
            <rect key={x} x={x} y="0" width="40" height="44" fill="#fff1f2" />
          ))}
          <path d="M0 44 Q20 60 40 44 T80 44 T120 44 T160 44 T200 44 T240 44 T280 44 T320 44 T360 44 T400 44 T440 44 T480 44 T520 44 T560 44 T600 44 T640 44" fill="#ffe4e6" />
          <rect x="240" y="74" width="160" height="42" rx="12" fill="#ffffff" stroke="#fb7185" strokeWidth="3" />
          <text x="320" y="100" textAnchor="middle" fill="#be123c" fontSize="14" fontWeight="700">
            Trà Sữa Nhà Mình
          </text>
          <rect y="206" width="640" height="74" fill={def.groundColor} />
          <line x1="0" y1="206" x2="640" y2="206" stroke="#b08968" strokeWidth="3" />
          <ellipse cx="520" cy="186" rx="44" ry="10" fill="#fde68a" stroke="#b45309" strokeWidth="2.5" />
          <rect x="515" y="196" width="10" height="22" fill="#92400e" />
        </svg>
      );
    case 'pastel_room':
    default:
      return (
        <svg viewBox="0 0 640 280" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <rect width="640" height="210" fill="#fff1f5" />
          {[40, 120, 200, 280, 360, 440, 520, 600].map((x) => (
            <rect key={x} x={x} y="0" width="24" height="210" fill="#ffe4ec" opacity="0.55" />
          ))}
          <rect x="64" y="42" width="124" height="106" rx="12" fill="#e0f2fe" stroke="#ffffff" strokeWidth="8" />
          <circle cx="152" cy="74" r="14" fill="#fef08a" />
          <ellipse cx="102" cy="96" rx="26" ry="11" fill="#ffffff" opacity="0.9" />
          <line x1="126" y1="42" x2="126" y2="148" stroke="#ffffff" strokeWidth="5" />
          <line x1="64" y1="95" x2="188" y2="95" stroke="#ffffff" strokeWidth="5" />
          <rect x="460" y="54" width="96" height="72" rx="8" fill="#ffffff" stroke="#f9a8d4" strokeWidth="4" />
          <path d="M508 100 C494 88 492 74 501 71 C506 69 508 75 508 75 C508 75 510 69 515 71 C524 74 522 88 508 100 Z" fill="#fb7185" opacity="0.8" />
          <rect y="206" width="640" height="74" fill={def.groundColor} />
          <ellipse cx="320" cy="238" rx="158" ry="22" fill="#ffffff" opacity="0.72" />
          <ellipse cx="320" cy="238" rx="134" ry="15" fill="#fbcfe8" opacity="0.65" />
        </svg>
      );
  }
}

export const PetSceneBackground = memo(function PetSceneBackground({
  sceneId,
  activeAnim = null,
  activePropId = null,
  petPosX = 50,
  liteMode = false,
  onFloorTap,
  children,
}: PetSceneBackgroundProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const particles = activeAnim && !liteMode ? PARTICLE_MAP[activeAnim] : null;
  const propKey = activePropId || activeAnim || null;
  const showProp = Boolean(activeAnim && propKey && propKey !== 'outdoor');

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onFloorTap || !stageRef.current) return;
    // Ignore direct clicks on inner buttons (pet sprite itself handles tap-to-pet)
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = stageRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(18, Math.min(82, ((e.clientX - rect.left) / rect.width) * 100));
    onFloorTap(pct);
  };

  return (
    <div
      ref={stageRef}
      onClick={handleStageClick}
      className="relative w-full h-64 sm:h-72 rounded-[1.5rem] overflow-hidden border-2 border-pink-200 shadow-inner cursor-pointer"
      title="Chạm lên sàn để gọi bé chạy lại chỗ đó!"
    >
      <div className="absolute inset-0 pointer-events-none">{renderSceneSvg(sceneId)}</div>

      {/* Sleep night tint */}
      {activeAnim === 'sleep' && (
        <div className="absolute inset-0 bg-indigo-950/35 pointer-events-none transition-opacity duration-300" />
      )}

      {/* Subtle guide hint */}
      {!activeAnim && (
        <div className="absolute top-2.5 right-3 bg-white/80 text-rose-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full pointer-events-none">
          Chạm sàn gọi bé chạy lại ✨
        </div>
      )}

      {/* Animated particles */}
      {particles && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {particles.map((em, idx) => (
            <span
              key={`${activeAnim}-${idx}`}
              className="absolute text-2xl animate-pet-particle"
              style={{
                left: `${Math.max(10, Math.min(86, petPosX - 18 + idx * 12))}%`,
                bottom: '34%',
                animationDelay: `${idx * 0.14}s`,
              }}
            >
              {em}
            </span>
          ))}
        </div>
      )}

      {/* Live interactive stage prop next to pet */}
      {showProp && propKey && (
        <div
          className={`absolute bottom-5 z-20 pointer-events-none ${
            activeAnim === 'play' && !liteMode ? 'animate-pet-ball-arc' : 'animate-pop-in'
          }`}
          style={{
            left: `${Math.max(12, Math.min(82, petPosX + (petPosX > 62 ? -18 : 14)))}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <PetItemArt itemId={propKey} size={activeAnim === 'bath' ? 68 : 54} />
        </div>
      )}

      <div className="relative z-10 w-full h-full flex flex-col items-center justify-end pb-3 pointer-events-none">
        {children}
      </div>
    </div>
  );
});
