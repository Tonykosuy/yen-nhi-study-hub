import {
  AlertCircle,
  BarChart3,
  Cloud,
  CloudOff,
  Film,
  Heart,
  HeartHandshake,
  HeartPulse,
  Home,
  Loader2,
  MapPin,
  MessageCircleHeart,
  Sparkles,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import type { AppView, SyncStatus, UserRole } from '../types/study';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  syncStatus: SyncStatus;
  onOpenSync: () => void;
  packCount: number;
  role: UserRole;
  onToggleRole: () => void;
  unreadChatCount: number;
  pendingOpsCount?: number;
}

export function Navbar({
  currentView,
  onNavigate,
  syncStatus,
  onOpenSync,
  packCount,
  role,
  onToggleRole,
  unreadChatCount,
  pendingOpsCount = 0,
}: NavbarProps) {
  const renderSyncBadge = () => {
    switch (syncStatus) {
      case 'syncing':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1.5 rounded-full">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          </span>
        );
      case 'synced':
        return (
          <span className="relative inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <Cloud className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Live</span>
            {pendingOpsCount > 0 && (
              <span className="text-[9px] font-bold bg-amber-400 text-white px-1 rounded-full">
                {pendingOpsCount}
              </span>
            )}
          </span>
        );
      case 'error':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-full">
            <AlertCircle className="w-3.5 h-3.5" />
            {pendingOpsCount > 0 && (
              <span className="text-[9px] font-bold">{pendingOpsCount}</span>
            )}
          </span>
        );
      case 'idle':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 bg-violet-50 border border-violet-200 px-2.5 py-1.5 rounded-full">
            <Cloud className="w-3.5 h-3.5" />
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-pink-700 bg-pink-50 border border-pink-200 px-2.5 py-1.5 rounded-full">
            <CloudOff className="w-3.5 h-3.5" />
          </span>
        );
    }
  };

  const navBtnClass = (active: boolean) =>
    `cute-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
      active
        ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-md shadow-pink-200'
        : 'text-rose-800/80 hover:bg-pink-100/70'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#fff9f5]/90 border-b-2 border-pink-100/90">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2 group cursor-pointer text-left shrink-0"
          >
            <div className="w-10 h-10 sticker-badge flex items-center justify-center p-0.5 group-hover:scale-105 transition-transform">
              <img
                src={assetUrl(STICKERS.bunny)}
                alt="Bé thỏ ôn bài"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="font-display font-bold text-sm sm:text-base leading-tight text-rose-800 flex items-center gap-1">
                <span>Phúc & Nhi</span>
                <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400 animate-heartbeat" />
              </div>
              <p className="text-[10px] font-medium text-rose-500/90">
                Góc học • {packCount} bộ bài
              </p>
            </div>
          </button>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-0.5 bg-white/85 p-1 rounded-full border border-pink-100 shadow-sm">
            <button onClick={() => onNavigate('dashboard')} className={navBtnClass(currentView === 'dashboard' || currentView === 'workspace')}>
              <Home className="w-3.5 h-3.5" />
              Trang chủ
            </button>
            <button onClick={() => onNavigate('importer')} className={navBtnClass(currentView === 'importer')}>
              <Sparkles className="w-3.5 h-3.5" />
              Gemini
            </button>
            <button onClick={() => onNavigate('stats')} className={navBtnClass(currentView === 'stats')}>
              <BarChart3 className="w-3.5 h-3.5" />
              Lịch & Todo
            </button>
            <button onClick={() => onNavigate('health')} className={navBtnClass(currentView === 'health')}>
              <HeartPulse className="w-3.5 h-3.5" />
              Sức khỏe
            </button>
            <button onClick={() => onNavigate('love')} className={navBtnClass(currentView === 'love')}>
              <HeartHandshake className="w-3.5 h-3.5" />
              Hoạt động
            </button>
            <button onClick={() => onNavigate('together')} className={navBtnClass(currentView === 'together')}>
              <Film className="w-3.5 h-3.5" />
              Xem chung
            </button>
            <button onClick={() => onNavigate('location')} className={navBtnClass(currentView === 'location')}>
              <MapPin className="w-3.5 h-3.5" />
              Vị trí
            </button>
            <button onClick={() => onNavigate('chat')} className={navBtnClass(currentView === 'chat')}>
              <MessageCircleHeart className="w-3.5 h-3.5" />
              Nhắn tin
              {unreadChatCount > 0 && (
                <span className="text-[10px] font-bold px-1.5 rounded-full bg-rose-500 text-white animate-pulse">
                  {unreadChatCount}
                </span>
              )}
            </button>
            <button onClick={() => onNavigate('memories')} className={navBtnClass(currentView === 'memories')}>
              <Heart className="w-3.5 h-3.5" />
              Kỷ niệm
            </button>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onToggleRole}
              className={`cute-btn text-[11px] font-bold px-2.5 py-1.5 rounded-full border cursor-pointer ${
                role === 'nhi'
                  ? 'bg-pink-100 text-pink-700 border-pink-200'
                  : 'bg-sky-100 text-sky-700 border-sky-200'
              }`}
              title="Đổi vai (Nhi / Phúc)"
            >
              {role === 'nhi' ? '💖 Nhi' : '💙 Phúc'}
            </button>
            <button
              onClick={onOpenSync}
              className="cute-btn cursor-pointer"
              title="Cài đặt đồng bộ Google Sheets thời gian thực"
            >
              {renderSyncBadge()}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / APK Bottom Nav (6 concise tabs incl. Sức khỏe) */}
      <nav className="lg:hidden fixed left-2 right-2 mobile-nav-safe z-40 bg-white/96 backdrop-blur-md border-2 border-pink-100 rounded-full px-1 py-1.5 shadow-xl shadow-pink-200/50 grid grid-cols-6 gap-0.5">
        <button
          onClick={() => onNavigate('dashboard')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[9px] font-semibold cursor-pointer ${
            currentView === 'dashboard' || currentView === 'workspace' ? 'bg-pink-100 text-rose-700' : 'text-rose-800/65'
          }`}
        >
          <Home className="w-4 h-4" />
          Trang chủ
        </button>
        <button
          onClick={() => onNavigate('stats')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[9px] font-semibold cursor-pointer ${
            currentView === 'stats' ? 'bg-pink-100 text-rose-700' : 'text-rose-800/65'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Lịch
        </button>
        <button
          onClick={() => onNavigate('health')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[9px] font-semibold cursor-pointer ${
            currentView === 'health'
              ? 'bg-gradient-to-r from-rose-400 to-pink-500 text-white shadow-sm'
              : 'text-rose-800/65'
          }`}
        >
          <HeartPulse className="w-4 h-4" />
          Sức khỏe
        </button>
        <button
          onClick={() => onNavigate('love')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[9px] font-semibold cursor-pointer ${
            currentView === 'love' ? 'bg-pink-100 text-rose-700' : 'text-rose-800/65'
          }`}
        >
          <HeartHandshake className="w-4 h-4" />
          Yêu
        </button>
        <button
          onClick={() => onNavigate('together')}
          className={`flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[9px] font-semibold cursor-pointer ${
            currentView === 'together' ? 'bg-violet-100 text-violet-700' : 'text-rose-800/65'
          }`}
        >
          <Film className="w-4 h-4" />
          Xem
        </button>
        <button
          onClick={() => onNavigate('chat')}
          className={`relative flex flex-col items-center gap-0.5 py-1.5 rounded-full text-[9px] font-semibold cursor-pointer ${
            currentView === 'chat' ? 'bg-pink-100 text-rose-700' : 'text-rose-800/65'
          }`}
        >
          <MessageCircleHeart className="w-4 h-4" />
          Nhắn tin
          {unreadChatCount > 0 && (
            <span className="absolute top-0.5 right-1.5 min-w-[14px] h-[14px] px-1 rounded-full bg-rose-500 text-white text-[8px] font-bold flex items-center justify-center">
              {unreadChatCount}
            </span>
          )}
        </button>
      </nav>
    </>
  );
}
