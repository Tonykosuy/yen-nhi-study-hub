import { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ClipboardPaste,
  ExternalLink,
  Layers,
  BookOpen,
  GitBranch,
  Target,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import { THEME_OPTIONS, THEME_STYLES } from '../data/themes';
import { parseGeminiOutput } from '../utils/geminiParser';
import { buildGeminiPrompt, GEMINI_FIX_PROMPT } from '../utils/geminiPrompt';
import type { StudyPack, ThemeColor } from '../types/study';

interface GeminiImporterProps {
  onCreatePack: (pack: StudyPack) => void;
}

function countMindMapNodes(node: StudyPack['mindMap']): number {
  let total = 1;
  for (const c of node.children || []) {
    total += countMindMapNodes(c);
  }
  return total;
}

export function GeminiImporter({ onCreatePack }: GeminiImporterProps) {
  const [subjectHint, setSubjectHint] = useState('');
  const [questionCount, setQuestionCount] = useState(15);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedFix, setCopiedFix] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);

  const [rawOutput, setRawOutput] = useState('');
  const [titleOverride, setTitleOverride] = useState('');
  const [subjectOverride, setSubjectOverride] = useState('');
  const [themeOverride, setThemeOverride] = useState<ThemeColor | null>(null);

  const promptText = useMemo(
    () => buildGeminiPrompt({ subjectHint, questionCount, difficulty }),
    [subjectHint, questionCount, difficulty]
  );

  const parseResult = useMemo(() => {
    if (!rawOutput.trim()) return null;
    return parseGeminiOutput(rawOutput);
  }, [rawOutput]);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2600);
    } catch {
      setShowPromptPreview(true);
    }
  };

  const handleCopyFixPrompt = async () => {
    try {
      await navigator.clipboard.writeText(GEMINI_FIX_PROMPT);
      setCopiedFix(true);
      setTimeout(() => setCopiedFix(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  const handlePasteClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setRawOutput(text);
    } catch {
      // Browser may block clipboard read; user can Ctrl+V manually
    }
  };

  const handleSavePack = () => {
    if (!parseResult || !parseResult.ok) return;
    const finalPack: StudyPack = {
      ...parseResult.pack,
      title: titleOverride.trim() || parseResult.pack.title,
      subject: subjectOverride.trim() || parseResult.pack.subject,
      colorTheme: themeOverride || parseResult.pack.colorTheme,
    };
    confetti({
      particleCount: 70,
      spread: 65,
      origin: { y: 0.65 },
      colors: ['#f472b6', '#c084fc', '#fb923c', '#34d399', '#fde047'],
    });
    onCreatePack(finalPack);
  };

  const activeTheme: ThemeColor =
    themeOverride || (parseResult?.ok ? parseResult.pack.colorTheme : 'pink');

  return (
    <div className="space-y-6 pb-24 md:pb-12 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="cute-card p-6 sm:p-7 bg-gradient-to-br from-white via-pink-50/70 to-violet-50/60 flex flex-col sm:flex-row items-center gap-5">
        <img
          src={assetUrl(STICKERS.study)}
          alt="Em bé học với Gemini"
          className="w-24 h-24 sm:w-28 sm:h-28 object-contain sticker-img shrink-0 animate-float"
        />
        <div className="text-center sm:text-left space-y-1.5">
          <div className="inline-flex items-center gap-1.5 bg-pink-100 text-pink-700 text-xs font-bold px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            Biến tài liệu dài thành bài học cute trong 30 giây
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-rose-900">
            Tạo bài ôn tập cùng Google Gemini
          </h1>
          <p className="text-sm text-rose-700/80">
            Em bé chỉ cần: <strong>Copy form mẫu</strong> → dán kèm tài liệu vào{' '}
            <strong>Google Gemini</strong> → copy kết quả dán về đây là web tự tạo lý thuyết, sơ đồ tư duy, flashcard và quiz trộn đề luôn!
          </p>
        </div>
      </div>

      {/* Step 1: Copy Form Mẫu */}
      <section className="cute-card p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pink-400 to-rose-400 text-white font-display font-bold flex items-center justify-center shadow-sm shrink-0">
            1
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-rose-900">
              Copy form mẫu gửi cho Google Gemini
            </h2>
            <p className="text-xs text-rose-600/80">
              Có thể tùy chỉnh môn học, số câu hỏi & độ khó trước khi copy nhé!
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-rose-700">
              Tên môn học (không bắt buộc)
            </label>
            <input
              type="text"
              value={subjectHint}
              onChange={(e) => setSubjectHint(e.target.value)}
              placeholder="Vd: Kinh tế vi mô, Tâm lý..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-sm text-rose-900"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-rose-700">Số câu trắc nghiệm</label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-sm text-rose-900 cursor-pointer"
            >
              <option value={10}>10 câu (nhanh gọn)</option>
              <option value={15}>15 câu (vừa xinh ✨)</option>
              <option value={20}>20 câu (ôn chắc)</option>
              <option value={30}>30 câu (tổng ôn thi)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-rose-700">Mức độ câu hỏi</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-sm text-rose-900 cursor-pointer"
            >
              <option value="easy">Cơ bản, dễ nhớ</option>
              <option value="medium">Vừa phải (hiểu + vận dụng)</option>
              <option value="hard">Nâng cao (có bẫy tình huống)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleCopyPrompt}
            className={`cute-btn inline-flex items-center gap-2 font-display font-bold px-5 py-3 rounded-2xl shadow-md cursor-pointer ${
              copiedPrompt
                ? 'bg-emerald-500 text-white shadow-emerald-200'
                : 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-pink-200'
            }`}
          >
            {copiedPrompt ? (
              <>
                <Check className="w-5 h-5" />
                Đã copy form mẫu! Dán vào Gemini nhé 💖
              </>
            ) : (
              <>
                <ClipboardCopy className="w-5 h-5" />
                Copy Form Mẫu cho Gemini
              </>
            )}
          </button>

          <a
            href="https://gemini.google.com/app"
            target="_blank"
            rel="noopener noreferrer"
            className="cute-btn inline-flex items-center gap-2 bg-violet-50 hover:bg-violet-100 text-violet-700 border-2 border-violet-200 font-display font-bold px-5 py-3 rounded-2xl"
          >
            <ExternalLink className="w-4 h-4" />
            Mở Google Gemini
          </a>

          <button
            type="button"
            onClick={() => setShowPromptPreview((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-800 ml-auto cursor-pointer"
          >
            {showPromptPreview ? 'Ẩn nội dung mẫu' : 'Xem trước form mẫu'}
            {showPromptPreview ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>

        {showPromptPreview && (
          <pre className="text-xs bg-rose-50/70 border border-pink-200 rounded-2xl p-4 overflow-x-auto max-h-64 whitespace-pre-wrap text-rose-900/85 font-sans leading-relaxed">
            {promptText}
          </pre>
        )}
      </section>

      {/* Step 2: Paste Gemini Response */}
      <section className="cute-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-400 to-purple-400 text-white font-display font-bold flex items-center justify-center shadow-sm shrink-0">
              2
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-rose-900">
                Dán kết quả Gemini trả về vào đây
              </h2>
              <p className="text-xs text-rose-600/80">
                Dán nguyên cả đoạn (kể cả dấu ```json) — web sẽ tự lọc và kiểm tra ngay!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePasteClipboard}
              className="cute-btn inline-flex items-center gap-1.5 bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Dán nhanh
            </button>
            {rawOutput && (
              <button
                onClick={() => {
                  setRawOutput('');
                  setTitleOverride('');
                  setSubjectOverride('');
                  setThemeOverride(null);
                }}
                className="text-xs font-bold text-rose-400 hover:text-rose-600 px-2 py-1 cursor-pointer"
              >
                Xóa
              </button>
            )}
          </div>
        </div>

        <textarea
          value={rawOutput}
          onChange={(e) => setRawOutput(e.target.value)}
          rows={7}
          placeholder={`Dán khối JSON từ Gemini vào đây...\nVí dụ:\n{\n  "subject": "Kinh tế vi mô",\n  "title": "Cung và Cầu",\n  ...\n}`}
          className="w-full p-4 rounded-2xl bg-rose-50/40 border-2 border-pink-200 focus:border-violet-400 focus:bg-white focus:outline-none text-sm font-mono text-rose-900 placeholder:text-rose-300 resize-y"
        />

        {/* Parse Error State */}
        {parseResult && !parseResult.ok && (
          <div className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 space-y-3 animate-pop-in">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="font-display font-bold text-rose-800 text-sm">
                  Ơ kìa, dữ liệu chưa đúng định dạng một xíu
                </h3>
                <p className="text-xs text-rose-700/90 leading-relaxed">{parseResult.error}</p>
              </div>
            </div>
            <button
              onClick={handleCopyFixPrompt}
              className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              {copiedFix ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <ClipboardCopy className="w-3.5 h-3.5" />}
              {copiedFix ? 'Đã copy câu nhắc sửa!' : 'Copy câu nhắc Gemini sửa JSON'}
            </button>
          </div>
        )}

        {/* Parse Success Preview */}
        {parseResult && parseResult.ok && (
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-5 space-y-4 animate-pop-in">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <h3 className="font-display font-bold text-emerald-800 text-lg flex items-center gap-2">
                  <span>{parseResult.pack.emoji}</span>
                  <span>Tuyệt vời! Đã đọc thành công bộ bài học</span>
                </h3>
                <p className="text-xs text-emerald-700/85 mt-0.5">
                  Em bé có thể đổi lại tên bài, môn học hoặc màu sắc dễ thương bên dưới trước khi lưu.
                </p>
              </div>
            </div>

            {/* Stats badges */}
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 bg-white border border-emerald-200 px-3 py-1.5 rounded-full text-xs font-bold text-rose-800">
                <BookOpen className="w-3.5 h-3.5 text-pink-500" />
                {parseResult.pack.lessons.length} phần kiến thức
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white border border-emerald-200 px-3 py-1.5 rounded-full text-xs font-bold text-rose-800">
                <GitBranch className="w-3.5 h-3.5 text-violet-500" />
                {countMindMapNodes(parseResult.pack.mindMap)} nút sơ đồ tư duy
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white border border-emerald-200 px-3 py-1.5 rounded-full text-xs font-bold text-rose-800">
                <Layers className="w-3.5 h-3.5 text-orange-500" />
                {parseResult.pack.flashcards.length} flashcard
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white border border-emerald-200 px-3 py-1.5 rounded-full text-xs font-bold text-rose-800">
                <Target className="w-3.5 h-3.5 text-sky-500" />
                {parseResult.pack.quizzes.length} câu trắc nghiệm
              </span>
            </div>

            {parseResult.warnings.length > 0 && (
              <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 space-y-0.5">
                {parseResult.warnings.map((w, i) => (
                  <p key={i}>• {w}</p>
                ))}
              </div>
            )}

            {/* Quick Edit Metadata */}
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-emerald-800">Tên bài học</label>
                <input
                  type="text"
                  value={titleOverride}
                  onChange={(e) => setTitleOverride(e.target.value)}
                  placeholder={parseResult.pack.title}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-emerald-200 focus:border-pink-400 focus:outline-none text-sm text-rose-900"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-emerald-800">Môn học</label>
                <input
                  type="text"
                  value={subjectOverride}
                  onChange={(e) => setSubjectOverride(e.target.value)}
                  placeholder={parseResult.pack.subject}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-emerald-200 focus:border-pink-400 focus:outline-none text-sm text-rose-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-emerald-800 mr-1">Màu chủ đề:</span>
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setThemeOverride(t)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer border transition-all ${
                    activeTheme === t
                      ? 'bg-white border-rose-400 shadow-sm scale-105'
                      : 'bg-white/60 border-transparent hover:bg-white'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: THEME_STYLES[t].dot }}
                  />
                  {THEME_STYLES[t].name}
                </button>
              ))}
            </div>

            {/* Step 3 CTA */}
            <div className="pt-2">
              <button
                onClick={handleSavePack}
                className="cute-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 hover:from-pink-500 hover:to-purple-500 text-white font-display font-bold text-base px-8 py-3.5 rounded-2xl shadow-lg shadow-pink-200 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                Tạo bài học & Vào ôn ngay!
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
