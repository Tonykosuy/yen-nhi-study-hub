import { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Camera,
  Check,
  Clock,
  Flame,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import { THEME_STYLES } from '../data/themes';
import { todayKey } from '../hooks/useStudyStore';
import type { AppData, CheckInRecord, ScheduleItem, ThemeColor } from '../types/study';

interface StudyStatsScheduleProps {
  data: AppData;
  onLogManualMinutes: (mins: number) => void;
  onChangeDailyGoal: (mins: number) => void;
  onAddSchedule: (item: Omit<ScheduleItem, 'id' | 'doneDates'>) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
  onOpenCheckInModal: () => void;
}

const DAY_TABS = [
  { id: 0, label: 'Hằng ngày' },
  { id: 1, label: 'T2' },
  { id: 2, label: 'T3' },
  { id: 3, label: 'T4' },
  { id: 4, label: 'T5' },
  { id: 5, label: 'T6' },
  { id: 6, label: 'T7' },
  { id: 7, label: 'CN' },
];

function shortDayLabel(date: Date): string {
  const map = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  return map[date.getDay()];
}

export function StudyStatsSchedule({
  data,
  onLogManualMinutes,
  onChangeDailyGoal,
  onAddSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  onOpenCheckInModal,
}: StudyStatsScheduleProps) {
  const today = todayKey();
  const goal = data.coupleMeta.dailyGoalMinutes || 60;

  // Schedule form state
  const [dayFilter, setDayFilter] = useState<number>(0);
  const [newTime, setNewTime] = useState('19:30');
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newColor, setNewColor] = useState<ThemeColor>('pink');

  // Album lightbox
  const [activePhoto, setActivePhoto] = useState<CheckInRecord | null>(null);

  const last7Days = useMemo(() => {
    const arr: { key: string; label: string; dayNum: string; minutes: number; pomodoros: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = todayKey(d);
      const log = data.studyLogs[k] || { minutes: 0, pomodoroCount: 0 };
      arr.push({
        key: k,
        label: shortDayLabel(d),
        dayNum: `${d.getDate()}/${d.getMonth() + 1}`,
        minutes: log.minutes,
        pomodoros: log.pomodoroCount,
      });
    }
    return arr;
  }, [data.studyLogs]);

  const last28Days = useMemo(() => {
    const arr: { key: string; dateStr: string; minutes: number }[] = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = todayKey(d);
      arr.push({
        key: k,
        dateStr: `${d.getDate()}/${d.getMonth() + 1}`,
        minutes: data.studyLogs[k]?.minutes || 0,
      });
    }
    return arr;
  }, [data.studyLogs]);

  const todayLog = data.studyLogs[today] || { minutes: 0, pomodoroCount: 0 };
  const weekTotal = last7Days.reduce((s, d) => s + d.minutes, 0);
  const weekPomodoros = last7Days.reduce((s, d) => s + d.pomodoros, 0);
  const maxBar = Math.max(goal, ...last7Days.map((d) => d.minutes), 30);

  const filteredSchedule = useMemo(() => {
    return data.schedule
      .filter((s) => s.dayOfWeek === dayFilter || (dayFilter !== 0 && s.dayOfWeek === 0))
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [data.schedule, dayFilter]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddSchedule({
      dayOfWeek: dayFilter,
      time: newTime || '19:30',
      title: newTitle.trim(),
      subject: newSubject.trim() || 'Ôn tập',
      color: newColor,
    });
    setNewTitle('');
    setNewSubject('');
  };

  const heatColor = (mins: number) => {
    if (mins <= 0) return 'bg-pink-50 border-pink-100';
    if (mins < goal * 0.35) return 'bg-pink-200 border-pink-200';
    if (mins < goal * 0.75) return 'bg-pink-300 border-pink-300';
    if (mins < goal) return 'bg-rose-400 border-rose-400';
    return 'bg-rose-500 border-rose-500';
  };

  return (
    <div className="space-y-6 pb-24 md:pb-12">
      {/* Header */}
      <section className="cute-card p-6 bg-gradient-to-br from-white via-pink-50/70 to-sky-50/50 flex flex-col sm:flex-row items-center gap-5">
        <img
          src={assetUrl(STICKERS.trophy)}
          alt="Thống kê học tập"
          className="w-24 h-24 object-contain sticker-img shrink-0 animate-float"
        />
        <div className="text-center sm:text-left flex-1 space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-rose-900">
            Thống Kê Học Tập & Lịch Trình 📊
          </h1>
          <p className="text-sm text-rose-700/80">
            Theo dõi thời gian học mỗi ngày, sắp xếp lịch ôn tập và xem lại album ảnh check-in siêu dễ thương của em bé!
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
          <button
            onClick={() => onLogManualMinutes(15)}
            className="cute-btn bg-white hover:bg-pink-50 border-2 border-pink-200 text-rose-700 text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
          >
            +15p học
          </button>
          <button
            onClick={() => onLogManualMinutes(30)}
            className="cute-btn bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm cursor-pointer"
          >
            +30p học
          </button>
        </div>
      </section>

      {/* Top Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="cute-card p-4 bg-white">
          <div className="text-xs font-bold text-rose-500 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Hôm nay
          </div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-rose-900 mt-1">
            {todayLog.minutes} <span className="text-sm text-rose-400">/ {goal}p</span>
          </div>
          <div className="h-2 bg-pink-50 rounded-full overflow-hidden mt-2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 to-rose-400"
              style={{ width: `${Math.min(100, (todayLog.minutes / goal) * 100)}%` }}
            />
          </div>
        </div>

        <div className="cute-card p-4 bg-white">
          <div className="text-xs font-bold text-violet-500 flex items-center gap-1">
            <BarChart3 className="w-3.5 h-3.5" /> 7 ngày gần nhất
          </div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-violet-900 mt-1">
            {weekTotal >= 60 ? `${(weekTotal / 60).toFixed(1)}h` : `${weekTotal}p`}
          </div>
          <p className="text-[11px] text-violet-600/75 mt-1">Tổng thời gian học tuần</p>
        </div>

        <div className="cute-card p-4 bg-white">
          <div className="text-xs font-bold text-orange-500 flex items-center gap-1">
            <span>🍅</span> Pomodoro tuần
          </div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-orange-900 mt-1">
            {weekPomodoros} <span className="text-sm text-orange-400">phiên</span>
          </div>
          <p className="text-[11px] text-orange-600/75 mt-1">Hôm nay: {todayLog.pomodoroCount} phiên</p>
        </div>

        <div className="cute-card p-4 bg-white">
          <div className="text-xs font-bold text-amber-500 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" /> Chuỗi chăm chỉ
          </div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-amber-900 mt-1">
            {data.streak.current} <span className="text-sm text-amber-400">ngày</span>
          </div>
          <p className="text-[11px] text-amber-600/75 mt-1">Kỷ lục: {data.streak.best} ngày</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-[1.35fr_0.95fr] gap-5">
        {/* 7-day bar chart */}
        <section className="cute-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg text-rose-900">
                Thời gian học 7 ngày qua
              </h2>
              <p className="text-xs text-rose-600/75">Đường nét đứt là mục tiêu {goal} phút/ngày</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-rose-600">Mục tiêu:</span>
              <select
                value={goal}
                onChange={(e) => onChangeDailyGoal(Number(e.target.value))}
                className="text-xs font-bold bg-pink-50 border border-pink-200 text-rose-700 rounded-xl px-2.5 py-1.5 cursor-pointer"
              >
                <option value={30}>30p / ngày</option>
                <option value={60}>60p / ngày</option>
                <option value={90}>90p / ngày</option>
                <option value={120}>120p / ngày</option>
              </select>
            </div>
          </div>

          <div className="relative h-52 pt-6 flex items-end justify-between gap-2 sm:gap-3">
            {/* Dashed Goal Line */}
            <div
              className="absolute left-0 right-0 border-t-2 border-dashed border-rose-300/70 pointer-events-none"
              style={{ bottom: `calc(${(goal / maxBar) * 78}% + 32px)` }}
            />

            {last7Days.map((day) => {
              const heightPct = Math.max(4, Math.round((day.minutes / maxBar) * 100));
              const isToday = day.key === today;
              const hitGoal = day.minutes >= goal;
              return (
                <div key={day.key} className="flex-1 flex flex-col items-center h-full justify-end gap-1.5">
                  <span className="text-[11px] font-bold text-rose-700">
                    {day.minutes > 0 ? `${day.minutes}p` : ''}
                  </span>
                  <div className="w-full max-w-[44px] h-[78%] flex items-end">
                    <div
                      className={`w-full rounded-t-2xl transition-all duration-500 ${
                        hitGoal
                          ? 'bg-gradient-to-t from-rose-500 to-pink-400 shadow-sm'
                          : isToday
                            ? 'bg-gradient-to-t from-violet-400 to-pink-300'
                            : day.minutes > 0
                              ? 'bg-pink-300'
                              : 'bg-pink-100'
                      }`}
                      style={{ height: `${day.minutes > 0 ? Math.max(8, heightPct) : 5}%` }}
                      title={`${day.dayNum}: ${day.minutes} phút (${day.pomodoros} Pomodoro)`}
                    />
                  </div>
                  <div className="text-center leading-tight">
                    <div
                      className={`text-xs font-bold ${
                        isToday ? 'text-rose-600' : 'text-rose-800/70'
                      }`}
                    >
                      {day.label}
                    </div>
                    <div className="text-[10px] text-rose-400">{day.dayNum}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 28-day Heatmap */}
        <section className="cute-card p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-rose-900">
              Lịch chăm chỉ 28 ngày 💖
            </h2>
            <p className="text-xs text-rose-600/75">
              Càng học nhiều ô càng hồng rực rỡ!
            </p>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {last28Days.map((d) => (
              <div
                key={d.key}
                title={`${d.dateStr}: ${d.minutes} phút`}
                className={`aspect-square rounded-lg border flex items-center justify-center text-[10px] font-bold transition-transform hover:scale-110 ${heatColor(d.minutes)} ${
                  d.minutes >= goal * 0.75 ? 'text-white' : 'text-rose-700/70'
                } ${d.key === today ? 'ring-2 ring-violet-400' : ''}`}
              >
                {d.dateStr.split('/')[0]}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-1.5 text-[10px] font-semibold text-rose-600/80 pt-1">
            <span>Ít</span>
            <span className="w-3.5 h-3.5 rounded bg-pink-50 border border-pink-100" />
            <span className="w-3.5 h-3.5 rounded bg-pink-200" />
            <span className="w-3.5 h-3.5 rounded bg-pink-300" />
            <span className="w-3.5 h-3.5 rounded bg-rose-400" />
            <span className="w-3.5 h-3.5 rounded bg-rose-500" />
            <span>Nhiều</span>
          </div>
        </section>
      </div>

      {/* Weekly Schedule */}
      <section className="cute-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-xl text-rose-900 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-violet-500" />
            Lịch trình ôn tập trong tuần
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {DAY_TABS.map((dt) => (
            <button
              key={dt.id}
              onClick={() => setDayFilter(dt.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                dayFilter === dt.id
                  ? 'bg-violet-500 text-white border-violet-500 shadow-sm'
                  : 'bg-white text-rose-700 border-pink-200 hover:bg-violet-50'
              }`}
            >
              {dt.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddSubmit} className="grid sm:grid-cols-[100px_1fr_140px_110px_auto] gap-2.5 bg-violet-50/50 p-3 rounded-2xl border border-violet-100">
          <input
            type="time"
            value={newTime}
            onChange={(e) => setNewTime(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-violet-200 text-xs font-bold"
          />
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Nội dung ôn tập..."
            className="px-3 py-2 rounded-xl bg-white border border-violet-200 text-xs"
          />
          <input
            type="text"
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            placeholder="Môn học"
            className="px-3 py-2 rounded-xl bg-white border border-violet-200 text-xs"
          />
          <select
            value={newColor}
            onChange={(e) => setNewColor(e.target.value as ThemeColor)}
            className="px-3 py-2 rounded-xl bg-white border border-violet-200 text-xs cursor-pointer"
          >
            <option value="pink">Hồng dâu</option>
            <option value="lavender">Tím mộng mơ</option>
            <option value="peach">Cam đào</option>
            <option value="mint">Bạc hà</option>
            <option value="sky">Xanh mây</option>
          </select>
          <button
            type="submit"
            className="cute-btn inline-flex items-center justify-center gap-1 bg-violet-500 hover:bg-violet-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm
          </button>
        </form>

        <div className="space-y-2">
          {filteredSchedule.length === 0 ? (
            <p className="text-sm text-rose-600/70 italic text-center py-4">
              Chưa có lịch trình nào cho mục này — thêm mới ở trên nhé!
            </p>
          ) : (
            filteredSchedule.map((item) => {
              const done = item.doneDates.includes(today);
              const style = THEME_STYLES[item.color] || THEME_STYLES.pink;
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all ${
                    done ? 'bg-emerald-50/60 border-emerald-200' : 'bg-white border-pink-100'
                  }`}
                >
                  <button
                    onClick={() => onToggleSchedule(item.id)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                      done ? 'bg-emerald-500 text-white' : 'border-2 border-pink-300'
                    }`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <span className="font-display font-bold text-sm text-violet-700 bg-violet-50 px-2.5 py-1 rounded-xl shrink-0">
                    {item.time}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div
                      className={`font-semibold text-sm ${
                        done ? 'line-through text-emerald-700' : 'text-rose-900'
                      }`}
                    >
                      {item.title}
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 ${style.badgeBg} ${style.badgeText}`}
                  >
                    {item.subject}
                  </span>
                  <button
                    onClick={() => onDeleteSchedule(item.id)}
                    className="p-1.5 text-rose-300 hover:text-rose-500 cursor-pointer"
                    title="Xóa lịch"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Check-in Photo Album */}
      <section className="cute-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl text-rose-900 flex items-center gap-2">
              <Camera className="w-5 h-5 text-pink-500" />
              Album ảnh Check-in của Yến Nhi 📸
            </h2>
            <p className="text-xs text-rose-600/80">
              Mỗi lần gửi ảnh điểm danh vào bàn học đều được lưu lại đây để A.Phúc ngắm!
            </p>
          </div>
          <button
            onClick={onOpenCheckInModal}
            className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-sm cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            Gửi thêm ảnh mới
          </button>
        </div>

        {data.checkIns.length === 0 ? (
          <div className="text-center py-8 bg-pink-50/40 rounded-2xl border border-dashed border-pink-200 space-y-2">
            <img
              src={assetUrl(STICKERS.study)}
              alt="Chưa có ảnh"
              className="w-20 h-20 mx-auto object-contain sticker-img opacity-85"
            />
            <p className="text-xs text-rose-600/80">Chưa có ảnh check-in nào được lưu.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {data.checkIns.map((ci) => (
              <button
                key={ci.id}
                onClick={() => setActivePhoto(ci)}
                className="polaroid text-left cursor-pointer hover:scale-[1.03] transition-transform"
              >
                <div className="washi-tape" />
                <div className="aspect-[4/3] rounded-lg overflow-hidden bg-pink-50">
                  <img
                    src={ci.photoDataUrl}
                    alt={ci.caption}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="mt-2 px-1 space-y-0.5">
                  <div className="text-[11px] font-bold text-rose-900 line-clamp-1">
                    {ci.caption}
                  </div>
                  <div className="text-[10px] text-rose-400">
                    {new Date(ci.timestamp).toLocaleString('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {ci.subject ? ` • ${ci.subject}` : ''}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-rose-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePhoto(null)}
        >
          <div
            className="bg-white rounded-3xl p-4 max-w-xl w-full shadow-2xl space-y-3 relative animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActivePhoto(null)}
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white text-rose-600 shadow-lg flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={activePhoto.photoDataUrl}
              alt={activePhoto.caption}
              className="w-full max-h-[68vh] object-contain rounded-2xl bg-pink-50"
            />
            <p className="font-display font-bold text-rose-900 px-1">{activePhoto.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
