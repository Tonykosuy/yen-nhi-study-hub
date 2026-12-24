import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Clock,
  Droplets,
  Heart,
  ImagePlus,
  MessageCircleHeart,
  Pause,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { MOOD_CHECKIN_OPTIONS, pickRandomCheckInQuestion } from '../data/checkInQuestions';
import { assetUrl, LOVE_NOTES, pickRandom, STICKERS } from '../data/memories';
import { compressImageSmart, compressVideoFrame } from '../utils/imageCompress';
import { BREAK_DURATION_SEC } from '../hooks/useWellnessTimers';

export function formatMMSS(totalSec: number): string {
  const m = Math.floor(Math.max(0, totalSec) / 60);
  const s = Math.max(0, totalSec) % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* ==================== 1. FLEXIBLE CHECK-IN GATE (QUESTION OR PHOTO) ==================== */
interface CheckInSubmitPayload {
  mode: 'photo' | 'question';
  moodId: string;
  moodEmoji: string;
  moodLabel: string;
  photoDataUrl?: string;
  question?: string;
  caption: string;
  subject?: string;
}

interface StudyCheckInGateProps {
  onSubmit: (payload: CheckInSubmitPayload) => void;
  onSwitchToPhuc: () => void;
  onCloseOptional?: () => void;
  isModal?: boolean;
}

export function StudyCheckInGate({
  onSubmit,
  onSwitchToPhuc,
  onCloseOptional,
  isModal = false,
}: StudyCheckInGateProps) {
  const [mode, setMode] = useState<'question' | 'photo'>('question');
  const [selectedMood, setSelectedMood] = useState(MOOD_CHECKIN_OPTIONS[0]);
  const [currentQ, setCurrentQ] = useState(() => pickRandomCheckInQuestion());
  const [answerText, setAnswerText] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('Em chuẩn bị vào bàn học rồi nè Phúc ơi 💖');
  const [subject, setSubject] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loadingPhoto, setLoadingPhoto] = useState(false);

  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const openLiveCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
    } catch {
      setError('Không mở được camera trực tiếp (em bé bấm "Chọn / Chụp ảnh từ máy" nha 💕).');
    }
  };

  const captureFromVideo = () => {
    if (!videoRef.current) return;
    try {
      const url = compressVideoFrame(videoRef.current, 560, 0.72);
      setPhotoUrl(url);
      stopCamera();
    } catch {
      setError('Chưa chụp được ảnh, em bé thử lại nhé!');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setLoadingPhoto(true);
    try {
      const compressed = await compressImageSmart(file, 560, 42000);
      setPhotoUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xử lý được ảnh.');
    } finally {
      setLoadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleShuffleQuestion = () => {
    setCurrentQ((prev) => pickRandomCheckInQuestion(prev.id));
    setAnswerText('');
    setError(null);
  };

  const handleConfirm = () => {
    if (mode === 'question') {
      const trimmed = answerText.trim();
      if (!trimmed) {
        setError('Em bé tự viết vài chữ trả lời thật lòng nhé (không có đáp án sẵn đâu nè)! 💖');
        return;
      }
      onSubmit({
        mode: 'question',
        moodId: selectedMood.id,
        moodEmoji: selectedMood.emoji,
        moodLabel: selectedMood.label,
        question: currentQ.question,
        caption: trimmed,
        subject: subject.trim() || undefined,
      });
      if (onCloseOptional) onCloseOptional();
      return;
    }

    if (!photoUrl) {
      setError('Em bé chọn/chụp 1 tấm ảnh hoặc chuyển qua tab "Trả lời câu hỏi" nha 😘');
      return;
    }
    onSubmit({
      mode: 'photo',
      moodId: selectedMood.id,
      moodEmoji: selectedMood.emoji,
      moodLabel: selectedMood.label,
      photoDataUrl: photoUrl,
      caption,
      subject: subject.trim() || undefined,
    });
    if (onCloseOptional) onCloseOptional();
  };

  const canSubmit = mode === 'question' ? answerText.trim().length > 0 : Boolean(photoUrl) && !loadingPhoto;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      style={{
        background:
          'linear-gradient(145deg, rgba(255,236,242,0.98) 0%, rgba(246,238,255,0.98) 50%, rgba(255,246,235,0.98) 100%)',
      }}
    >
      <div className="bg-white/95 border-2 border-pink-200 rounded-[2rem] shadow-2xl shadow-pink-300/40 max-w-lg w-full p-5 sm:p-7 space-y-4 relative animate-pop-in my-auto">
        {isModal && onCloseOptional && (
          <button
            onClick={() => {
              stopCamera();
              onCloseOptional();
            }}
            className="absolute top-4 right-4 w-9 h-9 rounded-full hover:bg-pink-100 text-rose-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Header */}
        <div className="text-center space-y-1.5">
          <img
            src={assetUrl(STICKERS.cheer)}
            alt="Điểm danh dễ thương"
            className="w-20 h-20 mx-auto object-contain sticker-img animate-float"
          />
          <div className="inline-flex items-center gap-1.5 bg-pink-100 text-pink-700 text-[11px] font-bold px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            {isModal ? 'Điểm danh thêm với Phúc' : 'Điểm danh nhẹ nhàng mỗi ngày (+10 điểm yêu)'}
          </div>
          <h2 className="font-display text-2xl font-bold text-rose-900 leading-tight">
            Chào em bé Vũ Hà Yến Nhi!
          </h2>
          <p className="text-xs text-rose-700/85 leading-relaxed">
            Chọn <strong>trả lời 1 câu hỏi nhỏ</strong> hoặc <strong>gửi 1 tấm ảnh</strong> để mở khóa vào học ngay nha 💖
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-rose-50/80 p-1 rounded-2xl border border-pink-100">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setMode('question');
              setError(null);
            }}
            className={`cute-btn inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-display font-bold cursor-pointer transition-all ${
              mode === 'question'
                ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm'
                : 'text-rose-700 hover:bg-white/70'
            }`}
          >
            <MessageCircleHeart className="w-4 h-4" />
            Trả lời câu hỏi
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('photo');
              setError(null);
            }}
            className={`cute-btn inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-display font-bold cursor-pointer transition-all ${
              mode === 'photo'
                ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm'
                : 'text-rose-700 hover:bg-white/70'
            }`}
          >
            <Camera className="w-4 h-4" />
            Gửi ảnh bàn học
          </button>
        </div>

        {/* STEP 1: MOOD PICKER (always visible) */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold text-rose-800">
            1. Tâm trạng lúc này của em bé:
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {MOOD_CHECKIN_OPTIONS.map((m) => {
              const active = selectedMood.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMood(m)}
                  className={`cute-btn flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl border text-[10px] font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-rose-500 border-rose-500 text-white shadow-sm'
                      : `${m.tone} hover:opacity-90`
                  }`}
                >
                  <span className="text-base leading-none">{m.emoji}</span>
                  <span className="mt-0.5 truncate max-w-full">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* QUESTION MODE (OPEN-ENDED — NO PRESET ANSWERS) */}
        {mode === 'question' ? (
          <div className="space-y-3">
            <div className="rounded-3xl bg-gradient-to-br from-violet-50 via-pink-50/70 to-amber-50/60 border-2 border-pink-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 bg-white border border-pink-200 text-rose-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                  {currentQ.emoji} {currentQ.category}
                </span>
                <button
                  type="button"
                  onClick={handleShuffleQuestion}
                  className="cute-btn inline-flex items-center gap-1 bg-white hover:bg-pink-50 text-violet-700 border border-violet-200 text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Đổi câu hỏi khác
                </button>
              </div>
              <p className="font-display font-bold text-base sm:text-lg text-rose-950 leading-snug">
                {currentQ.question}
              </p>
              <textarea
                rows={3}
                value={answerText}
                onChange={(e) => {
                  setAnswerText(e.target.value);
                  setError(null);
                }}
                placeholder="Nhi tự viết vài chữ thật lòng của em nhé..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm text-rose-900 resize-none"
              />
            </div>

            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Môn sắp ôn hôm nay (tùy chọn)..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-sm text-rose-900"
            />
          </div>
        ) : (
          /* PHOTO MODE */
          <div className="space-y-3">
            {cameraOpen ? (
              <div className="space-y-3">
                <div className="rounded-2xl overflow-hidden bg-black aspect-[4/3] relative border-2 border-pink-300">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                </div>
                <div className="flex gap-2 justify-center">
                  <button
                    type="button"
                    onClick={captureFromVideo}
                    className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold px-5 py-2.5 rounded-full cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Chụp tấm này!
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="cute-btn bg-white border border-pink-200 text-rose-700 font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
                  >
                    Hủy camera
                  </button>
                </div>
              </div>
            ) : photoUrl ? (
              <div className="polaroid max-w-[240px] mx-auto -rotate-1">
                <div className="washi-tape" />
                <div className="aspect-[4/3] rounded-lg overflow-hidden bg-pink-50">
                  <img src={photoUrl} alt="Ảnh check-in" className="w-full h-full object-cover" />
                </div>
                <div className="flex items-center justify-between mt-2 px-1">
                  <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Đã sẵn sàng gửi anh!
                  </span>
                  <button
                    type="button"
                    onClick={() => setPhotoUrl(null)}
                    className="text-[11px] font-bold text-rose-400 hover:text-rose-600 cursor-pointer"
                  >
                    Đổi ảnh khác
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border-2 border-dashed border-pink-300 bg-pink-50/50 p-5 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-white border border-pink-200 text-pink-500 flex items-center justify-center shadow-sm">
                  <ImagePlus className="w-6 h-6" />
                </div>
                <p className="text-xs font-semibold text-rose-700/80">
                  {loadingPhoto ? 'Đang xử lý ảnh xinh...' : 'Chụp góc bàn học, ly nước hay selfie tùy thích!'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-4 py-2 rounded-full shadow-sm cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    Chọn / Chụp ảnh từ máy
                  </button>
                  <button
                    type="button"
                    onClick={openLiveCamera}
                    className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-pink-50 text-rose-700 border border-pink-200 text-xs font-bold px-4 py-2 rounded-full cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Mở Camera trực tiếp
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="grid sm:grid-cols-[1.4fr_0.9fr] gap-2">
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Lời nhắn gửi Phúc..."
                className="px-3.5 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-sm text-rose-900"
              />
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Môn sắp ôn..."
                className="px-3.5 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-sm text-rose-900"
              />
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-center">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!canSubmit}
          className={`cute-btn w-full inline-flex items-center justify-center gap-2 font-display font-bold text-base py-3.5 rounded-2xl shadow-lg transition-all ${
            canSubmit
              ? 'bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white shadow-pink-200 cursor-pointer'
              : 'bg-pink-100 text-pink-300 cursor-not-allowed shadow-none'
          }`}
        >
          <Send className="w-5 h-5" />
          {mode === 'question'
            ? isModal
              ? 'Gửi câu trả lời cho Phúc 💖'
              : 'Gửi câu trả lời & Vào học ngay!'
            : isModal
              ? 'Gửi ảnh cho Phúc 💖'
              : 'Gửi ảnh cho Phúc & Vào học!'}
        </button>

        {!isModal && (
          <div className="text-center pt-0.5">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onSwitchToPhuc();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-800 hover:underline cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Mình là Phúc — Vào xem & nhắn tin cho em bé
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== 1B. PER-SESSION MOOD ENTRY MODAL (NO PRESET ANSWERS) ==================== */
interface MoodEntryModalProps {
  open: boolean;
  onSubmit: (payload: {
    moodId: string;
    moodEmoji: string;
    moodLabel: string;
    question: string;
    answer: string;
  }) => void;
  onDismiss: () => void;
}

export function MoodEntryModal({ open, onSubmit, onDismiss }: MoodEntryModalProps) {
  const [selectedMood, setSelectedMood] = useState(MOOD_CHECKIN_OPTIONS[0]);
  const [currentQ, setCurrentQ] = useState(() => pickRandomCheckInQuestion());
  const [answer, setAnswer] = useState('');

  if (!open) return null;

  const canSend = answer.trim().length > 0;

  return (
    <div className="fixed inset-0 z-50 bg-rose-950/45 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white border-2 border-pink-200 rounded-[2rem] shadow-2xl max-w-md w-full p-5 sm:p-6 space-y-4 animate-pop-in relative my-auto">
        <button
          type="button"
          onClick={onDismiss}
          className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-pink-50 text-rose-400 flex items-center justify-center cursor-pointer"
          title="Để sau"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1 bg-pink-100 text-pink-700 text-[10.5px] font-bold px-3 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" />
            Tâm trạng lúc mở app • Mở khóa bánh dâu &amp; chải lông
          </div>
          <h3 className="font-display text-xl font-bold text-rose-900">
            Em bé đang thấy thế nào nè?
          </h3>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {MOOD_CHECKIN_OPTIONS.map((m) => {
            const active = selectedMood.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMood(m)}
                className={`cute-btn flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl border text-[10px] font-bold cursor-pointer ${
                  active
                    ? 'bg-rose-500 border-rose-500 text-white shadow-sm'
                    : `${m.tone} hover:opacity-90`
                }`}
              >
                <span className="text-base leading-none">{m.emoji}</span>
                <span className="mt-0.5 truncate max-w-full">{m.label}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-violet-50/70 border border-violet-200 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-violet-700">
              {currentQ.emoji} {currentQ.category}
            </span>
            <button
              type="button"
              onClick={() => {
                setCurrentQ((prev) => pickRandomCheckInQuestion(prev.id));
                setAnswer('');
              }}
              className="inline-flex items-center gap-1 text-[10.5px] font-bold text-violet-600 hover:underline cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Câu khác
            </button>
          </div>
          <p className="font-display font-bold text-sm text-rose-950 leading-snug">
            {currentQ.question}
          </p>
          <textarea
            rows={3}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Nhi tự viết vài chữ thật lòng của em nhé..."
            className="w-full px-3 py-2 rounded-xl bg-white border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-xs text-rose-900 resize-none"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="cute-btn px-4 py-2.5 rounded-2xl bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer"
          >
            Để sau
          </button>
          <button
            type="button"
            disabled={!canSend}
            onClick={() => {
              if (!canSend) return;
              onSubmit({
                moodId: selectedMood.id,
                moodEmoji: selectedMood.emoji,
                moodLabel: selectedMood.label,
                question: currentQ.question,
                answer: answer.trim(),
              });
            }}
            className={`cute-btn flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-2xl font-display font-bold text-sm ${
              canSend
                ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-md cursor-pointer'
                : 'bg-pink-100 text-pink-300 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4" />
            Gửi tâm trạng 💖
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. MANDATORY 5-MIN BREAK OVERLAY ==================== */
interface MandatoryBreakModalProps {
  open: boolean;
  secondsLeft: number;
  onUnlockEarly: () => void;
  onDrinkWater: () => void;
}

const BREAK_TASKS = [
  '💧 Uống 1 ngụm nước mát lành',
  '👀 Nhìn xa 20 giây cho mắt nghỉ ngơi',
  '🙆‍♀️ Vươn vai, xoay nhẹ cổ vai gáy',
];

export function MandatoryBreakModal({
  open,
  secondsLeft,
  onUnlockEarly,
  onDrinkWater,
}: MandatoryBreakModalProps) {
  const [checked, setChecked] = useState<boolean[]>([false, false, false]);
  const [note] = useState(() => pickRandom(LOVE_NOTES));

  if (!open) return null;

  const pct = Math.min(100, Math.round(((BREAK_DURATION_SEC - secondsLeft) / BREAK_DURATION_SEC) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: 'linear-gradient(155deg, rgba(224,242,254,0.96), rgba(252,231,243,0.96), rgba(237,233,254,0.96))',
        backdropFilter: 'blur(12px)',
      }}
    >
      <div className="bg-white/95 border-2 border-sky-200 rounded-[2rem] shadow-2xl max-w-md w-full p-7 text-center space-y-5 animate-pop-in">
        <img
          src={assetUrl(STICKERS.hug)}
          alt="Nghỉ giải lao nào"
          className="w-28 h-28 mx-auto object-contain sticker-img animate-float"
        />
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 bg-sky-100 text-sky-700 text-xs font-bold px-3 py-1 rounded-full">
            <Clock className="w-3.5 h-3.5" />
            Đã học đủ 25 phút Pomodoro!
          </span>
          <h2 className="font-display text-2xl font-bold text-rose-900 pt-1">
            Em bé PHẢI nghỉ 5 phút nha 🧋💖
          </h2>
        </div>

        <div className="font-display text-5xl font-bold tracking-wider text-sky-600">
          {formatMMSS(secondsLeft)}
        </div>

        <div className="h-3 bg-sky-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 via-violet-400 to-pink-400 transition-all duration-1000"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="space-y-2 text-left">
          {BREAK_TASKS.map((task, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)));
                if (idx === 0 && !checked[0]) onDrinkWater();
              }}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                checked[idx]
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 line-through'
                  : 'bg-white border-pink-100 text-rose-800 hover:bg-pink-50'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  checked[idx] ? 'bg-emerald-500 text-white' : 'bg-pink-100 text-transparent'
                }`}
              >
                <Check className="w-3 h-3" />
              </span>
              {task}
            </button>
          ))}
        </div>

        <p className="text-xs italic text-rose-600/90 leading-relaxed bg-pink-50/70 rounded-2xl px-4 py-3">
          "{note}"
        </p>

        <button
          type="button"
          onClick={onUnlockEarly}
          className="text-[11px] font-semibold text-rose-400 hover:text-rose-600 underline cursor-pointer"
        >
          Mở khóa sớm (chỉ khi có việc gấp thôi nha)
        </button>
      </div>
    </div>
  );
}

/* ==================== 3. WATER REMINDER POPUP ==================== */
interface WaterReminderToastProps {
  open: boolean;
  onDrink: () => void;
  onSnooze: () => void;
}

export function WaterReminderToast({ open, onDrink, onSnooze }: WaterReminderToastProps) {
  if (!open) return null;

  return (
    <div className="fixed top-20 right-4 z-50 max-w-xs w-[calc(100vw-2rem)] bg-white/95 border-2 border-sky-200 rounded-3xl p-4 shadow-2xl shadow-sky-200/60 animate-pop-in">
      <div className="flex items-start gap-3">
        <img
          src={assetUrl(STICKERS.bunny)}
          alt="Nhắc uống nước"
          className="w-16 h-16 object-contain sticker-img shrink-0"
        />
        <div className="flex-1 space-y-1">
          <div className="text-xs font-bold text-sky-600 flex items-center gap-1">
            <Droplets className="w-3.5 h-3.5 fill-sky-400" />
            Tới giờ uống nước rồi!
          </div>
          <p className="text-xs text-rose-800/90 leading-snug">
            Em bé Yến Nhi uống 1 ly nước đi nào, để da xinh & não tỉnh táo học bài nhé 💖
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <button
          onClick={onDrink}
          className="cute-btn inline-flex items-center justify-center gap-1 bg-gradient-to-r from-sky-400 to-cyan-400 text-white text-xs font-bold py-2 rounded-xl cursor-pointer shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Đã uống +1 ly!
        </button>
        <button
          onClick={onSnooze}
          className="cute-btn bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold py-2 rounded-xl cursor-pointer"
        >
          Nhắc sau 10p
        </button>
      </div>
    </div>
  );
}

/* ==================== 5. 6-HOUR PHOTO REMINDER MODAL ==================== */
interface PhotoReminderModalProps {
  open: boolean;
  role: 'nhi' | 'phuc';
  hoursLimit: number;
  onSendPhoto: (photoDataUrl: string, caption: string, saveToMemories: boolean) => void;
  onSnooze: () => void;
  onClose: () => void;
}

export function PhotoReminderModal({
  open,
  role,
  hoursLimit,
  onSendPhoto,
  onSnooze,
  onClose,
}: PhotoReminderModalProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState(
    role === 'nhi'
      ? 'Ảnh cập nhật cho Phúc đỡ nhớ nè 💖'
      : 'Ảnh cập nhật cho Yến Nhi xem nè 💙'
  );
  const [saveMem, setSaveMem] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const partnerName = role === 'nhi' ? 'Phúc' : 'Nhi';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError(null);
    try {
      const compressed = await compressImageSmart(f, 560, 42000);
      setPhotoUrl(compressed);
    } catch {
      setError('Không đọc được file ảnh, thử tấm khác nhé!');
    } finally {
      e.target.value = '';
    }
  };

  const handleSend = () => {
    if (!photoUrl) {
      setError('Chọn 1 tấm ảnh dễ thương trước khi gửi nha!');
      return;
    }
    onSendPhoto(photoUrl, caption.trim() || `Ảnh gửi ${partnerName} 💖`, saveMem);
    setPhotoUrl(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-rose-950/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onSnooze}
    >
      <div
        className="bg-white border-2 border-pink-200 rounded-[2rem] shadow-2xl max-w-md w-full p-6 space-y-4 relative animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onSnooze}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full hover:bg-pink-100 text-rose-400 flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-2">
          <img
            src={assetUrl(STICKERS.hug)}
            alt="Nhắc gửi ảnh"
            className="w-24 h-24 mx-auto object-contain sticker-img animate-float"
          />
          <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-700 text-xs font-bold px-3 py-1 rounded-full">
            <Camera className="w-3.5 h-3.5" />
            Nhắc nhở mỗi {hoursLimit} tiếng
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-rose-900">
            🥺 Đã {hoursLimit} tiếng chưa gửi ảnh rồi nè!
          </h3>
          <p className="text-xs text-rose-700/85 leading-relaxed">
            Chụp hoặc chọn 1 tấm ảnh dễ thương gửi cho <strong>{partnerName}</strong> đỡ nhớ đi nào 📸💖
          </p>
        </div>

        {photoUrl ? (
          <div className="polaroid max-w-[230px] mx-auto rotate-1">
            <div className="washi-tape" />
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-pink-50">
              <img src={photoUrl} alt="Ảnh gửi" className="w-full h-full object-cover" />
            </div>
            <button
              onClick={() => setPhotoUrl(null)}
              className="mt-1.5 text-[11px] font-bold text-rose-400 hover:text-rose-600 w-full text-center cursor-pointer"
            >
              Đổi ảnh khác
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50/50 hover:bg-pink-50 py-7 flex flex-col items-center gap-2 cursor-pointer transition-colors"
          >
            <ImagePlus className="w-8 h-8 text-pink-500" />
            <span className="text-xs font-bold text-rose-700">
              Bấm để chụp / chọn ảnh gửi {partnerName}
            </span>
          </button>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={handleFile}
        />

        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Viết vài chữ dễ thương kèm theo..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-xs"
        />

        <label className="flex items-center gap-2 text-xs font-semibold text-rose-700 cursor-pointer">
          <input
            type="checkbox"
            checked={saveMem}
            onChange={(e) => setSaveMem(e.target.checked)}
            className="w-4 h-4 accent-pink-500"
          />
          Lưu luôn tấm này vào Góc Kỷ Niệm ✨
        </label>

        {error && (
          <p className="text-xs text-rose-600 font-semibold text-center">{error}</p>
        )}

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button
            onClick={handleSend}
            disabled={!photoUrl}
            className={`cute-btn inline-flex items-center justify-center gap-1.5 font-display font-bold text-sm py-3 rounded-2xl ${
              photoUrl
                ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-md cursor-pointer'
                : 'bg-pink-100 text-pink-300 cursor-not-allowed'
            }`}
          >
            <Send className="w-4 h-4" />
            Gửi ảnh ngay!
          </button>
          <button
            onClick={onSnooze}
            className="cute-btn bg-pink-50 hover:bg-pink-100 text-rose-600 text-xs font-bold px-3.5 rounded-2xl cursor-pointer"
          >
            Sau 30p
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== 4. FLOATING POMODORO BAR ==================== */
interface FloatingPomodoroBarProps {
  visible: boolean;
  mode: 'focus' | 'break';
  secondsLeft: number;
  isRunning: boolean;
  onToggle: () => void;
}

export function FloatingPomodoroBar({
  visible,
  mode,
  secondsLeft,
  isRunning,
  onToggle,
}: FloatingPomodoroBarProps) {
  if (!visible) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 z-30 bg-white/95 backdrop-blur-md border-2 border-pink-200 rounded-full px-4 py-2 shadow-xl shadow-pink-200/50 flex items-center gap-3 animate-pop-in">
      <Heart className="w-4 h-4 fill-rose-400 text-rose-400 animate-heartbeat" />
      <div className="leading-none">
        <div className="text-[10px] font-bold text-rose-500 uppercase">
          {mode === 'focus' ? 'Đang tập trung' : 'Nghỉ ngơi'}
        </div>
        <div className="font-display font-bold text-base text-rose-900">
          {formatMMSS(secondsLeft)}
        </div>
      </div>
      <button
        onClick={onToggle}
        className="w-8 h-8 rounded-full bg-gradient-to-r from-pink-400 to-rose-400 text-white flex items-center justify-center cursor-pointer shadow-sm"
        title={isRunning ? 'Tạm dừng' : 'Tiếp tục'}
      >
        {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
      </button>
    </div>
  );
}

/* ==================== 5. HEALTH & MEDICATION REMINDER TOAST ==================== */
interface HealthReminderToastProps {
  open: boolean;
  label: string;
  time: string;
  type: 'oc' | 'other_med' | 'water' | 'period';
  onDone: () => void;
  onSnooze: () => void;
  onOpenHealth: () => void;
}

export function HealthReminderToast({
  open,
  label,
  time,
  type,
  onDone,
  onSnooze,
  onOpenHealth,
}: HealthReminderToastProps) {
  if (!open) return null;

  const emoji = type === 'oc' ? '💊' : type === 'other_med' ? '🧪' : type === 'water' ? '💧' : '🩸';
  const doneText = type === 'oc' ? 'Đã uống đúng giờ ✓' : type === 'water' ? 'Đã uống 1 ly ✓' : 'Đã ghi nhận ✓';

  return (
    <div className="fixed bottom-24 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-40 bg-white/98 backdrop-blur-md border-2 border-rose-200 rounded-3xl p-4 shadow-2xl shadow-pink-200/70 space-y-3 animate-pop-in">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-rose-50 border border-pink-200 flex items-center justify-center text-xl shrink-0">
          {emoji}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-bold uppercase text-rose-500 flex items-center gap-1">
            <Clock className="w-3 h-3" /> Lời nhắc sức khỏe • {time}
          </div>
          <div className="font-display font-bold text-sm text-rose-950 leading-snug mt-0.5">
            {label}
          </div>
        </div>
        <button
          onClick={onSnooze}
          className="text-rose-300 hover:text-rose-500 p-1 cursor-pointer"
          title="Đóng"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={onDone}
          className="cute-btn flex-1 bg-gradient-to-r from-rose-400 to-pink-500 text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer inline-flex items-center justify-center gap-1"
        >
          <Check className="w-3.5 h-3.5" />
          {doneText}
        </button>
        <button
          onClick={onSnooze}
          className="cute-btn bg-pink-50 hover:bg-pink-100 text-rose-700 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
        >
          Sau 15p
        </button>
        <button
          onClick={onOpenHealth}
          className="cute-btn bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
        >
          Mở
        </button>
      </div>
    </div>
  );
}
