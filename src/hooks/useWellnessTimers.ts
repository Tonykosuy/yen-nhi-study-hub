import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { playChime } from '../utils/soundEffects';

export const FOCUS_DURATION_SEC = 25 * 60;
export const BREAK_DURATION_SEC = 5 * 60;

interface UseWellnessTimersOptions {
  waterReminderMinutes: number;
  photoReminderHours: number;
  lastPhotoTimestamp: number | null;
  enabled: boolean;
  onLogStudyMinute: (incrementPomodoro?: boolean) => void;
  onAddWater: () => void;
}

export function useWellnessTimers({
  waterReminderMinutes,
  photoReminderHours,
  lastPhotoTimestamp,
  enabled,
  onLogStudyMinute,
  onAddWater,
}: UseWellnessTimersOptions) {
  const [pomoMode, setPomoMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_DURATION_SEC);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreakLocked, setIsBreakLocked] = useState(false);
  const elapsedFocusSecRef = useRef(0);

  const safeWaterSec = Math.max(60, (waterReminderMinutes || 30) * 60);
  const [secondsUntilWater, setSecondsUntilWater] = useState(safeWaterSec);
  const [showWaterReminder, setShowWaterReminder] = useState(false);

  // 6-hour photo reminder
  const safePhotoMs = Math.max(1, photoReminderHours || 6) * 3600 * 1000;
  const [showPhotoReminder, setShowPhotoReminder] = useState(false);
  const [snoozedUntilMs, setSnoozedUntilMs] = useState<number>(0);
  const [secondsUntilPhoto, setSecondsUntilPhoto] = useState<number>(() => {
    if (!lastPhotoTimestamp) return Math.round(safePhotoMs / 1000);
    return Math.max(0, Math.round((safePhotoMs - (Date.now() - lastPhotoTimestamp)) / 1000));
  });
  const unlockedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    setSecondsUntilWater((prev) => Math.min(prev, safeWaterSec) || safeWaterSec);
  }, [safeWaterSec]);

  // Pomodoro tick
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (pomoMode === 'focus') {
            onLogStudyMinute(true);
            elapsedFocusSecRef.current = 0;
            playChime('break');
            confetti({
              particleCount: 65,
              spread: 60,
              origin: { y: 0.55 },
              colors: ['#f472b6', '#60a5fa', '#fde047', '#34d399'],
            });
            setPomoMode('break');
            setIsBreakLocked(true);
            return BREAK_DURATION_SEC;
          } else {
            playChime('success');
            setPomoMode('focus');
            setIsBreakLocked(false);
            setIsRunning(false);
            return FOCUS_DURATION_SEC;
          }
        }
        return prev - 1;
      });

      if (pomoMode === 'focus') {
        elapsedFocusSecRef.current += 1;
        if (elapsedFocusSecRef.current >= 60) {
          elapsedFocusSecRef.current = 0;
          onLogStudyMinute(false);
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, pomoMode, onLogStudyMinute]);

  // Water reminder tick
  useEffect(() => {
    if (!enabled || showWaterReminder) return;
    const timer = window.setInterval(() => {
      setSecondsUntilWater((prev) => {
        if (prev <= 1) {
          playChime('water');
          setShowWaterReminder(true);
          try {
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('💧 Tới giờ uống nước rồi Yến Nhi ơi!', {
                body: 'Uống 1 ly nước cho da xinh & não tỉnh táo nha 💖',
              });
            }
          } catch {
            // ignore
          }
          return safeWaterSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [enabled, showWaterReminder, safeWaterSec]);

  // 6-hour photo reminder monitor
  useEffect(() => {
    if (!enabled) return;
    const check = () => {
      const now = Date.now();
      const baseTs = lastPhotoTimestamp ?? unlockedAtRef.current;
      const elapsed = now - baseTs;
      const remainingSec = Math.max(0, Math.round((safePhotoMs - elapsed) / 1000));
      setSecondsUntilPhoto(remainingSec);

      if (
        !showPhotoReminder &&
        !isBreakLocked &&
        remainingSec === 0 &&
        now >= snoozedUntilMs
      ) {
        // Avoid colliding in the first 15s right after app unlock if no photo existed yet
        if (lastPhotoTimestamp !== null || now - unlockedAtRef.current > 15000) {
          playChime('message');
          setShowPhotoReminder(true);
          try {
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`📸 Đã ${photoReminderHours || 6} tiếng chưa gửi ảnh!`, {
                body: 'Gửi 1 tấm ảnh dễ thương cho người yêu đỡ nhớ đi nè 💖',
              });
            }
          } catch {
            // ignore
          }
        }
      }
    };
    check();
    const t = window.setInterval(check, 5000);
    return () => window.clearInterval(t);
  }, [enabled, lastPhotoTimestamp, safePhotoMs, showPhotoReminder, isBreakLocked, snoozedUntilMs, photoReminderHours]);

  const togglePomodoro = useCallback(() => {
    if (isBreakLocked) return;
    setIsRunning((r) => !r);
  }, [isBreakLocked]);

  const resetPomodoro = useCallback(() => {
    if (isBreakLocked) return;
    setIsRunning(false);
    elapsedFocusSecRef.current = 0;
    setPomoMode('focus');
    setSecondsLeft(FOCUS_DURATION_SEC);
  }, [isBreakLocked]);

  const unlockBreakEarly = useCallback(() => {
    setIsBreakLocked(false);
    setIsRunning(false);
    setPomoMode('focus');
    setSecondsLeft(FOCUS_DURATION_SEC);
  }, []);

  const drinkWaterNow = useCallback(() => {
    onAddWater();
    playChime('success');
    setShowWaterReminder(false);
    setSecondsUntilWater(safeWaterSec);
  }, [onAddWater, safeWaterSec]);

  const snoozeWaterReminder = useCallback(() => {
    setShowWaterReminder(false);
    setSecondsUntilWater(10 * 60);
  }, []);

  const triggerWaterReminderNow = useCallback(() => {
    playChime('water');
    setShowWaterReminder(true);
  }, []);

  const snoozePhotoReminder = useCallback(() => {
    setShowPhotoReminder(false);
    setSnoozedUntilMs(Date.now() + 30 * 60 * 1000); // 30 mins
  }, []);

  const dismissPhotoReminder = useCallback(() => {
    setShowPhotoReminder(false);
    setSnoozedUntilMs(Date.now() + 10 * 60 * 1000);
  }, []);

  const triggerPhotoReminderNow = useCallback(() => {
    playChime('message');
    setShowPhotoReminder(true);
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    try {
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    } catch {
      // ignore
    }
  }, []);

  return {
    pomoMode,
    secondsLeft,
    isRunning,
    isBreakLocked,
    togglePomodoro,
    resetPomodoro,
    unlockBreakEarly,
    secondsUntilWater,
    showWaterReminder,
    drinkWaterNow,
    snoozeWaterReminder,
    triggerWaterReminderNow,
    secondsUntilPhoto,
    showPhotoReminder,
    snoozePhotoReminder,
    dismissPhotoReminder,
    triggerPhotoReminderNow,
    requestNotificationPermission,
  };
}
