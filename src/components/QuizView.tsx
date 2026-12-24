import { useEffect, useMemo, useState } from 'react';
import { fireConfetti } from '../utils/confetti';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Layers,
  Play,
  RotateCcw,
  Save,
  Shuffle,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  assetUrl,
  pickRandom,
  QUIZ_CORRECT_NOTES,
  QUIZ_VICTORY_NOTES,
  QUIZ_WRONG_NOTES,
  STICKERS,
} from '../data/memories';
import { OPTION_LETTERS, prepareQuizQuestions } from '../utils/shuffle';
import type { PackProgress, QuizAttempt, QuizMode, QuizQuestion, StudyPack } from '../types/study';

interface QuizViewProps {
  pack: StudyPack;
  progress?: PackProgress;
  onRecordSingleAnswer?: (questionId: string, isCorrect: boolean) => void;
  onRecordAttempt: (attempt: QuizAttempt, answeredCorrectIds: string[]) => void;
}

type Phase = 'setup' | 'playing' | 'results';

interface AnswerRecord {
  question: QuizQuestion;
  selectedIndex: number;
  isCorrect: boolean;
}

interface StageChunk {
  index: number; // 0 = all, 1..N = chunk
  label: string;
  start: number; // 0-based inclusive
  end: number; // 0-based exclusive
}

function buildStageChunks(total: number, chunkSize = 50): StageChunk[] {
  const chunks: StageChunk[] = [
    { index: 0, label: `Tất cả (1–${total})`, start: 0, end: total },
  ];
  if (total <= chunkSize) return chunks;

  let start = 0;
  let idx = 1;
  while (start < total) {
    let end = Math.min(start + chunkSize, total);
    // Merge small trailing remainder (<= 20) into the final stage (e.g., 251–314)
    if (total - end > 0 && total - end <= 20) {
      end = total;
    }
    chunks.push({
      index: idx,
      label: `Chặng ${idx} (${start + 1}–${end})`,
      start,
      end,
    });
    start = end;
    idx += 1;
  }
  return chunks;
}

export function QuizView({ pack, progress, onRecordSingleAnswer, onRecordAttempt }: QuizViewProps) {
  const [phase, setPhase] = useState<Phase>('setup');
  const [mode, setMode] = useState<QuizMode>('practice');
  const [selectedStage, setSelectedStage] = useState<number>(0);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [questionLimit, setQuestionLimit] = useState<number>(() =>
    pack.quizzes.length > 50 ? 20 : 0
  );
  const [customCountInput, setCustomCountInput] = useState<string>(() =>
    pack.quizzes.length > 50 ? '20' : ''
  );

  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);

  // Reset stage/limit when switching between packs
  useEffect(() => {
    setPhase('setup');
    setSelectedStage(0);
    setMode('practice');
    const defaultLim = pack.quizzes.length > 50 ? 20 : 0;
    setQuestionLimit(defaultLim);
    setCustomCountInput(defaultLim > 0 ? String(defaultLim) : '');
  }, [pack.id, pack.quizzes.length]);

  const validIdSet = useMemo(() => new Set(pack.quizzes.map((q) => q.id)), [pack.quizzes]);
  const wrongIds = useMemo(
    () => (progress?.wrongQuestionIds || []).filter((id) => validIdSet.has(id)),
    [progress?.wrongQuestionIds, validIdSet]
  );
  const masteredIds = useMemo(
    () => (progress?.masteredQuestionIds || []).filter((id) => validIdSet.has(id)),
    [progress?.masteredQuestionIds, validIdSet]
  );
  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const unmasteredIds = useMemo(
    () => pack.quizzes.filter((q) => !masteredSet.has(q.id)).map((q) => q.id),
    [pack.quizzes, masteredSet]
  );
  const attempts = progress?.attempts || [];

  const stageChunks = useMemo(() => buildStageChunks(pack.quizzes.length, 50), [pack.quizzes.length]);
  const activeStage = stageChunks.find((c) => c.index === selectedStage) || stageChunks[0];

  const activePool = useMemo(() => {
    const sliced = pack.quizzes.slice(activeStage.start, activeStage.end);
    if (mode === 'mistakes') {
      const wrongSet = new Set(wrongIds);
      return pack.quizzes.filter((q) => wrongSet.has(q.id));
    }
    if (mode === 'unmastered') {
      return sliced.filter((q) => !masteredSet.has(q.id));
    }
    return sliced;
  }, [pack.quizzes, activeStage, mode, wrongIds, masteredSet]);

  const masteryPct =
    pack.quizzes.length > 0 ? Math.round((masteredIds.length / pack.quizzes.length) * 100) : 0;

  useEffect(() => {
    if (phase !== 'playing') return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const startQuiz = (overrideMode?: QuizMode) => {
    const activeMode = overrideMode ?? mode;
    if (overrideMode) setMode(overrideMode);

    let onlyIds: string[] | undefined;
    if (activeMode === 'mistakes') {
      onlyIds = wrongIds;
    } else if (activeMode === 'unmastered') {
      const sliced = pack.quizzes.slice(activeStage.start, activeStage.end);
      onlyIds = sliced.filter((q) => !masteredSet.has(q.id)).map((q) => q.id);
    } else if (activeStage.index !== 0) {
      onlyIds = pack.quizzes.slice(activeStage.start, activeStage.end).map((q) => q.id);
    }

    const poolSize = onlyIds ? onlyIds.length : pack.quizzes.length;
    if (poolSize === 0) return;

    const effectiveLimit =
      activeMode === 'mistakes'
        ? 0
        : questionLimit > 0 && questionLimit < poolSize
          ? questionLimit
          : 0;

    const prepared = prepareQuizQuestions(pack.quizzes, {
      shuffleQuestions,
      shuffleOptions,
      limit: effectiveLimit || null,
      onlyIds,
    });
    if (prepared.length === 0) return;

    setSessionQuestions(prepared);
    setCurrentIdx(0);
    setSelectedIdx(null);
    setAnswers([]);
    setCombo(0);
    setBestCombo(0);
    setFeedbackMsg('');
    setElapsedSec(0);
    setPhase('playing');
  };

  const currentQuestion = sessionQuestions[currentIdx];

  const finishQuiz = (finalAnswers: AnswerRecord[]) => {
    if (finalAnswers.length === 0) {
      setPhase('setup');
      return;
    }
    const score = finalAnswers.filter((a) => a.isCorrect).length;
    const total = finalAnswers.length;
    const correctIds = finalAnswers.filter((a) => a.isCorrect).map((a) => a.question.id);
    const missedIds = finalAnswers.filter((a) => !a.isCorrect).map((a) => a.question.id);

    const attempt: QuizAttempt = {
      id: `att-${Date.now().toString(36)}`,
      packId: pack.id,
      date: new Date().toISOString(),
      score,
      total,
      mode,
      durationSec: elapsedSec,
      wrongQuestionIds: missedIds,
    };
    onRecordAttempt(attempt, correctIds);
    setPhase('results');

    const pct = total > 0 ? score / total : 0;
    if (pct >= 0.7) {
      fireConfetti({
        particleCount: 100,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#f472b6', '#c084fc', '#fb923c', '#34d399', '#fde047'],
      });
    }
  };

  const handleSelectOption = (optIdx: number) => {
    if (!currentQuestion) return;
    if (mode !== 'exam' && selectedIdx !== null) return;

    const isCorrect = optIdx === currentQuestion.correctIndex;
    const record: AnswerRecord = {
      question: currentQuestion,
      selectedIndex: optIdx,
      isCorrect,
    };

    // Persist every single answer immediately (no lost progress if closed mid-quiz!)
    onRecordSingleAnswer?.(currentQuestion.id, isCorrect);

    if (mode === 'exam') {
      const nextAnswers = [...answers, record];
      setAnswers(nextAnswers);
      if (currentIdx + 1 >= sessionQuestions.length) {
        finishQuiz(nextAnswers);
      } else {
        setCurrentIdx((i) => i + 1);
      }
      return;
    }

    // Practice / Unmastered / Mistakes mode: instant feedback!
    setSelectedIdx(optIdx);
    setAnswers((prev) => [...prev, record]);
    if (isCorrect) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      setFeedbackMsg(pickRandom(QUIZ_CORRECT_NOTES));
    } else {
      setCombo(0);
      setFeedbackMsg(pickRandom(QUIZ_WRONG_NOTES));
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= sessionQuestions.length) {
      finishQuiz(answers);
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedIdx(null);
      setFeedbackMsg('');
    }
  };

  const handleCustomCountChange = (val: string) => {
    setCustomCountInput(val);
    const num = parseInt(val, 10);
    if (!Number.isNaN(num) && num > 0) {
      setQuestionLimit(Math.min(num, pack.quizzes.length));
    } else if (val.trim() === '') {
      setQuestionLimit(0);
    }
  };

  const resultStats = useMemo(() => {
    const score = answers.filter((a) => a.isCorrect).length;
    const total = answers.length || 1;
    const pct = Math.round((score / total) * 100);
    const outOf10 = ((score / total) * 10).toFixed(1);
    const missed = answers.filter((a) => !a.isCorrect);
    return { score, total: answers.length, pct, outOf10, missed };
  }, [answers]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (pack.quizzes.length === 0) {
    return (
      <div className="cute-card p-10 text-center text-rose-700/80 text-sm">
        Bộ bài này chưa có câu hỏi trắc nghiệm nào.
      </div>
    );
  }

  // SETUP SCREEN
  if (phase === 'setup') {
    const poolCount = activePool.length;
    const presetCounts = [10, 20, 30, 50, 100].filter((n) => n < poolCount);
    const targetSessionCount =
      mode === 'mistakes'
        ? wrongIds.length
        : questionLimit > 0 && questionLimit < poolCount
          ? questionLimit
          : poolCount;

    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <div className="cute-card p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <img
              src={assetUrl(STICKERS.cheer)}
              alt="Cổ vũ làm bài"
              className="w-24 h-24 object-contain sticker-img shrink-0 animate-float"
            />
            <div className="text-center sm:text-left flex-1 min-w-0">
              <h2 className="font-display text-2xl font-bold text-rose-900">
                Thiết lập lượt trắc nghiệm
              </h2>
              <p className="text-sm text-rose-700/80 mt-0.5">
                Bộ này có <strong>{pack.quizzes.length} câu hỏi</strong>. Tiến trình từng câu được lưu ngay tức thì và đồng bộ trực tiếp qua Google Sheets cho em bé!
              </p>
            </div>
          </div>

          {/* Mastery Progress Bar */}
          <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-pink-50 to-violet-50 border-2 border-pink-100 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
              <span className="text-rose-900 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                Đã chinh phục {masteredIds.length} / {pack.quizzes.length} câu ({masteryPct}%)
              </span>
              <span className="text-xs font-semibold text-violet-700 bg-white/80 px-2.5 py-0.5 rounded-full border border-violet-100">
                Còn {unmasteredIds.length} câu chưa thuộc
              </span>
            </div>
            <div className="h-3 bg-white rounded-full overflow-hidden border border-pink-200/80 shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-400 to-purple-500 transition-all duration-500"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          </div>

          {/* Mode Cards (4 modes) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setMode('practice')}
              className={`cute-btn p-4 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                mode === 'practice'
                  ? 'border-pink-400 bg-pink-50/80 shadow-sm'
                  : 'border-pink-100 bg-white hover:bg-pink-50/40'
              }`}
            >
              <div className="text-2xl mb-1.5">🌸</div>
              <div className="font-display font-bold text-rose-900 text-sm">Ôn Tập Vui Vẻ</div>
              <p className="text-[11px] text-rose-700/75 mt-1 leading-snug">
                Hiện đáp án & giải thích ngay kèm sticker cổ vũ!
              </p>
            </button>

            <button
              type="button"
              disabled={unmasteredIds.length === 0}
              onClick={() => setMode('unmastered')}
              className={`cute-btn p-4 rounded-2xl border-2 text-left transition-all ${
                unmasteredIds.length === 0
                  ? 'opacity-50 border-gray-200 bg-gray-50 cursor-not-allowed'
                  : mode === 'unmastered'
                    ? 'border-emerald-400 bg-emerald-50/80 shadow-sm cursor-pointer'
                    : 'border-pink-100 bg-white hover:bg-emerald-50/40 cursor-pointer'
              }`}
            >
              <div className="text-2xl mb-1.5">🎯</div>
              <div className="font-display font-bold text-rose-900 text-sm">
                Câu Chưa Thuộc ({unmasteredIds.length})
              </div>
              <p className="text-[11px] text-rose-700/75 mt-1 leading-snug">
                {unmasteredIds.length > 0
                  ? 'Chỉ luyện những câu em chưa trả lời đúng lần nào!'
                  : 'Xuất sắc! Em đã chinh phục hết 100%!'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('exam')}
              className={`cute-btn p-4 rounded-2xl border-2 text-left cursor-pointer transition-all ${
                mode === 'exam'
                  ? 'border-violet-400 bg-violet-50/80 shadow-sm'
                  : 'border-pink-100 bg-white hover:bg-violet-50/40'
              }`}
            >
              <div className="text-2xl mb-1.5">⏱️</div>
              <div className="font-display font-bold text-rose-900 text-sm">Thi Thử Tính Giờ</div>
              <p className="text-[11px] text-rose-700/75 mt-1 leading-snug">
                Làm liền mạch như thi thật, chấm & chữa bài cuối lượt.
              </p>
            </button>

            <button
              type="button"
              disabled={wrongIds.length === 0}
              onClick={() => setMode('mistakes')}
              className={`cute-btn p-4 rounded-2xl border-2 text-left transition-all ${
                wrongIds.length === 0
                  ? 'opacity-50 border-gray-200 bg-gray-50 cursor-not-allowed'
                  : mode === 'mistakes'
                    ? 'border-orange-400 bg-orange-50/80 shadow-sm cursor-pointer'
                    : 'border-pink-100 bg-white hover:bg-orange-50/40 cursor-pointer'
              }`}
            >
              <div className="text-2xl mb-1.5">🔥</div>
              <div className="font-display font-bold text-rose-900 text-sm">
                Ôn Câu Hay Sai ({wrongIds.length})
              </div>
              <p className="text-[11px] text-rose-700/75 mt-1 leading-snug">
                {wrongIds.length > 0
                  ? 'Phục thù đúng những câu em từng chọn nhầm!'
                  : 'Chưa có câu sai nào — em bé giỏi quá!'}
              </p>
            </button>
          </div>

          {/* Stage Range Filter (only for large banks > 50) */}
          {mode !== 'mistakes' && stageChunks.length > 1 && (
            <div className="space-y-2.5 pt-1">
              <div className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-violet-500" />
                Chọn chặng ôn tập (chia nhỏ cho dễ thuộc):
              </div>
              <div className="flex flex-wrap gap-2">
                {stageChunks.map((chunk) => {
                  const slice = pack.quizzes.slice(chunk.start, chunk.end);
                  const doneInChunk = slice.filter((q) => masteredSet.has(q.id)).length;
                  const active = selectedStage === chunk.index;
                  const isFull = doneInChunk === slice.length && slice.length > 0;
                  return (
                    <button
                      key={chunk.index}
                      type="button"
                      onClick={() => setSelectedStage(chunk.index)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer border-2 transition-all ${
                        active
                          ? 'bg-violet-500 text-white border-violet-500 shadow-sm'
                          : isFull
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-white text-rose-800 border-pink-200 hover:bg-pink-50'
                      }`}
                    >
                      <span>{chunk.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                          active
                            ? 'bg-white/25 text-white'
                            : isFull
                              ? 'bg-emerald-200/70 text-emerald-800'
                              : 'bg-pink-100 text-rose-600'
                        }`}
                      >
                        {doneInChunk}/{slice.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Shuffle toggles */}
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center justify-between gap-3 bg-rose-50/60 border border-pink-100 rounded-2xl px-4 py-3 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Shuffle className="w-4 h-4 text-pink-500 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-rose-900">Trộn thứ tự câu hỏi</div>
                  <div className="text-[11px] text-rose-600/75">Mỗi lần làm ra đề mới</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
                className="w-5 h-5 accent-pink-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 bg-violet-50/60 border border-violet-100 rounded-2xl px-4 py-3 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-violet-500 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-rose-900">Trộn đáp án A/B/C/D</div>
                  <div className="text-[11px] text-rose-600/75">Tránh nhớ vẹt vị trí</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="w-5 h-5 accent-violet-500 cursor-pointer"
              />
            </label>
          </div>

          {/* Flexible Question Count */}
          {mode !== 'mistakes' && poolCount > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-pink-500" />
                Số câu làm lượt này (tối đa {poolCount} câu):
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {presetCounts.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setQuestionLimit(n);
                      setCustomCountInput(String(n));
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                      questionLimit === n
                        ? 'bg-rose-500 text-white border-rose-500'
                        : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
                    }`}
                  >
                    {n} câu
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setQuestionLimit(0);
                    setCustomCountInput('');
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                    questionLimit === 0 || questionLimit >= poolCount
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
                  }`}
                >
                  Tất cả ({poolCount})
                </button>
                <div className="inline-flex items-center gap-1.5 bg-white border-2 border-pink-200 rounded-full px-3 py-1 ml-0 sm:ml-1">
                  <span className="text-[11px] font-semibold text-rose-600">Tự nhập:</span>
                  <input
                    type="number"
                    min={1}
                    max={pack.quizzes.length}
                    value={customCountInput}
                    onChange={(e) => handleCustomCountChange(e.target.value)}
                    placeholder="vd: 25"
                    className="w-14 text-xs font-bold text-rose-900 bg-transparent focus:outline-none text-center"
                  />
                </div>
              </div>
            </div>
          )}

          {mode !== 'mistakes' && poolCount === 0 && (
            <div className="text-center text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
              🎉 Em đã trả lời đúng tất cả câu hỏi ở chặng này rồi! Chọn chặng khác hoặc "Ôn Tập Vui Vẻ" nhé!
            </div>
          )}

          <button
            disabled={targetSessionCount === 0}
            onClick={() => startQuiz()}
            className="cute-btn w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 hover:from-pink-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-display font-bold text-lg py-4 rounded-2xl shadow-lg shadow-pink-200 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-white" />
            {targetSessionCount > 0
              ? `Bắt đầu làm ${targetSessionCount} câu thôi nào!`
              : 'Không có câu phù hợp trong chặng này'}
          </button>
        </div>

        {/* Past attempts history */}
        {attempts.length > 0 && (
          <div className="cute-card p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-rose-900 flex items-center gap-2">
              <History className="w-4 h-4 text-rose-400" />
              Lịch sử làm bài gần đây
            </h3>
            <div className="flex flex-wrap gap-2">
              {attempts.slice(0, 8).map((att) => {
                const pct = att.total > 0 ? Math.round((att.score / att.total) * 100) : 0;
                return (
                  <div
                    key={att.id}
                    className={`text-xs px-3 py-2 rounded-xl border font-semibold ${
                      pct >= 80
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : pct >= 50
                          ? 'bg-amber-50 border-amber-200 text-amber-700'
                          : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {att.score}/{att.total} ({pct}%) • {formatTime(att.durationSec)}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // PLAYING SCREEN
  if (phase === 'playing' && currentQuestion) {
    const progressPct = ((currentIdx + (selectedIdx !== null ? 1 : 0)) / sessionQuestions.length) * 100;
    const isAnswered = selectedIdx !== null;
    const isCorrect = isAnswered && selectedIdx === currentQuestion.correctIndex;
    const isMasteredBefore = masteredSet.has(currentQuestion.id);

    return (
      <div className="space-y-4 max-w-3xl mx-auto">
        {/* Top bar */}
        <div className="cute-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <div className="flex items-center gap-2">
              <span className="bg-pink-100 text-pink-700 px-3 py-1 rounded-full">
                Câu {currentIdx + 1} / {sessionQuestions.length}
              </span>
              {isMasteredBefore && (
                <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full text-[11px]">
                  ⭐ Đã từng đúng
                </span>
              )}
              {answers.length > 0 && (
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full text-[11px]">
                  ✓ Đã lưu {answers.length} câu
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {combo >= 2 && (
                <span className="inline-flex items-center gap-1 bg-orange-100 text-orange-600 px-3 py-1 rounded-full animate-pop-in">
                  <Flame className="w-3.5 h-3.5 fill-orange-500" />
                  Combo x{combo}!
                </span>
              )}
              <span className="inline-flex items-center gap-1 bg-violet-50 text-violet-700 border border-violet-100 px-3 py-1 rounded-full">
                <Clock className="w-3.5 h-3.5" />
                {formatTime(elapsedSec)}
              </span>
              <button
                onClick={() => (answers.length > 0 ? finishQuiz(answers) : setPhase('setup'))}
                className="inline-flex items-center gap-1 text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-full cursor-pointer"
                title={answers.length > 0 ? 'Lưu kết quả các câu đã làm lên Google Sheets' : 'Quay lại'}
              >
                {answers.length > 0 ? (
                  <>
                    <Save className="w-3 h-3" />
                    Lưu & nộp
                  </>
                ) : (
                  'Thoát'
                )}
              </button>
            </div>
          </div>
          <div className="h-2.5 bg-pink-50 rounded-full overflow-hidden border border-pink-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="cute-card p-5 sm:p-8 space-y-5">
          <h3 className="font-display text-lg sm:text-2xl font-bold text-rose-950 leading-relaxed">
            {currentQuestion.question}
          </h3>

          <div className="space-y-3">
            {currentQuestion.options.map((opt, optIdx) => {
              let btnStyle =
                'bg-white hover:bg-pink-50/70 border-pink-200 text-rose-900 hover:border-pink-400';

              if (isAnswered) {
                if (optIdx === currentQuestion.correctIndex) {
                  btnStyle = 'bg-emerald-50 border-emerald-400 text-emerald-900 ring-2 ring-emerald-200';
                } else if (optIdx === selectedIdx) {
                  btnStyle = 'bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-200';
                } else {
                  btnStyle = 'bg-gray-50/70 border-gray-200 text-gray-500 opacity-75';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={isAnswered && mode !== 'exam'}
                  onClick={() => handleSelectOption(optIdx)}
                  className={`cute-btn w-full flex items-start gap-3.5 text-left p-4 rounded-2xl border-2 transition-all ${
                    isAnswered ? '' : 'cursor-pointer'
                  } ${btnStyle}`}
                >
                  <span
                    className={`w-8 h-8 rounded-xl font-display font-bold text-sm flex items-center justify-center shrink-0 ${
                      isAnswered && optIdx === currentQuestion.correctIndex
                        ? 'bg-emerald-500 text-white'
                        : isAnswered && optIdx === selectedIdx
                          ? 'bg-rose-500 text-white'
                          : 'bg-pink-100 text-rose-700'
                    }`}
                  >
                    {OPTION_LETTERS[optIdx] || optIdx + 1}
                  </span>
                  <span className="text-sm sm:text-base font-medium leading-snug pt-0.5 flex-1">
                    {opt}
                  </span>
                  {isAnswered && optIdx === currentQuestion.correctIndex && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-1" />
                  )}
                  {isAnswered && optIdx === selectedIdx && optIdx !== currentQuestion.correctIndex && (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-1" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Feedback + Sticker Reaction */}
          {isAnswered && mode !== 'exam' && (
            <div
              className={`rounded-2xl border-2 p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-4 animate-pop-in ${
                isCorrect
                  ? 'bg-emerald-50/80 border-emerald-200'
                  : 'bg-pink-50/80 border-pink-200'
              }`}
            >
              <img
                src={assetUrl(isCorrect ? STICKERS.cheer : STICKERS.hug)}
                alt={isCorrect ? 'Chúc mừng' : 'Ôm động viên'}
                className="w-24 h-24 object-contain sticker-img shrink-0"
              />
              <div className="flex-1 space-y-1.5 text-center sm:text-left">
                <div
                  className={`font-display font-bold text-base ${
                    isCorrect ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {feedbackMsg}
                </div>
                {currentQuestion.explanation && (
                  <p className="text-sm text-rose-900/85 leading-relaxed">
                    <strong>Giải thích:</strong> {currentQuestion.explanation}
                  </p>
                )}
              </div>
              <button
                onClick={handleNext}
                className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold px-5 py-3 rounded-2xl shadow-md shrink-0 cursor-pointer"
              >
                {currentIdx + 1 >= sessionQuestions.length ? 'Xem kết quả' : 'Câu tiếp'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // RESULTS SCREEN
  const victoryMsg =
    resultStats.pct >= 70
      ? pickRandom(QUIZ_VICTORY_NOTES)
      : 'Hông sao đâu em bé ơi! Sai đâu mình sửa đó, lần sau chắc chắn điểm cao vút nha 🤗💖';

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="cute-card p-6 sm:p-8 text-center space-y-5 bg-gradient-to-br from-white via-pink-50/60 to-violet-50/50">
        <img
          src={assetUrl(resultStats.pct >= 50 ? STICKERS.trophy : STICKERS.hug)}
          alt="Kết quả"
          className="w-32 h-32 mx-auto object-contain sticker-img animate-float"
        />
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-700 text-xs font-bold px-3.5 py-1 rounded-full">
            <Trophy className="w-3.5 h-3.5" />
            Hoàn thành lượt ôn tập • Đã lưu tiến trình!
          </div>
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-rose-900 pt-1">
            {resultStats.outOf10} <span className="text-2xl text-rose-400">/ 10</span>
          </h2>
          <p className="text-sm sm:text-base font-semibold text-rose-700 pt-1">{victoryMsg}</p>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
          <div className="bg-white rounded-2xl border border-pink-100 p-3 shadow-sm">
            <div className="font-display font-bold text-xl text-emerald-600">
              {resultStats.score}/{resultStats.total}
            </div>
            <div className="text-[11px] text-rose-600/75">Câu đúng</div>
          </div>
          <div className="bg-white rounded-2xl border border-pink-100 p-3 shadow-sm">
            <div className="font-display font-bold text-xl text-pink-600">
              {resultStats.pct}%
            </div>
            <div className="text-[11px] text-rose-600/75">Chính xác</div>
          </div>
          <div className="bg-white rounded-2xl border border-pink-100 p-3 shadow-sm">
            <div className="font-display font-bold text-xl text-violet-600">
              {formatTime(elapsedSec)}
            </div>
            <div className="text-[11px] text-rose-600/75">Thời gian</div>
          </div>
        </div>
        {bestCombo >= 2 && (
          <p className="text-xs font-bold text-orange-600">
            🔥 Chuỗi trả lời đúng liên tiếp cao nhất: {bestCombo} câu!
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            onClick={() => startQuiz('practice')}
            className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold px-5 py-3 rounded-2xl shadow-md cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Làm lại (Trộn đề mới)
          </button>
          {resultStats.missed.length > 0 && (
            <button
              onClick={() => startQuiz('mistakes')}
              className="cute-btn inline-flex items-center gap-2 bg-orange-50 hover:bg-orange-100 text-orange-700 border-2 border-orange-200 font-display font-bold px-5 py-3 rounded-2xl cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              Ôn lại {resultStats.missed.length} câu sai
            </button>
          )}
          <button
            onClick={() => setPhase('setup')}
            className="cute-btn bg-white hover:bg-pink-50 text-rose-700 border-2 border-pink-200 font-display font-bold px-5 py-3 rounded-2xl cursor-pointer"
          >
            Quay lại thiết lập
          </button>
        </div>
      </div>

      {/* Answer Review */}
      <div className="cute-card p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-rose-900">
          Chi tiết đáp án & giải thích
        </h3>
        <div className="space-y-3">
          {answers.map((rec, i) => (
            <div
              key={`${rec.question.id}-${i}`}
              className={`p-4 rounded-2xl border-2 space-y-1.5 ${
                rec.isCorrect
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : 'bg-rose-50/60 border-rose-200'
              }`}
            >
              <div className="flex items-start gap-2">
                {rec.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 text-sm">
                  <div className="font-bold text-rose-950">
                    Câu {i + 1}: {rec.question.question}
                  </div>
                  {!rec.isCorrect && (
                    <div className="text-rose-600 text-xs mt-1">
                      Em chọn: <strong>{rec.question.options[rec.selectedIndex]}</strong>
                    </div>
                  )}
                  <div className="text-emerald-700 text-xs mt-0.5">
                    Đáp án đúng:{' '}
                    <strong>{rec.question.options[rec.question.correctIndex]}</strong>
                  </div>
                  {rec.question.explanation && (
                    <div className="text-rose-800/80 text-xs mt-1 leading-relaxed">
                      💡 {rec.question.explanation}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
