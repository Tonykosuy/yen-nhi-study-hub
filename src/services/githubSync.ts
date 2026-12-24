import { mergeSharedPet } from '../utils/petEngine';
import type {
  AppData,
  BucketItem,
  ChatMessage,
  CheckInRecord,
  CycleHealthData,
  CyclePeriod,
  CycleSettings,
  DailyHealthLog,
  DailyQuestionAnswer,
  DailyStudyLog,
  DailyWellness,
  GitHubSyncConfig,
  HealthReminder,
  LoveCoupon,
  LovePoke,
  MediaItem,
  MemoryComment,
  MoodJournalEntry,
  PackProgress,
  ScheduleItem,
  SharedMemory,
  SleepSessionRecord,
  StudyPack,
  TodoItem,
} from '../types/study';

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
      message: 'Kết nối tuyệt vời! Đã tìm thấy kho dữ liệu học tập của Phúc & Nhi trên GitHub 💖',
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

  const json = (await res.json()) as { content?: string; sha?: string };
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
      masteredQuestionIds: [],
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
  const masteredQuestions = uniqueStrings(
    r.masteredQuestionIds || [],
    l.masteredQuestionIds || []
  );
  const attemptsMap = new Map<string, PackProgress['attempts'][number]>();
  for (const att of [...(r.attempts || []), ...(l.attempts || [])]) {
    if (att && att.id) attemptsMap.set(att.id, att);
  }
  const attempts = Array.from(attemptsMap.values()).sort((a, b) =>
    (b.date || '').localeCompare(a.date || '')
  );

  const useLocalWrong = (l.lastStudiedAt || '') >= (r.lastStudiedAt || '');
  const wrongQuestionIds = useLocalWrong ? l.wrongQuestionIds || [] : r.wrongQuestionIds || [];
  const lastStudiedAt =
    (l.lastStudiedAt || '') >= (r.lastStudiedAt || '') ? l.lastStudiedAt : r.lastStudiedAt;

  return {
    completedLessonIds: uniqueStrings(r.completedLessonIds || [], l.completedLessonIds || []),
    masteredFlashcardIds: mastered,
    reviewFlashcardIds: review,
    wrongQuestionIds,
    masteredQuestionIds: masteredQuestions,
    bestScorePercent: Math.max(r.bestScorePercent || 0, l.bestScorePercent || 0),
    attempts: attempts.slice(0, 50),
    lastStudiedAt,
  };
}

export function defaultCycleSettings(): CycleSettings {
  return {
    defaultCycleLength: 28,
    defaultPeriodLength: 5,
    waterGoalMl: 2250,
    waterCupMl: 250,
    shareCyclePhase: true,
    shareMoodSymptoms: true,
    shareIntimate: false,
    periodAlertDaysBefore: 2,
  };
}

export function mergeDeletedIds(
  remote?: Record<string, string>,
  local?: Record<string, string>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(remote || {})) {
    if (k && v) out[k] = v;
  }
  for (const [k, v] of Object.entries(local || {})) {
    if (k && v && (!out[k] || v > out[k])) out[k] = v;
  }
  return out;
}

function isNotTombstoned(
  deletedIds: Record<string, string>,
  tombKey: string,
  itemTimestamp?: string
): boolean {
  const tomb = deletedIds[tombKey];
  if (!tomb) return true;
  return Boolean(itemTimestamp && itemTimestamp > tomb);
}

export function mergeCycleHealth(
  remote?: Partial<CycleHealthData>,
  local?: CycleHealthData,
  deletedIds: Record<string, string> = {}
): CycleHealthData {
  const baseSettings = local?.settings || defaultCycleSettings();
  const rSettings = remote?.settings;
  const settings: CycleSettings =
    rSettings && (rSettings.updatedAt || '') > (baseSettings.updatedAt || '')
      ? { ...defaultCycleSettings(), ...rSettings }
      : { ...defaultCycleSettings(), ...baseSettings };

  // Periods
  const pMap = new Map<string, CyclePeriod>();
  for (const p of [...(remote?.periods || []), ...(local?.periods || [])]) {
    if (!p || !p.id || !p.startDate) continue;
    const prev = pMap.get(p.id);
    if (!prev || (p.updatedAt || '') >= (prev.updatedAt || '')) {
      pMap.set(p.id, p);
    }
  }
  const periods = Array.from(pMap.values())
    .filter((p) => isNotTombstoned(deletedIds, `cyclePeriod:${p.id}`, p.updatedAt))
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  // Daily logs
  const dailyLogs: Record<string, DailyHealthLog> = {};
  const allDates = uniqueStrings(
    Object.keys(remote?.dailyLogs || {}),
    Object.keys(local?.dailyLogs || {})
  );
  for (const d of allDates) {
    const r = remote?.dailyLogs?.[d];
    const l = local?.dailyLogs?.[d];
    if (r && !l) dailyLogs[d] = r;
    else if (!r && l) dailyLogs[d] = l;
    else if (r && l) {
      const winner = (l.updatedAt || '') >= (r.updatedAt || '') ? l : r;
      const loser = winner === l ? r : l;
      dailyLogs[d] = {
        ...loser,
        ...winner,
        date: d,
        sexActivities: winner.sexActivities || [],
        moods: winner.moods || [],
        symptoms: winner.symptoms || [],
        discharge: winner.discharge || [],
        otherMeds: winner.otherMeds || [],
        waterMl: winner.waterMl ?? loser.waterMl,
      };
    }
  }

  // Reminders
  const rMap = new Map<string, HealthReminder>();
  for (const r of [...(remote?.reminders || []), ...(local?.reminders || [])]) {
    if (!r || !r.id) continue;
    const prev = rMap.get(r.id);
    if (!prev || (r.updatedAt || '') >= (prev.updatedAt || '')) {
      rMap.set(r.id, r);
    }
  }
  const reminders = Array.from(rMap.values()).filter((r) =>
    isNotTombstoned(deletedIds, `healthReminder:${r.id}`, r.updatedAt)
  );

  return { periods, dailyLogs, reminders, settings };
}

export function mergeAppData(remote: Partial<AppData> | null, local: AppData): AppData {
  if (!remote || typeof remote !== 'object') return local;

  const deletedIds = mergeDeletedIds(remote.deletedIds, local.deletedIds);

  // Packs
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
  const packs = Array.from(packMap.values())
    .filter((p) => isNotTombstoned(deletedIds, `pack:${p.id}`, p.updatedAt || p.createdAt))
    .sort((a, b) =>
      (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
    );

  // Progress
  const allProgressKeys = uniqueStrings(
    Object.keys(remote.progress || {}),
    Object.keys(local.progress || {})
  );
  const progress: Record<string, PackProgress> = {};
  for (const key of allProgressKeys) {
    progress[key] = mergeProgress(remote.progress?.[key], local.progress?.[key]);
  }

  // Study logs
  const studyLogs: Record<string, DailyStudyLog> = {};
  const allLogDates = uniqueStrings(
    Object.keys(remote.studyLogs || {}),
    Object.keys(local.studyLogs || {})
  );
  for (const d of allLogDates) {
    const r = remote.studyLogs?.[d];
    const l = local.studyLogs?.[d];
    studyLogs[d] = {
      minutes: Math.max(r?.minutes || 0, l?.minutes || 0),
      pomodoroCount: Math.max(r?.pomodoroCount || 0, l?.pomodoroCount || 0),
    };
  }

  // Wellness
  const wellness: Record<string, DailyWellness> = {};
  const allWellnessDates = uniqueStrings(
    Object.keys(remote.wellness || {}),
    Object.keys(local.wellness || {})
  );
  for (const d of allWellnessDates) {
    const r = remote.wellness?.[d];
    const l = local.wellness?.[d];
    const useLocalMood = (l?.updatedAt || '') >= (r?.updatedAt || '');
    wellness[d] = {
      waterCups: Math.max(r?.waterCups || 0, l?.waterCups || 0),
      waterGoal: Math.max(r?.waterGoal || 0, l?.waterGoal || 0, 8),
      mood: useLocalMood ? l?.mood ?? r?.mood : r?.mood ?? l?.mood,
      updatedAt: useLocalMood ? l?.updatedAt : r?.updatedAt,
    };
  }

  // Check-ins
  const checkInMap = new Map<string, CheckInRecord>();
  for (const c of [...(remote.checkIns || []), ...(local.checkIns || [])]) {
    if (c && c.id) checkInMap.set(c.id, c);
  }
  const checkIns = Array.from(checkInMap.values())
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, 30);

  // Chat messages
  const chatMap = new Map<string, ChatMessage>();
  for (const m of [...(remote.chatMessages || []), ...(local.chatMessages || [])]) {
    if (!m || !m.id) continue;
    const prev = chatMap.get(m.id);
    if (!prev) chatMap.set(m.id, m);
    else {
      chatMap.set(m.id, {
        ...prev,
        ...m,
        photoDataUrl: m.photoDataUrl || prev.photoDataUrl,
        liked: Boolean(prev.liked || m.liked),
      });
    }
  }
  const chatMessages = Array.from(chatMap.values())
    .sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''))
    .slice(-250);

  // Schedule
  const schedMap = new Map<string, ScheduleItem>();
  for (const s of [...(remote.schedule || []), ...(local.schedule || [])]) {
    if (!s || !s.id) continue;
    const prev = schedMap.get(s.id);
    if (!prev) schedMap.set(s.id, s);
    else {
      const newer = (s.updatedAt || '') >= (prev.updatedAt || '') ? s : prev;
      schedMap.set(s.id, {
        ...newer,
        doneDates: uniqueStrings(prev.doneDates || [], s.doneDates || []),
      });
    }
  }
  const schedule = Array.from(schedMap.values()).filter((s) =>
    isNotTombstoned(deletedIds, `schedule:${s.id}`, s.updatedAt)
  );

  // Todos
  const todoMap = new Map<string, TodoItem>();
  for (const t of [...(remote.todos || []), ...(local.todos || [])]) {
    if (!t || !t.id) continue;
    const prev = todoMap.get(t.id);
    if (!prev) {
      todoMap.set(t.id, t);
    } else {
      const newer = (t.updatedAt || t.createdAt || '') >= (prev.updatedAt || prev.createdAt || '') ? t : prev;
      todoMap.set(t.id, { ...newer, done: Boolean(newer.done) });
    }
  }
  const todos = Array.from(todoMap.values())
    .filter((t) => isNotTombstoned(deletedIds, `todo:${t.id}`, t.updatedAt || t.createdAt))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  // Partner statuses
  const rSt = remote.partnerStatuses;
  const lSt = local.partnerStatuses;
  const nhiStatus =
    (rSt?.nhi?.updatedAt || '') > (lSt?.nhi?.updatedAt || '') ? rSt!.nhi : lSt.nhi;
  const phucStatus =
    (rSt?.phuc?.updatedAt || '') > (lSt?.phuc?.updatedAt || '') ? rSt!.phuc : lSt.phuc;

  // Locations (keep newer updatedAt per partner)
  const rLoc = remote.locations || {};
  const lLoc = local.locations || {};
  const pickNewerLoc = (a?: AppData['locations']['nhi'], b?: AppData['locations']['nhi']) => {
    if (!a) return b;
    if (!b) return a;
    return (a.updatedAt || '') >= (b.updatedAt || '') ? a : b;
  };
  const locations = {
    nhi: pickNewerLoc(rLoc.nhi, lLoc.nhi),
    phuc: pickNewerLoc(rLoc.phuc, lLoc.phuc),
  };

  // Together room
  const rRoom = remote.togetherRoom;
  const lRoom = local.togetherRoom;
  const useRemoteRoom = Boolean(rRoom && (rRoom.updatedAt || '') > (lRoom?.updatedAt || ''));
  const playlistMap = new Map<string, MediaItem>();
  for (const item of [...(rRoom?.playlist || []), ...(lRoom?.playlist || [])]) {
    if (item && item.id) playlistMap.set(item.id, item);
  }
  const togetherRoom = {
    ...(useRemoteRoom ? rRoom! : lRoom),
    playlist: Array.from(playlistMap.values()).filter((m) =>
      isNotTombstoned(deletedIds, `media:${m.id}`, m.addedAt)
    ),
  };

  // Shared memories (merge likes max & comments union, newest first, cap 40)
  const memMap = new Map<string, SharedMemory>();
  for (const m of [...(remote.sharedMemories || []), ...(local.sharedMemories || [])]) {
    if (!m || !m.id) continue;
    const prev = memMap.get(m.id);
    if (!prev) {
      memMap.set(m.id, m);
    } else {
      const cMap = new Map<string, MemoryComment>();
      for (const c of [...(prev.comments || []), ...(m.comments || [])]) {
        if (c && c.id) cMap.set(c.id, c);
      }
      memMap.set(m.id, {
        ...prev,
        ...m,
        photoDataUrl: m.photoDataUrl || prev.photoDataUrl,
        likes: Math.max(prev.likes || 0, m.likes || 0),
        comments: Array.from(cMap.values()).sort((a, b) =>
          (a.timestamp || '').localeCompare(b.timestamp || '')
        ),
      });
    }
  }
  const sharedMemories = Array.from(memMap.values())
    .filter((m) => isNotTombstoned(deletedIds, `sharedMemories:${m.id}`, m.timestamp))
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, 40);

  // Love pokes (dedup by id, newest first, cap 50)
  const pokeMap = new Map<string, LovePoke>();
  for (const p of [...(remote.lovePokes || []), ...(local.lovePokes || [])]) {
    if (p && p.id) pokeMap.set(p.id, p);
  }
  const lovePokes = Array.from(pokeMap.values())
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, 50);

  // Daily question answers (merge nhi & phuc per date)
  const dailyAnswers: Record<string, DailyQuestionAnswer> = {};
  const allAnsDates = uniqueStrings(
    Object.keys(remote.dailyAnswers || {}),
    Object.keys(local.dailyAnswers || {})
  );
  for (const d of allAnsDates) {
    const r = remote.dailyAnswers?.[d];
    const l = local.dailyAnswers?.[d];
    if (!r && l) dailyAnswers[d] = l;
    else if (r && !l) dailyAnswers[d] = r;
    else if (r && l) {
      const useLocal = (l.updatedAt || '') >= (r.updatedAt || '');
      dailyAnswers[d] = {
        questionId: useLocal ? l.questionId : r.questionId,
        date: d,
        nhi: (useLocal ? l.nhi : r.nhi) ?? r.nhi ?? l.nhi,
        phuc: (useLocal ? l.phuc : r.phuc) ?? r.phuc ?? l.phuc,
        updatedAt: useLocal ? l.updatedAt : r.updatedAt,
      };
    }
  }

  // Coupons (dedup by id, OR redeemed)
  const couponMap = new Map<string, LoveCoupon>();
  for (const c of [...(remote.coupons || []), ...(local.coupons || [])]) {
    if (!c || !c.id) continue;
    const prev = couponMap.get(c.id);
    if (!prev) couponMap.set(c.id, c);
    else {
      couponMap.set(c.id, {
        ...prev,
        ...c,
        redeemed: Boolean(prev.redeemed || c.redeemed),
        redeemedAt: c.redeemedAt || prev.redeemedAt,
      });
    }
  }
  const coupons = Array.from(couponMap.values()).filter((c) =>
    isNotTombstoned(deletedIds, `coupons:${c.id}`, c.updatedAt || c.createdAt)
  );

  // Bucket list (dedup by id, newer wins)
  const bucketMap = new Map<string, BucketItem>();
  for (const b of [...(remote.bucketList || []), ...(local.bucketList || [])]) {
    if (!b || !b.id) continue;
    const prev = bucketMap.get(b.id);
    if (!prev) bucketMap.set(b.id, b);
    else {
      const newer = (b.updatedAt || b.createdAt || '') >= (prev.updatedAt || prev.createdAt || '') ? b : prev;
      bucketMap.set(b.id, {
        ...prev,
        ...newer,
        done: Boolean(newer.done),
        doneDate: newer.done ? newer.doneDate || prev.doneDate : undefined,
      });
    }
  }
  const bucketList = Array.from(bucketMap.values()).filter((b) =>
    isNotTombstoned(deletedIds, `bucketList:${b.id}`, b.updatedAt || b.createdAt)
  );

  const lovePoints = Math.max(remote.lovePoints || 0, local.lovePoints || 0);

  // CoupleMeta
  const rMeta = remote.coupleMeta;
  const lMeta = local.coupleMeta;
  const coupleMetaBase =
    rMeta && (rMeta.updatedAt || '') > (lMeta?.updatedAt || '') ? rMeta : lMeta;

  // SharedPet (conflict-free merge across top-level + coupleMeta mirror)
  const remotePet = remote.sharedPet || rMeta?.sharedPet;
  const localPet = local.sharedPet || lMeta?.sharedPet;
  const sharedPet = remotePet || localPet ? mergeSharedPet(remotePet, localPet) : undefined;

  // MoodJournal (deduped by id, newest first, max 40)
  const moodMap = new Map<string, MoodJournalEntry>();
  for (const m of [
    ...(remote.moodJournal || []),
    ...(rMeta?.moodJournal || []),
    ...(local.moodJournal || []),
    ...(lMeta?.moodJournal || []),
  ]) {
    if (m && m.id) moodMap.set(m.id, m);
  }
  const moodJournal = Array.from(moodMap.values())
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, 40);

  // SleepLogs (deduped by id, newest first, max 30)
  const sleepMap = new Map<string, SleepSessionRecord>();
  for (const s of [
    ...(remote.sleepLogs || []),
    ...(rMeta?.sleepLogs || []),
    ...(local.sleepLogs || []),
    ...(lMeta?.sleepLogs || []),
  ]) {
    if (s && s.id) {
      const prev = sleepMap.get(s.id);
      if (!prev || (s.updatedAt || '') >= (prev.updatedAt || '')) {
        sleepMap.set(s.id, s);
      }
    }
  }
  const sleepLogs = Array.from(sleepMap.values())
    .sort((a, b) => (b.wakeTimeIso || b.updatedAt || '').localeCompare(a.wakeTimeIso || a.updatedAt || ''))
    .slice(0, 30);

  const coupleMeta = {
    ...coupleMetaBase,
    ...(sharedPet ? { sharedPet } : {}),
    ...(moodJournal.length > 0 ? { moodJournal: moodJournal.slice(0, 20) } : {}),
    ...(sleepLogs.length > 0 ? { sleepLogs: sleepLogs.slice(0, 14) } : {}),
  };

  // Streak
  const rStreak = remote.streak || { current: 0, best: 0, lastStudyDate: null };
  const lStreak = local.streak || { current: 0, best: 0, lastStudyDate: null };
  const useLocalStreak = (lStreak.lastStudyDate || '') >= (rStreak.lastStudyDate || '');

  // CycleHealth
  const cycleHealth = mergeCycleHealth(remote.cycleHealth, local.cycleHealth, deletedIds);

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    streak: {
      current: useLocalStreak ? lStreak.current : Math.max(rStreak.current, lStreak.current),
      best: Math.max(rStreak.best || 0, lStreak.best || 0),
      lastStudyDate: useLocalStreak ? lStreak.lastStudyDate : rStreak.lastStudyDate,
    },
    packs,
    progress,
    studyLogs,
    wellness,
    checkIns,
    chatMessages,
    schedule,
    todos,
    partnerStatuses: { nhi: nhiStatus, phuc: phucStatus },
    locations,
    togetherRoom,
    sharedMemories,
    lovePokes,
    dailyAnswers,
    coupons,
    bucketList,
    lovePoints,
    coupleMeta,
    cycleHealth,
    ...(sharedPet ? { sharedPet } : {}),
    moodJournal,
    sleepLogs,
    deletedIds,
  };
}

export async function pushToGitHub(
  config: GitHubSyncConfig,
  data: AppData,
  knownSha?: string | null
): Promise<{ sha: string; mergedData: AppData }> {
  const attemptPut = async (payload: AppData, sha?: string | null) => {
    const body: Record<string, unknown> = {
      message: `💖 Cập nhật dữ liệu học tập, vị trí & tin nhắn của Phúc & Nhi (${new Date().toLocaleDateString('vi-VN')})`,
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
