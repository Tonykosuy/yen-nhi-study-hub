import { useCallback, useEffect, useState } from 'react';

export type AppBgTheme = 'sakura' | 'cloud' | 'mint' | 'twilight' | 'cream';

export const APP_BG_THEME_OPTIONS: {
  id: AppBgTheme;
  label: string;
  swatch: string;
}[] = [
  { id: 'sakura', label: 'Hoa anh đào', swatch: 'linear-gradient(135deg,#ffe4ef,#fff9f5)' },
  { id: 'cloud', label: 'Bầu trời mây', swatch: 'linear-gradient(135deg,#dbeafe,#f0f9ff)' },
  { id: 'mint', label: 'Vườn trà xanh', swatch: 'linear-gradient(135deg,#d1fae5,#f0fdf4)' },
  { id: 'twilight', label: 'Hoàng hôn dịu', swatch: 'linear-gradient(135deg,#fde68a,#fce7f3)' },
  { id: 'cream', label: 'Kem tối giản', swatch: 'linear-gradient(135deg,#f5f0e6,#fffaf5)' },
];

const PREFS_STORAGE_KEY = 'yen_nhi_display_prefs_v1';

interface DisplayPrefsStored {
  bgTheme?: AppBgTheme;
  liteMode?: boolean;
}

function detectDefaultLiteMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    const nav = navigator as Navigator & { deviceMemory?: number };
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) return true;
    if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) return true;
  } catch {
    // ignore
  }
  return false;
}

function loadPrefs(): { bgTheme: AppBgTheme; liteMode: boolean } {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      return { bgTheme: 'sakura', liteMode: detectDefaultLiteMode() };
    }
    const parsed = JSON.parse(raw) as DisplayPrefsStored;
    const validThemes: AppBgTheme[] = ['sakura', 'cloud', 'mint', 'twilight', 'cream'];
    return {
      bgTheme: parsed.bgTheme && validThemes.includes(parsed.bgTheme) ? parsed.bgTheme : 'sakura',
      liteMode: typeof parsed.liteMode === 'boolean' ? parsed.liteMode : detectDefaultLiteMode(),
    };
  } catch {
    return { bgTheme: 'sakura', liteMode: detectDefaultLiteMode() };
  }
}

export function useAppDisplayPrefs() {
  const [prefs, setPrefs] = useState(loadPrefs);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('lite-mode', prefs.liteMode);
      document.documentElement.setAttribute('data-bg-theme', prefs.bgTheme);
    }
  }, [prefs]);

  const setBgTheme = useCallback((bgTheme: AppBgTheme) => {
    setPrefs((prev) => (prev.bgTheme === bgTheme ? prev : { ...prev, bgTheme }));
  }, []);

  const cycleBgTheme = useCallback(() => {
    setPrefs((prev) => {
      const idx = APP_BG_THEME_OPTIONS.findIndex((t) => t.id === prev.bgTheme);
      const next = APP_BG_THEME_OPTIONS[(idx + 1) % APP_BG_THEME_OPTIONS.length].id;
      return { ...prev, bgTheme: next };
    });
  }, []);

  const toggleLiteMode = useCallback(() => {
    setPrefs((prev) => ({ ...prev, liteMode: !prev.liteMode }));
  }, []);

  return {
    bgTheme: prefs.bgTheme,
    liteMode: prefs.liteMode,
    setBgTheme,
    cycleBgTheme,
    toggleLiteMode,
  };
}
