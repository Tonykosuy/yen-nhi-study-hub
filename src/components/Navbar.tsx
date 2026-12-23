import { Cloud, CloudOff, Heart, Home, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import type { AppView, SyncStatus } from '../types/study';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  syncStatus: SyncStatus;
  onOpenSync: () => void;
  packCount: number;
}

export function Navbar({ currentView, onNavigate, syncStatus, onOpenSync, packCount }: NavbarProps) {
  const renderSyncBadge = () => {
    switch (syncStatus) {
      case 'syncing':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-full">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span className="hidden sm:inline">Đang đồng bộ...</span>
          </span>
        );
      case 'synced':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
            <Cloud className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Đã lưu GitHub</span>
          </span>
        );
      case 'error':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-full">
            <AlertCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Lỗi đồng bộ</span>
          </span>
        );
      case 'idle':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 bg-violet-50 border border-violet-200 px-3 py-1.5 rounded-full">
            <Cloud className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">GitHub sẵn sàng</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-700 bg-pink-50 border border-pink-200 px-3 py-1.5 rounded-full">
            <CloudOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kết nối GitHub</span>
          </span>
        );
    }
  };

  const navBtnClass = (active: boolean) =>
    `cute-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
      active
        ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-md shadow-pink-200'
        : 'text-rose-800/80 hover:bg-pink-100/70'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#fff9f5]/85 border-b-2 border-pink-100/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <button
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 group cursor-pointer text-left shrink-0"
          >
            <div className="w-11 h-11 sticker-badge flex items-center justify-center p-0.5 group-hover:scale-105 transition-transform">
              <img
                src={assetUrl(STICKERS.bunny)}
                alt="Bé thỏ ôn bài"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="font-display font-bold text-base sm:text-lg leading-tight text-rose-800 flex items-center gap-1">
                <span>Góc Học Của Yến Nhi</span>
                <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400 animate-heartbeat" />
              </div>
              <p className="text-[11px] font-medium text-rose-500/90">
                Dành riêng cho em bé • {packCount} bộ bài
              </p>
            </div>
          </button>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1.5 bg-white/80 p-1.5 rounded-full border border-pink-100 shadow-sm">
            <button
              onClick={() => onNavigate('dashboard')}
              className={navBtnClass(currentView === 'dashboard' || currentView === 'workspace')}
            >
              <Home className="w-4 h-4" />
              Trang chủ
            </button>
            <button
              onClick={() => onNavigate('importer')}
              className={navBtnClass(currentView === 'importer')}
            >
              <Sparkles className="w-4 h-4" />
              Tạo bài Gemini
            </button>
            <button
              onClick={() => onNavigate('memories')}
              className={navBtnClass(currentView === 'memories')}
            >
              <Heart className="w-4 h-4" />
              Góc Kỷ Niệm
            </button>
          </nav>

          {/* GitHub Sync Button */}
          <button
            onClick={onOpenSync}
            className="cute-btn cursor-pointer shrink-0 hover:scale-[1.03] transition-transform"
            title="Cài đặt đồng bộ GitHub"
          >
            {renderSyncBadge()}
          </button>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 bg-white/95 backdrop-blur-md border-2 border-pink-100 rounded-full px-2 py-1.5 shadow-xl shadow-pink-200/50 flex items-center justify-around">
        <button
          onClick={() => onNavigate('dashboard')}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
            currentView === 'dashboard' || currentView === 'workspace'
              ? 'bg-pink-100 text-rose-700'
              : 'text-rose-800/65'
          }`}
        >
          <Home className="w-4 h-4" />
          Trang chủ
        </button>
        <button
          onClick={() => onNavigate('importer')}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
            currentView === 'importer'
              ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-sm'
              : 'text-rose-800/65'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Gemini
        </button>
        <button
          onClick={() => onNavigate('memories')}
          className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
            currentView === 'memories'
              ? 'bg-pink-100 text-rose-700'
              : 'text-rose-800/65'
          }`}
        >
          <Heart className="w-4 h-4" />
          Kỷ niệm
        </button>
      </nav>
    </>
  );
}
