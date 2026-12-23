import { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { playChime } from '../utils/soundEffects';

export const FOCUS_DURATION_SEC = 25 * 60;
export const BREAK_DURATION_SEC = 5 * 60;

interface UseWellnessTimersOptions {
  waterReminderMinutes: number;
  enabled: boolean;
  onLogStudyMinute: (incrementPomodoro?: boolean) => void;
  onAddWater: () => void;
}

export function useWellnessTimers({
  waterReminderMinutes,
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

  // Sync water interval when setting changes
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

  // Water reminder tick (only when unlocked inside app)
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
            // ignore notification errors
          }
          return safeWaterSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [enabled, showWaterReminder, safeWaterSec]);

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
    requestNotificationPermission,
  };
}
