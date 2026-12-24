import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_SHEETS_ROOM_KEY, DEFAULT_SHEETS_SYNC_URL } from '../config/syncDefaults';
import { SAMPLE_STUDY_PACK } from '../data/samplePack';
import { TRIET_HOC_PACK, TRIET_HOC_PACK_ID } from '../data/trietHocPack';
import {
  defaultCycleSettings,
  isConfigValid as isGitHubConfigValid,
  mergeAppData,
  mergeCycleHealth,
  pullFromGitHub,
} from '../services/githubSync';
import {
  applyDeltaToAppData,
  cleanConnectParamFromUrl,
  coalesceOps,
  extractConnectCodeFromLocation,
  isSheetsConfigValid,
  pollSheetsDelta,
  pullFullFromSheets,
  pushFullToSheets,
  pushOpsToSheets,
  sendOpsBeacon,
  sendTypingSignal,
} from '../services/sheetsSync';
import { getAccessoryDef, getSceneDef, getSpeciesMeta } from '../data/petCatalog';
import {
  applyPetActivity,
  applyTapPet,
  buyPantryFood,
  claimPetQuest,
  claimUnlockQuest,
  computeEffectivePetStats,
  createDefaultSharedPet,
  getPetLevelInfo,
  mergeSharedPet,
  type CrossAppQuestContext,
  type PetActionResult,
} from '../utils/petEngine';
import { formatLitersVi } from '../utils/cycleEngine';
import {
  fetchNativeSleepStatus,
  isNativeAndroid,
  pushNativeWidgetSnapshot,
} from '../services/nativeCompanion';
import { playChime } from '../utils/soundEffects';
import type {
  AppData,
  AppView,
  BucketItem,
  ChatMessage,
  CoupleMeta,
  CycleHealthData,
  CyclePeriod,
  CycleSettings,
  DailyHealthLog,
  GitHubSyncConfig,
  HealthReminder,
  LoveCoupon,
  MediaItem,
  MoodJournalEntry,
  PackProgress,
  PartnerLocation,
  PartnerPresenceState,
  PartnerStatus,
  PetAccessoryId,
  PetSceneId,
  PetSpeciesId,
  QuizAttempt,
  ScheduleItem,
  SharedMemory,
  SharedPetState,
  SheetsSyncConfig,
  SleepSessionRecord,
  StudyPack,
  SyncChannelRevs,
  SyncOp,
  SyncStatus,
  TodoItem,
  TogetherRoom,
  UserRole,
} from '../types/study';

const DATA_STORAGE_KEY = 'yen_nhi_study_data_v1';
const LEGACY_GH_CONFIG_KEY = 'yen_nhi_github_config_v1';
const SHEETS_CONFIG_KEY = 'yen_nhi_sheets_config_v1';
const PENDING_OPS_KEY = 'yen_nhi_pending_ops_v1';
const SYNC_REV_KEY = 'yen_nhi_sheets_rev_v1';
const ROLE_STORAGE_KEY = 'yen_nhi_active_role_v1';
const LAST_READ_CHAT_KEY = 'yen_nhi_last_read_chat_v1';
const BROADCAST_CHANNEL_NAME = 'phuc_nhi_study_hub_v2';

function makeOpId(): string {
  return `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeOp(type: SyncOp['type'], payload: unknown, key?: string): SyncOp {
  return { opId: makeOpId(), type, key, payload, createdAt: new Date().toISOString() };
}

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

function defaultCoupleMeta(): CoupleMeta {
  const nextMonth = new Date();
  nextMonth.setDate(nextMonth.getDate() + 14);
  const dateNight = new Date();
  dateNight.setDate(dateNight.getDate() + 4);
  return {
    anniversaryDate: '2026-11-16',
    dailyGoalMinutes: 60,
    waterReminderMinutes: 30,
    photoReminderHours: 6,
    countdowns: [
      {
        id: 'cd-date',
        title: 'Buổi hẹn hò đi ăn ramen 🍜',
        targetDate: todayKey(dateNight),
        emoji: '💕',
      },
      {
        id: 'cd-exam',
        title: 'Kỳ thi sắp tới — Tự tin 10 điểm!',
        targetDate: todayKey(nextMonth),
        emoji: '🎯',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

function defaultSchedule(): ScheduleItem[] {
  return [
    {
      id: 'sch-1',
      dayOfWeek: 0,
      time: '19:30',
      title: 'Ôn 1 phần kiến thức & sơ đồ tư duy',
      subject: 'Hằng ngày',
      doneDates: [],
      color: 'pink',
    },
    {
      id: 'sch-2',
      dayOfWeek: 0,
      time: '20:30',
      title: 'Làm 10–15 câu trắc nghiệm trộn đề',
      subject: 'Ôn tập',
      doneDates: [],
      color: 'lavender',
    },
    {
      id: 'sch-3',
      dayOfWeek: 0,
      time: '22:00',
      title: 'Lật flashcard nhẹ nhàng rồi đi ngủ sớm',
      subject: 'Ngủ ngon',
      doneDates: [],
      color: 'mint',
    },
  ];
}

function defaultTodos(): TodoItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'todo-1',
      title: 'Gửi ảnh bàn học check-in cho Phúc 📸',
      done: false,
      priority: 'high',
      dueDate: todayKey(),
      createdAt: now,
    },
    {
      id: 'todo-2',
      title: 'Uống đủ 2,25 L nước hôm nay 💧',
      done: false,
      priority: 'normal',
      dueDate: todayKey(),
      createdAt: now,
    },
    {
      id: 'todo-3',
      title: 'Chọn 1 video chill để tối học chung với Phúc 🎵',
      done: false,
      priority: 'low',
      createdAt: now,
    },
  ];
}

function defaultTogetherRoom(): TogetherRoom {
  const now = new Date().toISOString();
  const playlist: MediaItem[] = [
    {
      id: 'media-lofi',
      title: 'Lofi Girl — Nhạc học tập & thư giãn ☕',
      url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
      kind: 'music',
      addedBy: 'phuc',
      addedAt: now,
    },
    {
      id: 'media-jazz',
      title: 'Rainy Jazz Cafe — Cozy Study With Me 🌧️',
      url: 'https://www.youtube.com/watch?v=lTRiuFIWV54',
      kind: 'youtube',
      addedBy: 'phuc',
      addedAt: now,
    },
    {
      id: 'media-piano',
      title: 'Ghibli Piano Nhẹ Nhàng — Tập trung sâu 🎹',
      url: 'https://www.youtube.com/watch?v=7NOSDKb0HlU',
      kind: 'music',
      addedBy: 'nhi',
      addedAt: now,
    },
    {
      id: 'media-movie',
      title: 'Nhạc Chill Buổi Tối Cho Hai Đứa 🌙',
      url: 'https://www.youtube.com/watch?v=rUxyKA_-grg',
      kind: 'movie',
      addedBy: 'phuc',
      addedAt: now,
    },
  ];
  return {
    currentUrl: playlist[0].url,
    currentTitle: playlist[0].title,
    currentKind: playlist[0].kind,
    timestampNote: 'Bật nhạc rồi cùng học bài nha em bé 💖',
    updatedBy: 'phuc',
    updatedAt: now,
    playlist,
  };
}

function defaultChatMessages(): ChatMessage[] {
  return [
    {
      id: 'msg-welcome',
      sender: 'phuc',
      text: 'Chào em bé Vũ Hà Yến Nhi! Nhớ uống đủ nước, học 25 phút là nghỉ 5 phút và nhắn cho Phúc mỗi khi mỏi nha 💖',
      stickerKey: 'hug',
      liked: true,
      timestamp: new Date().toISOString(),
    },
  ];
}

function defaultPartnerStatuses() {
  const now = new Date().toISOString();
  return {
    nhi: {
      mood: '🥰 Nhớ anh',
      statusText: 'Đang chuẩn bị ôn bài thật chăm ✨',
      updatedAt: now,
    },
    phuc: {
      mood: '💖 Yêu em',
      statusText: 'Luôn bên cạnh cổ vũ Yến Nhi nha!',
      updatedAt: now,
    },
  };
}

function defaultCoupons(): LoveCoupon[] {
  const now = new Date().toISOString();
  return [
    { id: 'cp-1', title: '1 ly trà sữa full topping miễn phí', emoji: '🧋', from: 'phuc', redeemed: false, createdAt: now },
    { id: 'cp-2', title: 'Ôm thật chặt 5 phút không buông', emoji: '🤗', from: 'phuc', redeemed: false, createdAt: now },
    { id: 'cp-3', title: 'Được quyền chọn phim tối nay', emoji: '🎬', from: 'phuc', redeemed: false, createdAt: now },
    { id: 'cp-4', title: '1 buổi đi ăn ramen / lẩu theo ý Nhi', emoji: '🍜', from: 'phuc', redeemed: false, createdAt: now },
    { id: 'cp-5', title: 'Chở em đi hóng gió & chụp ảnh xinh', emoji: '🛵', from: 'phuc', redeemed: false, createdAt: now },
    { id: 'cp-6', title: 'Được dỗ ngọt vô điều kiện 1 lần', emoji: '💖', from: 'nhi', redeemed: false, createdAt: now },
  ];
}

function defaultBucketList(): BucketItem[] {
  const now = new Date().toISOString();
  return [
    { id: 'bl-1', title: 'Đi chụp photobooth tạo dáng siêu nhây', emoji: '📸', done: false, createdBy: 'phuc', createdAt: now },
    { id: 'bl-2', title: 'Ngắm hoàng hôn cùng nhau ở quán cafe chill', emoji: '🌅', done: false, createdBy: 'nhi', createdAt: now },
    { id: 'bl-3', title: 'Học xong cả mùa thi rồi đi ăn sập phố', emoji: '🍜', done: false, createdBy: 'phuc', createdAt: now },
    { id: 'bl-4', title: 'Mặc đồ đôi đi dạo cuối tuần', emoji: '👕', done: false, createdBy: 'nhi', createdAt: now },
    { id: 'bl-5', title: 'Cùng nhau nấu một bữa tối thật ngon', emoji: '🍳', done: false, createdBy: 'phuc', createdAt: now },
    { id: 'bl-6', title: 'Đi du lịch Đà Lạt hoặc biển chung', emoji: '✈️', done: false, createdBy: 'nhi', createdAt: now },
  ];
}

function defaultHealthReminders(): HealthReminder[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'rem-oc-default',
      type: 'oc',
      label: 'Uống thuốc tránh thai đúng giờ',
      time: '21:00',
      enabled: false,
      daysOfWeek: [],
      updatedAt: now,
    },
    {
      id: 'rem-water-default',
      type: 'water',
      label: 'Uống 1 ly nước ấm (250 ml)',
      time: '10:00',
      enabled: false,
      daysOfWeek: [],
      updatedAt: now,
    },
  ];
}

function defaultCycleHealth(): CycleHealthData {
  return {
    periods: [],
    dailyLogs: {},
    reminders: defaultHealthReminders(),
    settings: defaultCycleSettings(),
  };
}

function createInitialData(): AppData {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    streak: {
      current: 1,
      best: 1,
      lastStudyDate: todayKey(),
    },
    packs: [TRIET_HOC_PACK, SAMPLE_STUDY_PACK],
    progress: {},
    studyLogs: {},
    wellness: {
      [todayKey()]: { waterCups: 0, waterGoal: 9, mood: '🥰 Nhớ anh' },
    },
    checkIns: [],
    chatMessages: defaultChatMessages(),
    schedule: defaultSchedule(),
    todos: defaultTodos(),
    partnerStatuses: defaultPartnerStatuses(),
    locations: {},
    togetherRoom: defaultTogetherRoom(),
    sharedMemories: [],
    lovePokes: [],
    dailyAnswers: {},
    coupons: defaultCoupons(),
    bucketList: defaultBucketList(),
    lovePoints: 120,
    coupleMeta: defaultCoupleMeta(),
    cycleHealth: defaultCycleHealth(),
    sharedPet: createDefaultSharedPet(),
    moodJournal: [],
    sleepLogs: [],
    deletedIds: {},
  };
}

function normalizeLoadedData(parsed: Partial<AppData>): AppData {
  const base = createInitialData();
  const migratedAnniv =
    !parsed.coupleMeta?.anniversaryDate || parsed.coupleMeta.anniversaryDate === '2026-02-14'
      ? '2026-11-16'
      : parsed.coupleMeta.anniversaryDate;

  const rawPacks = Array.isArray(parsed.packs) ? parsed.packs : base.packs;
  const hasTrietHoc = rawPacks.some((p) => p && p.id === TRIET_HOC_PACK_ID);
  const packs = hasTrietHoc
    ? rawPacks.map((p) =>
        p && p.id === TRIET_HOC_PACK_ID && (p.quizzes?.length || 0) < TRIET_HOC_PACK.quizzes.length
          ? TRIET_HOC_PACK
          : p
      )
    : [TRIET_HOC_PACK, ...rawPacks];

  // Ensure sample pack exists too unless explicitly tombstoned
  const deletedIds = parsed.deletedIds || {};
  const hasSample = packs.some((p) => p && p.id === SAMPLE_STUDY_PACK.id);
  const finalPacks =
    !hasSample && !deletedIds[`pack:${SAMPLE_STUDY_PACK.id}`]
      ? [...packs, SAMPLE_STUDY_PACK]
      : packs;

  const cycleHealth = mergeCycleHealth(parsed.cycleHealth, base.cycleHealth, deletedIds);
  const sharedPet = mergeSharedPet(
    parsed.sharedPet || parsed.coupleMeta?.sharedPet,
    base.sharedPet
  );
  const moodJournal = (
    Array.isArray(parsed.moodJournal) && parsed.moodJournal.length > 0
      ? parsed.moodJournal
      : Array.isArray(parsed.coupleMeta?.moodJournal)
        ? parsed.coupleMeta!.moodJournal!
        : []
  ).slice(0, 40);
  const sleepLogs = (
    Array.isArray(parsed.sleepLogs) && parsed.sleepLogs.length > 0
      ? parsed.sleepLogs
      : Array.isArray(parsed.coupleMeta?.sleepLogs)
        ? parsed.coupleMeta!.sleepLogs!
        : []
  ).slice(0, 30);

  return {
    version: 1,
    updatedAt: parsed.updatedAt || base.updatedAt,
    streak: parsed.streak || base.streak,
    packs: finalPacks,
    progress: parsed.progress || {},
    studyLogs: parsed.studyLogs || {},
    wellness: parsed.wellness || base.wellness,
    checkIns: Array.isArray(parsed.checkIns)
      ? parsed.checkIns.map((c) => ({
          ...c,
          caption: (c.caption || '').replace(/A\.Phúc/g, 'Phúc'),
        }))
      : [],
    chatMessages:
      Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0
        ? parsed.chatMessages.map((m) => ({
            ...m,
            text: m.text?.replace(/A\.Phúc/g, 'Phúc'),
          }))
        : base.chatMessages,
    schedule: Array.isArray(parsed.schedule) ? parsed.schedule : base.schedule,
    todos: Array.isArray(parsed.todos) ? parsed.todos : base.todos,
    partnerStatuses:
      parsed.partnerStatuses?.nhi && parsed.partnerStatuses?.phuc
        ? parsed.partnerStatuses
        : base.partnerStatuses,
    locations: parsed.locations || {},
    togetherRoom:
      parsed.togetherRoom && parsed.togetherRoom.currentUrl
        ? {
            ...base.togetherRoom,
            ...parsed.togetherRoom,
            playlist:
              Array.isArray(parsed.togetherRoom.playlist) &&
              parsed.togetherRoom.playlist.length > 0
                ? parsed.togetherRoom.playlist
                : base.togetherRoom.playlist,
          }
        : base.togetherRoom,
    sharedMemories: Array.isArray(parsed.sharedMemories) ? parsed.sharedMemories : [],
    lovePokes: Array.isArray(parsed.lovePokes) ? parsed.lovePokes : [],
    dailyAnswers: parsed.dailyAnswers || {},
    coupons:
      Array.isArray(parsed.coupons) && parsed.coupons.length > 0
        ? parsed.coupons
        : base.coupons,
    bucketList:
      Array.isArray(parsed.bucketList) && parsed.bucketList.length > 0
        ? parsed.bucketList
        : base.bucketList,
    lovePoints: typeof parsed.lovePoints === 'number' ? parsed.lovePoints : base.lovePoints,
    coupleMeta: parsed.coupleMeta
      ? {
          anniversaryDate: migratedAnniv,
          dailyGoalMinutes: parsed.coupleMeta.dailyGoalMinutes || 60,
          waterReminderMinutes: parsed.coupleMeta.waterReminderMinutes || 30,
          photoReminderHours: parsed.coupleMeta.photoReminderHours || 6,
          countdowns: Array.isArray(parsed.coupleMeta.countdowns)
            ? parsed.coupleMeta.countdowns.map((c) => ({
                ...c,
                title: c.title.replace(/A\.Phúc/g, 'Phúc'),
              }))
            : base.coupleMeta.countdowns,
          updatedAt: parsed.coupleMeta.updatedAt || base.coupleMeta.updatedAt,
          sharedPet,
          moodJournal: moodJournal.slice(0, 20),
          sleepLogs: sleepLogs.slice(0, 14),
        }
      : { ...base.coupleMeta, sharedPet, moodJournal: moodJournal.slice(0, 20), sleepLogs: sleepLogs.slice(0, 14) },
    cycleHealth,
    sharedPet,
    moodJournal,
    sleepLogs,
    deletedIds,
  };
}

function emptyProgress(): PackProgress {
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

function emptyDailyHealthLog(date: string): DailyHealthLog {
  return {
    date,
    sexActivities: [],
    moods: [],
    symptoms: [],
    discharge: [],
    otherMeds: [],
    updatedAt: new Date().toISOString(),
  };
}

function loadLocalData(): AppData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) return createInitialData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || typeof parsed !== 'object') return createInitialData();
    return normalizeLoadedData(parsed);
  } catch {
    return createInitialData();
  }
}

function loadSheetsConfig(): SheetsSyncConfig {
  try {
    const fromUrl = extractConnectCodeFromLocation();
    if (fromUrl) {
      return fromUrl;
    }
    const raw = localStorage.getItem(SHEETS_CONFIG_KEY);
    if (!raw) {
      return {
        webAppUrl: DEFAULT_SHEETS_SYNC_URL,
        roomKey: DEFAULT_SHEETS_ROOM_KEY,
        autoSync: true,
        pollIntervalMs: 2500,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SheetsSyncConfig>;
    return {
      webAppUrl: (parsed.webAppUrl || '').trim() || DEFAULT_SHEETS_SYNC_URL,
      roomKey: parsed.roomKey ?? DEFAULT_SHEETS_ROOM_KEY,
      autoSync: parsed.autoSync ?? true,
      pollIntervalMs: parsed.pollIntervalMs ?? 2500,
    };
  } catch {
    return {
      webAppUrl: DEFAULT_SHEETS_SYNC_URL,
      roomKey: DEFAULT_SHEETS_ROOM_KEY,
      autoSync: true,
      pollIntervalMs: 2500,
    };
  }
}

function loadLegacyGithubConfig(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(LEGACY_GH_CONFIG_KEY);
    if (!raw) {
      return {
        owner: 'Tonykosuy',
        repo: 'yen-nhi-study-data',
        branch: 'main',
        filePath: 'data/yen-nhi-study-data.json',
        token: '',
        autoSync: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    return {
      owner: parsed.owner ?? 'Tonykosuy',
      repo: parsed.repo ?? 'yen-nhi-study-data',
      branch: parsed.branch ?? 'main',
      filePath: parsed.filePath ?? 'data/yen-nhi-study-data.json',
      token: parsed.token ?? '',
      autoSync: false,
    };
  } catch {
    return {
      owner: 'Tonykosuy',
      repo: 'yen-nhi-study-data',
      branch: 'main',
      filePath: 'data/yen-nhi-study-data.json',
      token: '',
      autoSync: false,
    };
  }
}

function loadPendingOps(): SyncOp[] {
  try {
    const raw = localStorage.getItem(PENDING_OPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSyncCursor(): { rev: number; channelRevs: SyncChannelRevs } {
  try {
    const raw = localStorage.getItem(SYNC_REV_KEY);
    if (!raw) return { rev: 0, channelRevs: {} };
    const parsed = JSON.parse(raw) as { rev?: number; channelRevs?: SyncChannelRevs };
    return { rev: Number(parsed.rev || 0), channelRevs: parsed.channelRevs || {} };
  } catch {
    return { rev: 0, channelRevs: {} };
  }
}

function loadRole(): UserRole {
  try {
    const r = localStorage.getItem(ROLE_STORAGE_KEY);
    return r === 'phuc' ? 'phuc' : 'nhi';
  } catch {
    return 'nhi';
  }
}

function loadLastReadChatAt(): string {
  try {
    return localStorage.getItem(LAST_READ_CHAT_KEY) || '';
  } catch {
    return '';
  }
}

function bumpStreak(streak: AppData['streak']): AppData['streak'] {
  const today = todayKey();
  if (streak.lastStudyDate === today) {
    const current = Math.max(1, streak.current || 1);
    return { current, best: Math.max(streak.best || 1, current), lastStudyDate: today };
  }
  if (streak.lastStudyDate === yesterdayKey()) {
    const current = (streak.current || 0) + 1;
    return { current, best: Math.max(streak.best || 0, current), lastStudyDate: today };
  }
  return { current: 1, best: Math.max(streak.best || 0, 1), lastStudyDate: today };
}

export function useStudyStore(activeView: AppView = 'dashboard', liteMode = false) {
  const [data, setData] = useState<AppData>(loadLocalData);
  const [role, setRoleState] = useState<UserRole>(loadRole);
  const [sheetsConfig, setSheetsConfig] = useState<SheetsSyncConfig>(loadSheetsConfig);
  const [legacyGithubConfig, setLegacyGithubConfig] =
    useState<GitHubSyncConfig>(loadLegacyGithubConfig);
  const [pendingOps, setPendingOps] = useState<SyncOp[]>(loadPendingOps);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    isSheetsConfigValid(loadSheetsConfig()) ? 'idle' : 'offline'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncRev, setSyncRev] = useState<number>(() => loadSyncCursor().rev);
  const [partnerPresence, setPartnerPresence] = useState<PartnerPresenceState>({});
  const [lastReadChatAt, setLastReadChatAt] = useState<string>(loadLastReadChatAt);
  const [connectBanner, setConnectBanner] = useState<string | null>(null);

  const dataRef = useRef<AppData>(data);
  const roleRef = useRef<UserRole>(role);
  const viewRef = useRef<AppView>(activeView);
  const sheetsConfigRef = useRef<SheetsSyncConfig>(sheetsConfig);
  const pendingOpsRef = useRef<SyncOp[]>(pendingOps);
  const cursorRef = useRef<{ rev: number; channelRevs: SyncChannelRevs }>(loadSyncCursor());
  const flushTimerRef = useRef<number | null>(null);
  const isFlushingRef = useRef(false);
  const isPollingRef = useRef(false);
  const didInitialSyncRef = useRef(false);
  const seenChatIdsRef = useRef<Set<string>>(new Set(data.chatMessages.map((m) => m.id)));
  const bcRef = useRef<BroadcastChannel | null>(null);
  const persistTimerRef = useRef<number | null>(null);
  const presenceSigRef = useRef<string>('');
  const lastSyncedAtMsRef = useRef<number>(0);

  const persistLeanDataNow = useCallback((snapshot: AppData) => {
    try {
      const customOnlyPacks = snapshot.packs.filter(
        (p) => p && p.id !== TRIET_HOC_PACK_ID && p.id !== SAMPLE_STUDY_PACK.id
      );
      const leanCopy: AppData = { ...snapshot, packs: customOnlyPacks };
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(leanCopy));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const updatePresenceSafe = useCallback((next: PartnerPresenceState | undefined) => {
    const safe = next || {};
    const sig = JSON.stringify(safe);
    if (sig !== presenceSigRef.current) {
      presenceSigRef.current = sig;
      setPartnerPresence(safe);
    }
  }, []);

  const markSyncedSafe = useCallback((force = false) => {
    const nowMs = Date.now();
    if (force || nowMs - lastSyncedAtMsRef.current > 30000) {
      lastSyncedAtMsRef.current = nowMs;
      setLastSyncedAt(new Date(nowMs).toISOString());
    }
  }, []);

  useEffect(() => {
    dataRef.current = data;
    if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current);
    persistTimerRef.current = window.setTimeout(() => {
      persistLeanDataNow(dataRef.current);
    }, 450);
  }, [data, persistLeanDataNow]);

  useEffect(() => {
    const flushNow = () => {
      if (persistTimerRef.current) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }
      persistLeanDataNow(dataRef.current);
    };
    window.addEventListener('pagehide', flushNow);
    const onVis = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', onVis);
      flushNow();
    };
  }, [persistLeanDataNow]);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  useEffect(() => {
    viewRef.current = activeView;
  }, [activeView]);

  useEffect(() => {
    sheetsConfigRef.current = sheetsConfig;
    try {
      localStorage.setItem(SHEETS_CONFIG_KEY, JSON.stringify(sheetsConfig));
    } catch {
      // Ignore
    }
  }, [sheetsConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(LEGACY_GH_CONFIG_KEY, JSON.stringify(legacyGithubConfig));
    } catch {
      // Ignore
    }
  }, [legacyGithubConfig]);

  useEffect(() => {
    pendingOpsRef.current = pendingOps;
    try {
      localStorage.setItem(PENDING_OPS_KEY, JSON.stringify(pendingOps));
    } catch {
      // Ignore
    }
  }, [pendingOps]);

  const persistCursor = useCallback((rev: number, channelRevs?: SyncChannelRevs) => {
    const next = {
      rev: Math.max(rev || 0, cursorRef.current.rev || 0),
      channelRevs: channelRevs ? { ...cursorRef.current.channelRevs, ...channelRevs } : cursorRef.current.channelRevs,
    };
    cursorRef.current = next;
    setSyncRev(next.rev);
    try {
      localStorage.setItem(SYNC_REV_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }, []);

  // Mark chat messages read when viewing Chat
  useEffect(() => {
    if (activeView === 'chat') {
      const latest = data.chatMessages[data.chatMessages.length - 1]?.timestamp || new Date().toISOString();
      if (latest > lastReadChatAt) {
        setLastReadChatAt(latest);
        try {
          localStorage.setItem(LAST_READ_CHAT_KEY, latest);
        } catch {
          // ignore
        }
      }
    }
  }, [activeView, data.chatMessages, lastReadChatAt]);

  // Same-device instant multi-tab sync via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    bcRef.current = ch;
    ch.onmessage = (evt) => {
      const payload = evt.data as { type?: string; data?: AppData } | undefined;
      if (payload?.type === 'DATA_UPDATE' && payload.data) {
        const merged = mergeAppData(payload.data, dataRef.current);
        dataRef.current = merged;
        setData(merged);
      }
    };
    return () => {
      ch.close();
      bcRef.current = null;
    };
  }, []);

  const notifyIncomingMessages = useCallback((nextData: AppData) => {
    let hasNewFromPartner = false;
    for (const m of nextData.chatMessages) {
      if (!seenChatIdsRef.current.has(m.id)) {
        seenChatIdsRef.current.add(m.id);
        if (m.sender !== roleRef.current) {
          hasNewFromPartner = true;
        }
      }
    }
    if (hasNewFromPartner) {
      playChime('message');
    }
  }, []);

  const setRole = useCallback((next: UserRole) => {
    setRoleState(next);
    roleRef.current = next;
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const flushOps = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    const cfg = sheetsConfigRef.current;
    if (!isSheetsConfigValid(cfg)) {
      setSyncStatus('offline');
      return { ok: false, message: 'Chưa kết nối Google Sheets.' };
    }
    if (isFlushingRef.current) return { ok: true, message: 'Đang đồng bộ...' };
    const snapshot = coalesceOps(pendingOpsRef.current);
    if (snapshot.length === 0) return { ok: true, message: 'Đã đồng bộ mới nhất.' };

    // Replace queue with coalesced ids tracking
    const sentOpIds = new Set(pendingOpsRef.current.map((o) => o.opId));
    isFlushingRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const res = await pushOpsToSheets(cfg, roleRef.current, snapshot, viewRef.current);
      persistCursor(res.rev, res.channelRevs);
      if (res.presence) updatePresenceSafe(res.presence);

      setPendingOps((prev) => prev.filter((o) => !sentOpIds.has(o.opId)));
      pendingOpsRef.current = pendingOpsRef.current.filter((o) => !sentOpIds.has(o.opId));
      markSyncedSafe(true);
      setSyncStatus('synced');
      return { ok: true, message: 'Đã lưu lên Google Sheets theo thời gian thực! ⚡' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Chưa gửi được dữ liệu lên Google Sheets.';
      setSyncError(msg);
      setSyncStatus('error');
      return { ok: false, message: msg };
    } finally {
      isFlushingRef.current = false;
    }
  }, [markSyncedSafe, persistCursor, updatePresenceSafe]);

  const scheduleFlush = useCallback(
    (delayMs = 550) => {
      const cfg = sheetsConfigRef.current;
      if (!cfg.autoSync || !isSheetsConfigValid(cfg)) return;
      if (flushTimerRef.current) window.clearTimeout(flushTimerRef.current);
      flushTimerRef.current = window.setTimeout(() => {
        void flushOps();
      }, delayMs);
    },
    [flushOps]
  );

  const enqueueOps = useCallback(
    (ops: SyncOp[], flushDelay = 550) => {
      if (ops.length === 0) return;
      setPendingOps((prev) => {
        const merged = coalesceOps([...prev, ...ops]);
        pendingOpsRef.current = merged;
        return merged;
      });
      scheduleFlush(flushDelay);
    },
    [scheduleFlush]
  );

  const pullNow = useCallback(
    async (overrideConfig?: SheetsSyncConfig) => {
      const cfg = overrideConfig ?? sheetsConfigRef.current;
      if (!isSheetsConfigValid(cfg)) {
        setSyncStatus('offline');
        return { ok: false, message: 'Chưa cấu hình URL Google Sheets Apps Script.' };
      }
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const res = await pullFullFromSheets(cfg, roleRef.current, viewRef.current);
        persistCursor(res.rev, res.channelRevs);
        setPartnerPresence(res.presence || {});

        if (res.data && Object.keys(res.data).length > 0) {
          const normalizedRemote: Partial<AppData> = {
            ...res.data,
            cycleHealth: res.data.cycleHealth
              ? {
                  periods: res.data.cycleHealth.periods ?? dataRef.current.cycleHealth.periods,
                  dailyLogs:
                    res.data.cycleHealth.dailyLogs ?? dataRef.current.cycleHealth.dailyLogs,
                  reminders:
                    res.data.cycleHealth.reminders ?? dataRef.current.cycleHealth.reminders,
                  settings:
                    res.data.cycleHealth.settings ?? dataRef.current.cycleHealth.settings,
                }
              : undefined,
          };
          const merged = mergeAppData(normalizedRemote, dataRef.current);
          notifyIncomingMessages(merged);
          dataRef.current = merged;
          setData(merged);
          bcRef.current?.postMessage({ type: 'DATA_UPDATE', data: merged });
        }
        setLastSyncedAt(new Date().toISOString());
        setSyncStatus('synced');
        return { ok: true, message: 'Đã tải & gộp dữ liệu mới nhất từ Google Sheets! ⚡' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Không tải được dữ liệu từ Google Sheets.';
        setSyncError(msg);
        setSyncStatus('error');
        return { ok: false, message: msg };
      }
    },
    [notifyIncomingMessages, persistCursor]
  );

  const pushFullNow = useCallback(
    async (overrideConfig?: SheetsSyncConfig) => {
      const cfg = overrideConfig ?? sheetsConfigRef.current;
      if (!isSheetsConfigValid(cfg)) {
        setSyncStatus('offline');
        return { ok: false, message: 'Chưa cấu hình URL Google Sheets Apps Script.' };
      }
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const res = await pushFullToSheets(cfg, roleRef.current, dataRef.current, viewRef.current);
        persistCursor(res.rev, res.channelRevs);
        setPartnerPresence(res.presence || {});
        if (res.data && Object.keys(res.data).length > 0) {
          const merged = mergeAppData(res.data, dataRef.current);
          notifyIncomingMessages(merged);
          dataRef.current = merged;
          setData(merged);
          bcRef.current?.postMessage({ type: 'DATA_UPDATE', data: merged });
        }
        setPendingOps([]);
        pendingOpsRef.current = [];
        setLastSyncedAt(new Date().toISOString());
        setSyncStatus('synced');
        return { ok: true, message: 'Đã đẩy & đồng bộ toàn bộ lên Google Sheets! 💖' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Đồng bộ toàn bộ thất bại.';
        setSyncError(msg);
        setSyncStatus('error');
        return { ok: false, message: msg };
      }
    },
    [notifyIncomingMessages, persistCursor]
  );

  const pollOnce = useCallback(async () => {
    const cfg = sheetsConfigRef.current;
    if (!isSheetsConfigValid(cfg) || isPollingRef.current) return;
    if (document.visibilityState === 'hidden') return;

    // First flush any queued offline ops
    if (pendingOpsRef.current.length > 0 && !isFlushingRef.current) {
      await flushOps();
    }

    isPollingRef.current = true;
    try {
      const res = await pollSheetsDelta(cfg, {
        sinceRev: cursorRef.current.rev,
        channelRevs: cursorRef.current.channelRevs,
        role: roleRef.current,
        view: viewRef.current,
      });
      updatePresenceSafe(res.presence);
      if (res.changed && res.delta) {
        const merged = applyDeltaToAppData(dataRef.current, res.delta);
        notifyIncomingMessages(merged);
        dataRef.current = merged;
        setData(merged);
        bcRef.current?.postMessage({ type: 'DATA_UPDATE', data: merged });
        markSyncedSafe(true);
      } else {
        markSyncedSafe(false);
      }
      persistCursor(res.rev, res.channelRevs);
      setSyncError(null);
      if (!isFlushingRef.current) setSyncStatus('synced');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Mất kết nối tạm thời.';
      setSyncError(msg);
      if (!isFlushingRef.current) setSyncStatus('error');
    } finally {
      isPollingRef.current = false;
    }
  }, [flushOps, markSyncedSafe, notifyIncomingMessages, persistCursor, updatePresenceSafe]);

  // Handle Magic Invite URL (?connect=NHI-SHEET:...) + initial pull on mount
  useEffect(() => {
    if (didInitialSyncRef.current) return;
    didInitialSyncRef.current = true;

    const fromUrl = extractConnectCodeFromLocation();
    if (fromUrl) {
      cleanConnectParamFromUrl();
      setSheetsConfig(fromUrl);
      sheetsConfigRef.current = fromUrl;
      cursorRef.current = { rev: 0, channelRevs: {} };
      setConnectBanner('Đã tự động kết nối Google Sheets thời gian thực từ link mời! 💖');
      void pullNow(fromUrl);
      return;
    }

    if (isSheetsConfigValid(sheetsConfigRef.current)) {
      if (pendingOpsRef.current.length > 0) {
        void flushOps().then(() => pullNow());
      } else {
        void pullNow();
      }
    }
  }, [flushOps, pullNow]);

  // Adaptive real-time polling loop + online/visibility hooks
  useEffect(() => {
    const isRealtimeView =
      activeView === 'chat' ||
      activeView === 'together' ||
      activeView === 'location' ||
      activeView === 'pet';
    const intervalMs = isRealtimeView ? (liteMode ? 3500 : 2500) : liteMode ? 7000 : 4500;

    if (!isSheetsConfigValid(sheetsConfig)) return;

    // Immediate sync whenever switching views so progress & chat are always fresh
    if (didInitialSyncRef.current) {
      void pollOnce();
    }

    const timer = window.setInterval(() => {
      void pollOnce();
    }, intervalMs);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void pollOnce();
      } else if (document.visibilityState === 'hidden' && pendingOpsRef.current.length > 0) {
        sendOpsBeacon(sheetsConfigRef.current, roleRef.current, pendingOpsRef.current, viewRef.current);
      }
    };
    const onPageHide = () => {
      if (pendingOpsRef.current.length > 0) {
        sendOpsBeacon(sheetsConfigRef.current, roleRef.current, pendingOpsRef.current, viewRef.current);
      }
    };
    const onOnline = () => {
      void flushOps().then(() => pollOnce());
    };

    window.addEventListener('focus', onFocusOrVisible);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    window.addEventListener('online', onOnline);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocusOrVisible);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      window.removeEventListener('online', onOnline);
    };
  }, [activeView, flushOps, liteMode, pollOnce, sheetsConfig]);

  useEffect(() => {
    return () => {
      if (flushTimerRef.current) window.clearTimeout(flushTimerRef.current);
    };
  }, []);

  const notifyTyping = useCallback((isTyping: boolean) => {
    const cfg = sheetsConfigRef.current;
    if (!isSheetsConfigValid(cfg)) return;
    void sendTypingSignal(cfg, roleRef.current, isTyping, viewRef.current).then((presence) => {
      if (presence) setPartnerPresence(presence);
    });
  }, []);

  const mutateData = useCallback(
    (
      updater: (prev: AppData) => AppData,
      buildOps?: (next: AppData, prev: AppData) => SyncOp[],
      shouldBumpStreak = true,
      flushDelay = 350
    ) => {
      setData((prev) => {
        const rawNext = updater(prev);
        const now = new Date().toISOString();
        const next: AppData = {
          ...rawNext,
          updatedAt: now,
          streak: shouldBumpStreak ? bumpStreak(rawNext.streak) : rawNext.streak,
        };
        dataRef.current = next;
        bcRef.current?.postMessage({ type: 'DATA_UPDATE', data: next });

        const ops = buildOps ? buildOps(next, prev) : [];
        if (shouldBumpStreak) {
          ops.push(makeOp('meta_patch', { streak: next.streak }));
        }
        if (ops.length > 0) {
          // Queue outside React reducer synchronously via microtask
          queueMicrotask(() => enqueueOps(ops, flushDelay));
        }
        return next;
      });
    },
    [enqueueOps]
  );

  // Study packs
  const addPack = useCallback(
    (pack: StudyPack) => {
      mutateData(
        (prev) => ({ ...prev, packs: [pack, ...prev.packs] }),
        () => [makeOp('pack_upsert', pack, pack.id)],
        false,
        400
      );
    },
    [mutateData]
  );

  const deletePack = useCallback(
    (packId: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => {
          const nextProgress = { ...prev.progress };
          delete nextProgress[packId];
          return {
            ...prev,
            packs: prev.packs.filter((p) => p.id !== packId),
            progress: nextProgress,
            deletedIds: { ...(prev.deletedIds || {}), [`pack:${packId}`]: now },
          };
        },
        () => [makeOp('pack_delete', { id: packId }, packId)],
        false,
        400
      );
    },
    [mutateData]
  );

  const toggleLessonComplete = useCallback(
    (packId: string, lessonId: string) => {
      mutateData(
        (prev) => {
          const cur = prev.progress[packId] || emptyProgress();
          const exists = cur.completedLessonIds.includes(lessonId);
          const completedLessonIds = exists
            ? cur.completedLessonIds.filter((id) => id !== lessonId)
            : [...cur.completedLessonIds, lessonId];
          return {
            ...prev,
            progress: {
              ...prev.progress,
              [packId]: { ...cur, completedLessonIds, lastStudiedAt: new Date().toISOString() },
            },
          };
        },
        (next) => [makeOp('progress_upsert', next.progress[packId], packId)],
        true,
        550
      );
    },
    [mutateData]
  );

  const rateFlashcard = useCallback(
    (packId: string, cardId: string, rating: 'mastered' | 'review') => {
      mutateData(
        (prev) => {
          const cur = prev.progress[packId] || emptyProgress();
          const mastered = cur.masteredFlashcardIds.filter((id) => id !== cardId);
          const review = cur.reviewFlashcardIds.filter((id) => id !== cardId);
          if (rating === 'mastered') mastered.push(cardId);
          else review.push(cardId);
          return {
            ...prev,
            progress: {
              ...prev.progress,
              [packId]: {
                ...cur,
                masteredFlashcardIds: mastered,
                reviewFlashcardIds: review,
                lastStudiedAt: new Date().toISOString(),
              },
            },
          };
        },
        (next) => [makeOp('progress_upsert', next.progress[packId], packId)],
        true,
        550
      );
    },
    [mutateData]
  );

  // Real-time per-question quiz persistence (prevents losing progress mid-quiz!)
  const recordSingleQuizAnswer = useCallback(
    (packId: string, questionId: string, isCorrect: boolean) => {
      mutateData(
        (prev) => {
          const cur = prev.progress[packId] || emptyProgress();
          const wrongSet = new Set(cur.wrongQuestionIds);
          const masteredSet = new Set(cur.masteredQuestionIds || []);
          if (isCorrect) {
            wrongSet.delete(questionId);
            masteredSet.add(questionId);
          } else {
            wrongSet.add(questionId);
          }
          return {
            ...prev,
            progress: {
              ...prev.progress,
              [packId]: {
                ...cur,
                wrongQuestionIds: Array.from(wrongSet),
                masteredQuestionIds: Array.from(masteredSet),
                lastStudiedAt: new Date().toISOString(),
              },
            },
          };
        },
        (next) => [makeOp('progress_upsert', next.progress[packId], packId)],
        true,
        700
      );
    },
    [mutateData]
  );

  const recordQuizAttempt = useCallback(
    (attempt: QuizAttempt, answeredCorrectIds: string[]) => {
      mutateData(
        (prev) => {
          const cur = prev.progress[attempt.packId] || emptyProgress();
          const scorePct =
            attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : 0;
          const wrongSet = new Set(cur.wrongQuestionIds);
          const masteredSet = new Set(cur.masteredQuestionIds || []);
          for (const id of answeredCorrectIds) {
            wrongSet.delete(id);
            masteredSet.add(id);
          }
          for (const id of attempt.wrongQuestionIds) wrongSet.add(id);

          return {
            ...prev,
            progress: {
              ...prev.progress,
              [attempt.packId]: {
                ...cur,
                bestScorePercent: Math.max(cur.bestScorePercent || 0, scorePct),
                wrongQuestionIds: Array.from(wrongSet),
                masteredQuestionIds: Array.from(masteredSet),
                attempts: [attempt, ...cur.attempts].slice(0, 50),
                lastStudiedAt: new Date().toISOString(),
              },
            },
          };
        },
        (next) => [makeOp('progress_upsert', next.progress[attempt.packId], attempt.packId)],
        true,
        400
      );
    },
    [mutateData]
  );

  // Check-ins (flexible: mood + open-ended question OR photo!)
  const submitCheckIn = useCallback(
    (payload: {
      mode: 'photo' | 'question';
      moodId?: string;
      moodEmoji?: string;
      moodLabel?: string;
      photoDataUrl?: string;
      question?: string;
      caption: string;
      subject?: string;
    }) => {
      const now = new Date().toISOString();
      const date = todayKey();
      const id = `ci-${Date.now().toString(36)}`;
      const isPhoto = payload.mode === 'photo' && Boolean(payload.photoDataUrl);
      const moodEmoji = payload.moodEmoji || '🌸';
      const moodLabel = payload.moodLabel || 'Bình yên';
      const finalCaption =
        payload.caption.trim() ||
        (isPhoto
          ? 'Em bé điểm danh vào bàn học rồi nè Phúc ơi 💖'
          : 'Em đã sẵn sàng vào học thật chăm rồi nè Phúc ơi ✨');
      const checkIn = {
        id,
        date,
        timestamp: now,
        mode: isPhoto ? ('photo' as const) : ('question' as const),
        photoDataUrl: isPhoto ? payload.photoDataUrl : undefined,
        question: !isPhoto ? payload.question : undefined,
        caption: finalCaption,
        subject: payload.subject,
      };
      const moodEntry: MoodJournalEntry | null = payload.moodId
        ? {
            id: `mj-${id}`,
            role: 'nhi',
            moodId: payload.moodId,
            moodEmoji,
            moodLabel,
            question: payload.question || 'Điểm danh ảnh đầu ngày',
            answer: finalCaption,
            date,
            timestamp: now,
          }
        : null;
      const chatText = isPhoto
        ? `${moodEmoji} ${moodLabel} — ${finalCaption}`
        : `${moodEmoji} Tâm trạng ${moodLabel}${payload.question ? ` (${payload.question})` : ''}: "${finalCaption}"${payload.subject ? ` • Môn: ${payload.subject}` : ''}`;
      const msg: ChatMessage = {
        id: `msg-${id}`,
        sender: 'nhi',
        text: chatText,
        photoDataUrl: isPhoto ? payload.photoDataUrl : undefined,
        isCheckIn: true,
        liked: false,
        timestamp: now,
      };
      seenChatIdsRef.current.add(msg.id);
      mutateData(
        (prev) => {
          const nextMoodJournal = moodEntry
            ? [moodEntry, ...(prev.moodJournal || [])].slice(0, 40)
            : prev.moodJournal || [];
          const nextStatuses = {
            ...prev.partnerStatuses,
            nhi: {
              mood: `${moodEmoji} ${moodLabel}`,
              statusText: finalCaption.slice(0, 80),
              updatedAt: now,
            },
          };
          return {
            ...prev,
            checkIns: [checkIn, ...prev.checkIns].slice(0, 30),
            chatMessages: [...prev.chatMessages, msg].slice(-250),
            moodJournal: nextMoodJournal,
            partnerStatuses: nextStatuses,
            coupleMeta: {
              ...prev.coupleMeta,
              moodJournal: nextMoodJournal.slice(0, 20),
              updatedAt: now,
            },
            lovePoints: (prev.lovePoints || 0) + 10,
          };
        },
        (next) => [
          makeOp('couple_upsert', { collection: 'checkIns', id, item: checkIn }, id),
          makeOp('chat_send', msg, msg.id),
          makeOp('meta_patch', {
            lovePoints: next.lovePoints,
            partnerStatuses: next.partnerStatuses,
            moodJournal: next.moodJournal,
            coupleMeta: next.coupleMeta,
          }),
        ],
        true,
        150
      );
    },
    [mutateData]
  );

  const logStudyMinutes = useCallback(
    (minutes: number, incrementPomodoro = false) => {
      const date = todayKey();
      mutateData(
        (prev) => {
          const cur = prev.studyLogs[date] || { minutes: 0, pomodoroCount: 0 };
          return {
            ...prev,
            studyLogs: {
              ...prev.studyLogs,
              [date]: {
                minutes: Math.max(0, cur.minutes + minutes),
                pomodoroCount: cur.pomodoroCount + (incrementPomodoro ? 1 : 0),
              },
            },
          };
        },
        (next) => [
          makeOp(
            'study_log_upsert',
            { date, ...next.studyLogs[date], ...next.wellness[date], updatedAt: new Date().toISOString() },
            date
          ),
        ],
        true,
        800
      );
    },
    [mutateData]
  );

  // Bidirectional water sync between Dashboard wellness & Cycle Health Tracker!
  const addWaterCup = useCallback(() => {
    const date = todayKey();
    const now = new Date().toISOString();
    mutateData(
      (prev) => {
        const settings = prev.cycleHealth.settings || defaultCycleSettings();
        const cupMl = settings.waterCupMl || 250;
        const goalMl = settings.waterGoalMl || 2250;
        const goalCups = Math.max(1, Math.round(goalMl / cupMl));
        const curWell = prev.wellness[date] || { waterCups: 0, waterGoal: goalCups };
        const nextCups = curWell.waterCups + 1;
        const curHealth = prev.cycleHealth.dailyLogs[date] || emptyDailyHealthLog(date);
        const nextMl = Math.max((curHealth.waterMl || 0) + cupMl, nextCups * cupMl);
        return {
          ...prev,
          wellness: {
            ...prev.wellness,
            [date]: { ...curWell, waterCups: nextCups, waterGoal: goalCups, updatedAt: now },
          },
          cycleHealth: {
            ...prev.cycleHealth,
            dailyLogs: {
              ...prev.cycleHealth.dailyLogs,
              [date]: { ...curHealth, waterMl: nextMl, updatedAt: now },
            },
          },
        };
      },
      (next) => [
        makeOp('wellness_upsert', { date, ...next.wellness[date], ...next.studyLogs[date] }, date),
        makeOp('health_log_upsert', next.cycleHealth.dailyLogs[date], date),
      ],
      false,
      500
    );
  }, [mutateData]);

  const setTodayMood = useCallback(
    (mood: string) => {
      const date = todayKey();
      const now = new Date().toISOString();
      mutateData(
        (prev) => {
          const cur = prev.wellness[date] || { waterCups: 0, waterGoal: 9 };
          return {
            ...prev,
            wellness: { ...prev.wellness, [date]: { ...cur, mood, updatedAt: now } },
            partnerStatuses: {
              ...prev.partnerStatuses,
              [role]: { ...prev.partnerStatuses[role], mood, updatedAt: now },
            },
          };
        },
        (next) => [
          makeOp('wellness_upsert', { date, ...next.wellness[date], ...next.studyLogs[date] }, date),
          makeOp('meta_patch', { partnerStatuses: { [role]: next.partnerStatuses[role] } }),
        ],
        false,
        450
      );
    },
    [mutateData, role]
  );

  const updatePartnerStatus = useCallback(
    (partner: UserRole, patch: Partial<PartnerStatus>) => {
      const now = new Date().toISOString();
      const date = todayKey();
      mutateData(
        (prev) => ({
          ...prev,
          partnerStatuses: {
            ...prev.partnerStatuses,
            [partner]: { ...prev.partnerStatuses[partner], ...patch, updatedAt: now },
          },
          wellness:
            partner === 'nhi' && patch.mood
              ? {
                  ...prev.wellness,
                  [date]: {
                    ...(prev.wellness[date] || { waterCups: 0, waterGoal: 9 }),
                    mood: patch.mood,
                    updatedAt: now,
                  },
                }
              : prev.wellness,
        }),
        (next) => {
          const ops: SyncOp[] = [
            makeOp('meta_patch', { partnerStatuses: { [partner]: next.partnerStatuses[partner] } }),
          ];
          if (partner === 'nhi' && patch.mood) {
            ops.push(
              makeOp('wellness_upsert', { date, ...next.wellness[date], ...next.studyLogs[date] }, date)
            );
          }
          return ops;
        },
        false,
        450
      );
    },
    [mutateData]
  );

  const updateCoupleMeta = useCallback(
    (partial: Partial<CoupleMeta>) => {
      mutateData(
        (prev) => ({
          ...prev,
          coupleMeta: {
            ...prev.coupleMeta,
            ...partial,
            updatedAt: new Date().toISOString(),
          },
        }),
        (next) => [makeOp('meta_patch', { coupleMeta: next.coupleMeta })],
        false,
        500
      );
    },
    [mutateData]
  );

  // Schedule CRUD
  const addScheduleItem = useCallback(
    (item: Omit<ScheduleItem, 'id' | 'doneDates'>) => {
      const newItem: ScheduleItem = {
        ...item,
        id: `sch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        doneDates: [],
        updatedAt: new Date().toISOString(),
      };
      mutateData(
        (prev) => ({ ...prev, schedule: [...prev.schedule, newItem] }),
        () => [makeOp('schedule_upsert', newItem, newItem.id)],
        false,
        500
      );
    },
    [mutateData]
  );

  const updateScheduleItem = useCallback(
    (id: string, patch: Partial<Omit<ScheduleItem, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          schedule: prev.schedule.map((s) =>
            s.id === id ? { ...s, ...patch, updatedAt: now } : s
          ),
        }),
        (next) => {
          const item = next.schedule.find((s) => s.id === id);
          return item ? [makeOp('schedule_upsert', item, id)] : [];
        },
        false,
        500
      );
    },
    [mutateData]
  );

  const toggleScheduleDone = useCallback(
    (id: string, dateKeyStr = todayKey()) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          schedule: prev.schedule.map((s) => {
            if (s.id !== id) return s;
            const exists = s.doneDates.includes(dateKeyStr);
            return {
              ...s,
              doneDates: exists
                ? s.doneDates.filter((d) => d !== dateKeyStr)
                : [...s.doneDates, dateKeyStr],
              updatedAt: now,
            };
          }),
        }),
        (next) => {
          const item = next.schedule.find((s) => s.id === id);
          return item ? [makeOp('schedule_upsert', item, id)] : [];
        },
        false,
        500
      );
    },
    [mutateData]
  );

  const deleteScheduleItem = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          schedule: prev.schedule.filter((s) => s.id !== id),
          deletedIds: { ...(prev.deletedIds || {}), [`schedule:${id}`]: now },
        }),
        () => [makeOp('schedule_delete', { id }, id)],
        false,
        400
      );
    },
    [mutateData]
  );

  // Todo CRUD
  const addTodo = useCallback(
    (item: Omit<TodoItem, 'id' | 'done' | 'createdAt'>) => {
      const now = new Date().toISOString();
      const newTodo: TodoItem = {
        ...item,
        id: `todo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        done: false,
        createdAt: now,
        updatedAt: now,
      };
      mutateData(
        (prev) => ({ ...prev, todos: [newTodo, ...prev.todos] }),
        () => [makeOp('todo_upsert', newTodo, newTodo.id)],
        false,
        500
      );
    },
    [mutateData]
  );

  const toggleTodo = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          todos: prev.todos.map((t) =>
            t.id === id ? { ...t, done: !t.done, updatedAt: now } : t
          ),
        }),
        (next) => {
          const item = next.todos.find((t) => t.id === id);
          return item ? [makeOp('todo_upsert', item, id)] : [];
        },
        false,
        450
      );
    },
    [mutateData]
  );

  const updateTodo = useCallback(
    (id: string, patch: Partial<Omit<TodoItem, 'id'>>) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          todos: prev.todos.map((t) =>
            t.id === id ? { ...t, ...patch, updatedAt: now } : t
          ),
        }),
        (next) => {
          const item = next.todos.find((t) => t.id === id);
          return item ? [makeOp('todo_upsert', item, id)] : [];
        },
        false,
        500
      );
    },
    [mutateData]
  );

  const deleteTodo = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          todos: prev.todos.filter((t) => t.id !== id),
          deletedIds: { ...(prev.deletedIds || {}), [`todo:${id}`]: now },
        }),
        () => [makeOp('todo_delete', { id }, id)],
        false,
        400
      );
    },
    [mutateData]
  );

  // Locations
  const updatePartnerLocation = useCallback(
    (partner: UserRole, loc: PartnerLocation) => {
      mutateData(
        (prev) => ({
          ...prev,
          locations: { ...prev.locations, [partner]: loc },
        }),
        () => [makeOp('meta_patch', { locations: { [partner]: loc } })],
        false,
        250
      );
    },
    [mutateData]
  );

  // Together Room
  const updateTogetherRoom = useCallback(
    (patch: Partial<TogetherRoom>) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          togetherRoom: { ...prev.togetherRoom, ...patch, updatedAt: now },
        }),
        (next) => [makeOp('meta_patch', { togetherRoom: next.togetherRoom })],
        false,
        350
      );
    },
    [mutateData]
  );

  const addPlaylistItem = useCallback(
    (item: Omit<MediaItem, 'id' | 'addedAt'>) => {
      const now = new Date().toISOString();
      const newMedia: MediaItem = {
        ...item,
        id: `media-${Date.now().toString(36)}`,
        addedAt: now,
      };
      mutateData(
        (prev) => ({
          ...prev,
          togetherRoom: {
            ...prev.togetherRoom,
            currentUrl: newMedia.url,
            currentTitle: newMedia.title,
            currentKind: newMedia.kind,
            updatedBy: newMedia.addedBy,
            updatedAt: now,
            playlist: [newMedia, ...prev.togetherRoom.playlist],
          },
        }),
        (next) => [makeOp('meta_patch', { togetherRoom: next.togetherRoom })],
        false,
        350
      );
    },
    [mutateData]
  );

  const deletePlaylistItem = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          togetherRoom: {
            ...prev.togetherRoom,
            playlist: prev.togetherRoom.playlist.filter((m) => m.id !== id),
            updatedAt: now,
          },
          deletedIds: { ...(prev.deletedIds || {}), [`media:${id}`]: now },
        }),
        (next) => [makeOp('meta_patch', { togetherRoom: next.togetherRoom, deletedMediaId: id })],
        false,
        350
      );
    },
    [mutateData]
  );

  // Chat
  const sendChatMessage = useCallback(
    (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
      const newMsg: ChatMessage = {
        ...msg,
        id: `msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        liked: false,
      };
      seenChatIdsRef.current.add(newMsg.id);
      mutateData(
        (prev) => ({ ...prev, chatMessages: [...prev.chatMessages, newMsg].slice(-250) }),
        () => [makeOp('chat_send', newMsg, newMsg.id)],
        false,
        200
      );
    },
    [mutateData]
  );

  const toggleLikeMessage = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({
          ...prev,
          chatMessages: prev.chatMessages.map((m) =>
            m.id === id ? { ...m, liked: !m.liked } : m
          ),
        }),
        (next) => {
          const msg = next.chatMessages.find((m) => m.id === id);
          return msg ? [makeOp('chat_like', { id, liked: msg.liked }, id)] : [];
        },
        false,
        250
      );
    },
    [mutateData]
  );

  // Shared Memories
  const addSharedMemory = useCallback(
    (payload: {
      photoDataUrl: string;
      caption: string;
      tag: string;
      date?: string;
      alsoSendToChat?: boolean;
    }) => {
      const now = new Date().toISOString();
      const id = `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      const mem: SharedMemory = {
        id,
        photoDataUrl: payload.photoDataUrl,
        caption: payload.caption.trim() || 'Kỷ niệm siêu dễ thương của tụi mình 💖',
        tag: payload.tag || 'Kỷ niệm',
        date: payload.date || todayKey(),
        uploadedBy: role,
        likes: 1,
        comments: [],
        timestamp: now,
      };
      const chatMsg: ChatMessage | null = payload.alsoSendToChat
        ? {
            id: `msg-${id}`,
            sender: role,
            text: `📸 Vừa thêm ảnh kỷ niệm: "${mem.caption}"`,
            photoDataUrl: mem.photoDataUrl,
            liked: false,
            timestamp: now,
          }
        : null;
      if (chatMsg) seenChatIdsRef.current.add(chatMsg.id);
      mutateData(
        (prev) => ({
          ...prev,
          sharedMemories: [mem, ...prev.sharedMemories].slice(0, 40),
          chatMessages: chatMsg
            ? [...prev.chatMessages, chatMsg].slice(-250)
            : prev.chatMessages,
          lovePoints: (prev.lovePoints || 0) + 15,
        }),
        (next) => {
          const ops: SyncOp[] = [
            makeOp('couple_upsert', { collection: 'sharedMemories', id, item: mem }, id),
            makeOp('meta_patch', { lovePoints: next.lovePoints }),
          ];
          if (chatMsg) ops.push(makeOp('chat_send', chatMsg, chatMsg.id));
          return ops;
        },
        false,
        300
      );
    },
    [mutateData, role]
  );

  const likeSharedMemory = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({
          ...prev,
          sharedMemories: prev.sharedMemories.map((m) =>
            m.id === id ? { ...m, likes: (m.likes || 0) + 1 } : m
          ),
          lovePoints: (prev.lovePoints || 0) + 2,
        }),
        (next) => {
          const mem = next.sharedMemories.find((m) => m.id === id);
          return mem
            ? [
                makeOp('couple_upsert', { collection: 'sharedMemories', id, item: mem }, id),
                makeOp('meta_patch', { lovePoints: next.lovePoints }),
              ]
            : [];
        },
        false,
        400
      );
    },
    [mutateData]
  );

  const commentSharedMemory = useCallback(
    (id: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          sharedMemories: prev.sharedMemories.map((m) =>
            m.id === id
              ? {
                  ...m,
                  comments: [
                    ...(m.comments || []),
                    {
                      id: `cmt-${Date.now().toString(36)}`,
                      sender: role,
                      text: clean,
                      timestamp: now,
                    },
                  ],
                }
              : m
          ),
          lovePoints: (prev.lovePoints || 0) + 3,
        }),
        (next) => {
          const mem = next.sharedMemories.find((m) => m.id === id);
          return mem
            ? [
                makeOp('couple_upsert', { collection: 'sharedMemories', id, item: mem }, id),
                makeOp('meta_patch', { lovePoints: next.lovePoints }),
              ]
            : [];
        },
        false,
        400
      );
    },
    [mutateData, role]
  );

  const deleteSharedMemory = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          sharedMemories: prev.sharedMemories.filter((m) => m.id !== id),
          deletedIds: { ...(prev.deletedIds || {}), [`sharedMemories:${id}`]: now },
        }),
        () => [makeOp('couple_delete', { collection: 'sharedMemories', id }, id)],
        false,
        400
      );
    },
    [mutateData]
  );

  // Love Pokes
  const sendLovePoke = useCallback(
    (payload: { type: string; emoji: string; label: string; alsoSendToChat?: boolean }) => {
      const now = new Date().toISOString();
      const id = `poke-${Date.now().toString(36)}`;
      const poke = {
        id,
        from: role,
        type: payload.type,
        emoji: payload.emoji,
        label: payload.label,
        timestamp: now,
      };
      const chatMsg: ChatMessage | null = payload.alsoSendToChat
        ? {
            id: `msg-${id}`,
            sender: role,
            text: `${payload.emoji} ${role === 'nhi' ? 'Nhi' : 'Phúc'} vừa gửi: ${payload.label}!`,
            liked: false,
            timestamp: now,
          }
        : null;
      if (chatMsg) seenChatIdsRef.current.add(chatMsg.id);
      mutateData(
        (prev) => ({
          ...prev,
          lovePokes: [poke, ...prev.lovePokes].slice(0, 50),
          chatMessages: chatMsg
            ? [...prev.chatMessages, chatMsg].slice(-250)
            : prev.chatMessages,
          lovePoints: (prev.lovePoints || 0) + 5,
        }),
        (next) => {
          const ops: SyncOp[] = [
            makeOp('couple_upsert', { collection: 'lovePokes', id, item: poke }, id),
            makeOp('meta_patch', { lovePoints: next.lovePoints }),
          ];
          if (chatMsg) ops.push(makeOp('chat_send', chatMsg, chatMsg.id));
          return ops;
        },
        false,
        250
      );
    },
    [mutateData, role]
  );

  // Daily Couple Question
  const saveDailyAnswer = useCallback(
    (date: string, questionId: string, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      mutateData(
        (prev) => {
          const cur = prev.dailyAnswers[date] || { questionId, date, updatedAt: now };
          return {
            ...prev,
            dailyAnswers: {
              ...prev.dailyAnswers,
              [date]: { ...cur, questionId, [role]: clean, updatedAt: now },
            },
            lovePoints: (prev.lovePoints || 0) + 10,
          };
        },
        (next) => [
          makeOp(
            'couple_upsert',
            { collection: 'dailyAnswers', id: date, item: next.dailyAnswers[date] },
            date
          ),
          makeOp('meta_patch', { lovePoints: next.lovePoints }),
        ],
        false,
        450
      );
    },
    [mutateData, role]
  );

  // Love Coupons
  const addCoupon = useCallback(
    (title: string, emoji: string) => {
      const clean = title.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      const newCp: LoveCoupon = {
        id: `cp-${Date.now().toString(36)}`,
        title: clean,
        emoji: emoji || '🎟️',
        from: role,
        redeemed: false,
        createdAt: now,
        updatedAt: now,
      };
      mutateData(
        (prev) => ({ ...prev, coupons: [newCp, ...prev.coupons] }),
        () => [makeOp('couple_upsert', { collection: 'coupons', id: newCp.id, item: newCp }, newCp.id)],
        false,
        450
      );
    },
    [mutateData, role]
  );

  const redeemCoupon = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      const msgId = `msg-cp-${Date.now().toString(36)}`;
      mutateData(
        (prev) => {
          const target = prev.coupons.find((c) => c.id === id);
          if (!target || target.redeemed) return prev;
          const chatMsg: ChatMessage = {
            id: msgId,
            sender: role,
            text: `🎟️ ${role === 'nhi' ? 'Nhi' : 'Phúc'} vừa dùng phiếu quà: "${target.emoji} ${target.title}"! Nhớ thực hiện nha 💖`,
            liked: true,
            timestamp: now,
          };
          seenChatIdsRef.current.add(msgId);
          return {
            ...prev,
            coupons: prev.coupons.map((c) =>
              c.id === id ? { ...c, redeemed: true, redeemedAt: now, updatedAt: now } : c
            ),
            chatMessages: [...prev.chatMessages, chatMsg].slice(-250),
            lovePoints: (prev.lovePoints || 0) + 10,
          };
        },
        (next) => {
          const cp = next.coupons.find((c) => c.id === id);
          const chatMsg = next.chatMessages.find((m) => m.id === msgId);
          const ops: SyncOp[] = [];
          if (cp) ops.push(makeOp('couple_upsert', { collection: 'coupons', id, item: cp }, id));
          if (chatMsg) ops.push(makeOp('chat_send', chatMsg, msgId));
          ops.push(makeOp('meta_patch', { lovePoints: next.lovePoints }));
          return ops;
        },
        false,
        300
      );
    },
    [mutateData, role]
  );

  const deleteCoupon = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          coupons: prev.coupons.filter((c) => c.id !== id),
          deletedIds: { ...(prev.deletedIds || {}), [`coupons:${id}`]: now },
        }),
        () => [makeOp('couple_delete', { collection: 'coupons', id }, id)],
        false,
        400
      );
    },
    [mutateData]
  );

  // Bucket List
  const addBucketItem = useCallback(
    (title: string, emoji: string) => {
      const clean = title.trim();
      if (!clean) return;
      const now = new Date().toISOString();
      const newItem: BucketItem = {
        id: `bl-${Date.now().toString(36)}`,
        title: clean,
        emoji: emoji || '✨',
        done: false,
        createdBy: role,
        createdAt: now,
        updatedAt: now,
      };
      mutateData(
        (prev) => ({ ...prev, bucketList: [newItem, ...prev.bucketList] }),
        () => [
          makeOp('couple_upsert', { collection: 'bucketList', id: newItem.id, item: newItem }, newItem.id),
        ],
        false,
        450
      );
    },
    [mutateData, role]
  );

  const toggleBucketItem = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => {
          const target = prev.bucketList.find((b) => b.id === id);
          if (!target) return prev;
          const nextDone = !target.done;
          return {
            ...prev,
            bucketList: prev.bucketList.map((b) =>
              b.id === id
                ? { ...b, done: nextDone, doneDate: nextDone ? todayKey() : undefined, updatedAt: now }
                : b
            ),
            lovePoints: (prev.lovePoints || 0) + (nextDone ? 15 : 0),
          };
        },
        (next) => {
          const item = next.bucketList.find((b) => b.id === id);
          return item
            ? [
                makeOp('couple_upsert', { collection: 'bucketList', id, item }, id),
                makeOp('meta_patch', { lovePoints: next.lovePoints }),
              ]
            : [];
        },
        false,
        450
      );
    },
    [mutateData]
  );

  const deleteBucketItem = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          bucketList: prev.bucketList.filter((b) => b.id !== id),
          deletedIds: { ...(prev.deletedIds || {}), [`bucketList:${id}`]: now },
        }),
        () => [makeOp('couple_delete', { collection: 'bucketList', id }, id)],
        false,
        400
      );
    },
    [mutateData]
  );

  // Quick photo sender (used by 6-hour reminder modal)
  const sendQuickPhoto = useCallback(
    (photoDataUrl: string, caption: string, saveToMemories: boolean) => {
      const now = new Date().toISOString();
      const id = `qp-${Date.now().toString(36)}`;
      const msg: ChatMessage = {
        id: `msg-${id}`,
        sender: role,
        text: caption,
        photoDataUrl,
        liked: false,
        timestamp: now,
      };
      const mem: SharedMemory | null = saveToMemories
        ? {
            id: `mem-${id}`,
            photoDataUrl,
            caption,
            tag: 'Cập nhật 6h',
            date: todayKey(),
            uploadedBy: role,
            likes: 1,
            comments: [],
            timestamp: now,
          }
        : null;
      seenChatIdsRef.current.add(msg.id);
      mutateData(
        (prev) => ({
          ...prev,
          chatMessages: [...prev.chatMessages, msg].slice(-250),
          sharedMemories: mem
            ? [mem, ...prev.sharedMemories].slice(0, 40)
            : prev.sharedMemories,
          lovePoints: (prev.lovePoints || 0) + 12,
        }),
        (next) => {
          const ops: SyncOp[] = [
            makeOp('chat_send', msg, msg.id),
            makeOp('meta_patch', { lovePoints: next.lovePoints }),
          ];
          if (mem) {
            ops.push(makeOp('couple_upsert', { collection: 'sharedMemories', id: mem.id, item: mem }, mem.id));
          }
          return ops;
        },
        false,
        250
      );
    },
    [mutateData, role]
  );

  /* ==================== CYCLE & WOMEN'S HEALTH CRUD ==================== */

  const upsertDailyHealthLog = useCallback(
    (date: string, patch: Partial<DailyHealthLog>) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => {
          const settings = prev.cycleHealth.settings || defaultCycleSettings();
          const cur = prev.cycleHealth.dailyLogs[date] || emptyDailyHealthLog(date);
          const nextLog: DailyHealthLog = {
            ...cur,
            ...patch,
            date,
            sexActivities: patch.sexActivities ?? cur.sexActivities ?? [],
            moods: patch.moods ?? cur.moods ?? [],
            symptoms: patch.symptoms ?? cur.symptoms ?? [],
            discharge: patch.discharge ?? cur.discharge ?? [],
            otherMeds: patch.otherMeds ?? cur.otherMeds ?? [],
            updatedAt: now,
          };

          // Sync water bidirectionally with Dashboard wellness!
          let nextWellness = prev.wellness;
          if (patch.waterMl !== undefined) {
            const cupMl = settings.waterCupMl || 250;
            const goalMl = settings.waterGoalMl || 2250;
            const goalCups = Math.max(1, Math.round(goalMl / cupMl));
            const curW = prev.wellness[date] || { waterCups: 0, waterGoal: goalCups };
            nextWellness = {
              ...prev.wellness,
              [date]: {
                ...curW,
                waterCups: Math.max(0, Math.round(patch.waterMl / cupMl)),
                waterGoal: goalCups,
                updatedAt: now,
              },
            };
          }

          return {
            ...prev,
            wellness: nextWellness,
            cycleHealth: {
              ...prev.cycleHealth,
              dailyLogs: {
                ...prev.cycleHealth.dailyLogs,
                [date]: nextLog,
              },
            },
          };
        },
        (next) => {
          const ops: SyncOp[] = [makeOp('health_log_upsert', next.cycleHealth.dailyLogs[date], date)];
          if (patch.waterMl !== undefined) {
            ops.push(
              makeOp('wellness_upsert', { date, ...next.wellness[date], ...next.studyLogs[date] }, date)
            );
          }
          return ops;
        },
        false,
        550
      );
    },
    [mutateData]
  );

  const deleteDailyHealthField = useCallback(
    (date: string, field: 'weightKg' | 'bbtCelsius' | 'note') => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => {
          const cur = prev.cycleHealth.dailyLogs[date];
          if (!cur) return prev;
          const nextLog: DailyHealthLog = { ...cur, updatedAt: now };
          delete nextLog[field];
          return {
            ...prev,
            cycleHealth: {
              ...prev.cycleHealth,
              dailyLogs: {
                ...prev.cycleHealth.dailyLogs,
                [date]: nextLog,
              },
            },
          };
        },
        (next) => {
          const log = next.cycleHealth.dailyLogs[date];
          return log ? [makeOp('health_log_upsert', log, date)] : [];
        },
        false,
        500
      );
    },
    [mutateData]
  );

  const upsertCyclePeriod = useCallback(
    (period: CyclePeriod) => {
      const stamped: CyclePeriod = { ...period, updatedAt: new Date().toISOString() };
      mutateData(
        (prev) => {
          const exists = prev.cycleHealth.periods.some((p) => p.id === stamped.id);
          const nextPeriods = exists
            ? prev.cycleHealth.periods.map((p) => (p.id === stamped.id ? stamped : p))
            : [stamped, ...prev.cycleHealth.periods];
          nextPeriods.sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
          return {
            ...prev,
            cycleHealth: { ...prev.cycleHealth, periods: nextPeriods },
          };
        },
        () => [makeOp('cycle_period_upsert', stamped, stamped.id)],
        false,
        400
      );
    },
    [mutateData]
  );

  const startPeriod = useCallback(
    (startDate: string) => {
      const id = `prd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      const now = new Date().toISOString();
      upsertCyclePeriod({ id, startDate, updatedAt: now });
    },
    [upsertCyclePeriod]
  );

  const endPeriod = useCallback(
    (periodId: string, endDate: string) => {
      const existing = dataRef.current.cycleHealth.periods.find((p) => p.id === periodId);
      if (!existing) return;
      const safeEnd = endDate < existing.startDate ? existing.startDate : endDate;
      upsertCyclePeriod({ ...existing, endDate: safeEnd, updatedAt: new Date().toISOString() });
    },
    [upsertCyclePeriod]
  );

  const deleteCyclePeriod = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          cycleHealth: {
            ...prev.cycleHealth,
            periods: prev.cycleHealth.periods.filter((p) => p.id !== id),
          },
          deletedIds: { ...(prev.deletedIds || {}), [`cyclePeriod:${id}`]: now },
        }),
        () => [makeOp('cycle_period_delete', { id }, id)],
        false,
        400
      );
    },
    [mutateData]
  );

  const togglePeriodDay = useCallback(
    (date: string) => {
      const periods = dataRef.current.cycleHealth.periods;
      const containing = periods.find((p) => {
        if (date === p.startDate) return true;
        if (p.endDate && date >= p.startDate && date <= p.endDate) return true;
        return false;
      });
      if (containing) {
        if (containing.startDate === date && (!containing.endDate || containing.endDate === date)) {
          deleteCyclePeriod(containing.id);
        } else if (containing.startDate === date && containing.endDate) {
          const nextStart = new Date(`${date}T12:00:00Z`);
          nextStart.setUTCDate(nextStart.getUTCDate() + 1);
          upsertCyclePeriod({ ...containing, startDate: nextStart.toISOString().slice(0, 10) });
        } else if (containing.endDate === date) {
          const prevEnd = new Date(`${date}T12:00:00Z`);
          prevEnd.setUTCDate(prevEnd.getUTCDate() - 1);
          upsertCyclePeriod({ ...containing, endDate: prevEnd.toISOString().slice(0, 10) });
        } else {
          upsertCyclePeriod({ ...containing, endDate: date });
        }
        return;
      }
      // Extend an adjacent ongoing period within 10 days, otherwise start a new period
      const nearby = periods.find((p) => {
        const dStart = new Date(`${p.startDate}T12:00:00Z`).getTime();
        const dTarget = new Date(`${date}T12:00:00Z`).getTime();
        const diff = Math.round((dTarget - dStart) / 86400000);
        return diff > 0 && diff <= 9 && (!p.endDate || date > p.endDate);
      });
      if (nearby) {
        upsertCyclePeriod({ ...nearby, endDate: date });
      } else {
        startPeriod(date);
      }
    },
    [deleteCyclePeriod, startPeriod, upsertCyclePeriod]
  );

  const upsertHealthReminder = useCallback(
    (reminder: HealthReminder) => {
      const stamped: HealthReminder = { ...reminder, updatedAt: new Date().toISOString() };
      mutateData(
        (prev) => {
          const exists = prev.cycleHealth.reminders.some((r) => r.id === stamped.id);
          const nextReminders = exists
            ? prev.cycleHealth.reminders.map((r) => (r.id === stamped.id ? stamped : r))
            : [...prev.cycleHealth.reminders, stamped];
          return {
            ...prev,
            cycleHealth: { ...prev.cycleHealth, reminders: nextReminders },
          };
        },
        () => [makeOp('health_reminder_upsert', stamped, stamped.id)],
        false,
        450
      );
    },
    [mutateData]
  );

  const deleteHealthReminder = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => ({
          ...prev,
          cycleHealth: {
            ...prev.cycleHealth,
            reminders: prev.cycleHealth.reminders.filter((r) => r.id !== id),
          },
          deletedIds: { ...(prev.deletedIds || {}), [`healthReminder:${id}`]: now },
        }),
        () => [makeOp('health_reminder_delete', { id }, id)],
        false,
        400
      );
    },
    [mutateData]
  );

  const updateCycleSettings = useCallback(
    (patch: Partial<CycleSettings>) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => {
          const nextSettings: CycleSettings = {
            ...(prev.cycleHealth.settings || defaultCycleSettings()),
            ...patch,
            updatedAt: now,
          };
          return {
            ...prev,
            cycleHealth: { ...prev.cycleHealth, settings: nextSettings },
          };
        },
        (next) => [makeOp('meta_patch', { cycleSettings: next.cycleHealth.settings })],
        false,
        450
      );
    },
    [mutateData]
  );

  /* ==================== CONFIG, MIGRATION & BACKUP ==================== */

  const updateSheetsConfig = useCallback((next: SheetsSyncConfig) => {
    setSheetsConfig(next);
    sheetsConfigRef.current = next;
    cursorRef.current = { rev: 0, channelRevs: {} };
    setSyncRev(0);
    setSyncError(null);
    setSyncStatus(isSheetsConfigValid(next) ? 'idle' : 'offline');
  }, []);

  const pullLegacyGitHub = useCallback(
    async (ghCfg: GitHubSyncConfig): Promise<{ ok: boolean; message: string }> => {
      setLegacyGithubConfig(ghCfg);
      if (!isGitHubConfigValid(ghCfg)) {
        return { ok: false, message: 'Vui lòng điền đủ Username, Repo, đường dẫn và Token GitHub cũ.' };
      }
      try {
        const res = await pullFromGitHub(ghCfg);
        if (!res.data) {
          return { ok: false, message: 'Không tìm thấy file dữ liệu cũ trên GitHub.' };
        }
        const merged = mergeAppData(normalizeLoadedData(res.data), dataRef.current);
        dataRef.current = merged;
        setData(merged);
        bcRef.current?.postMessage({ type: 'DATA_UPDATE', data: merged });
        return {
          ok: true,
          message: `Đã kéo & gộp dữ liệu cũ từ GitHub (${merged.chatMessages.length} tin nhắn, ${merged.packs.length} bộ bài). Bấm "Đẩy toàn bộ lên Sheets" để chuyển sang Google Sheets nhé!`,
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Lỗi kéo dữ liệu GitHub cũ.' };
      }
    },
    []
  );

  const exportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(dataRef.current, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yen-nhi-study-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const importJson = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<AppData>;
        if (!parsed || !Array.isArray(parsed.packs)) {
          return { ok: false, message: 'File JSON không đúng định dạng sao lưu.' };
        }
        const merged = mergeAppData(normalizeLoadedData(parsed), dataRef.current);
        setData(merged);
        dataRef.current = merged;
        bcRef.current?.postMessage({ type: 'DATA_UPDATE', data: merged });
        return {
          ok: true,
          message: `Đã gộp dữ liệu thành công! Hiện có ${merged.packs.length} bộ bài học.`,
        };
      } catch {
        return { ok: false, message: 'Không đọc được file JSON. Kiểm tra lại file nhé!' };
      }
    },
    []
  );

  // Shared Virtual Pet mutations (synced via both top-level sharedPet & coupleMeta.sharedPet mirror)
  const commitSharedPet = useCallback(
    (nextPet: SharedPetState, bonusLovePoints = 0) => {
      const now = nextPet.updatedAt || new Date().toISOString();
      mutateData(
        (prev) => {
          const nextMeta: CoupleMeta = {
            ...prev.coupleMeta,
            sharedPet: nextPet,
            updatedAt: now,
          };
          return {
            ...prev,
            sharedPet: nextPet,
            coupleMeta: nextMeta,
            lovePoints: prev.lovePoints + bonusLovePoints,
          };
        },
        (next) => [
          makeOp('meta_patch', {
            sharedPet: next.sharedPet,
            coupleMeta: next.coupleMeta,
            ...(bonusLovePoints > 0 ? { lovePoints: next.lovePoints } : {}),
          }),
        ],
        false,
        350
      );
    },
    [mutateData]
  );

  const performPetActivity = useCallback(
    (activityId: string): PetActionResult => {
      const current = dataRef.current.sharedPet || dataRef.current.coupleMeta?.sharedPet || createDefaultSharedPet();
      const res = applyPetActivity(current, activityId, roleRef.current);
      if (res.ok) {
        commitSharedPet(res.nextPet, res.leveledUp ? 10 : 2);
      }
      return res;
    },
    [commitSharedPet]
  );

  const tapPet = useCallback((): PetActionResult => {
    const current = dataRef.current.sharedPet || dataRef.current.coupleMeta?.sharedPet || createDefaultSharedPet();
    const res = applyTapPet(current, roleRef.current);
    if (res.xpGained > 0) {
      commitSharedPet(res.nextPet, res.leveledUp ? 5 : 0);
    }
    return res;
  }, [commitSharedPet]);

  const claimPetQuestReward = useCallback(
    (questId: string) => {
      const current = dataRef.current.sharedPet || dataRef.current.coupleMeta?.sharedPet || createDefaultSharedPet();
      const res = claimPetQuest(current, questId, todayKey());
      if (res.ok) {
        commitSharedPet(res.nextPet, res.lovePointsReward);
      }
      return res;
    },
    [commitSharedPet]
  );

  const updatePetProfile = useCallback(
    (patch: { name?: string; species?: PetSpeciesId }) => {
      const current = dataRef.current.sharedPet || dataRef.current.coupleMeta?.sharedPet || createDefaultSharedPet();
      const now = new Date().toISOString();
      const nextPet: SharedPetState = {
        ...current,
        ...(patch.name !== undefined ? { name: patch.name.trim().slice(0, 22) || current.name } : {}),
        ...(patch.species !== undefined ? { species: patch.species } : {}),
        updatedAt: now,
      };
      commitSharedPet(nextPet);
    },
    [commitSharedPet]
  );

  const equipOrBuyPetAccessory = useCallback(
    (id: PetAccessoryId): { ok: boolean; message: string } => {
      const current = dataRef.current.sharedPet || dataRef.current.coupleMeta?.sharedPet || createDefaultSharedPet();
      const def = getAccessoryDef(id);
      const now = new Date().toISOString();
      const unlocked = def.price === 0 || current.unlockedAccessories.includes(id);
      if (unlocked) {
        commitSharedPet({ ...current, equippedAccessory: id, updatedAt: now });
        return { ok: true, message: `Đã đeo ${def.emoji} ${def.name} cho ${current.name}!` };
      }
      if (current.coins < def.price) {
        return { ok: false, message: `Cần ${def.price} xu sao (hiện có ${current.coins} xu). Chăm bé thêm chút nha!` };
      }
      commitSharedPet({
        ...current,
        coins: current.coins - def.price,
        unlockedAccessories: Array.from(new Set([...current.unlockedAccessories, id])),
        equippedAccessory: id,
        updatedAt: now,
      });
      return { ok: true, message: `Đã mở khóa & đeo ${def.emoji} ${def.name}!` };
    },
    [commitSharedPet]
  );

  const equipOrBuyPetScene = useCallback(
    (id: PetSceneId): { ok: boolean; message: string } => {
      const current = dataRef.current.sharedPet || dataRef.current.coupleMeta?.sharedPet || createDefaultSharedPet();
      const def = getSceneDef(id);
      const now = new Date().toISOString();
      const unlocked = def.price === 0 || current.unlockedScenes.includes(id);
      if (unlocked) {
        commitSharedPet({ ...current, equippedScene: id, updatedAt: now });
        return { ok: true, message: `Đã chuyển sang khung cảnh ${def.emoji} ${def.name}!` };
      }
      if (current.coins < def.price) {
        return { ok: false, message: `Cần ${def.price} xu sao (hiện có ${current.coins} xu).` };
      }
      commitSharedPet({
        ...current,
        coins: current.coins - def.price,
        unlockedScenes: Array.from(new Set([...current.unlockedScenes, id])),
        equippedScene: id,
        updatedAt: now,
      });
      return { ok: true, message: `Đã mở khóa bối cảnh ${def.emoji} ${def.name}!` };
    },
    [commitSharedPet]
  );

  const claimPetUnlockQuest = useCallback(
    (questId: string, ctx: CrossAppQuestContext) => {
      const current = dataRef.current.sharedPet || dataRef.current.coupleMeta?.sharedPet || createDefaultSharedPet();
      const res = claimUnlockQuest(current, questId, ctx);
      if (res.ok) {
        commitSharedPet(res.nextPet, res.lovePointsReward);
      }
      return res;
    },
    [commitSharedPet]
  );

  const buyPetPantryFood = useCallback(
    (activityId: string) => {
      const current = dataRef.current.sharedPet || dataRef.current.coupleMeta?.sharedPet || createDefaultSharedPet();
      const res = buyPantryFood(current, activityId);
      if (res.ok) {
        commitSharedPet(res.nextPet);
      }
      return { ok: res.ok, message: res.message };
    },
    [commitSharedPet]
  );

  const recordMoodCheckIn = useCallback(
    (payload: {
      moodId: string;
      moodEmoji: string;
      moodLabel: string;
      question: string;
      answer: string;
    }) => {
      const now = new Date().toISOString();
      const date = todayKey();
      const id = `mj-${Date.now().toString(36)}`;
      const entry: MoodJournalEntry = {
        id,
        role: roleRef.current,
        moodId: payload.moodId,
        moodEmoji: payload.moodEmoji,
        moodLabel: payload.moodLabel,
        question: payload.question,
        answer: payload.answer.trim(),
        date,
        timestamp: now,
      };
      const chatMsg: ChatMessage = {
        id: `msg-${id}`,
        sender: roleRef.current,
        text: `${payload.moodEmoji} Tâm trạng ${payload.moodLabel} (${payload.question}): "${entry.answer}"`,
        isCheckIn: true,
        liked: false,
        timestamp: now,
      };
      seenChatIdsRef.current.add(chatMsg.id);
      mutateData(
        (prev) => {
          const nextJournal = [entry, ...(prev.moodJournal || [])].slice(0, 40);
          const nextStatuses = {
            ...prev.partnerStatuses,
            [roleRef.current]: {
              mood: `${payload.moodEmoji} ${payload.moodLabel}`,
              statusText: entry.answer.slice(0, 80),
              updatedAt: now,
            },
          };
          return {
            ...prev,
            moodJournal: nextJournal,
            partnerStatuses: nextStatuses,
            chatMessages: [...prev.chatMessages, chatMsg].slice(-250),
            lovePoints: (prev.lovePoints || 0) + 5,
            coupleMeta: {
              ...prev.coupleMeta,
              moodJournal: nextJournal.slice(0, 20),
              updatedAt: now,
            },
          };
        },
        (next) => [
          makeOp('chat_send', chatMsg, chatMsg.id),
          makeOp('meta_patch', {
            moodJournal: next.moodJournal,
            partnerStatuses: next.partnerStatuses,
            lovePoints: next.lovePoints,
            coupleMeta: next.coupleMeta,
          }),
        ],
        false,
        250
      );
    },
    [mutateData]
  );

  const recordSleepSession = useCallback(
    (entry: SleepSessionRecord) => {
      const now = entry.updatedAt || new Date().toISOString();
      mutateData(
        (prev) => {
          const map = new Map<string, SleepSessionRecord>();
          for (const item of [entry, ...(prev.sleepLogs || [])]) {
            if (item && item.id) map.set(item.id, item);
          }
          const nextSleep = Array.from(map.values())
            .sort((a, b) => (b.wakeTimeIso || b.updatedAt).localeCompare(a.wakeTimeIso || a.updatedAt))
            .slice(0, 30);
          return {
            ...prev,
            sleepLogs: nextSleep,
            coupleMeta: {
              ...prev.coupleMeta,
              sleepLogs: nextSleep.slice(0, 14),
              updatedAt: now,
            },
          };
        },
        (next) => [
          makeOp('meta_patch', {
            sleepLogs: next.sleepLogs,
            coupleMeta: next.coupleMeta,
          }),
        ],
        false,
        350
      );
    },
    [mutateData]
  );

  const importNativeSleepLogs = useCallback(async () => {
    if (!isNativeAndroid()) {
      return {
        ok: false,
        count: 0,
        message: 'Chỉ bản APK Samsung Android mới tự đọc được dữ liệu từ Trợ năng. Bạn có thể bấm giờ ngủ hoặc nhập tay ngay bên dưới!',
      };
    }
    const status = await fetchNativeSleepStatus();
    if (status.sleepLogs.length === 0) {
      return {
        ok: true,
        count: 0,
        message: status.accessibilityEnabled
          ? 'Trợ năng đang bật và hoạt động bình thường! Đêm nay sau khi ngủ dậy dữ liệu sẽ tự xuất hiện.'
          : 'Chưa bật Trợ năng — hãy bấm "Mở Cài đặt Trợ năng Samsung" để bật tự động đo giấc ngủ nhé!',
      };
    }
    let added = 0;
    const existingIds = new Set((dataRef.current.sleepLogs || []).map((s) => s.id));
    for (const rec of status.sleepLogs) {
      if (rec && rec.id && !existingIds.has(rec.id)) {
        recordSleepSession({ ...rec, role: roleRef.current });
        added += 1;
      }
    }
    return {
      ok: true,
      count: added,
      message: added > 0 ? `Đã đồng bộ ${added} phiên ngủ mới từ Trợ năng!` : 'Dữ liệu giấc ngủ đã mới nhất rồi!',
    };
  }, [recordSleepSession]);

  // Auto-pull native Android sleep sessions on mount & resume
  useEffect(() => {
    if (!isNativeAndroid()) return;
    void importNativeSleepLogs();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void importNativeSleepLogs();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [importNativeSleepLogs]);

  // Auto-push compact snapshot to Samsung Native Home-Screen Widgets (debounced 1s)
  useEffect(() => {
    if (!isNativeAndroid()) return;
    const t = window.setTimeout(() => {
      const d = dataRef.current;
      const pet = d.sharedPet || d.coupleMeta.sharedPet || createDefaultSharedPet();
      const petLv = getPetLevelInfo(pet.xp, pet.adoptedAt);
      const petStats = computeEffectivePetStats(pet);
      const species = getSpeciesMeta(pet.species);
      const annivMs = new Date(`${d.coupleMeta.anniversaryDate || '2026-11-16'}T00:00:00`).getTime();
      const todayMidnight = new Date();
      todayMidnight.setHours(0, 0, 0, 0);
      const daysTogether = Math.max(1, Math.round((todayMidnight.getTime() - annivMs) / 86400000) + 1);
      const latestSleep = (d.sleepLogs || []).find((s) => s.role === 'nhi') || (d.sleepLogs || [])[0];
      const fmtHM = (iso: string) => {
        const dt = new Date(iso);
        return `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
      };
      const today = todayKey();
      const waterMl =
        d.cycleHealth.dailyLogs[today]?.waterMl ??
        (d.wellness[today]?.waterCups || 0) * (d.cycleHealth.settings.waterCupMl || 250);
      const waterGoal = d.cycleHealth.settings.waterGoalMl || 2250;
      const latestMood = (d.moodJournal || [])[0];

      void pushNativeWidgetSnapshot({
        petEmoji: species.emoji,
        petName: pet.name,
        petLevel: petLv.level,
        petHunger: petStats.hunger,
        petHappiness: petStats.happiness,
        petCoins: pet.coins,
        petNote: pet.recentLogs?.[0]?.title || 'Chạm để chăm bé ngay!',
        daysTogether,
        nhiMood: d.partnerStatuses.nhi.mood,
        phucMood: d.partnerStatuses.phuc.mood,
        latestMoodAnswer: latestMood ? `${latestMood.moodEmoji} “${latestMood.answer}”` : 'Chạm mở app để tâm sự nhé!',
        sleepDurationText: latestSleep
          ? `${Math.floor(latestSleep.durationMinutes / 60)}g ${latestSleep.durationMinutes % 60}p`
          : 'Chưa ghi nhận',
        sleepRangeText: latestSleep
          ? `${fmtHM(latestSleep.sleepStartIso)} → ${fmtHM(latestSleep.wakeTimeIso)}`
          : 'Bật Trợ năng để tự đo giờ ngủ/dậy',
        waterText: `${formatLitersVi(waterMl)} / ${formatLitersVi(waterGoal)} L`,
      });
    }, 1000);
    return () => window.clearTimeout(t);
  }, [data.sharedPet, data.moodJournal, data.sleepLogs, data.partnerStatuses, data.wellness, data.cycleHealth.dailyLogs, data.coupleMeta.anniversaryDate]);

  // Derived counters
  const today = todayKey();
  const hasCheckedInToday = data.checkIns.some((c) => c.date === today);
  const todayCheckIn = data.checkIns.find((c) => c.date === today) || null;

  const photoTimestamps: number[] = [];
  if (role === 'nhi') {
    const latestPhotoCheckIn = data.checkIns.find((c) => Boolean(c.photoDataUrl));
    if (latestPhotoCheckIn) {
      photoTimestamps.push(new Date(latestPhotoCheckIn.timestamp).getTime());
    }
  }
  for (const m of data.sharedMemories) {
    if (m.uploadedBy === role) photoTimestamps.push(new Date(m.timestamp).getTime());
  }
  for (const cm of data.chatMessages) {
    if (cm.sender === role && cm.photoDataUrl) {
      photoTimestamps.push(new Date(cm.timestamp).getTime());
    }
  }
  const lastMyPhotoTimestamp =
    photoTimestamps.length > 0
      ? Math.max(...photoTimestamps.filter((n) => Number.isFinite(n)))
      : null;

  const unreadChatCount = useMemo(() => {
    if (activeView === 'chat') return 0;
    return data.chatMessages.filter(
      (m) => m.sender !== role && (!lastReadChatAt || m.timestamp > lastReadChatAt)
    ).length;
  }, [activeView, data.chatMessages, lastReadChatAt, role]);

  const pendingChatIds = useMemo(() => {
    const s = new Set<string>();
    for (const op of pendingOps) {
      if (op.type === 'chat_send') {
        const id = (op.payload as { id?: string })?.id || op.key;
        if (id) s.add(id);
      }
    }
    return s;
  }, [pendingOps]);

  return {
    data,
    role,
    setRole,
    hasCheckedInToday,
    todayCheckIn,
    lastMyPhotoTimestamp,
    sheetsConfig,
    legacyGithubConfig,
    syncStatus,
    syncError,
    lastSyncedAt,
    syncRev,
    pendingOpsCount: pendingOps.length,
    pendingChatIds,
    partnerPresence,
    unreadChatCount,
    connectBanner,
    dismissConnectBanner: () => setConnectBanner(null),
    isSyncConfigured: isSheetsConfigValid(sheetsConfig),
    notifyTyping,
    addPack,
    deletePack,
    toggleLessonComplete,
    rateFlashcard,
    recordSingleQuizAnswer,
    recordQuizAttempt,
    submitCheckIn,
    logStudyMinutes,
    addWaterCup,
    setTodayMood,
    updatePartnerStatus,
    updateCoupleMeta,
    addScheduleItem,
    updateScheduleItem,
    toggleScheduleDone,
    deleteScheduleItem,
    addTodo,
    toggleTodo,
    updateTodo,
    deleteTodo,
    updatePartnerLocation,
    updateTogetherRoom,
    addPlaylistItem,
    deletePlaylistItem,
    addSharedMemory,
    likeSharedMemory,
    commentSharedMemory,
    deleteSharedMemory,
    sendLovePoke,
    saveDailyAnswer,
    addCoupon,
    redeemCoupon,
    deleteCoupon,
    addBucketItem,
    toggleBucketItem,
    deleteBucketItem,
    sendQuickPhoto,
    sendChatMessage,
    toggleLikeMessage,
    upsertDailyHealthLog,
    deleteDailyHealthField,
    upsertCyclePeriod,
    startPeriod,
    endPeriod,
    deleteCyclePeriod,
    togglePeriodDay,
    upsertHealthReminder,
    deleteHealthReminder,
    updateCycleSettings,
    performPetActivity,
    tapPet,
    claimPetQuestReward,
    claimPetUnlockQuest,
    buyPetPantryFood,
    recordMoodCheckIn,
    recordSleepSession,
    importNativeSleepLogs,
    updatePetProfile,
    equipOrBuyPetAccessory,
    equipOrBuyPetScene,
    pullNow,
    pushFullNow,
    flushOps,
    updateSheetsConfig,
    pullLegacyGitHub,
    exportJson,
    importJson,
  };
}
