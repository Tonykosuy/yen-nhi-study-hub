import type {
  AppData,
  AppView,
  PartnerPresenceState,
  SheetDiagnostics,
  SheetsSyncConfig,
  SyncChannelRevs,
  SyncOp,
  UserRole,
} from '../types/study';
import { mergeAppData } from './githubSync';

const SHEET_QUICK_PREFIX = 'NHI-SHEET:';

function utf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64: string): string {
  let cleaned = b64.trim().replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (cleaned.length % 4 !== 0) cleaned += '=';
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function isSheetsConfigValid(
  config: SheetsSyncConfig | null | undefined
): config is SheetsSyncConfig {
  if (!config || !config.webAppUrl) return false;
  const url = config.webAppUrl.trim();
  return (
    url.startsWith('https://script.google.com/') ||
    url.startsWith('https://script.googleusercontent.com/')
  ) && url.includes('/exec');
}

function buildGetUrl(baseUrl: string, params: Record<string, string | number | boolean | undefined>): string {
  const u = new URL(baseUrl.trim());
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      u.searchParams.set(k, String(v));
    }
  }
  // Cache-buster to avoid aggressive mobile WebView caching
  u.searchParams.set('_t', String(Date.now()));
  return u.toString();
}

async function parseGasResponse<T>(res: Response): Promise<T & { ok?: boolean; error?: string; message?: string }> {
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Lỗi kết nối Google Sheets (${res.status}).`);
  }
  try {
    const json = JSON.parse(text) as T & { ok?: boolean; error?: string; message?: string };
    if (json && json.ok === false) {
      if (json.error === 'INVALID_ROOM_KEY') {
        throw new Error('Sai mã phòng (Room PIN). Kiểm tra lại mã phòng trong phần Cài đặt Đồng bộ!');
      }
      throw new Error(json.message || json.error || 'Google Apps Script trả về lỗi.');
    }
    return json;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('JSON')) {
      throw err;
    }
    throw new Error(
      'URL chưa trả về JSON hợp lệ. Hãy đảm bảo đã chọn Deploy → Web app → Who has access: Anyone!'
    );
  }
}

async function gasPost<T>(
  config: SheetsSyncConfig,
  body: Record<string, unknown>,
  signal?: AbortSignal
): Promise<T & { ok?: boolean; error?: string; message?: string }> {
  // IMPORTANT: ALWAYS use text/plain to skip CORS OPTIONS preflight on Google Apps Script!
  const res = await fetch(config.webAppUrl.trim(), {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      ...body,
      roomKey: config.roomKey.trim() || '',
    }),
    signal,
  });
  return parseGasResponse<T>(res);
}

export async function pingSheets(
  config: SheetsSyncConfig,
  role?: UserRole
): Promise<SheetDiagnostics> {
  if (!isSheetsConfigValid(config)) {
    return {
      ok: false,
      rev: 0,
      stats: {},
      serverTime: new Date().toISOString(),
      message: 'URL Web App không hợp lệ. Phải bắt đầu bằng https://script.google.com/.../exec',
    };
  }
  try {
    const url = buildGetUrl(config.webAppUrl, {
      action: 'ping',
      roomKey: config.roomKey.trim(),
      role,
    });
    const res = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' });
    const data = await parseGasResponse<SheetDiagnostics>(res);
    return {
      ok: true,
      spreadsheetName: data.spreadsheetName,
      rev: Number(data.rev || 0),
      channelRevs: data.channelRevs || {},
      stats: data.stats || {},
      serverTime: data.serverTime || new Date().toISOString(),
      presence: data.presence || {},
      message: `Kết nối Google Sheets "${data.spreadsheetName || 'DB'}" thành công! ⚡`,
    };
  } catch (err) {
    return {
      ok: false,
      rev: 0,
      stats: {},
      serverTime: new Date().toISOString(),
      message: err instanceof Error ? err.message : 'Không kết nối được tới Google Apps Script.',
    };
  }
}

export async function pullFullFromSheets(
  config: SheetsSyncConfig,
  role: UserRole,
  view?: AppView
): Promise<{
  data: Partial<AppData>;
  rev: number;
  channelRevs: SyncChannelRevs;
  presence: PartnerPresenceState;
}> {
  const url = buildGetUrl(config.webAppUrl, {
    action: 'pull',
    roomKey: config.roomKey.trim(),
    role,
    view,
  });
  const res = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' });
  const json = await parseGasResponse<{
    data: Partial<AppData>;
    rev: number;
    channelRevs: SyncChannelRevs;
    presence: PartnerPresenceState;
  }>(res);
  return {
    data: json.data || {},
    rev: Number(json.rev || 0),
    channelRevs: json.channelRevs || {},
    presence: json.presence || {},
  };
}

export async function pollSheetsDelta(
  config: SheetsSyncConfig,
  params: {
    sinceRev: number;
    channelRevs: SyncChannelRevs;
    role: UserRole;
    view: AppView;
    typing?: boolean;
  }
): Promise<{
  changed: boolean;
  rev: number;
  channelRevs?: SyncChannelRevs;
  delta?: Partial<AppData>;
  presence: PartnerPresenceState;
}> {
  const url = buildGetUrl(config.webAppUrl, {
    action: 'poll',
    roomKey: config.roomKey.trim(),
    sinceRev: params.sinceRev,
    channelRevs: JSON.stringify(params.channelRevs || {}),
    role: params.role,
    view: params.view,
    typing: params.typing ? '1' : '0',
  });
  const res = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' });
  const json = await parseGasResponse<{
    changed: boolean;
    rev: number;
    channelRevs?: SyncChannelRevs;
    delta?: Partial<AppData>;
    presence?: PartnerPresenceState;
  }>(res);
  return {
    changed: Boolean(json.changed),
    rev: Number(json.rev || 0),
    channelRevs: json.channelRevs,
    delta: json.delta,
    presence: json.presence || {},
  };
}

export async function pushOpsToSheets(
  config: SheetsSyncConfig,
  role: UserRole,
  ops: SyncOp[],
  view?: AppView
): Promise<{
  rev: number;
  channelRevs: SyncChannelRevs;
  appliedOpIds: string[];
  presence: PartnerPresenceState;
}> {
  const json = await gasPost<{
    rev: number;
    channelRevs: SyncChannelRevs;
    appliedOpIds: string[];
    presence?: PartnerPresenceState;
  }>(config, {
    action: 'push_ops',
    role,
    view,
    ops,
  });
  return {
    rev: Number(json.rev || 0),
    channelRevs: json.channelRevs || {},
    appliedOpIds: json.appliedOpIds || [],
    presence: json.presence || {},
  };
}

export async function pushFullToSheets(
  config: SheetsSyncConfig,
  role: UserRole,
  data: AppData,
  view?: AppView
): Promise<{
  data: Partial<AppData>;
  rev: number;
  channelRevs: SyncChannelRevs;
  presence: PartnerPresenceState;
}> {
  const json = await gasPost<{
    data: Partial<AppData>;
    rev: number;
    channelRevs: SyncChannelRevs;
    presence?: PartnerPresenceState;
  }>(config, {
    action: 'sync_full',
    role,
    view,
    data,
  });
  return {
    data: json.data || {},
    rev: Number(json.rev || 0),
    channelRevs: json.channelRevs || {},
    presence: json.presence || {},
  };
}

export async function sendTypingSignal(
  config: SheetsSyncConfig,
  role: UserRole,
  typing: boolean,
  view: AppView
): Promise<PartnerPresenceState | null> {
  if (!isSheetsConfigValid(config)) return null;
  try {
    const json = await gasPost<{ presence?: PartnerPresenceState }>(config, {
      action: 'typing',
      role,
      typing,
      view,
    });
    return json.presence || null;
  } catch {
    return null;
  }
}

/* ==================== OP COALESCING & DELTA MERGE ==================== */

export function coalesceOps(ops: SyncOp[]): SyncOp[] {
  if (ops.length <= 1) return ops;

  const result: SyncOp[] = [];
  const replaceIdx = new Map<string, number>();

  for (const op of ops) {
    if (!op) continue;
    // Never collapse distinct chat sends; deduplicate identical message IDs only
    if (op.type === 'chat_send') {
      const msgId = (op.payload as { id?: string })?.id || op.key || op.opId;
      const sig = `chat_send:${msgId}`;
      const existingIdx = replaceIdx.get(sig);
      if (existingIdx !== undefined) result[existingIdx] = op;
      else {
        replaceIdx.set(sig, result.length);
        result.push(op);
      }
      continue;
    }

    if (op.type === 'meta_patch') {
      const sig = 'meta_patch';
      const existingIdx = replaceIdx.get(sig);
      if (existingIdx !== undefined) {
        const prev = (result[existingIdx].payload || {}) as Record<string, unknown>;
        const cur = (op.payload || {}) as Record<string, unknown>;
        const mergedLocs =
          prev.locations || cur.locations
            ? {
                ...((prev.locations as Record<string, unknown>) || {}),
                ...((cur.locations as Record<string, unknown>) || {}),
              }
            : undefined;
        const mergedStatuses =
          prev.partnerStatuses || cur.partnerStatuses
            ? {
                ...((prev.partnerStatuses as Record<string, unknown>) || {}),
                ...((cur.partnerStatuses as Record<string, unknown>) || {}),
              }
            : undefined;
        result[existingIdx] = {
          ...op,
          payload: {
            ...prev,
            ...cur,
            ...(mergedLocs ? { locations: mergedLocs } : {}),
            ...(mergedStatuses ? { partnerStatuses: mergedStatuses } : {}),
          },
        };
      } else {
        replaceIdx.set(sig, result.length);
        result.push(op);
      }
      continue;
    }

    // Coalesce by type + key for idempotent entity updates
    const sig = op.key ? `${op.type}:${op.key}` : `${op.type}:${op.opId}`;
    const existingIdx = replaceIdx.get(sig);
    if (existingIdx !== undefined) {
      if (op.type === 'study_log_upsert' || op.type === 'wellness_upsert') {
        const prev = (result[existingIdx].payload || {}) as Record<string, unknown>;
        const cur = (op.payload || {}) as Record<string, unknown>;
        result[existingIdx] = {
          ...op,
          payload: {
            ...prev,
            ...cur,
            minutes: Math.max(Number(prev.minutes || 0), Number(cur.minutes || 0)),
            pomodoroCount: Math.max(Number(prev.pomodoroCount || 0), Number(cur.pomodoroCount || 0)),
            waterCups:
              prev.waterCups !== undefined || cur.waterCups !== undefined
                ? Math.max(Number(prev.waterCups || 0), Number(cur.waterCups || 0))
                : undefined,
          },
        };
      } else {
        result[existingIdx] = op;
      }
    } else {
      replaceIdx.set(sig, result.length);
      result.push(op);
    }
  }
  return result;
}

export function applyDeltaToAppData(local: AppData, delta: Partial<AppData>): AppData {
  if (!delta || typeof delta !== 'object' || Object.keys(delta).length === 0) return local;
  // Pass only present delta slices merged over local so untouched channels stay intact
  const partialMerged = mergeAppData(
    {
      ...delta,
      // Ensure partial cycleHealth preserves omitted subfields from local
      cycleHealth: delta.cycleHealth
        ? {
            periods: delta.cycleHealth.periods ?? local.cycleHealth.periods,
            dailyLogs: delta.cycleHealth.dailyLogs ?? local.cycleHealth.dailyLogs,
            reminders: delta.cycleHealth.reminders ?? local.cycleHealth.reminders,
            settings: delta.cycleHealth.settings ?? local.cycleHealth.settings,
          }
        : undefined,
    },
    local
  );

  // Guard against empty arrays/objects inside delta wiping non-empty local data only if omitted
  return partialMerged;
}

/* ==================== PAIRING CODES & MAGIC LINKS ==================== */

export function encodeSheetsConnectCode(config: SheetsSyncConfig): string {
  const payload = {
    u: config.webAppUrl.trim(),
    k: config.roomKey.trim() || '',
  };
  return SHEET_QUICK_PREFIX + utf8ToBase64Url(JSON.stringify(payload));
}

export function decodeSheetsConnectCode(raw: string): SheetsSyncConfig | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith(SHEET_QUICK_PREFIX)) return null;
  try {
    const jsonStr = base64UrlToUtf8(trimmed.slice(SHEET_QUICK_PREFIX.length));
    const parsed = JSON.parse(jsonStr) as { u?: string; k?: string };
    if (!parsed.u || !parsed.u.startsWith('https://script.google.com/')) return null;
    return {
      webAppUrl: parsed.u.trim(),
      roomKey: (parsed.k || '').trim(),
      autoSync: true,
    };
  } catch {
    return null;
  }
}

export function buildMagicInviteUrl(config: SheetsSyncConfig): string {
  const code = encodeSheetsConnectCode(config);
  const base =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://tonykosuy.github.io/yen-nhi-study-hub/';
  return `${base}?connect=${encodeURIComponent(code)}`;
}

export function extractConnectCodeFromLocation(): SheetsSyncConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('connect');
    if (q) return decodeSheetsConnectCode(q);
    if (window.location.hash.includes('connect=')) {
      const idx = window.location.hash.indexOf('connect=');
      const raw = decodeURIComponent(window.location.hash.slice(idx + 8).split('&')[0]);
      return decodeSheetsConnectCode(raw);
    }
  } catch {
    return null;
  }
  return null;
}

export function cleanConnectParamFromUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('connect')) {
      url.searchParams.delete('connect');
      window.history.replaceState({}, '', url.pathname + (url.search || '') + (url.hash || ''));
    }
  } catch {
    // ignore
  }
}
