import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Heart,
  RefreshCw,
  Send,
  Smile,
  X,
  CloudOff,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import { compressImageSmart } from '../utils/imageCompress';
import { playChime } from '../utils/soundEffects';
import type {
  ChatMessage,
  PartnerPresenceState,
  StickerKey,
  SyncStatus,
  UserRole,
} from '../types/study';

interface CoupleChatProps {
  messages: ChatMessage[];
  role: UserRole;
  onChangeRole: (r: UserRole) => void;
  onSendMessage: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  onToggleLike: (id: string) => void;
  isSyncConfigured: boolean;
  syncStatus: SyncStatus;
  partnerPresence: PartnerPresenceState;
  pendingChatIds: Set<string>;
  onNotifyTyping: (isTyping: boolean) => void;
  onPullSync: () => Promise<{ ok: boolean; message: string }>;
  onOpenSyncModal: () => void;
}

const QUICK_REPLIES: Record<UserRole, string[]> = {
  nhi: [
    'Em đang học chăm lắm ✨',
    'Nhớ anh quá à 🥺',
    'Uống nước rồi nè anh 💧',
    'Học xong đi ăn nha 🍜',
  ],
  phuc: [
    'Cố lên em bé của anh 💖',
    'Nhớ uống nước đó nha 💧',
    'Anh luôn tự hào về em 🌷',
    'Xong bài thưởng trà sữa 🧋',
  ],
};

const STICKER_LIST: { key: StickerKey; src: string; label: string }[] = [
  { key: 'cheer', src: STICKERS.cheer, label: 'Cổ vũ' },
  { key: 'hug', src: STICKERS.hug, label: 'Ôm thương' },
  { key: 'study', src: STICKERS.study, label: 'Học chăm' },
  { key: 'trophy', src: STICKERS.trophy, label: '10 điểm' },
  { key: 'bunny', src: STICKERS.bunny, label: 'Bé thỏ' },
];

export function CoupleChat({
  messages,
  role,
  onChangeRole,
  onSendMessage,
  onToggleLike,
  isSyncConfigured,
  syncStatus,
  partnerPresence,
  pendingChatIds,
  onNotifyTyping,
  onPullSync,
  onOpenSyncModal,
}: CoupleChatProps) {
  const [text, setText] = useState('');
  const [showStickers, setShowStickers] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      onNotifyTyping(false);
    };
  }, [onNotifyTyping]);

  const partnerRole: UserRole = role === 'nhi' ? 'phuc' : 'nhi';
  const partnerInfo = partnerPresence[partnerRole];
  const partnerName = partnerRole === 'nhi' ? 'Nhi' : 'Phúc';
  const ageMs = partnerInfo ? Date.now() - partnerInfo.lastSeen : Infinity;
  const partnerOnline = ageMs < 25000;
  const partnerTyping = Boolean(partnerInfo?.typing && ageMs < 15000);

  const handleTypingChange = (val: string) => {
    setText(val);
    if (!isSyncConfigured) return;
    if (val.trim()) {
      onNotifyTyping(true);
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(() => onNotifyTyping(false), 3500);
    } else {
      onNotifyTyping(false);
    }
  };

  const handleSendText = (customText?: string) => {
    const content = (customText ?? text).trim();
    if (!content) return;
    onSendMessage({ sender: role, text: content });
    playChime('message');
    if (customText === undefined) setText('');
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    onNotifyTyping(false);
  };

  const handleSendSticker = (key: StickerKey) => {
    onSendMessage({ sender: role, stickerKey: key });
    playChime('message');
    setShowStickers(false);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImageSmart(file, 560, 42000);
      onSendMessage({
        sender: role,
        text: text.trim() || undefined,
        photoDataUrl: dataUrl,
      });
      setText('');
      playChime('message');
    } catch {
      // ignore invalid file
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleManualSync = async () => {
    setRefreshing(true);
    await onPullSync();
    setRefreshing(false);
  };

  return (
    <div className="max-w-3xl mx-auto pb-24 md:pb-10 space-y-4">
      <div className="cute-card overflow-hidden flex flex-col h-[calc(100vh-12rem)] min-h-[520px] max-h-[720px]">
        {/* Header */}
        <div className="bg-gradient-to-r from-pink-100 via-rose-50 to-sky-100 border-b-2 border-pink-100 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-full bg-white border-2 border-pink-200 p-0.5 shadow-sm overflow-hidden shrink-0">
              <img
                src={assetUrl(STICKERS.hug)}
                alt="Phúc và Nhi"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg text-rose-900 leading-tight">
                Góc Nhắn Tin Riêng 💖
              </h1>
              <p className="text-[11px] font-medium text-rose-600/85 flex items-center gap-1.5">
                {isSyncConfigured ? (
                  partnerOnline ? (
                    <span className="text-emerald-600 font-bold">🟢 {partnerName} đang online</span>
                  ) : (
                    <span>⚪ {partnerName} offline • sync siêu tốc 2,5s</span>
                  )
                ) : (
                  'Phúc 💙 ↔ Nhi 💖 • Gửi ảnh, sticker & lời thương'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Role toggle */}
            <button
              onClick={() => onChangeRole(role === 'nhi' ? 'phuc' : 'nhi')}
              className={`cute-btn text-xs font-bold px-3 py-1.5 rounded-full border-2 cursor-pointer transition-all ${
                role === 'nhi'
                  ? 'bg-pink-500 text-white border-pink-500'
                  : 'bg-sky-500 text-white border-sky-500'
              }`}
              title="Bấm để chuyển người gửi tin"
            >
              {role === 'nhi' ? '💖 Nhi' : '💙 Phúc'}
            </button>

            {isSyncConfigured ? (
              <button
                onClick={handleManualSync}
                className="cute-btn inline-flex items-center gap-1 bg-white hover:bg-pink-50 text-rose-700 border border-pink-200 text-[11px] font-bold px-2.5 py-1.5 rounded-full cursor-pointer"
                title="Tải tin nhắn mới nhất từ Google Sheets"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing || syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span className="hidden sm:inline">Đồng bộ</span>
              </button>
            ) : (
              <button
                onClick={onOpenSyncModal}
                className="cute-btn inline-flex items-center gap-1 bg-white text-amber-700 border border-amber-200 text-[11px] font-bold px-2.5 py-1.5 rounded-full cursor-pointer"
                title="Kết nối Google Sheets để nhắn tin trực tiếp 2 máy"
              >
                <CloudOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Bật sync 2 máy</span>
              </button>
            )}
          </div>
        </div>

        {/* Sync hint strip */}
        {!isSyncConfigured ? (
          <div className="bg-amber-50/90 border-b border-amber-100 px-4 py-1.5 text-[11px] text-amber-800 flex items-center justify-between gap-2">
            <span>
              Tin nhắn đang lưu trên máy này. Bật <strong>Đồng bộ Google Sheets</strong> để 2 đứa nhắn trực tiếp theo thời gian thực giữa 2 máy nha!
            </span>
            <button
              onClick={onOpenSyncModal}
              className="font-bold underline shrink-0 cursor-pointer"
            >
              Cài đặt
            </button>
          </div>
        ) : (
          <div className="bg-emerald-50/80 border-b border-emerald-100 px-4 py-1 text-[10.5px] font-semibold text-emerald-700 flex items-center justify-between gap-2">
            <span>⚡ Đồng bộ trực tiếp Google Sheets siêu tốc (2,5 giây)</span>
            {syncStatus === 'syncing' && <span>Đang cập nhật...</span>}
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#fffaf8]">
          {messages.map((msg) => {
            const isMine = msg.sender === role;
            const isNhi = msg.sender === 'nhi';
            const stickerSrc = msg.stickerKey ? STICKERS[msg.stickerKey] : null;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span className="text-[10px] font-bold text-rose-400 px-2 mb-0.5">
                  {isNhi ? 'Nhi 💖' : 'Phúc 💙'} •{' '}
                  {new Date(msg.timestamp).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {isMine && isSyncConfigured && (
                    <span className="ml-1.5">
                      {pendingChatIds.has(msg.id) ? '• Đang gửi...' : '• ✓'}
                    </span>
                  )}
                </span>

                <div className="relative group max-w-[82%] sm:max-w-[70%]">
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 shadow-sm space-y-2 border ${
                      isNhi
                        ? 'bg-gradient-to-br from-pink-100 to-rose-100/90 border-pink-200 text-rose-950 rounded-tr-sm'
                        : 'bg-gradient-to-br from-sky-100 to-indigo-50 border-sky-200 text-sky-950 rounded-tl-sm'
                    }`}
                  >
                    {msg.isCheckIn && (
                      <div className="inline-flex items-center gap-1 bg-white/80 text-rose-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        <Camera className="w-3 h-3" /> Check-in vào bàn học!
                      </div>
                    )}

                    {msg.photoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(msg.photoDataUrl || null)}
                        className="block rounded-xl overflow-hidden bg-white cursor-pointer"
                      >
                        <img
                          src={msg.photoDataUrl}
                          alt="Ảnh gửi trong chat"
                          className="max-h-60 w-auto object-cover"
                        />
                      </button>
                    )}

                    {stickerSrc && (
                      <div className="bg-white/90 rounded-2xl p-1 inline-block">
                        <img
                          src={assetUrl(stickerSrc)}
                          alt="Sticker"
                          className="w-28 h-28 object-contain"
                        />
                      </div>
                    )}

                    {msg.text && (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                        {msg.text}
                      </p>
                    )}
                  </div>

                  {/* Heart reaction button */}
                  <button
                    onClick={() => onToggleLike(msg.id)}
                    className={`absolute -bottom-2 ${
                      isMine ? '-left-2' : '-right-2'
                    } w-6 h-6 rounded-full border shadow-sm flex items-center justify-center cursor-pointer transition-transform hover:scale-110 ${
                      msg.liked
                        ? 'bg-white border-rose-300 text-rose-500'
                        : 'bg-white/90 border-pink-100 text-rose-200 opacity-70 group-hover:opacity-100'
                    }`}
                    title="Thả tim"
                  >
                    <Heart className={`w-3.5 h-3.5 ${msg.liked ? 'fill-rose-500' : ''}`} />
                  </button>
                </div>
              </div>
            );
          })}
          {partnerTyping && (
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-500 px-2 animate-pulse">
              <span>{partnerName} đang nhắn</span>
              <span className="tracking-widest">...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Sticker Picker Drawer */}
        {showStickers && (
          <div className="bg-white border-t border-pink-100 px-3 py-2.5 flex items-center justify-around gap-2 overflow-x-auto">
            {STICKER_LIST.map((st) => (
              <button
                key={st.key}
                onClick={() => handleSendSticker(st.key)}
                className="flex flex-col items-center gap-0.5 p-1.5 rounded-2xl hover:bg-pink-50 cursor-pointer shrink-0 transition-transform hover:scale-105"
              >
                <img
                  src={assetUrl(st.src)}
                  alt={st.label}
                  className="w-14 h-14 object-contain"
                />
                <span className="text-[10px] font-bold text-rose-700">{st.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Quick Reply Chips */}
        <div className="bg-white/90 border-t border-pink-100 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          {QUICK_REPLIES[role].map((chip) => (
            <button
              key={chip}
              onClick={() => handleSendText(chip)}
              className="text-[11px] font-semibold bg-pink-50 hover:bg-pink-100 text-rose-700 border border-pink-200 px-3 py-1 rounded-full shrink-0 cursor-pointer transition-colors"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Input Composer */}
        <div className="bg-white border-t-2 border-pink-100 p-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowStickers((s) => !s)}
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              showStickers
                ? 'bg-pink-200 text-rose-700'
                : 'bg-pink-50 hover:bg-pink-100 text-rose-500'
            }`}
            title="Chọn sticker chibi"
          >
            <Smile className="w-5 h-5" />
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-10 h-10 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-600 flex items-center justify-center shrink-0 cursor-pointer"
            title="Gửi ảnh"
          >
            <Camera className="w-5 h-5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handlePhotoSelect}
          />

          <input
            type="text"
            value={text}
            onChange={(e) => handleTypingChange(e.target.value)}
            onBlur={() => onNotifyTyping(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendText();
              }
            }}
            placeholder={
              uploading
                ? 'Đang nén ảnh xinh...'
                : role === 'nhi'
                  ? 'Nhắn gì dễ thương cho Phúc...'
                  : 'Nhắn động viên em bé Yến Nhi...'
            }
            className="flex-1 min-w-0 px-4 py-2.5 rounded-full bg-rose-50/50 border-2 border-pink-100 focus:border-pink-400 focus:bg-white focus:outline-none text-sm"
          />

          <button
            type="button"
            onClick={() => handleSendText()}
            disabled={!text.trim()}
            className={`cute-btn w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              text.trim()
                ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm cursor-pointer'
                : 'bg-pink-100 text-pink-300 cursor-not-allowed'
            }`}
            title="Gửi tin nhắn"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-rose-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setLightboxPhoto(null)}
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white text-rose-600 shadow-lg flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxPhoto}
              alt="Ảnh phóng to"
              className="w-full max-h-[80vh] object-contain rounded-3xl bg-white p-2"
            />
          </div>
        </div>
      )}
    </div>
  );
}
