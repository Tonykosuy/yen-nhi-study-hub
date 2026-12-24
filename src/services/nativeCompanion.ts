import { Capacitor, registerPlugin } from '@capacitor/core';
import type { SleepSessionRecord } from '../types/study';

interface CompanionBridgePlugin {
  getSleepStatus(): Promise<{
    accessibilityEnabled: boolean;
    lastScreenOffMs: number;
    lastActiveMs: number;
    sleepLogsJson: string;
  }>;
  openAccessibilitySettings(): Promise<{ ok: boolean }>;
  syncWidgetData(opts: { snapshotJson: string }): Promise<{ ok: boolean }>;
  requestPinWidget(opts: { kind: 'pet' | 'couple' | 'sleep' }): Promise<{ ok: boolean; message: string }>;
}

const CompanionBridge = registerPlugin<CompanionBridgePlugin>('CompanionBridge');

export interface NativeWidgetSnapshot {
  petEmoji: string;
  petName: string;
  petLevel: number;
  petHunger: number;
  petHappiness: number;
  petCoins: number;
  petNote: string;
  daysTogether: number;
  nhiMood: string;
  phucMood: string;
  latestMoodAnswer: string;
  sleepDurationText: string;
  sleepRangeText: string;
  waterText: string;
}

export interface NativeSleepStatus {
  isNative: boolean;
  accessibilityEnabled: boolean;
  lastScreenOffMs: number;
  lastActiveMs: number;
  sleepLogs: SleepSessionRecord[];
}

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function fetchNativeSleepStatus(): Promise<NativeSleepStatus> {
  if (!isNativeAndroid()) {
    return {
      isNative: false,
      accessibilityEnabled: false,
      lastScreenOffMs: 0,
      lastActiveMs: 0,
      sleepLogs: [],
    };
  }
  try {
    const res = await CompanionBridge.getSleepStatus();
    let parsed: SleepSessionRecord[] = [];
    try {
      const raw = JSON.parse(res.sleepLogsJson || '[]');
      if (Array.isArray(raw)) parsed = raw;
    } catch {
      parsed = [];
    }
    return {
      isNative: true,
      accessibilityEnabled: Boolean(res.accessibilityEnabled),
      lastScreenOffMs: Number(res.lastScreenOffMs || 0),
      lastActiveMs: Number(res.lastActiveMs || 0),
      sleepLogs: parsed,
    };
  } catch {
    return {
      isNative: true,
      accessibilityEnabled: false,
      lastScreenOffMs: 0,
      lastActiveMs: 0,
      sleepLogs: [],
    };
  }
}

export async function openNativeAccessibilitySettings(): Promise<{ ok: boolean; message: string }> {
  if (!isNativeAndroid()) {
    return {
      ok: false,
      message: 'Tính năng Trợ năng chỉ chạy trên file APK Android cài trên máy Samsung.',
    };
  }
  try {
    await CompanionBridge.openAccessibilitySettings();
    return { ok: true, message: 'Đã mở Cài đặt Trợ năng! Tìm mục “Góc Học Yến Nhi” và bật lên nhé.' };
  } catch {
    return { ok: false, message: 'Không mở được Cài đặt Trợ năng. Hãy mở thủ công: Cài đặt → Hỗ trợ.' };
  }
}

export async function pushNativeWidgetSnapshot(snapshot: NativeWidgetSnapshot): Promise<void> {
  if (!isNativeAndroid()) return;
  try {
    await CompanionBridge.syncWidgetData({ snapshotJson: JSON.stringify(snapshot) });
  } catch {
    // Ignore silently when plugin unavailable
  }
}

export async function requestPinNativeWidget(
  kind: 'pet' | 'couple' | 'sleep'
): Promise<{ ok: boolean; message: string }> {
  if (!isNativeAndroid()) {
    return {
      ok: false,
      message:
        'Cài file APK trên máy Samsung, sau đó bấm nút này hoặc nhấn giữ màn hình chính → Widget → Góc Học Yến Nhi!',
    };
  }
  try {
    return await CompanionBridge.requestPinWidget({ kind });
  } catch {
    return {
      ok: false,
      message: 'Nhấn giữ màn hình chính Samsung → Widget → Góc Học Yến Nhi để thêm thủ công nhé!',
    };
  }
}
