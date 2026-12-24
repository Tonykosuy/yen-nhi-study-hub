import { useEffect, useMemo, useState } from 'react';
import { fireConfetti } from '../utils/confetti';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Lightbulb,
  RotateCw,
  Shuffle,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import { shuffleArray } from '../utils/shuffle';
import type { StudyPack } from '../types/study';

interface FlashcardViewProps {
  pack: StudyPack;
  masteredIds: string[];
  reviewIds: string[];
  onRate: (cardId: string, rating: 'mastered' | 'review') => void;
}

export function FlashcardView({ pack, masteredIds, reviewIds, onRate }: FlashcardViewProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'review'>('all');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const deck = useMemo(() => {
    const base =
      filterMode === 'review'
        ? pack.flashcards.filter((c) => !masteredIds.includes(c.id))
        : [...pack.flashcards];
    return shuffleSeed > 0 ? shuffleArray(base) : base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack.flashcards, filterMode, shuffleSeed]);

  const safeIdx = deck.length > 0 ? Math.min(currentIdx, deck.length - 1) : 0;
  const activeCard = deck[safeIdx];
  const allMastered = pack.flashcards.length > 0 && masteredIds.length >= pack.flashcards.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' && activeCard) {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.code === 'ArrowRight' && deck.length > 1) {
        setIsFlipped(false);
        setShowHint(false);
        setCurrentIdx((i) => (i + 1) % deck.length);
      } else if (e.code === 'ArrowLeft' && deck.length > 1) {
        setIsFlipped(false);
        setShowHint(false);
        setCurrentIdx((i) => (i - 1 + deck.length) % deck.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeCard, deck.length]);

  const handleRate = (rating: 'mastered' | 'review') => {
    if (!activeCard) return;
    onRate(activeCard.id, rating);

    if (
      rating === 'mastered' &&
      !masteredIds.includes(activeCard.id) &&
      masteredIds.length + 1 >= pack.flashcards.length
    ) {
      fireConfetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f472b6', '#c084fc', '#fde047', '#34d399'],
      });
    }

    setIsFlipped(false);
    setShowHint(false);
    if (deck.length > 1) {
      setCurrentIdx((i) => (i + 1) % deck.length);
    }
  };

  if (pack.flashcards.length === 0) {
    return (
      <div className="cute-card p-10 text-center text-rose-700/80 text-sm">
        Bộ bài này chưa có thẻ flashcard nào.
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Controls */}
      <div className="cute-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-pink-50 p-1 rounded-full border border-pink-100">
          <button
            onClick={() => {
              setFilterMode('all');
              setCurrentIdx(0);
              setIsFlipped(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
              filterMode === 'all' ? 'bg-white text-rose-700 shadow-sm' : 'text-rose-600/75'
            }`}
          >
            Tất cả ({pack.flashcards.length})
          </button>
          <button
            onClick={() => {
              setFilterMode('review');
              setCurrentIdx(0);
              setIsFlipped(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-all ${
              filterMode === 'review' ? 'bg-white text-rose-700 shadow-sm' : 'text-rose-600/75'
            }`}
          >
            Chưa thuộc ({Math.max(0, pack.flashcards.length - masteredIds.length)})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Đã thuộc {masteredIds.length}/{pack.flashcards.length}
          </span>
          <button
            onClick={() => {
              setShuffleSeed((s) => s + 1);
              setCurrentIdx(0);
              setIsFlipped(false);
              setShowHint(false);
            }}
            className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-pink-50 text-rose-700 border border-pink-200 text-xs font-bold px-3.5 py-1.5 rounded-full cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Trộn thẻ
          </button>
        </div>
      </div>

      {/* All Mastered Banner */}
      {allMastered && (
        <div className="cute-card p-5 bg-gradient-to-r from-emerald-50 via-white to-pink-50 border-emerald-200 flex items-center gap-4 animate-pop-in">
          <img
            src={assetUrl(STICKERS.trophy)}
            alt="Xuất sắc!"
            className="w-20 h-20 object-contain sticker-img shrink-0"
          />
          <div>
            <h3 className="font-display text-lg font-bold text-emerald-700">
              Hoàn thành 100% Flashcard rồi nè em bé! 🏆
            </h3>
            <p className="text-xs text-emerald-700/80 mt-0.5">
              Phúc tự hào quá trời! Em vẫn có thể bấm "Tất cả" và "Trộn thẻ" để lật ôn lại bất cứ lúc nào.
            </p>
          </div>
        </div>
      )}

      {/* Empty review deck */}
      {!activeCard ? (
        <div className="cute-card p-10 text-center space-y-3">
          <img
            src={assetUrl(STICKERS.cheer)}
            alt="Chúc mừng!"
            className="w-28 h-28 mx-auto object-contain sticker-img"
          />
          <h3 className="font-display text-xl font-bold text-rose-800">
            Không còn thẻ nào cần ôn lại nữa 💖
          </h3>
          <button
            onClick={() => setFilterMode('all')}
            className="cute-btn bg-gradient-to-r from-pink-400 to-rose-400 text-white font-bold text-sm px-5 py-2.5 rounded-2xl cursor-pointer"
          >
            Xem lại toàn bộ thẻ
          </button>
        </div>
      ) : (
        <>
          {/* Progress indicator */}
          <div className="flex items-center justify-between text-xs font-bold text-rose-600/80 px-1">
            <span>
              Thẻ {safeIdx + 1} / {deck.length}
            </span>
            <span className="inline-flex items-center gap-1">
              <RotateCw className="w-3.5 h-3.5" />
              Chạm vào thẻ (hoặc phím Space) để lật
            </span>
          </div>

          {/* 3D Flip Card */}
          <div
            className="perspective-1000 cursor-pointer"
            onClick={() => setIsFlipped((f) => !f)}
          >
            <div
              className={`relative w-full min-h-[290px] sm:min-h-[320px] transition-transform duration-500 preserve-3d ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="absolute inset-0 backface-hidden cute-card p-7 sm:p-9 flex flex-col items-center justify-between text-center bg-gradient-to-br from-white via-rose-50/60 to-purple-50/50 border-2 border-pink-200">
                <div className="w-full flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider bg-pink-100 text-pink-600 px-3 py-1 rounded-full">
                    Mặt trước • Câu hỏi
                  </span>
                  {masteredIds.includes(activeCard.id) ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã thuộc
                    </span>
                  ) : reviewIds.includes(activeCard.id) ? (
                    <span className="text-[11px] font-bold text-amber-600">Cần ôn thêm</span>
                  ) : null}
                </div>

                <h3 className="font-display text-2xl sm:text-3xl font-bold text-rose-900 leading-snug my-4">
                  {activeCard.front}
                </h3>

                <div className="min-h-[36px]">
                  {activeCard.hint && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint((h) => !h);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3.5 py-1.5 rounded-full cursor-pointer transition-colors"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {showHint ? activeCard.hint : 'Xem gợi ý nhỏ'}
                    </button>
                  )}
                </div>
              </div>

              {/* Back */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 cute-card p-7 sm:p-9 flex flex-col items-center justify-between text-center bg-gradient-to-br from-emerald-50/70 via-white to-pink-50/60 border-2 border-emerald-200">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full">
                  Mặt sau • Đáp án
                </span>

                <p className="font-display text-xl sm:text-2xl font-bold text-emerald-950 leading-relaxed my-4">
                  {activeCard.back}
                </p>

                <span className="text-xs font-medium text-emerald-700/75 inline-flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 fill-pink-400 text-pink-400" />
                  Em bé tự chấm độ thuộc ở bên dưới nha!
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              onClick={() => {
                setIsFlipped(false);
                setShowHint(false);
                setCurrentIdx((i) => (i - 1 + deck.length) % deck.length);
              }}
              className="cute-btn w-12 h-12 rounded-2xl bg-white border-2 border-pink-200 text-rose-700 flex items-center justify-center cursor-pointer shrink-0 hover:bg-pink-50"
              title="Thẻ trước"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex-1 grid grid-cols-2 gap-3">
              <button
                onClick={() => handleRate('review')}
                className="cute-btn bg-amber-50 hover:bg-amber-100 text-amber-800 border-2 border-amber-200 font-display font-bold py-3 px-4 rounded-2xl cursor-pointer text-sm"
              >
                😅 Chưa thuộc lắm
              </button>
              <button
                onClick={() => handleRate('mastered')}
                className="cute-btn bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-500 hover:to-teal-500 text-white font-display font-bold py-3 px-4 rounded-2xl shadow-md shadow-emerald-200 cursor-pointer text-sm"
              >
                💖 Đã thuộc làu!
              </button>
            </div>

            <button
              onClick={() => {
                setIsFlipped(false);
                setShowHint(false);
                setCurrentIdx((i) => (i + 1) % deck.length);
              }}
              className="cute-btn w-12 h-12 rounded-2xl bg-white border-2 border-pink-200 text-rose-700 flex items-center justify-center cursor-pointer shrink-0 hover:bg-pink-50"
              title="Thẻ tiếp"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
