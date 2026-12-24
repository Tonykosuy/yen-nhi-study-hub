import { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar as CalendarIcon,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import { THEME_STYLES } from '../data/themes';
import { todayKey } from '../hooks/useStudyStore';
import type {
  AppData,
  CheckInRecord,
  ScheduleItem,
  ThemeColor,
  TodoItem,
} from '../types/study';

interface StudyStatsScheduleProps {
  data: AppData;
  onLogManualMinutes: (mins: number) => void;
  onChangeDailyGoal: (mins: number) => void;
  onAddSchedule: (item: Omit<ScheduleItem, 'id' | 'doneDates'>) => void;
  onUpdateSchedule: (id: string, patch: Partial<Omit<ScheduleItem, 'id'>>) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
  onAddTodo: (item: Omit<TodoItem, 'id' | 'done' | 'createdAt'>) => void;
  onToggleTodo: (id: string) => void;
  onUpdateTodo: (id: string, patch: Partial<Omit<TodoItem, 'id'>>) => void;
  onDeleteTodo: (id: string) => void;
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

const PRIORITY_STYLE = {
  high: { label: 'Gấp', badge: 'bg-rose-100 text-rose-700', emoji: '🔥' },
  normal: { label: 'Vừa', badge: 'bg-pink-100 text-pink-700', emoji: '🌸' },
  low: { label: 'Nhẹ', badge: 'bg-emerald-100 text-emerald-700', emoji: '🌿' },
};

function shortDayLabel(date: Date): string {
  const map = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  return map[date.getDay()];
}

export function StudyStatsSchedule({
  data,
  onLogManualMinutes,
  onChangeDailyGoal,
  onAddSchedule,
  onUpdateSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  onAddTodo,
  onToggleTodo,
  onUpdateTodo,
  onDeleteTodo,
  onOpenCheckInModal,
}: StudyStatsScheduleProps) {
  const today = todayKey();
  const goal = data.coupleMeta.dailyGoalMinutes || 60;

  // Monthly calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState<string>(today);

  // Schedule add & edit state
  const [dayFilter, setDayFilter] = useState<number>(0);
  const [newTime, setNewTime] = useState('19:30');
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newColor, setNewColor] = useState<ThemeColor>('pink');

  const [editingSchedId, setEditingSchedId] = useState<string | null>(null);
  const [editSchedDraft, setEditSchedDraft] = useState<{
    time: string;
    title: string;
    subject: string;
    dayOfWeek: number;
    color: ThemeColor;
  } | null>(null);

  // Todo add & edit state
  const [todoFilter, setTodoFilter] = useState<'all' | 'active' | 'done'>('all');
  const [todoTitle, setTodoTitle] = useState('');
  const [todoPriority, setTodoPriority] = useState<'high' | 'normal' | 'low'>('normal');
  const [todoDue, setTodoDue] = useState('');
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editTodoTitle, setEditTodoTitle] = useState('');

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

  // Calendar grid (Monday first)
  const calendarCells = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({ key: string; day: number } | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ key: todayKey(new Date(year, month, d)), day: d });
    }
    return cells;
  }, [calMonth]);

  const todayLog = data.studyLogs[today] || { minutes: 0, pomodoroCount: 0 };
  const weekTotal = last7Days.reduce((s, d) => s + d.minutes, 0);
  const weekPomodoros = last7Days.reduce((s, d) => s + d.pomodoros, 0);
  const maxBar = Math.max(goal, ...last7Days.map((d) => d.minutes), 30);

  const selectedDayLog = data.studyLogs[selectedDateKey] || { minutes: 0, pomodoroCount: 0 };
  const selectedDayCheckIn = data.checkIns.some((c) => c.date === selectedDateKey);
  const selectedDayTodos = data.todos.filter((t) => t.dueDate === selectedDateKey);

  const filteredSchedule = useMemo(() => {
    return data.schedule
      .filter((s) => s.dayOfWeek === dayFilter || (dayFilter !== 0 && s.dayOfWeek === 0))
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [data.schedule, dayFilter]);

  const filteredTodos = useMemo(() => {
    if (todoFilter === 'active') return data.todos.filter((t) => !t.done);
    if (todoFilter === 'done') return data.todos.filter((t) => t.done);
    return data.todos;
  }, [data.todos, todoFilter]);

  const handleAddSched = (e: React.FormEvent) => {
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

  const startEditSched = (item: ScheduleItem) => {
    setEditingSchedId(item.id);
    setEditSchedDraft({
      time: item.time,
      title: item.title,
      subject: item.subject,
      dayOfWeek: item.dayOfWeek,
      color: item.color,
    });
  };

  const saveEditSched = () => {
    if (!editingSchedId || !editSchedDraft || !editSchedDraft.title.trim()) return;
    onUpdateSchedule(editingSchedId, {
      ...editSchedDraft,
      title: editSchedDraft.title.trim(),
      subject: editSchedDraft.subject.trim() || 'Ôn tập',
    });
    setEditingSchedId(null);
    setEditSchedDraft(null);
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!todoTitle.trim()) return;
    onAddTodo({
      title: todoTitle.trim(),
      priority: todoPriority,
      dueDate: todoDue || undefined,
    });
    setTodoTitle('');
    setTodoDue('');
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-12">
      {/* Header */}
      <section className="cute-card p-5 sm:p-6 bg-gradient-to-br from-white via-pink-50/70 to-sky-50/50 flex flex-col sm:flex-row items-center gap-4">
        <img
          src={assetUrl(STICKERS.trophy)}
          alt="Thống kê & lịch trình"
          className="w-20 h-20 sm:w-24 sm:h-24 object-contain sticker-img shrink-0 animate-float"
        />
        <div className="text-center sm:text-left flex-1 space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-rose-900">
            Lịch Học, Todo & Thống Kê 📅
          </h1>
          <p className="text-xs sm:text-sm text-rose-700/80">
            Quản lý lịch ôn tập, chỉnh sửa thêm bớt dễ dàng, tick Todo mỗi ngày và xem biểu đồ chăm chỉ của Nhi!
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
          <p className="text-[11px] text-violet-600/75 mt-1">Pomodoro tuần: {weekPomodoros}</p>
        </div>

        <div className="cute-card p-4 bg-white">
          <div className="text-xs font-bold text-emerald-600 flex items-center gap-1">
            <ListTodo className="w-3.5 h-3.5" /> Todo hoàn thành
          </div>
          <div className="font-display font-bold text-2xl sm:text-3xl text-emerald-800 mt-1">
            {data.todos.filter((t) => t.done).length}
            <span className="text-sm text-emerald-400">/{data.todos.length}</span>
          </div>
          <p className="text-[11px] text-emerald-600/75 mt-1">
            Còn {data.todos.filter((t) => !t.done).length} việc cần làm
          </p>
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

      {/* Interactive Monthly Calendar + 7-day Bar Chart */}
      <div className="grid lg:grid-cols-[1.05fr_1.15fr] gap-5">
        {/* Monthly Calendar */}
        <section className="cute-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-rose-900 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-pink-500" />
              Lịch Tháng {calMonth.getMonth() + 1}/{calMonth.getFullYear()}
            </h2>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
                className="p-1.5 rounded-full bg-pink-50 hover:bg-pink-100 text-rose-600 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
                className="p-1.5 rounded-full bg-pink-50 hover:bg-pink-100 text-rose-600 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-rose-400">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} />;
              const mins = data.studyLogs[cell.key]?.minutes || 0;
              const hasCi = data.checkIns.some((c) => c.date === cell.key);
              const hasTodo = data.todos.some((t) => t.dueDate === cell.key);
              const isSelected = cell.key === selectedDateKey;
              const isToday = cell.key === today;
              return (
                <button
                  key={cell.key}
                  onClick={() => setSelectedDateKey(cell.key)}
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center text-xs font-bold cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-rose-500 text-white border-rose-500 shadow-sm scale-105'
                      : isToday
                        ? 'bg-pink-100 text-rose-700 border-pink-300'
                        : mins > 0
                          ? 'bg-pink-50 text-rose-800 border-pink-200'
                          : 'bg-white text-rose-700/75 border-pink-50 hover:bg-pink-50/50'
                  }`}
                >
                  <span>{cell.day}</span>
                  <span className="flex gap-0.5 mt-0.5 h-1.5">
                    {mins > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-white' : 'bg-rose-400'
                        }`}
                      />
                    )}
                    {hasCi && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-emerald-200' : 'bg-emerald-400'
                        }`}
                      />
                    )}
                    {hasTodo && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-amber-200' : 'bg-violet-400'
                        }`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Day Summary */}
          <div className="rounded-2xl bg-pink-50/70 border border-pink-200 p-3 text-xs space-y-1">
            <div className="font-bold text-rose-800">
              📌 Ngày {selectedDateKey.split('-').reverse().join('/')}
            </div>
            <div className="flex flex-wrap gap-2 text-rose-700">
              <span>⏱️ {selectedDayLog.minutes} phút học</span>
              <span>🍅 {selectedDayLog.pomodoroCount} phiên</span>
              <span>{selectedDayCheckIn ? '✅ Đã check-in' : '○ Chưa check-in'}</span>
              <span>📋 {selectedDayTodos.length} việc hạn ngày này</span>
            </div>
          </div>
        </section>

        {/* 7-day bar chart */}
        <section className="cute-card p-5 space-y-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg text-rose-900">
                Thời gian học 7 ngày qua
              </h2>
              <p className="text-xs text-rose-600/75">Đường nét đứt là mục tiêu {goal} phút/ngày</p>
            </div>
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

          <div className="relative flex-1 min-h-[210px] pt-6 flex items-end justify-between gap-2 sm:gap-3">
            <div
              className="absolute left-0 right-0 border-t-2 border-dashed border-rose-300/70 pointer-events-none"
              style={{ bottom: `calc(${(goal / maxBar) * 76}% + 32px)` }}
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
                  <div className="w-full max-w-[44px] h-[76%] flex items-end">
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
                      title={`${day.dayNum}: ${day.minutes} phút`}
                    />
                  </div>
                  <div className="text-center leading-tight">
                    <div className={`text-xs font-bold ${isToday ? 'text-rose-600' : 'text-rose-800/70'}`}>
                      {day.label}
                    </div>
                    <div className="text-[10px] text-rose-400">{day.dayNum}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* FULL TODO LIST */}
      <section className="cute-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl text-rose-900 flex items-center gap-2">
            <ListTodo className="w-5 h-5 text-pink-500" />
            Todo List — Danh sách việc cần làm
          </h2>
          <div className="flex gap-1 bg-pink-50 p-1 rounded-full border border-pink-100">
            {([
              { id: 'all', label: `Tất cả (${data.todos.length})` },
              { id: 'active', label: `Chưa xong (${data.todos.filter((t) => !t.done).length})` },
              { id: 'done', label: `Xong (${data.todos.filter((t) => t.done).length})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTodoFilter(tab.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  todoFilter === tab.id ? 'bg-white text-rose-700 shadow-sm' : 'text-rose-600/75'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddTodo} className="grid sm:grid-cols-[1fr_160px_145px_auto] gap-2.5 bg-pink-50/50 p-3 rounded-2xl border border-pink-100">
          <input
            type="text"
            value={todoTitle}
            onChange={(e) => setTodoTitle(e.target.value)}
            placeholder="Thêm việc mới cần hoàn thành..."
            className="px-3.5 py-2 rounded-xl bg-white border border-pink-200 text-xs focus:outline-none focus:border-pink-400"
          />
          <select
            value={todoPriority}
            onChange={(e) => setTodoPriority(e.target.value as 'high' | 'normal' | 'low')}
            className="px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs font-semibold cursor-pointer"
          >
            <option value="high">🔥 Ưu tiên cao</option>
            <option value="normal">🌸 Bình thường</option>
            <option value="low">🌿 Thoải mái</option>
          </select>
          <input
            type="date"
            value={todoDue}
            onChange={(e) => setTodoDue(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-pink-200 text-xs"
            title="Hạn hoàn thành (tùy chọn)"
          />
          <button
            type="submit"
            className="cute-btn inline-flex items-center justify-center gap-1 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Thêm
          </button>
        </form>

        <div className="space-y-2">
          {filteredTodos.length === 0 ? (
            <p className="text-xs text-rose-500 italic text-center py-4">
              Danh sách trống rồi — quá gọn gàng luôn em bé!
            </p>
          ) : (
            filteredTodos.map((todo) => {
              const pStyle = PRIORITY_STYLE[todo.priority];
              const isEditing = editingTodoId === todo.id;
              return (
                <div
                  key={todo.id}
                  className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all ${
                    todo.done ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-pink-100'
                  }`}
                >
                  <button
                    onClick={() => onToggleTodo(todo.id)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                      todo.done ? 'bg-emerald-500 text-white' : 'border-2 border-pink-300'
                    }`}
                  >
                    {todo.done && <Check className="w-3.5 h-3.5" />}
                  </button>

                  {isEditing ? (
                    <div className="flex-1 flex gap-2">
                      <input
                        type="text"
                        value={editTodoTitle}
                        onChange={(e) => setEditTodoTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            onUpdateTodo(todo.id, { title: editTodoTitle.trim() || todo.title });
                            setEditingTodoId(null);
                          }
                        }}
                        className="flex-1 px-3 py-1 rounded-lg border border-pink-300 text-sm focus:outline-none"
                      />
                      <button
                        onClick={() => {
                          onUpdateTodo(todo.id, { title: editTodoTitle.trim() || todo.title });
                          setEditingTodoId(null);
                        }}
                        className="bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-lg cursor-pointer"
                      >
                        Lưu
                      </button>
                      <button
                        onClick={() => setEditingTodoId(null)}
                        className="text-rose-400 p-1 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-sm font-semibold ${
                            todo.done ? 'line-through text-emerald-700' : 'text-rose-900'
                          }`}
                        >
                          {todo.title}
                        </div>
                        {todo.dueDate && (
                          <div className="text-[10px] text-rose-400">
                            Hạn: {todo.dueDate.split('-').reverse().join('/')}
                          </div>
                        )}
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${pStyle.badge}`}>
                        {pStyle.emoji} {pStyle.label}
                      </span>
                      <button
                        onClick={() => {
                          setEditingTodoId(todo.id);
                          setEditTodoTitle(todo.title);
                        }}
                        className="p-1.5 text-rose-300 hover:text-violet-600 cursor-pointer"
                        title="Chỉnh sửa"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteTodo(todo.id)}
                        className="p-1.5 text-rose-300 hover:text-rose-500 cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* EDITABLE WEEKLY SCHEDULE */}
      <section className="cute-card p-5 sm:p-6 space-y-4">
        <h2 className="font-display font-bold text-xl text-rose-900 flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-violet-500" />
          Quản lý lịch học (Thêm • Sửa • Xóa)
        </h2>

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

        <form onSubmit={handleAddSched} className="grid sm:grid-cols-[105px_1fr_135px_110px_auto] gap-2.5 bg-violet-50/50 p-3 rounded-2xl border border-violet-100">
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
            placeholder="Nội dung lịch học..."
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
            <Plus className="w-4 h-4" /> Thêm
          </button>
        </form>

        <div className="space-y-2">
          {filteredSchedule.length === 0 ? (
            <p className="text-sm text-rose-600/70 italic text-center py-4">
              Chưa có lịch trình nào cho ngày này — thêm mới ở trên nhé!
            </p>
          ) : (
            filteredSchedule.map((item) => {
              const done = item.doneDates.includes(today);
              const style = THEME_STYLES[item.color] || THEME_STYLES.pink;
              const isEditing = editingSchedId === item.id && editSchedDraft;

              if (isEditing) {
                return (
                  <div
                    key={item.id}
                    className="grid sm:grid-cols-[100px_1fr_120px_100px_105px_auto] gap-2 p-3 rounded-2xl bg-violet-50 border-2 border-violet-300"
                  >
                    <input
                      type="time"
                      value={editSchedDraft.time}
                      onChange={(e) => setEditSchedDraft({ ...editSchedDraft, time: e.target.value })}
                      className="px-2 py-1.5 rounded-lg bg-white border border-violet-200 text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={editSchedDraft.title}
                      onChange={(e) => setEditSchedDraft({ ...editSchedDraft, title: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-violet-200 text-xs"
                    />
                    <input
                      type="text"
                      value={editSchedDraft.subject}
                      onChange={(e) => setEditSchedDraft({ ...editSchedDraft, subject: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-violet-200 text-xs"
                    />
                    <select
                      value={editSchedDraft.dayOfWeek}
                      onChange={(e) =>
                        setEditSchedDraft({ ...editSchedDraft, dayOfWeek: Number(e.target.value) })
                      }
                      className="px-2 py-1.5 rounded-lg bg-white border border-violet-200 text-xs"
                    >
                      {DAY_TABS.map((dt) => (
                        <option key={dt.id} value={dt.id}>{dt.label}</option>
                      ))}
                    </select>
                    <select
                      value={editSchedDraft.color}
                      onChange={(e) =>
                        setEditSchedDraft({ ...editSchedDraft, color: e.target.value as ThemeColor })
                      }
                      className="px-2 py-1.5 rounded-lg bg-white border border-violet-200 text-xs"
                    >
                      <option value="pink">Hồng</option>
                      <option value="lavender">Tím</option>
                      <option value="peach">Cam</option>
                      <option value="mint">Bạc hà</option>
                      <option value="sky">Xanh</option>
                    </select>
                    <div className="flex gap-1">
                      <button
                        onClick={saveEditSched}
                        className="bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Lưu
                      </button>
                      <button
                        onClick={() => {
                          setEditingSchedId(null);
                          setEditSchedDraft(null);
                        }}
                        className="p-1.5 text-rose-500 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              }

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
                  <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0 hidden sm:inline ${style.badgeBg} ${style.badgeText}`}>
                    {item.subject}
                  </span>
                  <button
                    onClick={() => startEditSched(item)}
                    className="p-1.5 text-rose-300 hover:text-violet-600 cursor-pointer"
                    title="Chỉnh sửa lịch"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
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

      {/* Check-in Album */}
      <section className="cute-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-xl text-rose-900 flex items-center gap-2">
              <Camera className="w-5 h-5 text-pink-500" />
              Album ảnh Check-in của Yến Nhi 📸
            </h2>
            <p className="text-xs text-rose-600/80">
              Mỗi lần gửi ảnh điểm danh vào bàn học đều được lưu lại đây để Phúc ngắm!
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
                <div className="aspect-[4/3] rounded-lg overflow-hidden bg-gradient-to-br from-pink-50 via-violet-50 to-amber-50 flex items-center justify-center">
                  {ci.photoDataUrl ? (
                    <img
                      src={ci.photoDataUrl}
                      alt={ci.caption}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-3 text-center space-y-1.5">
                      <div className="text-2xl leading-none">💬</div>
                      {ci.question && (
                        <div className="text-[10px] font-semibold text-violet-700 line-clamp-2 leading-tight">
                          {ci.question}
                        </div>
                      )}
                      <div className="text-[11px] font-display font-bold text-rose-900 line-clamp-2">
                        “{ci.caption}”
                      </div>
                    </div>
                  )}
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
            {activePhoto.photoDataUrl ? (
              <img
                src={activePhoto.photoDataUrl}
                alt={activePhoto.caption}
                className="w-full max-h-[68vh] object-contain rounded-2xl bg-pink-50"
              />
            ) : (
              <div className="rounded-2xl bg-gradient-to-br from-pink-50 via-violet-50 to-amber-50 border border-pink-200 p-6 text-center space-y-2">
                <div className="text-4xl">💬</div>
                {activePhoto.question && (
                  <p className="text-xs font-semibold text-violet-700">{activePhoto.question}</p>
                )}
              </div>
            )}
            <p className="font-display font-bold text-rose-900 px-1">{activePhoto.caption}</p>
          </div>
        </div>
      )}
    </div>
  );
}
