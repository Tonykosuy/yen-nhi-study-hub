import { CheckCircle2, Circle, GitBranch, Lightbulb, Sparkles, Target } from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import type { StudyPack } from '../types/study';

interface LessonViewProps {
  pack: StudyPack;
  completedLessonIds: string[];
  onToggleLesson: (lessonId: string) => void;
  onGoMindMap: () => void;
  onGoQuiz: () => void;
}

export function LessonView({
  pack,
  completedLessonIds,
  onToggleLesson,
  onGoMindMap,
  onGoQuiz,
}: LessonViewProps) {
  const total = pack.lessons.length || 1;
  const doneCount = completedLessonIds.length;
  const pct = Math.round((doneCount / total) * 100);

  return (
    <div className="space-y-5">
      {/* Progress encouragement banner */}
      <div className="cute-card p-5 flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-r from-white via-pink-50/50 to-amber-50/40">
        <img
          src={assetUrl(pct === 100 ? STICKERS.trophy : STICKERS.study)}
          alt="Sticker học bài"
          className="w-20 h-20 object-contain sticker-img shrink-0"
        />
        <div className="flex-1 w-full space-y-2 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-rose-900">
              {pct === 100
                ? 'Em bé đã hiểu hết toàn bộ kiến thức rồi! 🎉'
                : 'Đọc gọn từng phần & tick "Đã hiểu" nhé!'}
            </h2>
            <span className="text-xs font-bold bg-pink-100 text-pink-700 px-3 py-1 rounded-full">
              {doneCount}/{pack.lessons.length} phần ({pct}%)
            </span>
          </div>
          <div className="h-3 bg-pink-100/70 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Lesson cards */}
      {pack.lessons.length === 0 ? (
        <div className="cute-card p-8 text-center text-rose-700/80 text-sm">
          Bài này chưa có phần kiến thức tóm tắt — em bé chuyển qua tab Trắc nghiệm hoặc Flashcard ôn luôn nhé!
        </div>
      ) : (
        <div className="space-y-4">
          {pack.lessons.map((lesson, idx) => {
            const done = completedLessonIds.includes(lesson.id);
            return (
              <article
                key={lesson.id}
                className={`cute-card p-5 sm:p-6 transition-all ${
                  done ? 'border-emerald-200 bg-emerald-50/25' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-pink-50 border border-pink-100 flex items-center justify-center text-xl shrink-0">
                      {lesson.icon || '✨'}
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                        Phần {idx + 1}
                      </span>
                      <h3 className="font-display text-xl font-bold text-rose-900 leading-snug">
                        {lesson.title}
                      </h3>
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleLesson(lesson.id)}
                    className={`cute-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer border transition-colors ${
                      done
                        ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm'
                        : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
                    }`}
                  >
                    {done ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Đã hiểu rồi!
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4 text-rose-300" />
                        Đánh dấu đã hiểu
                      </>
                    )}
                  </button>
                </div>

                {/* Key Point */}
                <div className="mt-4 rounded-2xl bg-gradient-to-r from-pink-50 to-rose-50/70 border border-pink-200/80 p-4">
                  <div className="text-[11px] font-bold text-rose-500 uppercase tracking-wide flex items-center gap-1 mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Ý cốt lõi cần nhớ
                  </div>
                  <p className="font-semibold text-rose-900 leading-relaxed">{lesson.keyPoint}</p>
                </div>

                {/* Bullets */}
                {lesson.bullets.length > 0 && (
                  <ul className="mt-4 space-y-2.5 pl-1">
                    {lesson.bullets.map((b, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-2.5 text-sm text-rose-900/85 leading-relaxed">
                        <span className="w-5 h-5 rounded-full bg-violet-100 text-violet-600 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                          {bIdx + 1}
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Example & Memory Tip */}
                {(lesson.example || lesson.memoryTip) && (
                  <div className="mt-4 grid sm:grid-cols-2 gap-3">
                    {lesson.example && (
                      <div className="rounded-2xl bg-sky-50/70 border border-sky-200/80 p-3.5">
                        <div className="text-[11px] font-bold text-sky-600 mb-1">
                          🌟 Ví dụ dễ hiểu
                        </div>
                        <p className="text-xs sm:text-sm text-sky-900/85 leading-relaxed">
                          {lesson.example}
                        </p>
                      </div>
                    )}
                    {lesson.memoryTip && (
                      <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-3.5">
                        <div className="text-[11px] font-bold text-amber-600 flex items-center gap-1 mb-1">
                          <Lightbulb className="w-3.5 h-3.5" />
                          Mẹo nhớ nhanh
                        </div>
                        <p className="text-xs sm:text-sm text-amber-900/90 font-medium leading-relaxed">
                          {lesson.memoryTip}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Next step actions */}
      <div className="cute-card p-5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-violet-50/60 to-pink-50/60">
        <p className="text-sm font-semibold text-rose-800">
          Nắm vững ý chính rồi! Em bé muốn xem sơ đồ tư duy hay thử làm Quiz ngay?
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onGoMindMap}
            className="cute-btn inline-flex items-center gap-1.5 bg-white text-violet-700 border-2 border-violet-200 font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <GitBranch className="w-4 h-4" />
            Xem Sơ Đồ Tư Duy
          </button>
          <button
            onClick={onGoQuiz}
            className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
          >
            <Target className="w-4 h-4" />
            Chơi Trắc Nghiệm Ngay
          </button>
        </div>
      </div>
    </div>
  );
}
