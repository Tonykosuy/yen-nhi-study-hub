import { useCallback, useEffect, useRef, useState } from 'react';
import { fireConfetti } from '../utils/confetti';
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

  const safeWaterMs = Math.max(60, (waterReminderMinutes || 30) * 60) * 1000;
  const [waterDeadlineMs, setWaterDeadlineMs] = useState(() => Date.now() + safeWaterMs);
  const [showWaterReminder, setShowWaterReminder] = useState(false);

  // 6-hour photo reminder deadline (zero 1s/5s root re-renders!)
  const safePhotoMs = Math.max(1, photoReminderHours || 6) * 3600 * 1000;
  const [showPhotoReminder, setShowPhotoReminder] = useState(false);
  const [snoozedUntilMs, setSnoozedUntilMs] = useState<number>(0);
  const unlockedAtRef = useRef<number>(Date.now());
  const photoDeadlineMs = (lastPhotoTimestamp ?? unlockedAtRef.current) + safePhotoMs;

  useEffect(() => {
    setWaterDeadlineMs((prev) => {
      const maxDeadline = Date.now() + safeWaterMs;
      return prev > maxDeadline ? maxDeadline : prev;
    });
  }, [safeWaterMs]);

  // Pomodoro tick — ONLY runs when user explicitly starts Pomodoro
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (pomoMode === 'focus') {
            onLogStudyMinute(true);
            elapsedFocusSecRef.current = 0;
            playChime('break');
            fireConfetti({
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

  // Lightweight water deadline monitor (checks every 15s, zero idle re-renders!)
  useEffect(() => {
    if (!enabled || showWaterReminder) return;
    const check = () => {
      if (Date.now() >= waterDeadlineMs) {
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
        setWaterDeadlineMs(Date.now() + safeWaterMs);
      }
    };
    const timer = window.setInterval(check, 15000);
    return () => window.clearInterval(timer);
  }, [enabled, showWaterReminder, waterDeadlineMs, safeWaterMs]);

  // Lightweight 6-hour photo reminder monitor (checks every 30s, zero idle re-renders!)
  useEffect(() => {
    if (!enabled) return;
    const check = () => {
      const now = Date.now();
      if (
        !showPhotoReminder &&
        !isBreakLocked &&
        now >= photoDeadlineMs &&
        now >= snoozedUntilMs
      ) {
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
    const t = window.setInterval(check, 30000);
    return () => window.clearInterval(t);
  }, [
    enabled,
    lastPhotoTimestamp,
    photoDeadlineMs,
    showPhotoReminder,
    isBreakLocked,
    snoozedUntilMs,
    photoReminderHours,
  ]);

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
    setWaterDeadlineMs(Date.now() + safeWaterMs);
  }, [onAddWater, safeWaterMs]);

  const snoozeWaterReminder = useCallback(() => {
    setShowWaterReminder(false);
    setWaterDeadlineMs(Date.now() + 10 * 60 * 1000);
  }, []);

  const triggerWaterReminderNow = useCallback(() => {
    playChime('water');
    setShowWaterReminder(true);
  }, []);

  const snoozePhotoReminder = useCallback(() => {
    setShowPhotoReminder(false);
    setSnoozedUntilMs(Date.now() + 30 * 60 * 1000);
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
    waterDeadlineMs,
    showWaterReminder,
    drinkWaterNow,
    snoozeWaterReminder,
    triggerWaterReminderNow,
    photoDeadlineMs,
    showPhotoReminder,
    snoozePhotoReminder,
    dismissPhotoReminder,
    triggerPhotoReminderNow,
    requestNotificationPermission,
  };
}
