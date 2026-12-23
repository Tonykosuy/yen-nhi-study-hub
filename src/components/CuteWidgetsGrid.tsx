import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  Clock,
  Droplets,
  Heart,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  ChevronRight,
  Settings2,
} from 'lucide-react';
import { AmbientSoundEngine, type AmbientSoundType } from '../utils/soundEffects';
import { FOCUS_DURATION_SEC } from '../hooks/useWellnessTimers';
import { formatMMSS } from './Overlays';
import { todayKey } from '../hooks/useStudyStore';
import type { CoupleMeta, DailyWellness, ScheduleItem } from '../types/study';

interface CuteWidgetsGridProps {
  // Pomodoro
  pomoMode: 'focus' | 'break';
  secondsLeft: number;
  isRunning: boolean;
  todayPomodoros: number;
  onTogglePomo: () => void;
  onResetPomo: () => void;
  // Water
  wellnessToday: DailyWellness;
  secondsUntilWater: number;
  waterReminderMinutes: number;
  onAddWater: () => void;
  onChangeWaterInterval: (mins: number) => void;
  onTestWaterReminder: () => void;
  onRequestNotifPerm: () => void;
  // Mood & Anniversary
  coupleMeta: CoupleMeta;
  onSetMood: (mood: string) => void;
  onUpdateCoupleMeta: (partial: Partial<CoupleMeta>) => void;
  // Schedule
  schedule: ScheduleItem[];
  onToggleSchedule: (id: string) => void;
  onQuickAddSchedule: (title: string) => void;
  onOpenStats: () => void;
}

const MOODS = ['😊 Vui', '🔥 Cháy', '🥺 Mệt', '😴 Buồn ngủ', '🥰 Nhớ anh'];

const SOUND_OPTIONS: { id: AmbientSoundType; label: string; emoji: string }[] = [
  { id: 'rain', label: 'Mưa rơi', emoji: '🌧️' },
  { id: 'cafe', label: 'Cafe ấm', emoji: '☕' },
  { id: 'waves', label: 'Sóng biển', emoji: '🌊' },
  { id: 'chimes', label: 'Chuông gió', emoji: '🔔' },
];

function daysBetween(fromDateStr: string, toDateStr: string): number {
  const from = new Date(`${fromDateStr}T00:00:00`);
  const to = new Date(`${toDateStr}T00:00:00`);
  return Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

export function CuteWidgetsGrid({
  pomoMode,
  secondsLeft,
  isRunning,
  todayPomodoros,
  onTogglePomo,
  onResetPomo,
  wellnessToday,
  secondsUntilWater,
  waterReminderMinutes,
  onAddWater,
  onChangeWaterInterval,
  onTestWaterReminder,
  onRequestNotifPerm,
  coupleMeta,
  onSetMood,
  onUpdateCoupleMeta,
  schedule,
  onToggleSchedule,
  onQuickAddSchedule,
  onOpenStats,
}: CuteWidgetsGridProps) {
  const today = todayKey();
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const vnDay = jsDay === 0 ? 7 : jsDay; // 1=Mon..7=Sun

  // Edit anniversary date
  const [editingAnniv, setEditingAnniv] = useState(false);

  // Quick add schedule
  const [quickTask, setQuickTask] = useState('');

  // Ambient sound engine
  const engineRef = useRef<AmbientSoundEngine | null>(null);
  const [activeSound, setActiveSound] = useState<AmbientSoundType | null>(null);
  const [volume, setVolume] = useState(0.5);

  useEffect(() => {
    engineRef.current = new AmbientSoundEngine();
    return () => {
      engineRef.current?.stop();
    };
  }, []);

  const toggleSound = (id: AmbientSoundType) => {
    if (!engineRef.current) return;
    if (activeSound === id) {
      engineRef.current.stop();
      setActiveSound(null);
    } else {
      engineRef.current.start(id, volume);
      setActiveSound(id);
    }
  };

  const handleVolumeChange = (v: number) => {
    setVolume(v);
    engineRef.current?.setVolume(v);
  };

  // Add countdown
  const [showAddCd, setShowAddCd] = useState(false);
  const [cdTitle, setCdTitle] = useState('');
  const [cdDate, setCdDate] = useState('');
  const [cdEmoji, setCdEmoji] = useState('💖');

  const handleAddCountdown = () => {
    if (!cdTitle.trim() || !cdDate) return;
    const next = [
      ...coupleMeta.countdowns,
      { id: `cd-${Date.now().toString(36)}`, title: cdTitle.trim(), targetDate: cdDate, emoji: cdEmoji },
    ];
    onUpdateCoupleMeta({ countdowns: next });
    setCdTitle('');
    setCdDate('');
    setShowAddCd(false);
  };

  const handleDeleteCountdown = (id: string) => {
    onUpdateCoupleMeta({ countdowns: coupleMeta.countdowns.filter((c) => c.id !== id) });
  };

  // Derived metrics
  const waterGoal = wellnessToday.waterGoal || 8;
  const waterPct = Math.min(100, Math.round((wellnessToday.waterCups / waterGoal) * 100));
  const daysTogether = Math.max(0, daysBetween(coupleMeta.anniversaryDate || today, today) + 1);
  const nextMilestone = Math.ceil(daysTogether / 100) * 100;
  const todayTasks = schedule.filter((s) => s.dayOfWeek === 0 || s.dayOfWeek === vnDay);

  // SVG Pomodoro circle
  const totalSec = pomoMode === 'focus' ? FOCUS_DURATION_SEC : 5 * 60;
  const progress = Math.max(0, Math.min(1, (totalSec - secondsLeft) / totalSec));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-bold text-rose-900 flex items-center gap-2">
            <span>Góc tiện ích nhỏ xinh</span>
            <span className="text-sm font-bold bg-pink-100 text-pink-600 px-2.5 py-0.5 rounded-full">
              6 widget
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-rose-700/75">
            Chăm sóc sức khỏe, tập trung học bài & giữ lửa yêu thương mỗi ngày 💕
          </p>
        </div>
        <button
          onClick={onOpenStats}
          className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
        >
          Xem thống kê chi tiết
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* WIDGET 1: POMODORO 25/5 */}
        <div className="cute-card p-5 bg-gradient-to-br from-white via-rose-50/60 to-orange-50/50 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-rose-900 flex items-center gap-1.5">
              <span>🍅</span> Pomodoro 25/5
            </span>
            <span className="text-[11px] font-bold bg-orange-100 text-orange-700 px-2.5 py-0.5 rounded-full">
              Hôm nay: {todayPomodoros} phiên
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r={radius} stroke="#ffe4ec" strokeWidth="8" fill="none" />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  stroke={pomoMode === 'focus' ? '#f43f5e' : '#38bdf8'}
                  strokeWidth="8"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute text-center">
                <div className="font-display font-bold text-lg text-rose-900 leading-none">
                  {formatMMSS(secondsLeft)}
                </div>
                <div className="text-[9px] font-bold text-rose-400 uppercase mt-0.5">
                  {pomoMode === 'focus' ? 'Tập trung' : 'Nghỉ ngơi'}
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-2.5">
              <p className="text-[11px] text-rose-700/85 leading-snug">
                Cứ đủ <strong>25 phút</strong> web sẽ tự khóa nghỉ <strong>5 phút</strong> để em bé đỡ mệt!
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={onTogglePomo}
                  className="cute-btn flex-1 inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold py-2 px-3 rounded-xl shadow-sm cursor-pointer"
                >
                  {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isRunning ? 'Tạm dừng' : 'Bắt đầu'}
                </button>
                <button
                  onClick={onResetPomo}
                  className="cute-btn w-9 h-9 rounded-xl bg-white border border-pink-200 text-rose-500 flex items-center justify-center cursor-pointer hover:bg-pink-50"
                  title="Đặt lại 25:00"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* WIDGET 2: NHẮC UỐNG NƯỚC */}
        <div className="cute-card p-5 bg-gradient-to-br from-white via-sky-50/70 to-cyan-50/50 border-sky-200 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-sky-900 flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-sky-500 fill-sky-300" />
              Nhắc uống nước
            </span>
            <button
              onClick={onTestWaterReminder}
              className="inline-flex items-center gap-1 text-[10px] font-bold bg-sky-100 hover:bg-sky-200 text-sky-700 px-2 py-1 rounded-full cursor-pointer"
              title="Bấm thử chuông nhắc uống nước"
            >
              <Bell className="w-3 h-3" /> Thử nhắc
            </button>
          </div>

          <div className="flex items-center gap-4">
            {/* Animated bottle / cup */}
            <div className="relative w-14 h-24 rounded-2xl border-2 border-sky-300 bg-white overflow-hidden shrink-0 shadow-inner">
              <div
                className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-sky-400 via-cyan-300 to-sky-200 transition-all duration-700"
                style={{ height: `${waterPct}%` }}
              />
              <div className="relative z-10 h-full flex flex-col items-center justify-center text-sky-900">
                <span className="font-display font-bold text-lg leading-none">
                  {wellnessToday.waterCups}
                </span>
                <span className="text-[10px] font-bold opacity-75">/{waterGoal}</span>
              </div>
            </div>

            <div className="flex-1 space-y-2">
              <div className="text-[11px] text-sky-800/85">
                Nhắc tiếp theo sau:{' '}
                <strong className="font-display text-sky-700">
                  {formatMMSS(secondsUntilWater)}
                </strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onAddWater}
                  className="cute-btn flex-1 bg-gradient-to-r from-sky-400 to-cyan-400 text-white text-xs font-bold py-2 px-3 rounded-xl shadow-sm cursor-pointer"
                >
                  +1 ly 💧
                </button>
                <select
                  value={waterReminderMinutes}
                  onChange={(e) => {
                    onChangeWaterInterval(Number(e.target.value));
                    onRequestNotifPerm();
                  }}
                  className="text-[11px] font-bold bg-white border border-sky-200 text-sky-700 rounded-xl px-2 py-2 cursor-pointer focus:outline-none"
                  title="Tần suất nhắc uống nước"
                >
                  <option value={20}>20p</option>
                  <option value={30}>30p</option>
                  <option value={45}>45p</option>
                  <option value={60}>60p</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* WIDGET 3: ĐẾM NGÀY YÊU & TÂM TRẠNG */}
        <div className="cute-card p-5 bg-gradient-to-br from-white via-pink-50/70 to-fuchsia-50/50 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-rose-900 flex items-center gap-1.5">
              <Heart className="w-4 h-4 fill-rose-400 text-rose-400 animate-heartbeat" />
              Đếm ngày yêu & Mood
            </span>
            <button
              onClick={() => setEditingAnniv((e) => !e)}
              className="p-1 text-rose-400 hover:text-rose-600 cursor-pointer"
              title="Sửa ngày kỷ niệm"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="font-display font-bold text-3xl text-rose-600">
                {daysTogether}
              </span>
              <span className="text-xs font-bold text-rose-500 ml-1">ngày bên nhau</span>
            </div>
            <span className="text-[10px] font-bold bg-pink-100 text-pink-600 px-2.5 py-0.5 rounded-full">
              Mốc {nextMilestone} ngày
            </span>
          </div>

          {editingAnniv && (
            <div className="flex items-center gap-2 bg-white rounded-xl p-2 border border-pink-200">
              <span className="text-[11px] font-bold text-rose-700 shrink-0">Ngày bắt đầu:</span>
              <input
                type="date"
                value={coupleMeta.anniversaryDate}
                onChange={(e) => onUpdateCoupleMeta({ anniversaryDate: e.target.value })}
                className="text-xs border border-pink-100 rounded-lg px-2 py-1 flex-1"
              />
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {MOODS.map((m) => {
              const active = wellnessToday.mood === m;
              return (
                <button
                  key={m}
                  onClick={() => onSetMood(m)}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer border transition-all ${
                    active
                      ? 'bg-rose-500 text-white border-rose-500 scale-105'
                      : 'bg-white/90 text-rose-700 border-pink-200 hover:bg-pink-50'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        {/* WIDGET 4: LỊCH HỌC HÔM NAY */}
        <div className="cute-card p-5 bg-gradient-to-br from-white via-violet-50/60 to-pink-50/40 border-purple-200 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-purple-900 flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-purple-500" />
              Lịch học hôm nay
            </span>
            <button
              onClick={onOpenStats}
              className="text-[11px] font-bold text-purple-600 hover:underline cursor-pointer"
            >
              Quản lý
            </button>
          </div>

          <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
            {todayTasks.length === 0 ? (
              <p className="text-xs text-purple-600/70 italic py-2">
                Chưa có lịch hôm nay — thêm nhanh bên dưới nha!
              </p>
            ) : (
              todayTasks.slice(0, 4).map((t) => {
                const done = t.doneDates.includes(today);
                return (
                  <button
                    key={t.id}
                    onClick={() => onToggleSchedule(t.id)}
                    className={`w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-all ${
                      done
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 line-through'
                        : 'bg-white/90 border-purple-100 text-rose-900 hover:bg-purple-50/50'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                        done ? 'bg-emerald-500 text-white' : 'border-2 border-purple-300'
                      }`}
                    >
                      {done && <Check className="w-2.5 h-2.5" />}
                    </span>
                    <span className="font-bold text-purple-600 shrink-0 text-[10px]">
                      {t.time}
                    </span>
                    <span className="truncate flex-1 font-medium">{t.title}</span>
                  </button>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickTask.trim()) return;
              onQuickAddSchedule(quickTask.trim());
              setQuickTask('');
            }}
            className="flex gap-1.5 mt-auto"
          >
            <input
              type="text"
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              placeholder="+ Thêm việc hôm nay..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border border-purple-200 focus:border-purple-400 focus:outline-none text-xs"
            />
            <button
              type="submit"
              className="w-8 h-8 rounded-xl bg-purple-500 text-white flex items-center justify-center shrink-0 cursor-pointer hover:bg-purple-600"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* WIDGET 5: ÂM THANH TẬP TRUNG */}
        <div className="cute-card p-5 bg-gradient-to-br from-white via-emerald-50/60 to-teal-50/40 border-emerald-200 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-emerald-900 flex items-center gap-1.5">
              <Music2 className="w-4 h-4 text-emerald-500" />
              Âm thanh tập trung
            </span>
            {activeSound && (
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                Đang phát
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {SOUND_OPTIONS.map((opt) => {
              const active = activeSound === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => toggleSound(opt.id)}
                  className={`cute-btn flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                    active
                      ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                      : 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50'
                  }`}
                >
                  <span>{opt.emoji}</span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="flex-1 accent-emerald-500 cursor-pointer"
            />
          </div>
        </div>

        {/* WIDGET 6: ĐẾM NGƯỢC NGÀY QUAN TRỌNG */}
        <div className="cute-card p-5 bg-gradient-to-br from-white via-amber-50/70 to-rose-50/40 border-amber-200 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-amber-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-500" />
              Đếm ngược sự kiện
            </span>
            <button
              onClick={() => setShowAddCd((s) => !s)}
              className="text-[11px] font-bold bg-amber-100 hover:bg-amber-200 text-amber-700 px-2.5 py-0.5 rounded-full cursor-pointer"
            >
              {showAddCd ? 'Đóng' : '+ Thêm'}
            </button>
          </div>

          {showAddCd ? (
            <div className="space-y-2 bg-white/90 rounded-xl p-2.5 border border-amber-200">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={cdEmoji}
                  onChange={(e) => setCdEmoji(e.target.value)}
                  className="w-10 text-center border border-amber-200 rounded-lg text-sm"
                />
                <input
                  type="text"
                  value={cdTitle}
                  onChange={(e) => setCdTitle(e.target.value)}
                  placeholder="Vd: Thi cuối kỳ..."
                  className="flex-1 min-w-0 px-2.5 py-1.5 border border-amber-200 rounded-lg text-xs"
                />
              </div>
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={cdDate}
                  onChange={(e) => setCdDate(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 border border-amber-200 rounded-lg text-xs"
                />
                <button
                  onClick={handleAddCountdown}
                  className="bg-amber-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                >
                  Lưu
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2 max-h-28 overflow-y-auto pr-1">
              {coupleMeta.countdowns.map((cd) => {
                const left = daysBetween(today, cd.targetDate);
                return (
                  <div
                    key={cd.id}
                    className="flex items-center justify-between gap-2 bg-white/90 border border-amber-100 rounded-xl px-3 py-2 group"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="text-base">{cd.emoji}</span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-rose-900 truncate">{cd.title}</div>
                        <div className="text-[10px] text-amber-700/75">{cd.targetDate}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-xs font-display font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                        {left > 0 ? `${left} ngày` : left === 0 ? 'Hôm nay!' : 'Đã qua'}
                      </span>
                      <button
                        onClick={() => handleDeleteCountdown(cd.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-rose-300 hover:text-rose-500 transition-opacity cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
