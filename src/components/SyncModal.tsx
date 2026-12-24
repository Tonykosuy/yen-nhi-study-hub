import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  ClipboardCopy,
  Cloud,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { APPS_SCRIPT_CODE_GS } from '../data/appsScriptTemplate';
import {
  buildMagicInviteUrl,
  decodeSheetsConnectCode,
  encodeSheetsConnectCode,
  isSheetsConfigValid,
  pingSheets,
} from '../services/sheetsSync';
import type {
  GitHubSyncConfig,
  PartnerPresenceState,
  SheetDiagnostics,
  SheetsSyncConfig,
  SyncStatus,
  UserRole,
} from '../types/study';

interface SyncModalProps {
  open: boolean;
  onClose: () => void;
  role: UserRole;
  sheetsConfig: SheetsSyncConfig;
  legacyGithubConfig: GitHubSyncConfig;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  syncRev: number;
  pendingOpsCount: number;
  partnerPresence: PartnerPresenceState;
  onSaveSheetsConfig: (cfg: SheetsSyncConfig) => void;
  onPull: (overrideCfg?: SheetsSyncConfig) => Promise<{ ok: boolean; message: string }>;
  onPushFull: (overrideCfg?: SheetsSyncConfig) => Promise<{ ok: boolean; message: string }>;
  onFlushOps: () => Promise<{ ok: boolean; message: string }>;
  onPullLegacyGitHub: (ghCfg: GitHubSyncConfig) => Promise<{ ok: boolean; message: string }>;
  onExportJson: () => void;
  onImportJson: (raw: string) => { ok: boolean; message: string };
}

type TabKey = 'live' | 'invite' | 'script' | 'backup';

export function SyncModal({
  open,
  onClose,
  role,
  sheetsConfig,
  legacyGithubConfig,
  syncStatus,
  syncError,
  lastSyncedAt,
  syncRev,
  pendingOpsCount,
  partnerPresence,
  onSaveSheetsConfig,
  onPull,
  onPushFull,
  onFlushOps,
  onPullLegacyGitHub,
  onExportJson,
  onImportJson,
}: SyncModalProps) {
  const [tab, setTab] = useState<TabKey>('live');
  const [draft, setDraft] = useState<SheetsSyncConfig>(sheetsConfig);
  const [ghDraft, setGhDraft] = useState<GitHubSyncConfig>(legacyGithubConfig);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [diag, setDiag] = useState<SheetDiagnostics | null>(null);
  const [quickInput, setQuickInput] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setDraft(sheetsConfig);
      setGhDraft(legacyGithubConfig);
      setFeedback(null);
    }
  }, [open, sheetsConfig, legacyGithubConfig]);

  useEffect(() => {
    if (!open || tab !== 'invite' || !isSheetsConfigValid(draft)) {
      setQrDataUrl(null);
      return;
    }
    const url = buildMagicInviteUrl(draft);
    void QRCode.toDataURL(url, {
      width: 220,
      margin: 2,
      color: { dark: '#831843', light: '#ffffff' },
    })
      .then((src) => setQrDataUrl(src))
      .catch(() => setQrDataUrl(null));
  }, [open, tab, draft]);

  if (!open) return null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const handlePing = async () => {
    setBusy(true);
    setFeedback(null);
    const res = await pingSheets(draft, role);
    setDiag(res);
    setFeedback({ ok: res.ok, text: res.message || (res.ok ? 'Kết nối tốt!' : 'Lỗi kết nối.') });
    if (res.ok) onSaveSheetsConfig(draft);
    setBusy(false);
  };

  const handleSaveAndPull = async () => {
    setBusy(true);
    setFeedback(null);
    onSaveSheetsConfig(draft);
    const res = await onPull(draft);
    setFeedback({ ok: res.ok, text: res.message });
    setBusy(false);
  };

  const handleSaveAndPushFull = async () => {
    setBusy(true);
    setFeedback(null);
    onSaveSheetsConfig(draft);
    const res = await onPushFull(draft);
    setFeedback({ ok: res.ok, text: res.message });
    setBusy(false);
  };

  const handleApplyQuickCode = async () => {
    const raw = quickInput.trim();
    let decoded: SheetsSyncConfig | null = null;
    if (raw.includes('connect=')) {
      try {
        const u = new URL(raw);
        const param = u.searchParams.get('connect');
        if (param) decoded = decodeSheetsConnectCode(param);
      } catch {
        // fall through
      }
    }
    if (!decoded) decoded = decodeSheetsConnectCode(raw);
    if (!decoded && raw.startsWith('https://script.google.com/')) {
      decoded = { webAppUrl: raw, roomKey: '', autoSync: true };
    }
    if (!decoded) {
      setFeedback({ ok: false, text: 'Mã hoặc link kết nối không hợp lệ. Phải chứa NHI-SHEET:... hoặc URL Apps Script /exec.' });
      return;
    }
    setDraft(decoded);
    onSaveSheetsConfig(decoded);
    setQuickInput('');
    setBusy(true);
    const res = await onPull(decoded);
    setFeedback({ ok: res.ok, text: res.message });
    setBusy(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = onImportJson(text);
    setFeedback({ ok: res.ok, text: res.message });
    e.target.value = '';
  };

  const partnerRole: UserRole = role === 'nhi' ? 'phuc' : 'nhi';
  const partnerInfo = partnerPresence[partnerRole];
  const partnerOnline = Boolean(partnerInfo && Date.now() - partnerInfo.lastSeen < 25000);
  const magicUrl = isSheetsConfigValid(draft) ? buildMagicInviteUrl(draft) : '';
  const connectCode = isSheetsConfigValid(draft) ? encodeSheetsConnectCode(draft) : '';

  return (
    <div className="fixed inset-0 z-50 bg-rose-950/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-[1.75rem] border-2 border-pink-200 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col animate-pop-in">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-50 via-pink-50 to-sky-50 border-b-2 border-pink-100 px-5 py-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shadow-sm">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-rose-900 leading-tight">
                Đồng Bộ Thời Gian Thực — Google Sheets
              </h2>
              <p className="text-[11px] font-semibold text-rose-600/85">
                {syncStatus === 'synced'
                  ? `🟢 Đã kết nối • Rev #${syncRev} ${pendingOpsCount > 0 ? `• Chờ gửi: ${pendingOpsCount}` : '• Mọi thay đổi đã lưu'}`
                  : syncStatus === 'syncing'
                    ? '🔄 Đang đồng bộ trực tiếp...'
                    : syncStatus === 'error'
                      ? '⚠️ Đang gián đoạn kết nối (vẫn lưu tạm offline)'
                      : '⚪ Chưa kết nối (đang lưu trên máy này)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white hover:bg-pink-50 border border-pink-200 text-rose-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 pt-3 flex flex-wrap gap-1.5 border-b border-pink-100 pb-3 bg-[#fffaf8]">
          {(
            [
              { id: 'live', label: 'Google Sheets Live', icon: Cloud },
              { id: 'invite', label: 'Mời 2 máy (QR)', icon: QrCode },
              { id: 'script', label: 'Cài đặt Apps Script', icon: ShieldCheck },
              { id: 'backup', label: 'Sao lưu & GitHub cũ', icon: Download },
            ] as { id: TabKey; label: string; icon: typeof Cloud }[]
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`cute-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer border transition-all ${
                  active
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-emerald-500 shadow-sm'
                    : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {feedback && (
            <div
              className={`rounded-2xl px-4 py-2.5 text-xs font-semibold border ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {syncError && !feedback && (
            <div className="rounded-2xl px-4 py-2.5 text-xs font-semibold bg-amber-50 border border-amber-200 text-amber-800">
              {syncError}
            </div>
          )}

          {/* TAB 1: GOOGLE SHEETS LIVE */}
          {tab === 'live' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong>Đối phương ({partnerRole === 'nhi' ? 'Yến Nhi' : 'Phúc'}):</strong>{' '}
                  {partnerOnline ? '🟢 Đang online trực tiếp!' : '⚪ Chưa online gần đây'}
                </div>
                {lastSyncedAt && (
                  <span className="text-[11px] font-semibold text-emerald-700">
                    Sync cuối: {new Date(lastSyncedAt).toLocaleTimeString('vi-VN')}
                  </span>
                )}
              </div>

              <label className="block space-y-1 text-xs font-bold text-rose-900">
                Google Apps Script Web App URL (kết thúc bằng <code>/exec</code>)
                <input
                  type="url"
                  value={draft.webAppUrl}
                  onChange={(e) => setDraft({ ...draft, webAppUrl: e.target.value })}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/40 border-2 border-pink-100 focus:border-emerald-400 focus:bg-white focus:outline-none text-xs font-mono"
                />
              </label>

              <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
                <label className="block space-y-1 text-xs font-bold text-rose-900">
                  Mã phòng bí mật (tùy chọn, khớp <code>ROOM_KEY</code> trong Code.gs)
                  <input
                    type="text"
                    value={draft.roomKey}
                    onChange={(e) => setDraft({ ...draft, roomKey: e.target.value })}
                    placeholder="Để trống nếu không đặt mã"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-rose-50/40 border-2 border-pink-100 focus:border-emerald-400 focus:bg-white focus:outline-none text-xs"
                  />
                </label>

                <label className="inline-flex items-center gap-2 bg-white border border-pink-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-rose-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.autoSync}
                    onChange={(e) => setDraft({ ...draft, autoSync: e.target.checked })}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  Tự động sync 3s
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePing}
                  className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border-2 border-emerald-200 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                  Kiểm tra kết nối
                </button>
                <button
                  type="button"
                  disabled={busy || !isSheetsConfigValid(draft)}
                  onClick={handleSaveAndPull}
                  className="cute-btn inline-flex items-center gap-1.5 bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="w-4 h-4" />
                  Tải từ Sheets
                </button>
                <button
                  type="button"
                  disabled={busy || !isSheetsConfigValid(draft)}
                  onClick={handleSaveAndPushFull}
                  className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Cloud className="w-4 h-4" />
                  Đẩy toàn bộ lên Sheets
                </button>
                {pendingOpsCount > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      const r = await onFlushOps();
                      setFeedback({ ok: r.ok, text: r.message });
                      setBusy(false);
                    }}
                    className="cute-btn inline-flex items-center gap-1.5 bg-amber-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                  >
                    Gửi {pendingOpsCount} thay đổi chờ
                  </button>
                )}
              </div>

              {diag?.ok && diag.stats && (
                <div className="rounded-2xl bg-gray-50 border border-gray-200 p-3.5 space-y-2">
                  <div className="text-xs font-bold text-gray-800">
                    📊 Thống kê Google Sheet: {diag.spreadsheetName} (Rev #{diag.rev})
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {Object.entries(diag.stats).map(([k, v]) => (
                      <span key={k} className="bg-white border border-gray-200 px-2.5 py-1 rounded-full font-semibold text-gray-700">
                        {k}: <strong>{v}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MAGIC INVITE LINK & QR */}
          {tab === 'invite' && (
            <div className="space-y-4">
              {isSheetsConfigValid(draft) ? (
                <div className="rounded-2xl bg-gradient-to-br from-pink-50 via-white to-sky-50 border-2 border-pink-200 p-4 space-y-3 text-center">
                  <h3 className="font-display font-bold text-base text-rose-900">
                    📱 Gửi 1 chạm cho máy Yến Nhi / Phúc tự kết nối!
                  </h3>
                  <p className="text-xs text-rose-700/80">
                    Quét mã QR hoặc gửi Magic Link qua Zalo/Messenger — bấm mở là <strong>tự động kết nối & đồng bộ 2 máy ngay</strong>, không cần gõ gì!
                  </p>
                  {qrDataUrl && (
                    <div className="inline-block p-2.5 bg-white rounded-2xl border-2 border-pink-200 shadow-sm">
                      <img src={qrDataUrl} alt="QR kết nối" className="w-44 h-44" />
                    </div>
                  )}
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => void copyText('magic', magicUrl)}
                      className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer shadow-sm"
                    >
                      {copiedKey === 'magic' ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                      {copiedKey === 'magic' ? 'Đã copy Magic Link!' : 'Copy Magic Invite Link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyText('code', connectCode)}
                      className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-pink-50 text-rose-700 border border-pink-200 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                    >
                      {copiedKey === 'code' ? <Check className="w-4 h-4" /> : <ClipboardCopy className="w-4 h-4" />}
                      {copiedKey === 'code' ? 'Đã copy mã!' : 'Copy mã NHI-SHEET'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-800">
                  Hãy dán URL Google Apps Script ở tab <strong>Google Sheets Live</strong> trước để tạo mã QR & Magic Link nhé!
                </div>
              )}

              <div className="space-y-2 pt-2 border-t border-pink-100">
                <h3 className="font-display font-bold text-sm text-rose-900">
                  ✨ Hoặc dán link mời / mã <code>NHI-SHEET:...</code> vào máy này
                </h3>
                <textarea
                  rows={2}
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  placeholder="Dán link ?connect=NHI-SHEET:... hoặc mã NHI-SHEET:... hoặc URL /exec"
                  className="w-full p-3 rounded-xl border-2 border-pink-100 focus:border-emerald-400 focus:outline-none text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={busy || !quickInput.trim()}
                  onClick={handleApplyQuickCode}
                  className="cute-btn inline-flex items-center gap-1.5 bg-violet-500 hover:bg-violet-600 disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                  Kết nối & Đồng bộ ngay
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: APPS SCRIPT SETUP WIZARD */}
          {tab === 'script' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-violet-50/70 border border-violet-200 p-4 space-y-2 text-xs text-rose-950 leading-relaxed">
                <h3 className="font-display font-bold text-sm text-violet-900">
                  🚀 Cài đặt Google Sheets Backend miễn phí trong 60 giây
                </h3>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>
                    Mở{' '}
                    <a
                      href="https://sheets.new"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 font-bold underline inline-flex items-center gap-0.5"
                    >
                      sheets.new <ExternalLink className="w-3 h-3" />
                    </a>{' '}
                    tạo 1 Google Sheet mới (tên tuỳ ý, vd: <em>Phúc & Nhi Study DB</em>).
                  </li>
                  <li>
                    Chọn menu <strong>Tiện ích mở rộng (Extensions) → Apps Script</strong>.
                  </li>
                  <li>
                    Xóa toàn bộ code mặc định → bấm nút <strong>Copy Code.gs</strong> bên dưới → dán vào → bấm <strong>Lưu (Ctrl+S)</strong>.
                  </li>
                  <li>
                    Chọn hàm <code>setupDatabase</code> trên thanh công cụ → bấm <strong>Chạy (Run)</strong> → cấp quyền truy cập 1 lần (app sẽ tự tạo <strong>12 tab đẹp gọn</strong>!).
                  </li>
                  <li>
                    Bấm <strong>Triển khai (Deploy) → Tùy chọn triển khai mới</strong> → Loại: <strong>Ứng dụng web (Web app)</strong> → Thực thi dưới dạng: <strong>Tôi (Me)</strong> → Quyền truy cập: <strong>Bất kỳ ai (Anyone)</strong> → Copy URL <code>/exec</code> dán vào tab 1!
                  </li>
                </ol>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-rose-800">
                  File nguồn: <code>google-apps-script/Code.gs</code> ({APPS_SCRIPT_CODE_GS.length.toLocaleString('vi-VN')} ký tự)
                </span>
                <button
                  type="button"
                  onClick={() => void copyText('script', APPS_SCRIPT_CODE_GS)}
                  className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm cursor-pointer"
                >
                  {copiedKey === 'script' ? <Check className="w-4 h-4" /> : <ClipboardCopy className="w-4 h-4" />}
                  {copiedKey === 'script' ? 'Đã copy toàn bộ Code.gs!' : 'Copy toàn bộ Code.gs'}
                </button>
              </div>

              <pre className="max-h-56 overflow-auto rounded-2xl bg-slate-900 text-emerald-100 text-[10px] p-3.5 font-mono leading-relaxed">
                {APPS_SCRIPT_CODE_GS.slice(0, 3200)}
                {'\n\n// ... (bấm "Copy toàn bộ Code.gs" để lấy đầy đủ 100% file!)'}
              </pre>
            </div>
          )}

          {/* TAB 4: BACKUP & LEGACY GITHUB MIGRATION */}
          {tab === 'backup' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-3">
                <h3 className="font-display font-bold text-sm text-amber-900">
                  Sao lưu offline (file JSON)
                </h3>
                <p className="text-xs text-amber-900/80">
                  Xuất toàn bộ bài học, tiến trình, tin nhắn, lịch sử chu kỳ & sức khỏe ra file JSON dự phòng.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onExportJson}
                    className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Xuất file JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="cute-btn inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Nhập file JSON
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <h3 className="font-display font-bold text-sm text-slate-800">
                  Chuyển dữ liệu cũ từ GitHub sang Google Sheets (tùy chọn)
                </h3>
                <p className="text-xs text-slate-600">
                  Nếu trước đây có lưu dữ liệu ở repo riêng tư <code>yen-nhi-study-data</code>, nhập Token để kéo về gộp rồi bấm <strong>Đẩy toàn bộ lên Sheets</strong> ở tab 1.
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={ghDraft.owner}
                    onChange={(e) => setGhDraft({ ...ghDraft, owner: e.target.value })}
                    placeholder="GitHub Username"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                  />
                  <input
                    type="text"
                    value={ghDraft.repo}
                    onChange={(e) => setGhDraft({ ...ghDraft, repo: e.target.value })}
                    placeholder="Tên Repo dữ liệu"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                  />
                </div>
                <input
                  type="password"
                  value={ghDraft.token}
                  onChange={(e) => setGhDraft({ ...ghDraft, token: e.target.value })}
                  placeholder="Personal Access Token cũ (github_pat_...)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    const res = await onPullLegacyGitHub(ghDraft);
                    setFeedback({ ok: res.ok, text: res.message });
                    setBusy(false);
                  }}
                  className="cute-btn inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                  Kéo & gộp dữ liệu GitHub cũ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
