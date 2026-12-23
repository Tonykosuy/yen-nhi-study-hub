import { useCallback, useEffect, useRef, useState } from 'react';
import { SAMPLE_STUDY_PACK } from '../data/samplePack';
import { TRIET_HOC_PACK, TRIET_HOC_PACK_ID } from '../data/trietHocPack';
import {
  isConfigValid,
  mergeAppData,
  pullFromGitHub,
  pushToGitHub,
} from '../services/githubSync';
import type {
  AppData,
  BucketItem,
  ChatMessage,
  CoupleMeta,
  GitHubSyncConfig,
  LoveCoupon,
  MediaItem,
  PackProgress,
  PartnerLocation,
  PartnerStatus,
  QuizAttempt,
  ScheduleItem,
  SharedMemory,
  StudyPack,
  SyncStatus,
  TodoItem,
  TogetherRoom,
  UserRole,
} from '../types/study';

const DATA_STORAGE_KEY = 'yen_nhi_study_data_v1';
const CONFIG_STORAGE_KEY = 'yen_nhi_github_config_v1';
const ROLE_STORAGE_KEY = 'yen_nhi_active_role_v1';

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
      title: 'Uống đủ 8 ly nước hôm nay 💧',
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
      [todayKey()]: { waterCups: 0, waterGoal: 8, mood: '🥰 Nhớ anh' },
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

  return {
    version: 1,
    updatedAt: parsed.updatedAt || base.updatedAt,
    streak: parsed.streak || base.streak,
    packs,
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
    partnerStatuses: parsed.partnerStatuses?.nhi && parsed.partnerStatuses?.phuc
      ? parsed.partnerStatuses
      : base.partnerStatuses,
    locations: parsed.locations || {},
    togetherRoom:
      parsed.togetherRoom && parsed.togetherRoom.currentUrl
        ? {
            ...base.togetherRoom,
            ...parsed.togetherRoom,
            playlist: Array.isArray(parsed.togetherRoom.playlist) && parsed.togetherRoom.playlist.length > 0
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
        }
      : base.coupleMeta,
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

function loadSyncConfig(): GitHubSyncConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) {
      return {
        owner: 'Tonykosuy',
        repo: 'yen-nhi-study-data',
        branch: 'main',
        filePath: 'data/yen-nhi-study-data.json',
        token: '',
        autoSync: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    return {
      owner: parsed.owner ?? 'Tonykosuy',
      repo: parsed.repo ?? 'yen-nhi-study-data',
      branch: parsed.branch ?? 'main',
      filePath: parsed.filePath ?? 'data/yen-nhi-study-data.json',
      token: parsed.token ?? '',
      autoSync: parsed.autoSync ?? true,
    };
  } catch {
    return {
      owner: 'Tonykosuy',
      repo: 'yen-nhi-study-data',
      branch: 'main',
      filePath: 'data/yen-nhi-study-data.json',
      token: '',
      autoSync: true,
    };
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

export function useStudyStore() {
  const [data, setData] = useState<AppData>(loadLocalData);
  const [role, setRoleState] = useState<UserRole>(loadRole);
  const [syncConfig, setSyncConfig] = useState<GitHubSyncConfig>(loadSyncConfig);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    isConfigValid(loadSyncConfig()) ? 'idle' : 'offline'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const dataRef = useRef<AppData>(data);
  const configRef = useRef<GitHubSyncConfig>(syncConfig);
  const shaRef = useRef<string | null>(null);
  const pushTimerRef = useRef<number | null>(null);
  const didInitialPullRef = useRef(false);

  useEffect(() => {
    dataRef.current = data;
    try {
      localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  useEffect(() => {
    configRef.current = syncConfig;
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(syncConfig));
    } catch {
      // Ignore storage errors
    }
  }, [syncConfig]);

  const setRole = useCallback((next: UserRole) => {
    setRoleState(next);
    try {
      localStorage.setItem(ROLE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const pushNow = useCallback(async (overrideConfig?: GitHubSyncConfig) => {
    const cfg = overrideConfig ?? configRef.current;
    if (!isConfigValid(cfg)) {
      setSyncStatus('offline');
      return { ok: false, message: 'Chưa cấu hình GitHub Sync.' };
    }
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const { sha, mergedData } = await pushToGitHub(cfg, dataRef.current, shaRef.current);
      shaRef.current = sha;
      setData(mergedData);
      dataRef.current = mergedData;
      const now = new Date().toISOString();
      setLastSyncedAt(now);
      setSyncStatus('synced');
      return { ok: true, message: 'Đã lưu lên GitHub thành công! 💖' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đồng bộ thất bại.';
      setSyncError(msg);
      setSyncStatus('error');
      return { ok: false, message: msg };
    }
  }, []);

  const pullNow = useCallback(async (overrideConfig?: GitHubSyncConfig) => {
    const cfg = overrideConfig ?? configRef.current;
    if (!isConfigValid(cfg)) {
      setSyncStatus('offline');
      return { ok: false, message: 'Chưa cấu hình GitHub Sync.' };
    }
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const remote = await pullFromGitHub(cfg);
      shaRef.current = remote.sha;
      if (remote.data) {
        const merged = mergeAppData(normalizeLoadedData(remote.data), dataRef.current);
        setData(merged);
        dataRef.current = merged;
        const now = new Date().toISOString();
        setLastSyncedAt(now);
        setSyncStatus('synced');
        return { ok: true, message: 'Đã tải & gộp dữ liệu mới nhất từ GitHub! ✨' };
      }
      setSyncStatus('idle');
      return {
        ok: true,
        message: 'File dữ liệu chưa có trên GitHub — bấm "Lưu lên GitHub" để khởi tạo nhé!',
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không tải được dữ liệu từ GitHub.';
      setSyncError(msg);
      setSyncStatus('error');
      return { ok: false, message: msg };
    }
  }, []);

  const scheduleAutoPush = useCallback(
    (delayMs = 2000) => {
      const cfg = configRef.current;
      if (!cfg.autoSync || !isConfigValid(cfg)) return;
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
      pushTimerRef.current = window.setTimeout(() => {
        void pushNow();
      }, delayMs);
    },
    [pushNow]
  );

  useEffect(() => {
    if (didInitialPullRef.current) return;
    didInitialPullRef.current = true;
    if (isConfigValid(configRef.current)) {
      void pullNow();
    }
    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [pullNow]);

  const mutateData = useCallback(
    (updater: (prev: AppData) => AppData, shouldBumpStreak = true, pushDelay = 1800) => {
      setData((prev) => {
        const next = updater(prev);
        return {
          ...next,
          updatedAt: new Date().toISOString(),
          streak: shouldBumpStreak ? bumpStreak(next.streak) : next.streak,
        };
      });
      scheduleAutoPush(pushDelay);
    },
    [scheduleAutoPush]
  );

  // Study packs
  const addPack = useCallback(
    (pack: StudyPack) => {
      mutateData((prev) => ({ ...prev, packs: [pack, ...prev.packs] }), false);
    },
    [mutateData]
  );

  const deletePack = useCallback(
    (packId: string) => {
      mutateData((prev) => {
        const nextProgress = { ...prev.progress };
        delete nextProgress[packId];
        return {
          ...prev,
          packs: prev.packs.filter((p) => p.id !== packId),
          progress: nextProgress,
        };
      }, false);
    },
    [mutateData]
  );

  const toggleLessonComplete = useCallback(
    (packId: string, lessonId: string) => {
      mutateData((prev) => {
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
      }, true);
    },
    [mutateData]
  );

  const rateFlashcard = useCallback(
    (packId: string, cardId: string, rating: 'mastered' | 'review') => {
      mutateData((prev) => {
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
      }, true);
    },
    [mutateData]
  );

  const recordQuizAttempt = useCallback(
    (attempt: QuizAttempt, answeredCorrectIds: string[]) => {
      mutateData((prev) => {
        const cur = prev.progress[attempt.packId] || emptyProgress();
        const scorePct = attempt.total > 0 ? Math.round((attempt.score / attempt.total) * 100) : 0;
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
              attempts: [attempt, ...cur.attempts].slice(0, 40),
              lastStudiedAt: new Date().toISOString(),
            },
          },
        };
      }, true);
    },
    [mutateData]
  );

  // Check-ins & wellness
  const submitCheckIn = useCallback(
    (photoDataUrl: string, caption: string, subject?: string) => {
      const now = new Date().toISOString();
      const date = todayKey();
      const id = `ci-${Date.now().toString(36)}`;
      const finalCaption = caption.trim() || 'Em bé điểm danh vào bàn học rồi nè Phúc ơi 💖';
      mutateData(
        (prev) => ({
          ...prev,
          checkIns: [
            { id, date, timestamp: now, photoDataUrl, caption: finalCaption, subject },
            ...prev.checkIns,
          ].slice(0, 18),
          chatMessages: [
            ...prev.chatMessages,
            {
              id: `msg-${id}`,
              sender: 'nhi' as UserRole,
              text: finalCaption,
              photoDataUrl,
              isCheckIn: true,
              liked: false,
              timestamp: now,
            },
          ].slice(-80),
        }),
        true,
        500
      );
    },
    [mutateData]
  );

  const logStudyMinutes = useCallback(
    (minutes: number, incrementPomodoro = false) => {
      const date = todayKey();
      mutateData((prev) => {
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
      }, true);
    },
    [mutateData]
  );

  const addWaterCup = useCallback(() => {
    const date = todayKey();
    mutateData((prev) => {
      const cur = prev.wellness[date] || { waterCups: 0, waterGoal: 8 };
      return {
        ...prev,
        wellness: {
          ...prev.wellness,
          [date]: {
            ...cur,
            waterCups: cur.waterCups + 1,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    }, false);
  }, [mutateData]);

  const setTodayMood = useCallback(
    (mood: string) => {
      const date = todayKey();
      const now = new Date().toISOString();
      mutateData((prev) => {
        const cur = prev.wellness[date] || { waterCups: 0, waterGoal: 8 };
        return {
          ...prev,
          wellness: {
            ...prev.wellness,
            [date]: { ...cur, mood, updatedAt: now },
          },
          partnerStatuses: {
            ...prev.partnerStatuses,
            [role]: {
              ...prev.partnerStatuses[role],
              mood,
              updatedAt: now,
            },
          },
        };
      }, false);
    },
    [mutateData, role]
  );

  const updatePartnerStatus = useCallback(
    (partner: UserRole, patch: Partial<PartnerStatus>) => {
      const now = new Date().toISOString();
      const date = todayKey();
      mutateData((prev) => ({
        ...prev,
        partnerStatuses: {
          ...prev.partnerStatuses,
          [partner]: {
            ...prev.partnerStatuses[partner],
            ...patch,
            updatedAt: now,
          },
        },
        wellness:
          partner === 'nhi' && patch.mood
            ? {
                ...prev.wellness,
                [date]: {
                  ...(prev.wellness[date] || { waterCups: 0, waterGoal: 8 }),
                  mood: patch.mood,
                  updatedAt: now,
                },
              }
            : prev.wellness,
      }), false);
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
        false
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
      };
      mutateData((prev) => ({ ...prev, schedule: [...prev.schedule, newItem] }), false);
    },
    [mutateData]
  );

  const updateScheduleItem = useCallback(
    (id: string, patch: Partial<Omit<ScheduleItem, 'id'>>) => {
      mutateData(
        (prev) => ({
          ...prev,
          schedule: prev.schedule.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        }),
        false
      );
    },
    [mutateData]
  );

  const toggleScheduleDone = useCallback(
    (id: string, dateKeyStr = todayKey()) => {
      mutateData((prev) => ({
        ...prev,
        schedule: prev.schedule.map((s) => {
          if (s.id !== id) return s;
          const exists = s.doneDates.includes(dateKeyStr);
          return {
            ...s,
            doneDates: exists
              ? s.doneDates.filter((d) => d !== dateKeyStr)
              : [...s.doneDates, dateKeyStr],
          };
        }),
      }), false);
    },
    [mutateData]
  );

  const deleteScheduleItem = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({ ...prev, schedule: prev.schedule.filter((s) => s.id !== id) }),
        false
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
      mutateData((prev) => ({ ...prev, todos: [newTodo, ...prev.todos] }), false);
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
        false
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
        false
      );
    },
    [mutateData]
  );

  const deleteTodo = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, todos: prev.todos.filter((t) => t.id !== id) }), false);
    },
    [mutateData]
  );

  // Locations
  const updatePartnerLocation = useCallback(
    (partner: UserRole, loc: PartnerLocation) => {
      mutateData(
        (prev) => ({
          ...prev,
          locations: {
            ...prev.locations,
            [partner]: loc,
          },
        }),
        false,
        800
      );
    },
    [mutateData]
  );

  // Together Room
  const updateTogetherRoom = useCallback(
    (patch: Partial<TogetherRoom>) => {
      mutateData(
        (prev) => ({
          ...prev,
          togetherRoom: {
            ...prev.togetherRoom,
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        }),
        false,
        600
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
        false,
        600
      );
    },
    [mutateData]
  );

  const deletePlaylistItem = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({
          ...prev,
          togetherRoom: {
            ...prev.togetherRoom,
            playlist: prev.togetherRoom.playlist.filter((m) => m.id !== id),
            updatedAt: new Date().toISOString(),
          },
        }),
        false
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
      mutateData(
        (prev) => ({ ...prev, chatMessages: [...prev.chatMessages, newMsg].slice(-80) }),
        false,
        400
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
        false,
        500
      );
    },
    [mutateData]
  );

  const updateSyncConfig = useCallback((next: GitHubSyncConfig) => {
    setSyncConfig(next);
    configRef.current = next;
    shaRef.current = null;
    setSyncError(null);
    setSyncStatus(isConfigValid(next) ? 'idle' : 'offline');
  }, []);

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
        scheduleAutoPush();
        return {
          ok: true,
          message: `Đã gộp dữ liệu thành công! Hiện có ${merged.packs.length} bộ bài học.`,
        };
      } catch {
        return { ok: false, message: 'Không đọc được file JSON. Kiểm tra lại file nhé!' };
      }
    },
    [scheduleAutoPush]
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
      mutateData(
        (prev) => ({
          ...prev,
          sharedMemories: [mem, ...prev.sharedMemories].slice(0, 20),
          chatMessages: payload.alsoSendToChat
            ? [
                ...prev.chatMessages,
                {
                  id: `msg-${id}`,
                  sender: role,
                  text: `📸 Vừa thêm ảnh kỷ niệm: "${mem.caption}"`,
                  photoDataUrl: mem.photoDataUrl,
                  liked: false,
                  timestamp: now,
                },
              ].slice(-80)
            : prev.chatMessages,
          lovePoints: (prev.lovePoints || 0) + 15,
        }),
        false,
        500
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
        false,
        600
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
        false,
        600
      );
    },
    [mutateData, role]
  );

  const deleteSharedMemory = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({
          ...prev,
          sharedMemories: prev.sharedMemories.filter((m) => m.id !== id),
        }),
        false
      );
    },
    [mutateData]
  );

  // Love Pokes
  const sendLovePoke = useCallback(
    (payload: { type: string; emoji: string; label: string; alsoSendToChat?: boolean }) => {
      const now = new Date().toISOString();
      const id = `poke-${Date.now().toString(36)}`;
      mutateData(
        (prev) => ({
          ...prev,
          lovePokes: [
            { id, from: role, type: payload.type, emoji: payload.emoji, label: payload.label, timestamp: now },
            ...prev.lovePokes,
          ].slice(0, 30),
          chatMessages: payload.alsoSendToChat
            ? [
                ...prev.chatMessages,
                {
                  id: `msg-${id}`,
                  sender: role,
                  text: `${payload.emoji} ${role === 'nhi' ? 'Nhi' : 'Phúc'} vừa gửi: ${payload.label}!`,
                  liked: false,
                  timestamp: now,
                },
              ].slice(-80)
            : prev.chatMessages,
          lovePoints: (prev.lovePoints || 0) + 5,
        }),
        false,
        400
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
          const cur = prev.dailyAnswers[date] || {
            questionId,
            date,
            updatedAt: now,
          };
          return {
            ...prev,
            dailyAnswers: {
              ...prev.dailyAnswers,
              [date]: {
                ...cur,
                questionId,
                [role]: clean,
                updatedAt: now,
              },
            },
            lovePoints: (prev.lovePoints || 0) + 10,
          };
        },
        false,
        600
      );
    },
    [mutateData, role]
  );

  // Love Coupons
  const addCoupon = useCallback(
    (title: string, emoji: string) => {
      const clean = title.trim();
      if (!clean) return;
      const newCp: LoveCoupon = {
        id: `cp-${Date.now().toString(36)}`,
        title: clean,
        emoji: emoji || '🎟️',
        from: role,
        redeemed: false,
        createdAt: new Date().toISOString(),
      };
      mutateData((prev) => ({ ...prev, coupons: [newCp, ...prev.coupons] }), false);
    },
    [mutateData, role]
  );

  const redeemCoupon = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateData(
        (prev) => {
          const target = prev.coupons.find((c) => c.id === id);
          if (!target || target.redeemed) return prev;
          return {
            ...prev,
            coupons: prev.coupons.map((c) =>
              c.id === id ? { ...c, redeemed: true, redeemedAt: now } : c
            ),
            chatMessages: [
              ...prev.chatMessages,
              {
                id: `msg-cp-${Date.now().toString(36)}`,
                sender: role,
                text: `🎟️ ${role === 'nhi' ? 'Nhi' : 'Phúc'} vừa dùng phiếu quà: "${target.emoji} ${target.title}"! Nhớ thực hiện nha 💖`,
                liked: true,
                timestamp: now,
              },
            ].slice(-80),
            lovePoints: (prev.lovePoints || 0) + 10,
          };
        },
        false,
        500
      );
    },
    [mutateData, role]
  );

  const deleteCoupon = useCallback(
    (id: string) => {
      mutateData((prev) => ({ ...prev, coupons: prev.coupons.filter((c) => c.id !== id) }), false);
    },
    [mutateData]
  );

  // Bucket List
  const addBucketItem = useCallback(
    (title: string, emoji: string) => {
      const clean = title.trim();
      if (!clean) return;
      const newItem: BucketItem = {
        id: `bl-${Date.now().toString(36)}`,
        title: clean,
        emoji: emoji || '✨',
        done: false,
        createdBy: role,
        createdAt: new Date().toISOString(),
      };
      mutateData((prev) => ({ ...prev, bucketList: [newItem, ...prev.bucketList] }), false);
    },
    [mutateData, role]
  );

  const toggleBucketItem = useCallback(
    (id: string) => {
      mutateData((prev) => {
        const target = prev.bucketList.find((b) => b.id === id);
        if (!target) return prev;
        const nextDone = !target.done;
        return {
          ...prev,
          bucketList: prev.bucketList.map((b) =>
            b.id === id ? { ...b, done: nextDone, doneDate: nextDone ? todayKey() : undefined } : b
          ),
          lovePoints: (prev.lovePoints || 0) + (nextDone ? 15 : 0),
        };
      }, false);
    },
    [mutateData]
  );

  const deleteBucketItem = useCallback(
    (id: string) => {
      mutateData(
        (prev) => ({ ...prev, bucketList: prev.bucketList.filter((b) => b.id !== id) }),
        false
      );
    },
    [mutateData]
  );

  // Quick photo sender (used by 6-hour reminder modal)
  const sendQuickPhoto = useCallback(
    (photoDataUrl: string, caption: string, saveToMemories: boolean) => {
      const now = new Date().toISOString();
      const id = `qp-${Date.now().toString(36)}`;
      mutateData(
        (prev) => ({
          ...prev,
          chatMessages: [
            ...prev.chatMessages,
            {
              id: `msg-${id}`,
              sender: role,
              text: caption,
              photoDataUrl,
              liked: false,
              timestamp: now,
            },
          ].slice(-80),
          sharedMemories: saveToMemories
            ? [
                {
                  id: `mem-${id}`,
                  photoDataUrl,
                  caption,
                  tag: 'Cập nhật 6h',
                  date: todayKey(),
                  uploadedBy: role,
                  likes: 1,
                  comments: [],
                  timestamp: now,
                },
                ...prev.sharedMemories,
              ].slice(0, 20)
            : prev.sharedMemories,
          lovePoints: (prev.lovePoints || 0) + 12,
        }),
        false,
        400
      );
    },
    [mutateData, role]
  );

  const today = todayKey();
  const hasCheckedInToday = data.checkIns.some((c) => c.date === today);
  const todayCheckIn = data.checkIns.find((c) => c.date === today) || null;

  // Most recent timestamp of a photo sent by current role
  const photoTimestamps: number[] = [];
  if (role === 'nhi' && data.checkIns[0]) {
    photoTimestamps.push(new Date(data.checkIns[0].timestamp).getTime());
  }
  for (const m of data.sharedMemories) {
    if (m.uploadedBy === role) photoTimestamps.push(new Date(m.timestamp).getTime());
  }
  for (const cm of data.chatMessages) {
    if (cm.sender === role && cm.photoDataUrl) photoTimestamps.push(new Date(cm.timestamp).getTime());
  }
  const lastMyPhotoTimestamp =
    photoTimestamps.length > 0 ? Math.max(...photoTimestamps.filter((n) => Number.isFinite(n))) : null;

  return {
    data,
    role,
    setRole,
    hasCheckedInToday,
    todayCheckIn,
    lastMyPhotoTimestamp,
    syncConfig,
    syncStatus,
    syncError,
    lastSyncedAt,
    isSyncConfigured: isConfigValid(syncConfig),
    addPack,
    deletePack,
    toggleLessonComplete,
    rateFlashcard,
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
    pullNow,
    pushNow,
    updateSyncConfig,
    exportJson,
    importJson,
  };
}
