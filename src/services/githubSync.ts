import type { AppData, GitHubSyncConfig, PackProgress, StudyPack } from '../types/study';

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const cleaned = b64.replace(/\s/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function buildContentsUrl(config: GitHubSyncConfig, withRef = false): string {
  const cleanOwner = config.owner.trim();
  const cleanRepo = config.repo.trim();
  const cleanPath = config.filePath
    .trim()
    .replace(/^\/+/, '')
    .split('/')
    .map(encodeURIComponent)
    .join('/');
  const base = `https://api.github.com/repos/${encodeURIComponent(cleanOwner)}/${encodeURIComponent(cleanRepo)}/contents/${cleanPath}`;
  if (withRef && config.branch.trim()) {
    return `${base}?ref=${encodeURIComponent(config.branch.trim())}`;
  }
  return base;
}

function buildHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token.trim()}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

export function isConfigValid(config: GitHubSyncConfig | null): config is GitHubSyncConfig {
  return Boolean(
    config &&
      config.owner.trim() &&
      config.repo.trim() &&
      config.filePath.trim() &&
      config.token.trim()
  );
}

function friendlyErrorMessage(status: number, bodyText: string): string {
  let apiMsg = '';
  try {
    const parsed = JSON.parse(bodyText);
    apiMsg = parsed.message || '';
  } catch {
    apiMsg = '';
  }
  if (status === 401) {
    return 'Token GitHub không hợp lệ hoặc đã hết hạn. Kiểm tra lại Personal Access Token nhé!';
  }
  if (status === 403) {
    return 'Token chưa có quyền ghi (Contents: Read and write) vào repo này, hoặc vượt giới hạn GitHub API.';
  }
  if (status === 404) {
    return 'Không tìm thấy repo hoặc đường dẫn. Kiểm tra lại Username, tên Repo và quyền truy cập của Token.';
  }
  if (status === 409) {
    return 'Dữ liệu trên GitHub vừa được cập nhật từ thiết bị khác (xung đột). Thử đồng bộ lại nhé!';
  }
  return apiMsg ? `Lỗi GitHub (${status}): ${apiMsg}` : `Lỗi kết nối GitHub (${status}).`;
}

export async function testGitHubConnection(
  config: GitHubSyncConfig
): Promise<{ ok: boolean; message: string; fileExists?: boolean }> {
  if (!isConfigValid(config)) {
    return { ok: false, message: 'Vui lòng điền đủ Username, Repo, Đường dẫn file và Token.' };
  }

  try {
    const repoRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(config.owner.trim())}/${encodeURIComponent(config.repo.trim())}`,
      { headers: buildHeaders(config.token) }
    );
    if (!repoRes.ok) {
      const txt = await repoRes.text();
      return { ok: false, message: friendlyErrorMessage(repoRes.status, txt) };
    }

    const fileRes = await fetch(buildContentsUrl(config, true), {
      headers: buildHeaders(config.token),
      cache: 'no-store',
    });

    if (fileRes.status === 404) {
      return {
        ok: true,
        fileExists: false,
        message: 'Kết nối thành công! File dữ liệu chưa tồn tại — sẽ tự tạo ngay khi em bé bấm "Lưu lên GitHub".',
      };
    }

    if (!fileRes.ok) {
      const txt = await fileRes.text();
      return { ok: false, message: friendlyErrorMessage(fileRes.status, txt) };
    }

    return {
      ok: true,
      fileExists: true,
      message: 'Kết nối tuyệt vời! Đã tìm thấy kho dữ liệu học tập của Yến Nhi trên GitHub 💖',
    };
  } catch {
    return {
      ok: false,
      message: 'Không thể kết nối tới GitHub (kiểm tra mạng Internet nhé).',
    };
  }
}

export async function pullFromGitHub(
  config: GitHubSyncConfig
): Promise<{ data: AppData | null; sha: string | null }> {
  const res = await fetch(buildContentsUrl(config, true), {
    headers: buildHeaders(config.token),
    cache: 'no-store',
  });

  if (res.status === 404) {
    return { data: null, sha: null };
  }

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(friendlyErrorMessage(res.status, txt));
  }

  const json = (await res.json()) as { content?: string; sha?: string; encoding?: string };
  if (!json.content) {
    return { data: null, sha: json.sha ?? null };
  }

  const decoded = base64ToUtf8(json.content);
  const data = JSON.parse(decoded) as AppData;
  return { data, sha: json.sha ?? null };
}

function uniqueStrings(a: string[], b: string[]): string[] {
  return Array.from(new Set([...a, ...b]));
}

function mergeProgress(remote: PackProgress | undefined, local: PackProgress | undefined): PackProgress {
  if (!remote && local) return local;
  if (remote && !local) return remote;
  if (!remote && !local) {
    return {
      completedLessonIds: [],
      masteredFlashcardIds: [],
      reviewFlashcardIds: [],
      wrongQuestionIds: [],
      bestScorePercent: 0,
      attempts: [],
    };
  }
  const r = remote!;
  const l = local!;
  const mastered = uniqueStrings(r.masteredFlashcardIds || [], l.masteredFlashcardIds || []);
  const review = uniqueStrings(r.reviewFlashcardIds || [], l.reviewFlashcardIds || []).filter(
    (id) => !mastered.includes(id)
  );
  const attemptsMap = new Map<string, PackProgress['attempts'][number]>();
  for (const att of [...(r.attempts || []), ...(l.attempts || [])]) {
    if (att && att.id) attemptsMap.set(att.id, att);
  }
  const attempts = Array.from(attemptsMap.values()).sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  // Use newer wrongQuestionIds if lastStudiedAt is clear
  const useLocalWrong = (l.lastStudiedAt || '') >= (r.lastStudiedAt || '');
  const wrongQuestionIds = useLocalWrong ? l.wrongQuestionIds || [] : r.wrongQuestionIds || [];

  const lastStudiedAt =
    (l.lastStudiedAt || '') >= (r.lastStudiedAt || '') ? l.lastStudiedAt : r.lastStudiedAt;

  return {
    completedLessonIds: uniqueStrings(r.completedLessonIds || [], l.completedLessonIds || []),
    masteredFlashcardIds: mastered,
    reviewFlashcardIds: review,
    wrongQuestionIds,
    bestScorePercent: Math.max(r.bestScorePercent || 0, l.bestScorePercent || 0),
    attempts: attempts.slice(0, 50),
    lastStudiedAt,
  };
}

export function mergeAppData(remote: AppData | null, local: AppData): AppData {
  if (!remote || typeof remote !== 'object') return local;

  const packMap = new Map<string, StudyPack>();
  for (const p of remote.packs || []) {
    if (p && p.id) packMap.set(p.id, p);
  }
  for (const p of local.packs || []) {
    if (!p || !p.id) continue;
    const existing = packMap.get(p.id);
    if (!existing || (p.updatedAt || '') >= (existing.updatedAt || '')) {
      packMap.set(p.id, p);
    }
  }
  const packs = Array.from(packMap.values()).sort((a, b) =>
    (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
  );

  const allProgressKeys = uniqueStrings(
    Object.keys(remote.progress || {}),
    Object.keys(local.progress || {})
  );
  const progress: Record<string, PackProgress> = {};
  for (const key of allProgressKeys) {
    progress[key] = mergeProgress(remote.progress?.[key], local.progress?.[key]);
  }

  const rStreak = remote.streak || { current: 0, best: 0, lastStudyDate: null };
  const lStreak = local.streak || { current: 0, best: 0, lastStudyDate: null };
  const useLocalStreak = (lStreak.lastStudyDate || '') >= (rStreak.lastStudyDate || '');

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    streak: {
      current: useLocalStreak
        ? lStreak.current
        : Math.max(rStreak.current, lStreak.current),
      best: Math.max(rStreak.best || 0, lStreak.best || 0),
      lastStudyDate: useLocalStreak ? lStreak.lastStudyDate : rStreak.lastStudyDate,
    },
    packs,
    progress,
  };
}

export async function pushToGitHub(
  config: GitHubSyncConfig,
  data: AppData,
  knownSha?: string | null
): Promise<{ sha: string; mergedData: AppData }> {
  const attemptPut = async (payload: AppData, sha?: string | null) => {
    const body: Record<string, unknown> = {
      message: `💖 Cập nhật tiến trình học tập của Yến Nhi (${new Date().toLocaleDateString('vi-VN')})`,
      content: utf8ToBase64(JSON.stringify(payload, null, 2)),
      branch: config.branch.trim() || 'main',
    };
    if (sha) body.sha = sha;

    return fetch(buildContentsUrl(config, false), {
      method: 'PUT',
      headers: buildHeaders(config.token),
      body: JSON.stringify(body),
    });
  };

  let res = await attemptPut(data, knownSha);

  // On conflict (409) or missing/stale sha (422), pull latest, merge & retry once
  if (res.status === 409 || res.status === 422) {
    const remote = await pullFromGitHub(config);
    const merged = mergeAppData(remote.data, data);
    res = await attemptPut(merged, remote.sha);
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(friendlyErrorMessage(res.status, txt));
    }
    const json = (await res.json()) as { content?: { sha?: string } };
    return { sha: json.content?.sha ?? remote.sha ?? '', mergedData: merged };
  }

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(friendlyErrorMessage(res.status, txt));
  }

  const json = (await res.json()) as { content?: { sha?: string } };
  return { sha: json.content?.sha ?? knownSha ?? '', mergedData: data };
}

const QUICK_PREFIX = 'NHI-SYNC:';

export function encodeQuickConnect(config: GitHubSyncConfig): string {
  const payload = {
    o: config.owner.trim(),
    r: config.repo.trim(),
    b: config.branch.trim() || 'main',
    p: config.filePath.trim() || 'data/yen-nhi-study-data.json',
    t: config.token.trim(),
  };
  return QUICK_PREFIX + utf8ToBase64(JSON.stringify(payload));
}

export function decodeQuickConnect(code: string): GitHubSyncConfig | null {
  const trimmed = code.trim();
  if (!trimmed.startsWith(QUICK_PREFIX)) return null;
  try {
    const raw = base64ToUtf8(trimmed.slice(QUICK_PREFIX.length));
    const parsed = JSON.parse(raw) as {
      o?: string;
      r?: string;
      b?: string;
      p?: string;
      t?: string;
    };
    if (!parsed.o || !parsed.r || !parsed.t) return null;
    return {
      owner: parsed.o,
      repo: parsed.r,
      branch: parsed.b || 'main',
      filePath: parsed.p || 'data/yen-nhi-study-data.json',
      token: parsed.t,
      autoSync: true,
    };
  } catch {
    return null;
  }
}
