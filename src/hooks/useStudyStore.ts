import { useCallback, useEffect, useRef, useState } from 'react';
import { SAMPLE_STUDY_PACK } from '../data/samplePack';
import {
  isConfigValid,
  mergeAppData,
  pullFromGitHub,
  pushToGitHub,
} from '../services/githubSync';
import type {
  AppData,
  ChatMessage,
  CoupleMeta,
  GitHubSyncConfig,
  PackProgress,
  QuizAttempt,
  ScheduleItem,
  StudyPack,
  SyncStatus,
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
    anniversaryDate: '2026-02-14',
    dailyGoalMinutes: 60,
    waterReminderMinutes: 30,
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

function defaultChatMessages(): ChatMessage[] {
  return [
    {
      id: 'msg-welcome',
      sender: 'phuc',
      text: 'Chào em bé Vũ Hà Yến Nhi! Nhớ uống đủ nước, học 25 phút là nghỉ 5 phút và nhắn cho anh mỗi khi mỏi nha 💖',
      stickerKey: 'hug',
      liked: true,
      timestamp: new Date().toISOString(),
    },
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
    packs: [SAMPLE_STUDY_PACK],
    progress: {},
    studyLogs: {},
    wellness: {
      [todayKey()]: { waterCups: 0, waterGoal: 8, mood: '🥰 Nhớ anh' },
    },
    checkIns: [],
    chatMessages: defaultChatMessages(),
    schedule: defaultSchedule(),
    coupleMeta: defaultCoupleMeta(),
  };
}

function normalizeLoadedData(parsed: Partial<AppData>): AppData {
  const base = createInitialData();
  return {
    version: 1,
    updatedAt: parsed.updatedAt || base.updatedAt,
    streak: parsed.streak || base.streak,
    packs: Array.isArray(parsed.packs) ? parsed.packs : base.packs,
    progress: parsed.progress || {},
    studyLogs: parsed.studyLogs || {},
    wellness: parsed.wellness || base.wellness,
    checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
    chatMessages:
      Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0
        ? parsed.chatMessages
        : base.chatMessages,
    schedule: Array.isArray(parsed.schedule) ? parsed.schedule : base.schedule,
    coupleMeta: parsed.coupleMeta
      ? {
          anniversaryDate: parsed.coupleMeta.anniversaryDate || '2026-02-14',
          dailyGoalMinutes: parsed.coupleMeta.dailyGoalMinutes || 60,
          waterReminderMinutes: parsed.coupleMeta.waterReminderMinutes || 30,
          countdowns: Array.isArray(parsed.coupleMeta.countdowns)
            ? parsed.coupleMeta.countdowns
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
      return { ok: true, message: 'Đã lưu tiến trình lên GitHub thành công! 💖' };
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
        message: 'File dữ liệu chưa có trên GitHub — em bé bấm "Lưu lên GitHub" để khởi tạo nhé!',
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
    (updater: (prev: AppData) => AppData, shouldBumpStreak = true, pushDelay = 2000) => {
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
        for (const id of answeredCorrectIds) wrongSet.delete(id);
        for (const id of attempt.wrongQuestionIds) wrongSet.add(id);

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [attempt.packId]: {
              ...cur,
              bestScorePercent: Math.max(cur.bestScorePercent || 0, scorePct),
              wrongQuestionIds: Array.from(wrongSet),
              attempts: [attempt, ...cur.attempts].slice(0, 40),
              lastStudiedAt: new Date().toISOString(),
            },
          },
        };
      }, true);
    },
    [mutateData]
  );

  // Romantic & wellness features
  const submitCheckIn = useCallback(
    (photoDataUrl: string, caption: string, subject?: string) => {
      const now = new Date().toISOString();
      const date = todayKey();
      const id = `ci-${Date.now().toString(36)}`;
      const finalCaption = caption.trim() || 'Em bé điểm danh vào bàn học rồi nè A.Phúc ơi 💖';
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

  const setWaterGoal = useCallback(
    (goal: number) => {
      const date = todayKey();
      mutateData((prev) => {
        const cur = prev.wellness[date] || { waterCups: 0, waterGoal: 8 };
        return {
          ...prev,
          wellness: {
            ...prev.wellness,
            [date]: { ...cur, waterGoal: Math.max(4, Math.min(16, goal)) },
          },
        };
      }, false);
    },
    [mutateData]
  );

  const setTodayMood = useCallback(
    (mood: string) => {
      const date = todayKey();
      mutateData((prev) => {
        const cur = prev.wellness[date] || { waterCups: 0, waterGoal: 8 };
        return {
          ...prev,
          wellness: {
            ...prev.wellness,
            [date]: { ...cur, mood, updatedAt: new Date().toISOString() },
          },
        };
      }, false);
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

  const today = todayKey();
  const hasCheckedInToday = data.checkIns.some((c) => c.date === today);
  const todayCheckIn = data.checkIns.find((c) => c.date === today) || null;

  return {
    data,
    role,
    setRole,
    hasCheckedInToday,
    todayCheckIn,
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
    setWaterGoal,
    setTodayMood,
    updateCoupleMeta,
    addScheduleItem,
    toggleScheduleDone,
    deleteScheduleItem,
    sendChatMessage,
    toggleLikeMessage,
    pullNow,
    pushNow,
    updateSyncConfig,
    exportJson,
    importJson,
  };
}
