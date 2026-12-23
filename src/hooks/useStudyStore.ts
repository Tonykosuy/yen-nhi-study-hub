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
  GitHubSyncConfig,
  PackProgress,
  QuizAttempt,
  StudyPack,
  SyncStatus,
} from '../types/study';

const DATA_STORAGE_KEY = 'yen_nhi_study_data_v1';
const CONFIG_STORAGE_KEY = 'yen_nhi_github_config_v1';

function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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
    const parsed = JSON.parse(raw) as AppData;
    if (!parsed || !Array.isArray(parsed.packs)) return createInitialData();
    return {
      version: 1,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      streak: parsed.streak || { current: 0, best: 0, lastStudyDate: null },
      packs: parsed.packs,
      progress: parsed.progress || {},
    };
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
        const merged = mergeAppData(remote.data, dataRef.current);
        setData(merged);
        dataRef.current = merged;
        const now = new Date().toISOString();
        setLastSyncedAt(now);
        setSyncStatus('synced');
        return { ok: true, message: 'Đã tải & gộp dữ liệu mới nhất từ GitHub! ✨' };
      } else {
        setSyncStatus('idle');
        return {
          ok: true,
          message: 'File dữ liệu chưa có trên GitHub — em bé bấm "Lưu lên GitHub" để khởi tạo nhé!',
        };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không tải được dữ liệu từ GitHub.';
      setSyncError(msg);
      setSyncStatus('error');
      return { ok: false, message: msg };
    }
  }, []);

  const scheduleAutoPush = useCallback(() => {
    const cfg = configRef.current;
    if (!cfg.autoSync || !isConfigValid(cfg)) return;
    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(() => {
      void pushNow();
    }, 2500);
  }, [pushNow]);

  // Initial pull on mount when configured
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
    (updater: (prev: AppData) => AppData, shouldBumpStreak = true) => {
      setData((prev) => {
        const next = updater(prev);
        return {
          ...next,
          updatedAt: new Date().toISOString(),
          streak: shouldBumpStreak ? bumpStreak(next.streak) : next.streak,
        };
      });
      scheduleAutoPush();
    },
    [scheduleAutoPush]
  );

  const addPack = useCallback(
    (pack: StudyPack) => {
      mutateData(
        (prev) => ({
          ...prev,
          packs: [pack, ...prev.packs],
        }),
        false
      );
    },
    [mutateData]
  );

  const updatePack = useCallback(
    (pack: StudyPack) => {
      mutateData(
        (prev) => ({
          ...prev,
          packs: prev.packs.map((p) =>
            p.id === pack.id ? { ...pack, updatedAt: new Date().toISOString() } : p
          ),
        }),
        false
      );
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
            [packId]: {
              ...cur,
              completedLessonIds,
              lastStudiedAt: new Date().toISOString(),
            },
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
        const parsed = JSON.parse(rawJson) as AppData;
        if (!parsed || !Array.isArray(parsed.packs)) {
          return { ok: false, message: 'File JSON không đúng định dạng sao lưu.' };
        }
        const merged = mergeAppData(parsed, dataRef.current);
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

  return {
    data,
    syncConfig,
    syncStatus,
    syncError,
    lastSyncedAt,
    isSyncConfigured: isConfigValid(syncConfig),
    addPack,
    updatePack,
    deletePack,
    toggleLessonComplete,
    rateFlashcard,
    recordQuizAttempt,
    pullNow,
    pushNow,
    updateSyncConfig,
    exportJson,
    importJson,
  };
}
