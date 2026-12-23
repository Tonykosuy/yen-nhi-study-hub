import { useState } from 'react';
import { Heart, MailOpen, Sparkles, X } from 'lucide-react';
import { assetUrl, LOVE_NOTES, MEMORY_PHOTOS, pickRandom, STICKERS } from '../data/memories';
import type { MemoryPhoto } from '../data/memories';

const STICKER_SHOWCASE = [
  { key: 'study', src: STICKERS.study, label: 'Chăm chỉ học bài' },
  { key: 'cheer', src: STICKERS.cheer, label: 'Cổ vũ hết mình!' },
  { key: 'trophy', src: STICKERS.trophy, label: '10 điểm về chỗ' },
  { key: 'hug', src: STICKERS.hug, label: 'Ôm em bé thương' },
  { key: 'bunny', src: STICKERS.bunny, label: 'Bé thỏ trợ giảng' },
];

export function MemoriesGallery() {
  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);
  const [loveNote, setLoveNote] = useState<string>(LOVE_NOTES[0]);

  return (
    <div className="space-y-8 pb-24 md:pb-12">
      {/* Header + Interactive Love Note Jar */}
      <section className="cute-card p-6 sm:p-8 bg-gradient-to-br from-white via-pink-50/75 to-purple-50/60 grid md:grid-cols-[1.2fr_0.9fr] gap-6 items-center">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 bg-pink-100 text-pink-700 text-xs font-bold px-3.5 py-1 rounded-full">
            <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
            Lọ Năng Lượng Của A.Phúc & B.Nhi
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-rose-900">
            Góc Kỷ Niệm Của Tụi Mình 💕
          </h1>
          <p className="text-sm text-rose-700/85 leading-relaxed">
            Mỗi khi học mệt hay thấy căng thẳng, em bé ghé đây ngắm lại mấy tấm hình kỷ niệm lấy từ Drive và rút một lá thư nhỏ từ A.Phúc để sạc đầy 100% pin nhé!
          </p>
        </div>

        {/* Love Note Card */}
        <div className="rounded-3xl bg-white border-2 border-pink-200 p-5 shadow-md space-y-4 text-center relative">
          <div className="washi-tape washi-tape-lavender" />
          <div className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center justify-center gap-1 pt-1">
            <MailOpen className="w-4 h-4" />
            Lời nhắn dành cho Yến Nhi
          </div>
          <p className="text-sm text-rose-800 font-medium leading-relaxed min-h-[72px] flex items-center justify-center">
            "{loveNote}"
          </p>
          <button
            onClick={() => setLoveNote((prev) => pickRandom(LOVE_NOTES, prev))}
            className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold text-xs px-5 py-2.5 rounded-full shadow-sm cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Rút 1 lời nhắn khác
          </button>
        </div>
      </section>

      {/* Real Couple Photos Polaroid Wall */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-rose-900 flex items-center gap-2">
          <span>Ảnh kỷ niệm thật của tụi mình</span>
          <span className="text-lg">📸</span>
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7 pt-2">
          {MEMORY_PHOTOS.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelectedPhoto(photo)}
              className={`polaroid cursor-pointer transition-all duration-300 hover:scale-[1.04] hover:rotate-0 hover:z-10 text-left ${photo.tilt}`}
            >
              <div className={`washi-tape ${photo.tapeClass || ''}`} />
              <div className="aspect-[4/3] overflow-hidden rounded-lg bg-pink-50">
                <img
                  src={assetUrl(photo.src)}
                  alt={photo.caption}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="mt-2.5 px-1 flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm text-rose-800 leading-snug">
                  {photo.caption}
                </span>
                <span className="text-[10px] font-bold bg-pink-100 text-pink-600 px-2 py-0.5 rounded-full shrink-0">
                  {photo.tag}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Custom Sticker Collection */}
      <section className="space-y-4 pt-2">
        <h2 className="font-display text-2xl font-bold text-rose-900 flex items-center gap-2">
          <span>Bộ Sticker chibi riêng của A.Phúc & B.Nhi</span>
          <span className="text-lg">✨</span>
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {STICKER_SHOWCASE.map((st) => (
            <div
              key={st.key}
              className="cute-card cute-card-hover p-4 text-center flex flex-col items-center gap-2 bg-white"
            >
              <div className="aspect-square w-full flex items-center justify-center p-1">
                <img
                  src={assetUrl(st.src)}
                  alt={st.label}
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-display font-bold text-xs text-rose-800">{st.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Lightbox Modal */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-rose-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="bg-white rounded-3xl p-4 sm:p-5 max-w-2xl w-full shadow-2xl space-y-3 animate-pop-in relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-white text-rose-600 shadow-lg border border-pink-100 flex items-center justify-center cursor-pointer hover:bg-pink-50"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="overflow-hidden rounded-2xl bg-pink-50 max-h-[70vh] flex items-center justify-center">
              <img
                src={assetUrl(selectedPhoto.src)}
                alt={selectedPhoto.caption}
                className="w-full h-full max-h-[70vh] object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-2 px-1">
              <p className="font-display font-bold text-lg text-rose-900">
                {selectedPhoto.caption}
              </p>
              <span className="text-xs font-bold bg-pink-100 text-pink-600 px-3 py-1 rounded-full shrink-0">
                {selectedPhoto.tag}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
