import { useMemo, useState } from 'react';
import {
  BookOpen,
  Camera,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  Layers,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trash2,
  Trophy,
} from 'lucide-react';
import { assetUrl, GREETING_NOTES, MEMORY_PHOTOS, pickRandom, STICKERS } from '../data/memories';
import { THEME_STYLES } from '../data/themes';
import { todayKey } from '../hooks/useStudyStore';
import { CuteWidgetsGrid } from './CuteWidgetsGrid';
import type {
  AppData,
  CheckInRecord,
  CoupleMeta,
  StudyPack,
  UserRole,
  WorkspaceTab,
} from '../types/study';

interface DashboardProps {
  data: AppData;
  role: UserRole;
  todayCheckIn: CheckInRecord | null;
  onOpenPack: (packId: string, tab?: WorkspaceTab) => void;
  onDeletePack: (packId: string) => void;
  onOpenImporter: () => void;
  onOpenMemories: () => void;
  onOpenStats: () => void;
  onOpenCheckInModal: () => void;
  // Wellness timer props
  pomoMode: 'focus' | 'break';
  secondsLeft: number;
  isRunning: boolean;
  onTogglePomo: () => void;
  onResetPomo: () => void;
  secondsUntilWater: number;
  onAddWater: () => void;
  onTestWaterReminder: () => void;
  onRequestNotifPerm: () => void;
  onSetMood: (mood: string) => void;
  onUpdateCoupleMeta: (partial: Partial<CoupleMeta>) => void;
  onToggleSchedule: (id: string) => void;
  onQuickAddSchedule: (title: string) => void;
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Chào buổi sáng em bé';
  if (hour < 14) return 'Buổi trưa vui vẻ nha';
  if (hour < 18) return 'Chào buổi chiều em yêu';
  return 'Buổi tối ấm áp nhé';
}

function calcPackPercent(pack: StudyPack, progress?: AppData['progress'][string]): number {
  const totalLessons = pack.lessons.length || 1;
  const totalCards = pack.flashcards.length || 1;
  const hasQuiz = pack.quizzes.length > 0;

  const lessonPct = progress ? Math.min(1, progress.completedLessonIds.length / totalLessons) : 0;
  const cardPct = progress ? Math.min(1, progress.masteredFlashcardIds.length / totalCards) : 0;
  const quizPct = progress ? Math.min(1, progress.bestScorePercent / 100) : 0;

  if (hasQuiz) {
    return Math.round((lessonPct * 0.35 + cardPct * 0.25 + quizPct * 0.4) * 100);
  }
  return Math.round((lessonPct * 0.6 + cardPct * 0.4) * 100);
}

export function Dashboard({
  data,
  role,
  todayCheckIn,
  onOpenPack,
  onDeletePack,
  onOpenImporter,
  onOpenMemories,
  onOpenStats,
  onOpenCheckInModal,
  pomoMode,
  secondsLeft,
  isRunning,
  onTogglePomo,
  onResetPomo,
  secondsUntilWater,
  onAddWater,
  onTestWaterReminder,
  onRequestNotifPerm,
  onSetMood,
  onUpdateCoupleMeta,
  onToggleSchedule,
  onQuickAddSchedule,
}: DashboardProps) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [note, setNote] = useState(() => pickRandom(GREETING_NOTES));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('Tất cả');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const today = todayKey();
  const todayLog = data.studyLogs[today] || { minutes: 0, pomodoroCount: 0 };
  const wellnessToday = data.wellness[today] || { waterCups: 0, waterGoal: 8 };

  const subjects = useMemo(() => {
    const set = new Set<string>();
    for (const p of data.packs) {
      if (p.subject) set.add(p.subject);
    }
    return ['Tất cả', ...Array.from(set)];
  }, [data.packs]);

  const filteredPacks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.packs.filter((p) => {
      const matchSubj = selectedSubject === 'Tất cả' || p.subject === selectedSubject;
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.subject.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q);
      return matchSubj && matchSearch;
    });
  }, [data.packs, searchQuery, selectedSubject]);

  const stats = useMemo(() => {
    let totalAttempts = 0;
    let sumScore = 0;
    let totalQuestions = 0;
    for (const p of Object.values(data.progress)) {
      totalAttempts += p.attempts.length;
      for (const att of p.attempts) {
        sumScore += att.score;
        totalQuestions += att.total;
      }
    }
    const avgPct = totalQuestions > 0 ? Math.round((sumScore / totalQuestions) * 100) : 0;
    return {
      streak: data.streak.current || 1,
      packCount: data.packs.length,
      totalAttempts,
      avgPct,
    };
  }, [data]);

  const activePhoto = MEMORY_PHOTOS[photoIdx % MEMORY_PHOTOS.length];
  const nextPhoto = () => setPhotoIdx((i) => (i + 1) % MEMORY_PHOTOS.length);

  return (
    <div className="space-y-8 pb-24 md:pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-[2rem] border-2 border-pink-200/80 bg-gradient-to-br from-white via-rose-50/80 to-purple-50/70 p-6 sm:p-8 shadow-xl shadow-pink-200/35">
        <div className="absolute -top-12 -left-12 w-40 h-40 rounded-full bg-pink-200/40 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 right-1/3 w-48 h-48 rounded-full bg-violet-200/35 blur-2xl pointer-events-none" />

        <div className="relative grid lg:grid-cols-[1.35fr_0.9fr] gap-8 items-center">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 bg-white/90 border border-pink-200 px-3.5 py-1.5 rounded-full shadow-sm">
                <span className="text-sm">{role === 'phuc' ? '💙' : '🌸'}</span>
                <span className="text-xs font-semibold text-rose-600">
                  {role === 'phuc'
                    ? 'Chế độ A.Phúc — Theo dõi & cổ vũ em bé!'
                    : `${getTimeGreeting()}, Vũ Hà Yến Nhi!`}
                </span>
              </div>

              {todayCheckIn && (
                <button
                  onClick={onOpenCheckInModal}
                  className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer hover:bg-emerald-100"
                >
                  <img
                    src={todayCheckIn.photoDataUrl}
                    alt="Check-in hôm nay"
                    className="w-5 h-5 rounded-full object-cover border border-emerald-300"
                  />
                  Đã check-in hôm nay!
                </button>
              )}
              {!todayCheckIn && role === 'phuc' && (
                <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold px-3 py-1.5 rounded-full">
                  <Camera className="w-3.5 h-3.5" />
                  Em bé chưa check-in hôm nay
                </span>
              )}
            </div>

            <div className="flex items-center gap-4">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-rose-900 leading-tight">
                Ôn bài siêu dễ thương,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500">
                  nhớ lâu hết ý!
                </span>
              </h1>
              <img
                src={assetUrl(STICKERS.study)}
                alt="Yến Nhi học bài"
                className="hidden sm:block w-24 h-24 object-contain sticker-img animate-float shrink-0"
              />
            </div>

            <button
              onClick={() => setNote((prev) => pickRandom(GREETING_NOTES, prev))}
              className="group w-full sm:w-auto flex items-center gap-3 text-left bg-white/85 hover:bg-white border border-pink-200/80 rounded-2xl px-4 py-3 shadow-sm cursor-pointer transition-all"
              title="Bấm để đổi lời nhắn từ A.Phúc"
            >
              <span className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center shrink-0">
                <Heart className="w-4 h-4 fill-rose-400 text-rose-400" />
              </span>
              <span className="text-sm text-rose-800/90 font-medium leading-snug">{note}</span>
              <RefreshCw className="w-3.5 h-3.5 text-rose-400 shrink-0 group-hover:rotate-180 transition-transform duration-500" />
            </button>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={onOpenImporter}
                className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 via-rose-400 to-pink-500 hover:from-pink-500 hover:to-rose-500 text-white font-display font-bold px-6 py-3.5 rounded-2xl shadow-lg shadow-pink-300/60 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                Tạo bài học mới từ Gemini
              </button>
              <button
                onClick={onOpenMemories}
                className="cute-btn inline-flex items-center gap-2 bg-white hover:bg-pink-50 text-rose-700 border-2 border-pink-200 font-display font-bold px-5 py-3 rounded-2xl cursor-pointer"
              >
                <Heart className="w-4 h-4 text-rose-400" />
                Góc Kỷ Niệm
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="bg-white/90 border border-orange-100 rounded-2xl px-3 py-2.5 flex items-center gap-2.5 shadow-sm">
                <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-500 flex items-center justify-center shrink-0">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-lg leading-none text-rose-900">
                    {stats.streak} ngày
                  </div>
                  <div className="text-[11px] text-rose-600/75 mt-0.5">Chuỗi học</div>
                </div>
              </div>
              <div className="bg-white/90 border border-pink-100 rounded-2xl px-3 py-2.5 flex items-center gap-2.5 shadow-sm">
                <div className="w-9 h-9 rounded-xl bg-pink-100 text-pink-500 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-lg leading-none text-rose-900">
                    {todayLog.minutes}p
                  </div>
                  <div className="text-[11px] text-rose-600/75 mt-0.5">Học hôm nay</div>
                </div>
              </div>
              <div className="bg-white/90 border border-violet-100 rounded-2xl px-3 py-2.5 flex items-center gap-2.5 shadow-sm">
                <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-500 flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-lg leading-none text-rose-900">
                    {stats.totalAttempts} lần
                  </div>
                  <div className="text-[11px] text-rose-600/75 mt-0.5">Làm Quiz</div>
                </div>
              </div>
              <div className="bg-white/90 border border-amber-100 rounded-2xl px-3 py-2.5 flex items-center gap-2.5 shadow-sm">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-500 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display font-bold text-lg leading-none text-rose-900">
                    {stats.avgPct}%
                  </div>
                  <div className="text-[11px] text-rose-600/75 mt-0.5">Chính xác</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Polaroid Stack */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[290px] mx-auto">
              <div className="absolute inset-0 bg-white rounded-2xl border border-pink-100 shadow-md rotate-6 translate-x-2 translate-y-1 opacity-75 pointer-events-none" />
              <div className="absolute inset-0 bg-rose-50 rounded-2xl border border-pink-100 shadow-md -rotate-3 -translate-x-1.5 translate-y-2 opacity-80 pointer-events-none" />

              <button
                type="button"
                onClick={nextPhoto}
                className={`polaroid w-full cursor-pointer transition-all duration-300 hover:scale-[1.03] hover:rotate-0 text-left ${activePhoto.tilt}`}
                title="Bấm để xem tấm ảnh kỷ niệm tiếp theo"
              >
                <div className={`washi-tape ${activePhoto.tapeClass || ''}`} />
                <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-pink-50">
                  <img
                    src={assetUrl(activePhoto.src)}
                    alt={activePhoto.caption}
                    className="w-full h-full object-cover object-center transition-transform duration-500 hover:scale-105"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
                  <span className="font-display font-bold text-sm text-rose-800 line-clamp-1">
                    {activePhoto.caption}
                  </span>
                  <span className="text-[10px] font-bold bg-pink-100 text-pink-600 px-2 py-0.5 rounded-full shrink-0">
                    {photoIdx + 1}/{MEMORY_PHOTOS.length}
                  </span>
                </div>
              </button>
            </div>
            <p className="text-xs font-medium text-rose-500 mt-4 flex items-center gap-1">
              <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
              Bấm vào ảnh để lật kỷ niệm tiếp theo nhé!
            </p>
          </div>
        </div>
      </section>

      {/* 6 Cute Utility Widgets */}
      <CuteWidgetsGrid
        pomoMode={pomoMode}
        secondsLeft={secondsLeft}
        isRunning={isRunning}
        todayPomodoros={todayLog.pomodoroCount}
        onTogglePomo={onTogglePomo}
        onResetPomo={onResetPomo}
        wellnessToday={wellnessToday}
        secondsUntilWater={secondsUntilWater}
        waterReminderMinutes={data.coupleMeta.waterReminderMinutes}
        onAddWater={onAddWater}
        onChangeWaterInterval={(mins) => onUpdateCoupleMeta({ waterReminderMinutes: mins })}
        onTestWaterReminder={onTestWaterReminder}
        onRequestNotifPerm={onRequestNotifPerm}
        coupleMeta={data.coupleMeta}
        onSetMood={onSetMood}
        onUpdateCoupleMeta={onUpdateCoupleMeta}
        schedule={data.schedule}
        onToggleSchedule={onToggleSchedule}
        onQuickAddSchedule={onQuickAddSchedule}
        onOpenStats={onOpenStats}
      />

      {/* Library Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-rose-900 flex items-center gap-2">
              <span>Thư viện môn học của em bé</span>
              <span className="text-base font-bold bg-pink-100 text-pink-600 px-2.5 py-0.5 rounded-full">
                {filteredPacks.length}
              </span>
            </h2>
            <p className="text-sm text-rose-700/70">
              Chọn một bài để học lý thuyết, xem sơ đồ tư duy, lật flashcard hoặc làm quiz trộn đề!
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-rose-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên bài học, môn..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm text-rose-900 placeholder:text-rose-300 shadow-sm"
            />
          </div>
        </div>

        {subjects.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {subjects.map((subj) => {
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  onClick={() => setSelectedSubject(subj)}
                  className={`cute-btn px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer border ${
                    active
                      ? 'bg-rose-500 text-white border-rose-500 shadow-sm shadow-rose-200'
                      : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
                  }`}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        )}

        {filteredPacks.length === 0 ? (
          <div className="cute-card p-10 text-center space-y-4">
            <img
              src={assetUrl(STICKERS.bunny)}
              alt="Bé thỏ"
              className="w-28 h-28 mx-auto object-contain sticker-img"
            />
            <h3 className="font-display text-xl font-bold text-rose-800">
              Chưa tìm thấy bài học nào phù hợp
            </h3>
            <button
              onClick={onOpenImporter}
              className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold px-5 py-2.5 rounded-2xl shadow-md cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Tạo bài với Gemini
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredPacks.map((pack) => {
              const style = THEME_STYLES[pack.colorTheme] || THEME_STYLES.pink;
              const prog = data.progress[pack.id];
              const pct = calcPackPercent(pack, prog);
              const isConfirming = confirmDeleteId === pack.id;

              return (
                <article
                  key={pack.id}
                  className="cute-card cute-card-hover overflow-hidden flex flex-col"
                >
                  <div className={`${style.headerBg} p-5 border-b border-pink-100/70 relative`}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-4xl drop-shadow-sm select-none">{pack.emoji}</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${style.badgeBg} ${style.badgeText}`}
                        >
                          {pack.subject}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isConfirming) {
                              onDeletePack(pack.id);
                              setConfirmDeleteId(null);
                            } else {
                              setConfirmDeleteId(pack.id);
                            }
                          }}
                          onBlur={() => setConfirmDeleteId(null)}
                          className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                            isConfirming
                              ? 'bg-rose-500 text-white'
                              : 'bg-white/70 text-rose-400 hover:text-rose-600 hover:bg-white'
                          }`}
                          title={isConfirming ? 'Bấm lần nữa để xóa' : 'Xóa bài học'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3
                      onClick={() => onOpenPack(pack.id, 'lessons')}
                      className={`font-display text-xl font-bold mt-3 leading-snug cursor-pointer hover:underline ${style.headerText}`}
                    >
                      {pack.title}
                    </h3>
                    {isConfirming && (
                      <p className="text-[11px] font-semibold text-rose-600 mt-1">
                        ⚠️ Bấm thùng rác lần nữa để xóa bộ này.
                      </p>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col gap-4">
                    <p className="text-sm text-rose-800/80 line-clamp-2 leading-relaxed">
                      {pack.summary}
                    </p>

                    <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-rose-700/85">
                      <span className="inline-flex items-center gap-1 bg-rose-50 border border-pink-100 px-2.5 py-1 rounded-full">
                        <BookOpen className="w-3 h-3 text-pink-500" />
                        {pack.lessons.length} phần
                      </span>
                      <span className="inline-flex items-center gap-1 bg-purple-50 border border-purple-100 px-2.5 py-1 rounded-full">
                        <Layers className="w-3 h-3 text-purple-500" />
                        {pack.flashcards.length} thẻ
                      </span>
                      <span className="inline-flex items-center gap-1 bg-sky-50 border border-sky-100 px-2.5 py-1 rounded-full">
                        <Target className="w-3 h-3 text-sky-500" />
                        {pack.quizzes.length} câu
                      </span>
                      <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-100 px-2.5 py-1 rounded-full">
                        <Clock className="w-3 h-3 text-amber-500" />
                        {pack.estimatedMinutes}p
                      </span>
                    </div>

                    <div className="space-y-1.5 mt-auto">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-rose-700/75">Tiến độ hoàn thành</span>
                        <span className={style.headerText}>{pct}%</span>
                      </div>
                      <div className="h-2.5 bg-pink-50 rounded-full overflow-hidden border border-pink-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${style.progressBar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {prog && prog.bestScorePercent > 0 && (
                        <div className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 pt-0.5">
                          <Trophy className="w-3 h-3" />
                          Điểm Quiz cao nhất: {prog.bestScorePercent}% ({(prog.bestScorePercent / 10).toFixed(1)}/10)
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => onOpenPack(pack.id, 'lessons')}
                        className="cute-btn inline-flex items-center justify-center gap-1 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold py-2.5 rounded-xl shadow-sm cursor-pointer"
                      >
                        Vào học ngay
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onOpenPack(pack.id, 'quiz')}
                        className="cute-btn inline-flex items-center justify-center gap-1 bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold py-2.5 rounded-xl cursor-pointer"
                      >
                        <Target className="w-3.5 h-3.5" />
                        Làm Quiz
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            <button
              onClick={onOpenImporter}
              className="cute-card-hover min-h-[280px] rounded-[1.5rem] border-2 border-dashed border-pink-300 bg-white/60 hover:bg-white p-6 flex flex-col items-center justify-center gap-3 text-center cursor-pointer group"
            >
              <div className="w-16 h-16 rounded-2xl bg-pink-100 group-hover:bg-pink-200/80 text-pink-500 flex items-center justify-center transition-colors">
                <Sparkles className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-rose-800">
                  Thêm bài học mới
                </h3>
                <p className="text-xs text-rose-600/75 mt-1 max-w-[200px]">
                  Copy form mẫu → dán tài liệu vào Gemini → dán kết quả về đây!
                </p>
              </div>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
