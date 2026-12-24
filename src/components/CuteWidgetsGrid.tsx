import { memo, useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Droplets,
  Film,
  Heart,
  HeartPulse,
  MapPin,
  Moon,
  Music2,
  Pause,
  PawPrint,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Trash2,
  Volume2,
} from 'lucide-react';
import { AmbientSoundEngine, type AmbientSoundType } from '../utils/soundEffects';
import { FOCUS_DURATION_SEC } from '../hooks/useWellnessTimers';
import { formatMMSS } from './Overlays';
import { LiveCountdown } from './LiveCountdown';
import { PetSprite } from './PetSprite';
import { todayKey } from '../hooks/useStudyStore';
import { haversineKm } from '../utils/geo';
import { computeEffectivePetStats, createDefaultSharedPet, getPetLevelInfo, getPetMood } from '../utils/petEngine';
import { formatLitersVi, getCycleDayInfo } from '../utils/cycleEngine';
import type {
  CoupleMeta,
  CycleHealthData,
  DailyWellness,
  PartnerLocation,
  PartnerStatus,
  ScheduleItem,
  SharedPetState,
  SleepSessionRecord,
  TodoItem,
  TogetherRoom,
  UserRole,
} from '../types/study';

interface CuteWidgetsGridProps {
  role: UserRole;
  pomoMode: 'focus' | 'break';
  secondsLeft: number;
  isRunning: boolean;
  todayPomodoros: number;
  onTogglePomo: () => void;
  onResetPomo: () => void;
  wellnessToday: DailyWellness;
  waterDeadlineMs: number;
  waterReminderMinutes: number;
  onAddWater: () => void;
  onChangeWaterInterval: (mins: number) => void;
  onTestWaterReminder: () => void;
  onRequestNotifPerm: () => void;
  coupleMeta: CoupleMeta;
  partnerStatuses: { nhi: PartnerStatus; phuc: PartnerStatus };
  onSetMood: (mood: string) => void;
  onUpdatePartnerStatus: (partner: UserRole, patch: Partial<PartnerStatus>) => void;
  onUpdateCoupleMeta: (partial: Partial<CoupleMeta>) => void;
  schedule: ScheduleItem[];
  todos: TodoItem[];
  onToggleSchedule: (id: string) => void;
  onQuickAddSchedule: (title: string) => void;
  onToggleTodo: (id: string) => void;
  onQuickAddTodo: (title: string) => void;
  locations: { nhi?: PartnerLocation; phuc?: PartnerLocation };
  togetherRoom: TogetherRoom;
  cycleHealth: CycleHealthData;
  sharedPet?: SharedPetState;
  sleepLogs?: SleepSessionRecord[];
  liteMode?: boolean;
  onOpenStats: () => void;
  onOpenTogether: () => void;
  onOpenLocation: () => void;
  onOpenLove: () => void;
  onOpenHealth: (tab?: 'overview' | 'log') => void;
  onOpenPet: () => void;
  onOpenSleep: () => void;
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

export const CuteWidgetsGrid = memo(function CuteWidgetsGrid({
  role,
  pomoMode,
  secondsLeft,
  isRunning,
  todayPomodoros,
  onTogglePomo,
  onResetPomo,
  wellnessToday,
  waterDeadlineMs,
  waterReminderMinutes,
  onAddWater,
  onChangeWaterInterval,
  onTestWaterReminder,
  onRequestNotifPerm,
  coupleMeta,
  partnerStatuses,
  onSetMood,
  onUpdatePartnerStatus,
  onUpdateCoupleMeta,
  schedule,
  todos,
  onToggleSchedule,
  onQuickAddSchedule,
  onToggleTodo,
  onQuickAddTodo,
  locations,
  togetherRoom,
  cycleHealth,
  sharedPet,
  sleepLogs = [],
  liteMode = false,
  onOpenStats,
  onOpenTogether,
  onOpenLocation,
  onOpenLove,
  onOpenHealth,
  onOpenPet,
  onOpenSleep,
}: CuteWidgetsGridProps) {
  const latestSleep = sleepLogs.find((s) => s.role === 'nhi') || sleepLogs[0] || null;
  const pet = sharedPet || createDefaultSharedPet();
  const petStats = computeEffectivePetStats(pet);
  const petLv = getPetLevelInfo(pet.xp, pet.adoptedAt);
  const petMood = getPetMood(petStats);
  const today = todayKey();
  const cycleToday = getCycleDayInfo(today, cycleHealth.periods, cycleHealth.settings);
  const waterMlToday = cycleHealth.dailyLogs[today]?.waterMl ?? wellnessToday.waterCups * (cycleHealth.settings.waterCupMl || 250);
  const waterGoalMl = cycleHealth.settings.waterGoalMl || 2250;
  const canSeeCycle = role !== 'phuc' || cycleHealth.settings.shareCyclePhase;
  const jsDay = new Date().getDay();
  const vnDay = jsDay === 0 ? 7 : jsDay;

  const [editingAnniv, setEditingAnniv] = useState(false);
  const [statusInput, setStatusInput] = useState('');
  const [listMode, setListMode] = useState<'schedule' | 'todo'>('todo');
  const [quickTask, setQuickTask] = useState('');

  const engineRef = useRef<AmbientSoundEngine | null>(null);
  const [activeSound, setActiveSound] = useState<AmbientSoundType | null>(null);
  const [volume, setVolume] = useState(0.5);

  useEffect(() => {
    engineRef.current = new AmbientSoundEngine();
    return () => engineRef.current?.stop();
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

  const [showAddCd, setShowAddCd] = useState(false);
  const [cdTitle, setCdTitle] = useState('');
  const [cdDate, setCdDate] = useState('');
  const [cdEmoji, setCdEmoji] = useState('💖');

  const handleAddCountdown = () => {
    if (!cdTitle.trim() || !cdDate) return;
    onUpdateCoupleMeta({
      countdowns: [
        ...coupleMeta.countdowns,
        { id: `cd-${Date.now().toString(36)}`, title: cdTitle.trim(), targetDate: cdDate, emoji: cdEmoji },
      ],
    });
    setCdTitle('');
    setCdDate('');
    setShowAddCd(false);
  };

  const waterGoal = wellnessToday.waterGoal || 8;
  const waterPct = Math.min(100, Math.round((wellnessToday.waterCups / waterGoal) * 100));
  const daysTogether = Math.max(1, daysBetween(coupleMeta.anniversaryDate || '2026-11-16', today) + 1);
  const nextMilestone = Math.ceil(daysTogether / 100) * 100;
  const todayTasks = schedule.filter((s) => s.dayOfWeek === 0 || s.dayOfWeek === vnDay);
  const distanceKm =
    locations.nhi && locations.phuc ? haversineKm(locations.nhi, locations.phuc) : null;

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
              7 widget
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-rose-700/75">
            Chăm sóc sức khỏe, tập trung học bài & kết nối yêu thương Phúc ↔ Nhi 💕
          </p>
        </div>
        <button
          onClick={onOpenStats}
          className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
        >
          Mở Lịch & Todo đầy đủ
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full min-w-0">
        {/* WIDGET 1: POMODORO 25/5 */}
        <div className="cute-card p-4 sm:p-5 min-w-0 overflow-hidden bg-gradient-to-br from-white via-rose-50/60 to-orange-50/50 flex flex-col justify-between gap-3">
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
                Học đủ <strong>25 phút</strong> tự khóa nghỉ <strong>5 phút</strong> nha!
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={onTogglePomo}
                  className="cute-btn flex-1 inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold py-2 px-3 rounded-xl shadow-sm cursor-pointer"
                >
                  {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isRunning ? 'Dừng' : 'Bắt đầu'}
                </button>
                <button
                  onClick={onResetPomo}
                  className="cute-btn w-9 h-9 rounded-xl bg-white border border-pink-200 text-rose-500 flex items-center justify-center cursor-pointer"
                  title="Đặt lại 25:00"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* WIDGET 2: NHẮC UỐNG NƯỚC */}
        <div className="cute-card p-4 sm:p-5 min-w-0 overflow-hidden bg-gradient-to-br from-white via-sky-50/70 to-cyan-50/50 border-sky-200 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-sky-900 flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-sky-500 fill-sky-300" />
              Nhắc uống nước
            </span>
            <button
              onClick={onTestWaterReminder}
              className="inline-flex items-center gap-1 text-[10px] font-bold bg-sky-100 hover:bg-sky-200 text-sky-700 px-2 py-1 rounded-full cursor-pointer"
            >
              <Bell className="w-3 h-3" /> Thử nhắc
            </button>
          </div>

          <div className="flex items-center gap-4">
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
                Nhắc sau:{' '}
                <strong className="font-display text-sky-700">
                  <LiveCountdown deadlineMs={waterDeadlineMs} format="mmss" />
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
                  className="text-[11px] font-bold bg-white border border-sky-200 text-sky-700 rounded-xl px-2 py-2 cursor-pointer"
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

        {/* WIDGET 3: ĐẾM NGÀY YÊU (16/11/2026) & TRẠNG THÁI 2 ĐỨA */}
        <div className="cute-card p-4 sm:p-5 min-w-0 overflow-hidden bg-gradient-to-br from-white via-pink-50/75 to-fuchsia-50/50 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-rose-900 flex items-center gap-1.5">
              <Heart className="w-4 h-4 fill-rose-400 text-rose-400 animate-heartbeat" />
              Đếm ngày yêu (từ 16/11/2026)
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
            <input
              type="date"
              value={coupleMeta.anniversaryDate}
              onChange={(e) => onUpdateCoupleMeta({ anniversaryDate: e.target.value })}
              className="text-xs border border-pink-200 bg-white rounded-lg px-2 py-1"
            />
          )}

          {/* Dual Status mini strip */}
          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="bg-pink-50 border border-pink-100 rounded-xl px-2 py-1.5">
              <div className="font-bold text-pink-700">💖 Nhi: {partnerStatuses.nhi.mood}</div>
              <div className="text-rose-600/80 truncate">{partnerStatuses.nhi.statusText}</div>
            </div>
            <div className="bg-sky-50 border border-sky-100 rounded-xl px-2 py-1.5">
              <div className="font-bold text-sky-700">💙 Phúc: {partnerStatuses.phuc.mood}</div>
              <div className="text-sky-600/80 truncate">{partnerStatuses.phuc.statusText}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1">
            {MOODS.map((m) => (
              <button
                key={m}
                onClick={() => onSetMood(m)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer border ${
                  partnerStatuses[role].mood === m
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'bg-white text-rose-700 border-pink-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!statusInput.trim()) return;
              onUpdatePartnerStatus(role, { statusText: statusInput.trim() });
              setStatusInput('');
            }}
            className="flex gap-1"
          >
            <input
              type="text"
              value={statusInput}
              onChange={(e) => setStatusInput(e.target.value)}
              placeholder={`Cập nhật status ${role === 'nhi' ? 'Nhi' : 'Phúc'}...`}
              className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-white border border-pink-200 text-[11px] focus:outline-none"
            />
            <button
              type="submit"
              className="bg-pink-500 text-white text-[10px] font-bold px-2.5 rounded-lg cursor-pointer"
            >
              Đăng
            </button>
          </form>
        </div>

        {/* WIDGET 4: TODO & LỊCH HÔM NAY */}
        <div className="cute-card p-4 sm:p-5 min-w-0 overflow-hidden bg-gradient-to-br from-white via-violet-50/60 to-pink-50/40 border-purple-200 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-purple-100/70 p-0.5 rounded-full">
              <button
                onClick={() => setListMode('todo')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  listMode === 'todo' ? 'bg-white text-purple-700 shadow-sm' : 'text-purple-600/75'
                }`}
              >
                ✅ Todo
              </button>
              <button
                onClick={() => setListMode('schedule')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  listMode === 'schedule' ? 'bg-white text-purple-700 shadow-sm' : 'text-purple-600/75'
                }`}
              >
                <CalendarDays className="w-3 h-3 inline mr-0.5" />
                Lịch
              </button>
            </div>
            <button
              onClick={onOpenStats}
              className="text-[11px] font-bold text-purple-600 hover:underline cursor-pointer"
            >
              Sửa hết
            </button>
          </div>

          <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
            {listMode === 'todo' ? (
              todos.slice(0, 4).map((t) => (
                <button
                  key={t.id}
                  onClick={() => onToggleTodo(t.id)}
                  className={`w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer ${
                    t.done
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700 line-through'
                      : 'bg-white/90 border-purple-100 text-rose-900'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                      t.done ? 'bg-emerald-500 text-white' : 'border-2 border-purple-300'
                    }`}
                  >
                    {t.done && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span className="truncate flex-1 font-medium">{t.title}</span>
                </button>
              ))
            ) : (
              todayTasks.slice(0, 4).map((t) => {
                const done = t.doneDates.includes(today);
                return (
                  <button
                    key={t.id}
                    onClick={() => onToggleSchedule(t.id)}
                    className={`w-full flex items-center gap-2 text-left px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer ${
                      done
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 line-through'
                        : 'bg-white/90 border-purple-100 text-rose-900'
                    }`}
                  >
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
              if (listMode === 'todo') onQuickAddTodo(quickTask.trim());
              else onQuickAddSchedule(quickTask.trim());
              setQuickTask('');
            }}
            className="flex gap-1.5 mt-auto"
          >
            <input
              type="text"
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              placeholder={listMode === 'todo' ? '+ Thêm todo mới...' : '+ Thêm lịch hôm nay...'}
              className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs focus:outline-none"
            />
            <button
              type="submit"
              className="w-8 h-8 rounded-xl bg-purple-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* WIDGET 5: ÂM THANH TẬP TRUNG */}
        <div className="cute-card p-4 sm:p-5 min-w-0 overflow-hidden bg-gradient-to-br from-white via-emerald-50/60 to-teal-50/40 border-emerald-200 flex flex-col justify-between gap-3">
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
                  className={`cute-btn flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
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
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                engineRef.current?.setVolume(v);
              }}
              className="flex-1 accent-emerald-500 cursor-pointer"
            />
          </div>
        </div>

        {/* WIDGET 6: ĐẾM NGƯỢC SỰ KIỆN */}
        <div className="cute-card p-4 sm:p-5 min-w-0 overflow-hidden bg-gradient-to-br from-white via-amber-50/70 to-rose-50/40 border-amber-200 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-amber-900 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-500" />
              Đếm ngược sự kiện
            </span>
            <button
              onClick={() => setShowAddCd((s) => !s)}
              className="text-[11px] font-bold bg-amber-100 text-amber-700 px-2.5 py-0.5 rounded-full cursor-pointer"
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
                        onClick={() =>
                          onUpdateCoupleMeta({
                            countdowns: coupleMeta.countdowns.filter((c) => c.id !== cd.id),
                          })
                        }
                        className="opacity-0 group-hover:opacity-100 p-1 text-rose-300 hover:text-rose-500 cursor-pointer"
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

        {/* WIDGET 7: VỊ TRÍ, XEM CHUNG & HOẠT ĐỘNG NHANH */}
        <div className="cute-card p-4 sm:p-5 md:col-span-2 lg:col-span-3 min-w-0 max-w-full overflow-hidden bg-gradient-to-r from-sky-50/80 via-white to-pink-50/80 border-sky-200/80 grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
          <button
            onClick={onOpenLove}
            className="cute-btn w-full min-w-0 overflow-hidden flex items-center gap-3 text-left bg-white/90 hover:bg-rose-50/70 border border-rose-200 rounded-2xl p-3.5 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-rose-400" />
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="font-display font-bold text-sm text-rose-900 truncate">
                Hoạt động 2 đứa 💞
              </div>
              <p className="text-xs text-rose-700/85 truncate">
                Vòng quay • Coupon • Vẽ tranh • Q&A
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-rose-400 shrink-0" />
          </button>

          <button
            onClick={onOpenLocation}
            className="cute-btn w-full min-w-0 overflow-hidden flex items-center gap-3 text-left bg-white/90 hover:bg-sky-50/70 border border-sky-200 rounded-2xl p-3.5 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="font-display font-bold text-sm text-sky-900 truncate">
                Vị trí 2 đứa 📍
              </div>
              <p className="text-xs text-sky-700/85 truncate">
                {distanceKm !== null
                  ? distanceKm < 0.1
                    ? '🥰 Đang ở ngay cạnh nhau!'
                    : `💕 Cách nhau ${distanceKm.toFixed(2)} km`
                  : 'Chia sẻ GPS & xem bản đồ'}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-sky-400 shrink-0" />
          </button>

          <button
            onClick={onOpenTogether}
            className="cute-btn w-full min-w-0 overflow-hidden flex items-center gap-3 text-left bg-white/90 hover:bg-pink-50/70 border border-pink-200 rounded-2xl p-3.5 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 overflow-hidden">
              <div className="font-display font-bold text-sm text-rose-900 truncate">
                Xem chung • Nhạc 🎬
              </div>
              <p className="text-xs text-rose-700/85 truncate">
                {togetherRoom.currentTitle}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-pink-400 shrink-0" />
          </button>
        </div>

        {/* WIDGET 8: CHU KỲ & SỨC KHỎE NHANH */}
        <div className="cute-card p-4 sm:p-5 md:col-span-2 lg:col-span-3 min-w-0 overflow-hidden bg-gradient-to-r from-rose-50 via-white to-fuchsia-50/70 border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-400 to-pink-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <HeartPulse className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-sm sm:text-base text-rose-950">
                  Chu kỳ & Sức khỏe
                </span>
                {canSeeCycle && cycleToday.cycleDay ? (
                  <span className="text-[11px] font-bold bg-rose-100 text-rose-700 px-2.5 py-0.5 rounded-full">
                    Ngày chu kỳ {cycleToday.cycleDay} • {cycleToday.phaseEmoji} {cycleToday.phaseLabel}
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-rose-700/85 mt-0.5">
                {!canSeeCycle
                  ? 'Đang ở chế độ riêng tư của Nhi'
                  : cycleToday.isLate
                    ? `Trễ kỳ ${cycleToday.lateDays} ngày • Nước: ${formatLitersVi(waterMlToday)} / ${formatLitersVi(waterGoalMl)} L`
                    : cycleToday.daysUntilNextPeriod !== null && cycleToday.daysUntilNextPeriod > 0
                      ? `Còn ${cycleToday.daysUntilNextPeriod} ngày đến kỳ tiếp • Nước: ${formatLitersVi(waterMlToday)} / ${formatLitersVi(waterGoalMl)} L`
                      : `Nước hôm nay: ${formatLitersVi(waterMlToday)} / ${formatLitersVi(waterGoalMl)} L • Bấm để theo dõi chu kỳ & triệu chứng`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenHealth('log')}
              className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-rose-400 to-pink-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Ghi nhận
            </button>
            <button
              type="button"
              onClick={() => onOpenHealth('overview')}
              className="cute-btn inline-flex items-center gap-1 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
            >
              Mở Sức khỏe
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* WIDGET 9: NUÔI THÚ CƯNG CHUNG (TAMAGOTCHI) */}
        <div className="cute-card p-4 sm:p-5 md:col-span-2 lg:col-span-3 min-w-0 overflow-hidden bg-gradient-to-r from-amber-50/80 via-white to-pink-50/80 border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white border-2 border-pink-100 flex items-center justify-center shrink-0 overflow-hidden">
              <PetSprite
                species={pet.species}
                stage={petLv.stage.id}
                level={petLv.level}
                mood={petMood}
                accessory={pet.equippedAccessory}
                size="sm"
                liteMode={liteMode}
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-sm sm:text-base text-rose-950 flex items-center gap-1.5">
                  <PawPrint className="w-4 h-4 text-amber-500" />
                  Thú cưng chung: {pet.name}
                </span>
                <span className="text-[11px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                  Lv.{petLv.level} • {petLv.stage.title}
                </span>
              </div>
              <p className="text-xs text-rose-700/85 mt-0.5">
                No {petStats.hunger}% • Vui {petStats.happiness}% • Sạch {petStats.hygiene}% • {pet.coins} xu sao
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPet}
            className="cute-btn inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-amber-400 to-pink-400 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer shrink-0"
          >
            <PawPrint className="w-3.5 h-3.5" />
            Chăm bé ngay
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* WIDGET 10: GIẤC NGỦ (TRỢ NĂNG) & WIDGET SAMSUNG */}
        <div className="cute-card p-4 sm:p-5 md:col-span-2 lg:col-span-3 min-w-0 overflow-hidden bg-gradient-to-r from-indigo-50 via-white to-purple-50/75 border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Moon className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display font-bold text-sm sm:text-base text-indigo-950">
                  Giấc ngủ &amp; Widget Màn hình chính Samsung
                </span>
                {latestSleep && (
                  <span className="text-[11px] font-bold bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full">
                    Đêm qua: {Math.floor(latestSleep.durationMinutes / 60)}g {latestSleep.durationMinutes % 60}p
                  </span>
                )}
              </div>
              <p className="text-xs text-indigo-700/85 mt-0.5">
                Kết nối Trợ năng Android tự đo giờ ngủ/dậy &amp; ghim 3 Widget siêu nhẹ ra màn hình chính Samsung!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenSleep}
            className="cute-btn inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer shrink-0"
          >
            <Moon className="w-3.5 h-3.5" />
            Mở Giấc ngủ &amp; Widget
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
});
