import { memo } from 'react';

interface PetItemArtProps {
  itemId: string;
  size?: number;
  className?: string;
}

/**
 * Crisp pure-SVG miniature vector illustrations for foods & animated stage props.
 */
export const PetItemArt = memo(function PetItemArt({
  itemId,
  size = 42,
  className = '',
}: PetItemArtProps) {
  switch (itemId) {
    case 'drink_milk':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <rect x="20" y="20" width="24" height="34" rx="8" fill="#ffffff" stroke="#93c5fd" strokeWidth="2.5" />
          <rect x="23" y="31" width="18" height="20" rx="5" fill="#e0f2fe" />
          <rect x="23" y="13" width="18" height="9" rx="3" fill="#f9a8d4" stroke="#db2777" strokeWidth="2" />
          <ellipse cx="32" cy="11" rx="6" ry="4" fill="#fde68a" stroke="#d97706" strokeWidth="1.8" />
          <path d="M27 38 H37 M27 44 H34" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'eat_bento':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <rect x="8" y="16" width="48" height="36" rx="10" fill="#fb7185" stroke="#be123c" strokeWidth="2.5" />
          <rect x="13" y="21" width="20" height="26" rx="5" fill="#fffdf7" />
          <circle cx="23" cy="34" r="5" fill="#ef4444" />
          <rect x="36" y="21" width="15" height="12" rx="4" fill="#fde047" />
          <rect x="36" y="36" width="15" height="11" rx="4" fill="#86efac" />
          <circle cx="42" cy="41.5" r="3" fill="#16a34a" />
        </svg>
      );
    case 'eat_cake':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <ellipse cx="32" cy="50" rx="24" ry="7" fill="#fce7f3" stroke="#f9a8d4" strokeWidth="2" />
          <path d="M14 48 L14 31 L50 31 L50 48 Z" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" strokeLinejoin="round" />
          <rect x="14" y="38" width="36" height="5" fill="#fda4af" />
          <path d="M14 31 Q20 22 32 22 Q44 22 50 31 Q44 35 38 31 Q32 36 26 31 Q20 35 14 31 Z" fill="#ffffff" stroke="#f472b6" strokeWidth="2" />
          <circle cx="32" cy="17" r="6.5" fill="#f43f5e" stroke="#be123c" strokeWidth="1.8" />
          <path d="M32 10 Q36 5 39 9" stroke="#22c55e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'drink_tea':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <line x1="36" y1="6" x2="31" y2="26" stroke="#f43f5e" strokeWidth="4" strokeLinecap="round" />
          <path d="M18 22 L46 22 L42 54 Q32 58 22 54 Z" fill="#fed7aa" stroke="#ea580c" strokeWidth="2.2" />
          <ellipse cx="32" cy="22" rx="15" ry="5" fill="#fff7ed" stroke="#ea580c" strokeWidth="2" />
          <circle cx="27" cy="48" r="3" fill="#431407" />
          <circle cx="33" cy="50" r="3" fill="#431407" />
          <circle cx="38" cy="46" r="2.8" fill="#431407" />
          <circle cx="29" cy="42" r="2.6" fill="#431407" />
        </svg>
      );
    case 'bubble_bath':
    case 'bath':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <path d="M10 32 H54 V40 C54 50 44 54 32 54 C20 54 10 50 10 40 Z" fill="#ffffff" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="20" cy="28" r="7" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1.5" />
          <circle cx="32" cy="25" r="8" fill="#ffffff" stroke="#7dd3fc" strokeWidth="1.5" />
          <circle cx="44" cy="28" r="6.5" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="1.5" />
          <circle cx="24" cy="14" r="4" fill="#bae6fd" opacity="0.8" />
          <circle cx="42" cy="12" r="3" fill="#bae6fd" opacity="0.8" />
        </svg>
      );
    case 'play_ball':
    case 'play':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="20" fill="#fde047" stroke="#ca8a04" strokeWidth="2.5" />
          <path d="M16 20 Q32 32 16 44" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M48 20 Q32 32 48 44" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'go_school':
    case 'do_homework':
    case 'read_book':
    case 'study':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <rect x="10" y="20" width="22" height="28" rx="4" fill="#fffbeb" stroke="#d97706" strokeWidth="2.2" />
          <rect x="32" y="20" width="22" height="28" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="2.2" />
          <line x1="16" y1="29" x2="26" y2="29" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
          <line x1="16" y1="36" x2="24" y2="36" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
          <line x1="38" y1="29" x2="48" y2="29" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="12" r="6" fill="#fde047" stroke="#eab308" strokeWidth="1.8" />
        </svg>
      );
    case 'tuck_sleep':
    case 'sleep':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <rect x="10" y="28" width="44" height="22" rx="10" fill="#c4b5fd" stroke="#7c3aed" strokeWidth="2.2" />
          <rect x="14" y="22" width="18" height="10" rx="5" fill="#ffffff" stroke="#a78bfa" strokeWidth="2" />
          <text x="41" y="19" fill="#6366f1" fontSize="13" fontWeight="800">Z</text>
          <text x="50" y="12" fill="#818cf8" fontSize="9" fontWeight="800">z</text>
        </svg>
      );
    case 'couple_gift':
    case 'love':
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <rect x="14" y="26" width="36" height="28" rx="6" fill="#fbcfe8" stroke="#db2777" strokeWidth="2.2" />
          <rect x="10" y="19" width="44" height="10" rx="4" fill="#f472b6" stroke="#be185d" strokeWidth="2.2" />
          <rect x="28" y="19" width="8" height="35" fill="#fde047" />
          <path d="M32 19 C22 8 14 14 22 19 Z" fill="#fde047" stroke="#ca8a04" strokeWidth="1.8" />
          <path d="M32 19 C42 8 50 14 42 19 Z" fill="#fde047" stroke="#ca8a04" strokeWidth="1.8" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" width={size} height={size} className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#fce7f3" stroke="#f472b6" strokeWidth="2.2" />
          <path d="M32 45 C18 35 16 22 25 20 C29 19 32 24 32 24 C32 24 35 19 39 20 C48 22 46 35 32 45 Z" fill="#fb7185" />
        </svg>
      );
  }
});
