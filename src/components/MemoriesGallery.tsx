import { useRef, useState } from 'react';
import { fireConfetti } from '../utils/confetti';
import {
  Camera,
  Heart,
  ImagePlus,
  MailOpen,
  MessageCircle,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { assetUrl, LOVE_NOTES, MEMORY_PHOTOS, pickRandom, STICKERS } from '../data/memories';
import { todayKey } from '../hooks/useStudyStore';
import { compressImageFile } from '../utils/imageCompress';
import type { MemoryPhoto } from '../data/memories';
import type { SharedMemory, UserRole } from '../types/study';

interface MemoriesGalleryProps {
  role: UserRole;
  sharedMemories: SharedMemory[];
  onAddMemory: (payload: {
    photoDataUrl: string;
    caption: string;
    tag: string;
    date?: string;
    alsoSendToChat?: boolean;
  }) => void;
  onLikeMemory: (id: string) => void;
  onCommentMemory: (id: string, text: string) => void;
  onDeleteMemory: (id: string) => void;
}

const STICKER_SHOWCASE = [
  { key: 'study', src: STICKERS.study, label: 'Chăm chỉ học bài' },
  { key: 'cheer', src: STICKERS.cheer, label: 'Cổ vũ hết mình!' },
  { key: 'trophy', src: STICKERS.trophy, label: '10 điểm về chỗ' },
  { key: 'hug', src: STICKERS.hug, label: 'Ôm em bé thương' },
  { key: 'bunny', src: STICKERS.bunny, label: 'Bé thỏ trợ giảng' },
];

const TAG_OPTIONS = ['Date night 🍜', 'Đi chơi 🌷', 'Đời thường 🧸', 'Học bài 📚', 'Đặc biệt 💖'];

export function MemoriesGallery({
  role,
  sharedMemories,
  onAddMemory,
  onLikeMemory,
  onCommentMemory,
  onDeleteMemory,
}: MemoriesGalleryProps) {
  const [selectedStatic, setSelectedStatic] = useState<MemoryPhoto | null>(null);
  const [selectedSharedId, setSelectedSharedId] = useState<string | null>(null);
  const [loveNote, setLoveNote] = useState<string>(LOVE_NOTES[0]);

  // Upload form
  const [showUpload, setShowUpload] = useState(false);
  const [draftPhoto, setDraftPhoto] = useState<string | null>(null);
  const [draftCaption, setDraftCaption] = useState('');
  const [draftTag, setDraftTag] = useState(TAG_OPTIONS[0]);
  const [draftDate, setDraftDate] = useState(todayKey());
  const [alsoChat, setAlsoChat] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Comment input inside lightbox
  const [commentText, setCommentText] = useState('');

  const selectedShared = sharedMemories.find((m) => m.id === selectedSharedId) || null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploadError(null);
    try {
      const url = await compressImageFile(f, 720, 0.76);
      setDraftPhoto(url);
    } catch {
      setUploadError('Không đọc được file ảnh, thử chọn ảnh khác nhé!');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveMemory = () => {
    if (!draftPhoto) {
      setUploadError('Hãy chọn 1 tấm ảnh trước nha!');
      return;
    }
    onAddMemory({
      photoDataUrl: draftPhoto,
      caption: draftCaption,
      tag: draftTag,
      date: draftDate,
      alsoSendToChat: alsoChat,
    });
    fireConfetti({
      particleCount: 70,
      spread: 65,
      origin: { y: 0.6 },
      colors: ['#f472b6', '#c084fc', '#fde047', '#34d399'],
    });
    setDraftPhoto(null);
    setDraftCaption('');
    setShowUpload(false);
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShared || !commentText.trim()) return;
    onCommentMemory(selectedShared.id, commentText.trim());
    setCommentText('');
  };

  return (
    <div className="space-y-8 pb-28 lg:pb-12">
      {/* Header + Interactive Love Note Jar */}
      <section className="cute-card p-6 sm:p-8 bg-gradient-to-br from-white via-pink-50/75 to-purple-50/60 grid md:grid-cols-[1.2fr_0.9fr] gap-6 items-center">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-1.5 bg-pink-100 text-pink-700 text-xs font-bold px-3.5 py-1 rounded-full">
            <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
            Lọ Năng Lượng Của Phúc & Nhi • 16/11/2026
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-rose-900">
            Góc Kỷ Niệm Của Tụi Mình 💕
          </h1>
          <p className="text-sm text-rose-700/85 leading-relaxed">
            Hai đứa có thể up thêm thật nhiều ảnh kỷ niệm mới, thả tim & để lại bình luận dưới từng tấm hình xinh xắn!
          </p>
          <button
            onClick={() => setShowUpload((s) => !s)}
            className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold text-sm px-5 py-3 rounded-2xl shadow-md cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            {showUpload ? 'Đóng khung up ảnh' : '+ Up ảnh kỷ niệm mới 📸'}
          </button>
        </div>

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

      {/* Upload Shared Memory Form */}
      {showUpload && (
        <section className="cute-card p-5 sm:p-6 bg-white space-y-4 animate-pop-in border-pink-300">
          <h2 className="font-display font-bold text-xl text-rose-900">
            ✨ Thêm kỷ niệm mới ({role === 'nhi' ? '💖 Nhi' : '💙 Phúc'})
          </h2>

          <div className="grid sm:grid-cols-[240px_1fr] gap-5 items-start">
            <div>
              {draftPhoto ? (
                <div className="polaroid">
                  <div className="washi-tape" />
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-pink-50">
                    <img src={draftPhoto} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                  <button
                    onClick={() => setDraftPhoto(null)}
                    className="text-xs font-bold text-rose-400 hover:text-rose-600 mt-1.5 w-full text-center cursor-pointer"
                  >
                    Đổi ảnh khác
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-full aspect-[4/3] rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50/50 hover:bg-pink-50 flex flex-col items-center justify-center gap-2 cursor-pointer"
                >
                  <ImagePlus className="w-9 h-9 text-pink-500" />
                  <span className="text-xs font-bold text-rose-700">Chọn ảnh kỷ niệm</span>
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFile}
              />
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-rose-800">Caption dễ thương</label>
                <input
                  type="text"
                  value={draftCaption}
                  onChange={(e) => setDraftCaption(e.target.value)}
                  placeholder="Vd: Hôm nay hai đứa đi ăn ramen siêu ngon 💖"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/40 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-rose-800">Thẻ kỷ niệm</label>
                  <select
                    value={draftTag}
                    onChange={(e) => setDraftTag(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border-2 border-pink-100 text-xs font-semibold"
                  >
                    {TAG_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-rose-800">Ngày kỷ niệm</label>
                  <input
                    type="date"
                    value={draftDate}
                    onChange={(e) => setDraftDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border-2 border-pink-100 text-xs font-semibold"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-rose-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoChat}
                  onChange={(e) => setAlsoChat(e.target.checked)}
                  className="w-4 h-4 accent-pink-500"
                />
                Gửi luôn tấm này sang Nhắn Tin 💌
              </label>

              {uploadError && (
                <p className="text-xs text-rose-600 font-semibold">{uploadError}</p>
              )}

              <button
                onClick={handleSaveMemory}
                className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 to-rose-400 text-white font-display font-bold text-sm px-6 py-3 rounded-2xl shadow-md cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Lưu ảnh kỷ niệm (+15 tim 💖)
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Newly Uploaded Shared Memories */}
      {sharedMemories.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-rose-900">
            Ảnh hai đứa mới đăng ({sharedMemories.length}) ✨
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {sharedMemories.map((mem) => (
              <div
                key={mem.id}
                className="polaroid transition-all hover:scale-[1.02] text-left flex flex-col"
              >
                <div className="washi-tape washi-tape-lavender" />
                <button
                  onClick={() => setSelectedSharedId(mem.id)}
                  className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-pink-50 cursor-pointer"
                >
                  <img
                    src={mem.photoDataUrl}
                    alt={mem.caption}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="mt-2.5 px-1 space-y-2 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display font-bold text-sm text-rose-900 leading-snug">
                      {mem.caption}
                    </span>
                    <span className="text-[10px] font-bold bg-pink-100 text-pink-600 px-2 py-0.5 rounded-full shrink-0">
                      {mem.tag}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-rose-500 mt-auto pt-1">
                    <span>
                      {mem.uploadedBy === 'nhi' ? '💖 Nhi' : '💙 Phúc'} •{' '}
                      {mem.date.split('-').reverse().join('/')}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onLikeMemory(mem.id)}
                        className="inline-flex items-center gap-1 font-bold text-rose-500 hover:scale-110 transition-transform cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5 fill-rose-400" /> {mem.likes}
                      </button>
                      <button
                        onClick={() => setSelectedSharedId(mem.id)}
                        className="inline-flex items-center gap-1 font-bold text-violet-500 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> {mem.comments.length}
                      </button>
                      <button
                        onClick={() => onDeleteMemory(mem.id)}
                        className="text-rose-300 hover:text-rose-500 cursor-pointer"
                        title="Xóa ảnh"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Original Curated Drive Photos */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-rose-900 flex items-center gap-2">
          <span>Ảnh kỷ niệm từ Google Drive</span>
          <span className="text-lg">📸</span>
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7 pt-2">
          {MEMORY_PHOTOS.map((photo) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelectedStatic(photo)}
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
          <span>Bộ Sticker chibi riêng của Phúc & Nhi</span>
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

      {/* Static Photo Lightbox */}
      {selectedStatic && (
        <div
          className="fixed inset-0 z-50 bg-rose-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedStatic(null)}
        >
          <div
            className="bg-white rounded-3xl p-4 sm:p-5 max-w-2xl w-full shadow-2xl space-y-3 animate-pop-in relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedStatic(null)}
              className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-white text-rose-600 shadow-lg border border-pink-100 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="overflow-hidden rounded-2xl bg-pink-50 max-h-[70vh] flex items-center justify-center">
              <img
                src={assetUrl(selectedStatic.src)}
                alt={selectedStatic.caption}
                className="w-full h-full max-h-[70vh] object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-2 px-1">
              <p className="font-display font-bold text-lg text-rose-900">
                {selectedStatic.caption}
              </p>
              <span className="text-xs font-bold bg-pink-100 text-pink-600 px-3 py-1 rounded-full shrink-0">
                {selectedStatic.tag}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Shared Memory Lightbox with Comments */}
      {selectedShared && (
        <div
          className="fixed inset-0 z-50 bg-rose-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedSharedId(null)}
        >
          <div
            className="bg-white rounded-3xl p-4 sm:p-5 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4 animate-pop-in relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedSharedId(null)}
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-rose-600 shadow-md flex items-center justify-center cursor-pointer z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="overflow-hidden rounded-2xl bg-pink-50 max-h-[50vh] flex items-center justify-center">
              <img
                src={selectedShared.photoDataUrl}
                alt={selectedShared.caption}
                className="w-full max-h-[50vh] object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-display font-bold text-lg text-rose-900">
                  {selectedShared.caption}
                </p>
                <p className="text-xs text-rose-500">
                  {selectedShared.uploadedBy === 'nhi' ? '💖 Nhi' : '💙 Phúc'} •{' '}
                  {selectedShared.date.split('-').reverse().join('/')}
                </p>
              </div>
              <button
                onClick={() => onLikeMemory(selectedShared.id)}
                className="cute-btn inline-flex items-center gap-1.5 bg-pink-50 border border-pink-200 text-rose-600 font-bold text-xs px-3.5 py-2 rounded-full cursor-pointer shrink-0"
              >
                <Heart className="w-4 h-4 fill-rose-400" /> {selectedShared.likes}
              </button>
            </div>

            {/* Comments */}
            <div className="border-t border-pink-100 pt-3 space-y-2.5">
              <h4 className="text-xs font-bold text-rose-700">
                💬 Bình luận của hai đứa ({selectedShared.comments.length})
              </h4>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {selectedShared.comments.length === 0 ? (
                  <p className="text-xs text-rose-400 italic">
                    Chưa có bình luận nào — viết lời ngọt ngào đầu tiên nhé!
                  </p>
                ) : (
                  selectedShared.comments.map((c) => (
                    <div
                      key={c.id}
                      className={`text-xs rounded-xl px-3 py-2 ${
                        c.sender === 'nhi'
                          ? 'bg-pink-50 text-rose-900'
                          : 'bg-sky-50 text-sky-900'
                      }`}
                    >
                      <strong>{c.sender === 'nhi' ? '💖 Nhi:' : '💙 Phúc:'}</strong> {c.text}
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Viết bình luận dễ thương..."
                  className="flex-1 min-w-0 px-3.5 py-2 rounded-full bg-rose-50/50 border border-pink-200 text-xs focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-9 h-9 rounded-full bg-gradient-to-r from-pink-400 to-rose-400 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
