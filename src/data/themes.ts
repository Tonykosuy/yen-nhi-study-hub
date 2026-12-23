import type { ThemeColor } from '../types/study';

export interface ThemeStyle {
  name: string;
  dot: string;
  headerBg: string;
  headerText: string;
  badgeBg: string;
  badgeText: string;
  border: string;
  progressBar: string;
  softBg: string;
  branchStroke: string;
}

export const THEME_STYLES: Record<ThemeColor, ThemeStyle> = {
  pink: {
    name: 'Hồng dâu',
    dot: '#f472b6',
    headerBg: 'bg-gradient-to-br from-pink-100 via-rose-100 to-fuchsia-50',
    headerText: 'text-rose-700',
    badgeBg: 'bg-pink-100',
    badgeText: 'text-pink-700',
    border: 'border-pink-200',
    progressBar: 'bg-gradient-to-r from-pink-400 to-rose-400',
    softBg: 'bg-pink-50/70',
    branchStroke: '#ec4899',
  },
  lavender: {
    name: 'Tím mộng mơ',
    dot: '#a78bfa',
    headerBg: 'bg-gradient-to-br from-violet-100 via-purple-100 to-pink-50',
    headerText: 'text-purple-700',
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-700',
    border: 'border-purple-200',
    progressBar: 'bg-gradient-to-r from-violet-400 to-fuchsia-400',
    softBg: 'bg-purple-50/70',
    branchStroke: '#8b5cf6',
  },
  peach: {
    name: 'Cam đào',
    dot: '#fb923c',
    headerBg: 'bg-gradient-to-br from-orange-100 via-amber-50 to-rose-100',
    headerText: 'text-orange-700',
    badgeBg: 'bg-orange-100',
    badgeText: 'text-orange-700',
    border: 'border-orange-200',
    progressBar: 'bg-gradient-to-r from-orange-400 to-rose-400',
    softBg: 'bg-orange-50/70',
    branchStroke: '#f97316',
  },
  mint: {
    name: 'Xanh bạc hà',
    dot: '#34d399',
    headerBg: 'bg-gradient-to-br from-emerald-100 via-teal-50 to-cyan-50',
    headerText: 'text-teal-700',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-700',
    border: 'border-emerald-200',
    progressBar: 'bg-gradient-to-r from-emerald-400 to-teal-400',
    softBg: 'bg-emerald-50/70',
    branchStroke: '#10b981',
  },
  sky: {
    name: 'Xanh mây trời',
    dot: '#38bdf8',
    headerBg: 'bg-gradient-to-br from-sky-100 via-blue-50 to-indigo-50',
    headerText: 'text-sky-700',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-700',
    border: 'border-sky-200',
    progressBar: 'bg-gradient-to-r from-sky-400 to-indigo-400',
    softBg: 'bg-sky-50/70',
    branchStroke: '#0ea5e9',
  },
};

export const THEME_OPTIONS: ThemeColor[] = ['pink', 'lavender', 'peach', 'mint', 'sky'];
