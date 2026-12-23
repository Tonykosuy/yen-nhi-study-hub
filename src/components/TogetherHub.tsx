import { useMemo, useState } from 'react';
import {
  ExternalLink,
  Film,
  Heart,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Plus,
  Send,
  Trash2,
  Tv,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import { formatMMSS } from './Overlays';
import type {
  ChatMessage,
  MediaItem,
  MediaKind,
  PartnerStatus,
  TogetherRoom,
  UserRole,
} from '../types/study';

interface TogetherHubProps {
  room: TogetherRoom;
  role: UserRole;
  statuses: { nhi: PartnerStatus; phuc: PartnerStatus };
  messages: ChatMessage[];
  pomoMode: 'focus' | 'break';
  secondsLeft: number;
  isRunning: boolean;
  onTogglePomo: () => void;
  onUpdateRoom: (patch: Partial<TogetherRoom>) => void;
  onAddPlaylistItem: (item: Omit<MediaItem, 'id' | 'addedAt'>) => void;
  onDeletePlaylistItem: (id: string) => void;
  onUpdateStatus: (partner: UserRole, patch: Partial<PartnerStatus>) => void;
  onSendMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
}

type EmbedResult =
  | { type: 'iframe'; src: string }
  | { type: 'video'; src: string }
  | { type: 'audio'; src: string }
  | { type: 'external'; src: string };

export function parseMediaUrl(rawUrl: string): EmbedResult {
  const url = rawUrl.trim();
  if (!url) return { type: 'external', src: '' };

  // YouTube (watch, youtu.be, shorts, live, embed)
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'iframe',
      src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`,
    };
  }

  // Google Drive shared video/movie link
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)/);
  if (driveMatch && driveMatch[1]) {
    return {
      type: 'iframe',
      src: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
    };
  }

  // Direct video / audio
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(url)) {
    return { type: 'video', src: url };
  }
  if (/\.(mp3|wav|m4a)(\?.*)?$/i.test(url)) {
    return { type: 'audio', src: url };
  }

  // Spotify embed conversion
  const spotifyMatch = url.match(/open\.spotify\.com\/(track|playlist|album)\/([A-Za-z0-9]+)/);
  if (spotifyMatch) {
    return {
      type: 'iframe',
      src: `https://open.spotify.com/embed/${spotifyMatch[1]}/${spotifyMatch[2]}`,
    };
  }

  return { type: 'iframe', src: url };
}

const KIND_LABELS: Record<MediaKind, { label: string; emoji: string }> = {
  youtube: { label: 'YouTube', emoji: '📺' },
  music: { label: 'Nghe nhạc', emoji: '🎵' },
  movie: { label: 'Coi phim', emoji: '🎬' },
};

const QUICK_MOODS = ['🥰 Nhớ anh', '💖 Yêu em', '🔥 Học sung', '😴 Buồn ngủ', '🧋 Thèm trà sữa'];

export function TogetherHub({
  room,
  role,
  statuses,
  messages,
  pomoMode,
  secondsLeft,
  isRunning,
  onTogglePomo,
  onUpdateRoom,
  onAddPlaylistItem,
  onDeletePlaylistItem,
  onUpdateStatus,
  onSendMessage,
}: TogetherHubProps) {
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [kindInput, setKindInput] = useState<MediaKind>('youtube');
  const [theaterMode, setTheaterMode] = useState(false);
  const [timestampNote, setTimestampNote] = useState(room.timestampNote || '');
  const [statusDraft, setStatusDraft] = useState(statuses[role].statusText);
  const [miniChat, setMiniChat] = useState('');

  const embed = useMemo(() => parseMediaUrl(room.currentUrl), [room.currentUrl]);
  const recentMsgs = useMemo(() => messages.slice(-6), [messages]);

  const handlePlayNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    onAddPlaylistItem({
      url: urlInput.trim(),
      title: titleInput.trim() || `${KIND_LABELS[kindInput].emoji} Video chia sẻ bởi ${role === 'nhi' ? 'Nhi' : 'Phúc'}`,
      kind: kindInput,
      addedBy: role,
    });
    setUrlInput('');
    setTitleInput('');
  };

  const handleSelectItem = (item: MediaItem) => {
    onUpdateRoom({
      currentUrl: item.url,
      currentTitle: item.title,
      currentKind: item.kind,
      updatedBy: role,
    });
  };

  const handleSaveNote = () => {
    onUpdateRoom({ timestampNote: timestampNote.trim(), updatedBy: role });
  };

  const handleSendMiniChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!miniChat.trim()) return;
    onSendMessage({ sender: role, text: miniChat.trim() });
    setMiniChat('');
  };

  return (
    <div className="space-y-6 pb-24 lg:pb-12">
      {/* Header Banner */}
      <section className="cute-card p-5 sm:p-6 bg-gradient-to-br from-white via-pink-50/70 to-violet-50/60 flex flex-col sm:flex-row items-center gap-4">
        <img
          src={assetUrl(STICKERS.cheer)}
          alt="Xem và học chung"
          className="w-20 h-20 object-contain sticker-img shrink-0 animate-float"
        />
        <div className="flex-1 text-center sm:text-left space-y-1">
          <div className="inline-flex items-center gap-1.5 bg-violet-100 text-violet-700 text-xs font-bold px-3 py-1 rounded-full">
            <Film className="w-3.5 h-3.5" />
            Rạp Phim • Nghe Nhạc • Học Chung
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-rose-900">
            Phòng Chill Chung Của Phúc & Nhi 💖
          </h1>
          <p className="text-xs sm:text-sm text-rose-700/80">
            Dán link YouTube, Spotify hoặc Google Drive phim để cùng xem, cùng nghe nhạc & bật Pomodoro học chung!
          </p>
        </div>
        <button
          onClick={() => setTheaterMode((t) => !t)}
          className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-violet-50 text-violet-700 border-2 border-violet-200 text-xs font-bold px-4 py-2.5 rounded-2xl cursor-pointer shrink-0"
        >
          {theaterMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          {theaterMode ? 'Thu gọn' : 'Chế độ Rạp Phim'}
        </button>
      </section>

      {/* URL Input Bar */}
      <form
        onSubmit={handlePlayNew}
        className="cute-card p-4 grid md:grid-cols-[1.4fr_0.9fr_130px_auto] gap-2.5 items-center"
      >
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Dán link YouTube, Spotify hoặc Google Drive phim..."
          className="px-4 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-violet-400 focus:bg-white focus:outline-none text-sm"
        />
        <input
          type="text"
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          placeholder="Tên bài / tên phim..."
          className="px-4 py-2.5 rounded-xl bg-rose-50/50 border-2 border-pink-100 focus:border-violet-400 focus:bg-white focus:outline-none text-sm"
        />
        <select
          value={kindInput}
          onChange={(e) => setKindInput(e.target.value as MediaKind)}
          className="px-3 py-2.5 rounded-xl bg-white border-2 border-pink-100 text-xs font-bold text-rose-800 cursor-pointer"
        >
          <option value="youtube">📺 YouTube</option>
          <option value="music">🎵 Nhạc</option>
          <option value="movie">🎬 Phim</option>
        </select>
        <button
          type="submit"
          className="cute-btn inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-400 to-violet-400 text-white font-display font-bold text-sm px-5 py-2.5 rounded-xl shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Phát chung
        </button>
      </form>

      {/* Main Player + Side Companion */}
      <div className={theaterMode ? 'space-y-5' : 'grid lg:grid-cols-[1.55fr_0.95fr] gap-5 items-start'}>
        {/* Player Column */}
        <div className="cute-card overflow-hidden bg-white">
          <div className="aspect-video w-full bg-[#1b1220] relative">
            {embed.type === 'iframe' && embed.src && (
              <iframe
                key={embed.src}
                src={embed.src}
                title={room.currentTitle}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
              />
            )}
            {embed.type === 'video' && (
              <video src={embed.src} controls className="w-full h-full" />
            )}
            {embed.type === 'audio' && (
              <div className="h-full flex flex-col items-center justify-center p-6 text-white gap-4">
                <Music className="w-14 h-14 text-pink-300" />
                <audio src={embed.src} controls className="w-full max-w-md" />
              </div>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[11px] font-bold bg-pink-100 text-pink-700 px-2.5 py-0.5 rounded-full">
                  {KIND_LABELS[room.currentKind]?.emoji} {KIND_LABELS[room.currentKind]?.label} • Đang phát chung
                </span>
                <h2 className="font-display font-bold text-lg sm:text-xl text-rose-900 mt-1.5 leading-snug">
                  {room.currentTitle}
                </h2>
              </div>
              <a
                href={room.currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="cute-btn inline-flex items-center gap-1 text-xs font-bold text-violet-700 bg-violet-50 hover:bg-violet-100 border border-violet-200 px-3 py-1.5 rounded-full shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Mở tab mới
              </a>
            </div>

            {/* Synced watch timestamp note */}
            <div className="flex gap-2">
              <input
                type="text"
                value={timestampNote}
                onChange={(e) => setTimestampNote(e.target.value)}
                placeholder='Ghi chú mốc xem chung (vd: "Đang coi tới 14:20 💕")'
                className="flex-1 min-w-0 px-3.5 py-2 rounded-xl bg-violet-50/50 border border-violet-200 text-xs focus:outline-none focus:border-violet-400"
              />
              <button
                onClick={handleSaveNote}
                className="cute-btn bg-violet-500 hover:bg-violet-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer shrink-0"
              >
                Lưu mốc
              </button>
            </div>
            {room.timestampNote && (
              <p className="text-xs font-medium text-violet-700 bg-violet-50/70 rounded-xl px-3 py-2">
                💞 Ghi chú hiện tại: {room.timestampNote}
                {room.updatedBy && (
                  <span className="text-violet-400 ml-1">
                    — {room.updatedBy === 'nhi' ? 'Nhi' : 'Phúc'}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {/* Companion Panel */}
        <div className="space-y-4">
          {/* Dual Partner Status + Mini Pomodoro */}
          <div className="cute-card p-4 space-y-3 bg-gradient-to-br from-white to-pink-50/50">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-sm text-rose-900 flex items-center gap-1.5">
                <Heart className="w-4 h-4 fill-rose-400 text-rose-400" />
                Trạng thái 2 đứa
              </span>
              <button
                onClick={onTogglePomo}
                className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer"
              >
                {isRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {pomoMode === 'focus' ? '🍅' : '🧋'} {formatMMSS(secondsLeft)}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-pink-50/90 border border-pink-200 p-2.5 space-y-0.5">
                <div className="text-[11px] font-bold text-pink-700">💖 Nhi</div>
                <div className="text-xs font-bold text-rose-900">{statuses.nhi.mood}</div>
                <div className="text-[11px] text-rose-700/80 line-clamp-2">
                  {statuses.nhi.statusText}
                </div>
              </div>
              <div className="rounded-2xl bg-sky-50/90 border border-sky-200 p-2.5 space-y-0.5">
                <div className="text-[11px] font-bold text-sky-700">💙 Phúc</div>
                <div className="text-xs font-bold text-sky-900">{statuses.phuc.mood}</div>
                <div className="text-[11px] text-sky-700/80 line-clamp-2">
                  {statuses.phuc.statusText}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {QUICK_MOODS.map((m) => (
                <button
                  key={m}
                  onClick={() => onUpdateStatus(role, { mood: m })}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer ${
                    statuses[role].mood === m
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-white text-rose-700 border-pink-200'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={statusDraft}
                onChange={(e) => setStatusDraft(e.target.value)}
                placeholder="Cập nhật trạng thái của bạn..."
                className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-white border border-pink-200 text-xs focus:outline-none focus:border-pink-400"
              />
              <button
                onClick={() => onUpdateStatus(role, { statusText: statusDraft.trim() || statuses[role].statusText })}
                className="bg-pink-500 hover:bg-pink-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl cursor-pointer"
              >
                Lưu
              </button>
            </div>
          </div>

          {/* Mini Chat while watching */}
          <div className="cute-card p-4 space-y-2.5">
            <div className="font-display font-bold text-sm text-rose-900">
              💌 Nhắn nhanh khi xem chung
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {recentMsgs.map((m) => (
                <div
                  key={m.id}
                  className={`text-xs rounded-2xl px-3 py-2 border ${
                    m.sender === 'nhi'
                      ? 'bg-pink-50 border-pink-100 text-rose-900 ml-4'
                      : 'bg-sky-50 border-sky-100 text-sky-900 mr-4'
                  }`}
                >
                  <strong className="mr-1">{m.sender === 'nhi' ? 'Nhi:' : 'Phúc:'}</strong>
                  {m.text || (m.photoDataUrl ? '📸 [Ảnh kỷ niệm]' : '✨ [Sticker]')}
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMiniChat} className="flex gap-1.5">
              <input
                type="text"
                value={miniChat}
                onChange={(e) => setMiniChat(e.target.value)}
                placeholder="Bình luận cảnh này..."
                className="flex-1 min-w-0 px-3 py-2 rounded-full bg-rose-50/50 border border-pink-200 text-xs focus:outline-none"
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

      {/* Shared Playlist */}
      <section className="cute-card p-5 space-y-3">
        <h2 className="font-display font-bold text-lg text-rose-900 flex items-center gap-2">
          <Tv className="w-5 h-5 text-pink-500" />
          Danh sách phát chung của Phúc & Nhi ({room.playlist.length})
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {room.playlist.map((item) => {
            const active = item.url === room.currentUrl;
            return (
              <div
                key={item.id}
                onClick={() => handleSelectItem(item)}
                className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-2 group ${
                  active
                    ? 'bg-pink-50 border-rose-400 shadow-sm'
                    : 'bg-white border-pink-100 hover:border-pink-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-bold bg-white border border-pink-200 px-2 py-0.5 rounded-full text-rose-700">
                    {KIND_LABELS[item.kind]?.emoji} {KIND_LABELS[item.kind]?.label}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePlaylistItem(item.id);
                    }}
                    className="opacity-60 group-hover:opacity-100 p-1 text-rose-300 hover:text-rose-500 cursor-pointer"
                    title="Xóa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="font-display font-bold text-sm text-rose-900 line-clamp-2">
                  {item.title}
                </div>
                <div className="text-[10px] text-rose-400">
                  Thêm bởi {item.addedBy === 'nhi' ? 'Nhi 💖' : 'Phúc 💙'}
                  {active && ' • Đang phát'}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
