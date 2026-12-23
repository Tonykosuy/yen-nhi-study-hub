import { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  Cloud,
  Download,
  Eye,
  EyeOff,
  Github,
  Loader2,
  RefreshCw,
  Share2,
  Upload,
  X,
  BookOpen,
  AlertCircle,
} from 'lucide-react';
import {
  decodeQuickConnect,
  encodeQuickConnect,
  isConfigValid,
  testGitHubConnection,
} from '../services/githubSync';
import type { GitHubSyncConfig, SyncStatus } from '../types/study';

interface GitHubSyncModalProps {
  open: boolean;
  onClose: () => void;
  config: GitHubSyncConfig;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  onSaveConfig: (next: GitHubSyncConfig) => void;
  onPull: (cfg?: GitHubSyncConfig) => Promise<{ ok: boolean; message: string }>;
  onPush: (cfg?: GitHubSyncConfig) => Promise<{ ok: boolean; message: string }>;
  onExportJson: () => void;
  onImportJson: (raw: string) => { ok: boolean; message: string };
}

export function GitHubSyncModal({
  open,
  onClose,
  config,
  syncStatus,
  syncError,
  lastSyncedAt,
  onSaveConfig,
  onPull,
  onPush,
  onExportJson,
  onImportJson,
}: GitHubSyncModalProps) {
  const [tab, setTab] = useState<'config' | 'quick' | 'guide'>('config');
  const [draft, setDraft] = useState<GitHubSyncConfig>(config);
  const [showToken, setShowToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [quickInput, setQuickInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleTest = async () => {
    setBusy(true);
    setFeedback(null);
    const res = await testGitHubConnection(draft);
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) onSaveConfig(draft);
  };

  const handlePull = async () => {
    onSaveConfig(draft);
    setBusy(true);
    setFeedback(null);
    const res = await onPull(draft);
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handlePush = async () => {
    onSaveConfig(draft);
    setBusy(true);
    setFeedback(null);
    const res = await onPush(draft);
    setBusy(false);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleCopyQuickCode = async () => {
    if (!isConfigValid(draft)) {
      setFeedback({ ok: false, text: 'Hãy điền đủ thông tin GitHub ở tab "Kết nối" trước nhé!' });
      return;
    }
    const code = encodeQuickConnect(draft);
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2600);
      setFeedback({ ok: true, text: 'Đã copy mã kết nối nhanh! Gửi qua Zalo/Messenger cho em bé là xong 💖' });
    } catch {
      setQuickInput(code);
    }
  };

  const handleApplyQuickCode = async () => {
    const decoded = decodeQuickConnect(quickInput);
    if (!decoded) {
      setFeedback({ ok: false, text: 'Mã kết nối chưa đúng (phải bắt đầu bằng NHI-SYNC:).' });
      return;
    }
    setDraft(decoded);
    onSaveConfig(decoded);
    setBusy(true);
    const res = await onPull(decoded);
    setBusy(false);
    setFeedback({
      ok: res.ok,
      text: res.ok ? 'Đã kết nối & tải dữ liệu học tập của em bé thành công! 💖' : res.message,
    });
    setTab('config');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result || ''));
      setFeedback({ ok: res.ok, text: res.message });
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-rose-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[2rem] border-2 border-pink-200 max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-pink-50 via-white to-violet-50 border-b border-pink-100 px-6 py-4 flex items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <Github className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-rose-900">
                Đồng Bộ Tiến Trình Qua GitHub
              </h2>
              <p className="text-[11px] text-rose-600/80">
                Miễn phí, bảo mật, lưu cả bài học lẫn điểm quiz!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-pink-100 text-rose-500 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 flex gap-2 flex-wrap">
          <button
            onClick={() => {
              setTab('config');
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer transition-all ${
              tab === 'config'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-pink-50 text-rose-700 hover:bg-pink-100'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            Kết nối
          </button>
          <button
            onClick={() => {
              setTab('quick');
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer transition-all ${
              tab === 'quick'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-pink-50 text-rose-700 hover:bg-pink-100'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            Mã kết nối nhanh
          </button>
          <button
            onClick={() => {
              setTab('guide');
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer transition-all ${
              tab === 'guide'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-pink-50 text-rose-700 hover:bg-pink-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Hướng dẫn & Sao lưu
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Status line */}
          {(syncError || lastSyncedAt) && (
            <div
              className={`text-xs rounded-xl px-3.5 py-2.5 border flex items-center gap-2 ${
                syncStatus === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}
            >
              {syncStatus === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>
                {syncStatus === 'error' && syncError
                  ? syncError
                  : `Lần đồng bộ gần nhất: ${lastSyncedAt ? new Date(lastSyncedAt).toLocaleString('vi-VN') : ''}`}
              </span>
            </div>
          )}

          {/* Feedback banner */}
          {feedback && (
            <div
              className={`text-xs rounded-xl px-3.5 py-2.5 border font-medium ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* TAB 1: CONFIG */}
          {tab === 'config' && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-rose-800">GitHub Username</label>
                  <input
                    type="text"
                    value={draft.owner}
                    onChange={(e) => setDraft({ ...draft, owner: e.target.value })}
                    placeholder="Tonykosuy"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-rose-800">Tên Repository</label>
                  <input
                    type="text"
                    value={draft.repo}
                    onChange={(e) => setDraft({ ...draft, repo: e.target.value })}
                    placeholder="yen-nhi-study-data"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-rose-800">Branch</label>
                  <input
                    type="text"
                    value={draft.branch}
                    onChange={(e) => setDraft({ ...draft, branch: e.target.value })}
                    placeholder="main"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-rose-800">Đường dẫn file dữ liệu</label>
                  <input
                    type="text"
                    value={draft.filePath}
                    onChange={(e) => setDraft({ ...draft, filePath: e.target.value })}
                    placeholder="data/yen-nhi-study-data.json"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-rose-800">
                  Personal Access Token (quyền Contents: Read & Write)
                </label>
                <div className="relative">
                  <input
                    type={showToken ? 'text' : 'password'}
                    value={draft.token}
                    onChange={(e) => setDraft({ ...draft, token: e.target.value })}
                    placeholder="github_pat_... hoặc ghp_..."
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-rose-400 hover:text-rose-600 p-1 cursor-pointer"
                  >
                    {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-rose-600/75">
                  Token chỉ được lưu trên trình duyệt thiết bị này, không gửi đi đâu khác ngoài api.github.com.
                </p>
              </div>

              <label className="flex items-center justify-between bg-pink-50/60 border border-pink-100 rounded-xl px-4 py-2.5 cursor-pointer">
                <span className="text-xs font-bold text-rose-800">
                  Tự động lưu lên GitHub sau khi học xong
                </span>
                <input
                  type="checkbox"
                  checked={draft.autoSync}
                  onChange={(e) => {
                    const next = { ...draft, autoSync: e.target.checked };
                    setDraft(next);
                    onSaveConfig(next);
                  }}
                  className="w-4 h-4 accent-pink-500 cursor-pointer"
                />
              </label>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  disabled={busy}
                  onClick={handleTest}
                  className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-pink-50 text-rose-700 border-2 border-pink-200 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  Kiểm tra kết nối
                </button>
                <button
                  disabled={busy}
                  onClick={handlePull}
                  className="cute-btn inline-flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border-2 border-sky-200 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Tải từ GitHub
                </button>
                <button
                  disabled={busy}
                  onClick={handlePush}
                  className="cute-btn inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Lưu lên GitHub
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: QUICK CONNECT */}
          {tab === 'quick' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-pink-50/70 border border-pink-200 p-4 space-y-2.5">
                <h3 className="font-display font-bold text-sm text-rose-900">
                  💌 Dành cho A.Phúc: Tạo mã gửi nhanh cho em bé
                </h3>
                <p className="text-xs text-rose-700/85">
                  Cấu hình GitHub xong 1 lần, bấm copy mã bên dưới rồi gửi riêng cho Yến Nhi để em bé dán 1 phát là đồng bộ luôn! (Lưu ý: không đăng công khai mã này.)
                </p>
                <button
                  onClick={handleCopyQuickCode}
                  className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
                >
                  {copiedCode ? <Check className="w-4 h-4" /> : <ClipboardCopy className="w-4 h-4" />}
                  {copiedCode ? 'Đã copy mã NHI-SYNC!' : 'Copy mã kết nối nhanh'}
                </button>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display font-bold text-sm text-rose-900">
                  ✨ Dành cho Yến Nhi: Dán mã kết nối A.Phúc gửi
                </h3>
                <textarea
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  rows={3}
                  placeholder="Dán mã bắt đầu bằng NHI-SYNC:... vào đây"
                  className="w-full p-3 rounded-xl border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-xs font-mono"
                />
                <button
                  disabled={busy}
                  onClick={handleApplyQuickCode}
                  className="cute-btn inline-flex items-center gap-2 bg-violet-500 hover:bg-violet-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                  Kết nối & Tải tiến trình ngay
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: GUIDE & BACKUP */}
          {tab === 'guide' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-violet-50/60 border border-violet-200 p-4 space-y-2 text-xs text-rose-900/90 leading-relaxed">
                <h3 className="font-display font-bold text-sm text-violet-800">
                  Hướng dẫn tạo kho lưu trữ GitHub trong 60 giây
                </h3>
                <ol className="list-decimal list-inside space-y-1.5">
                  <li>
                    Vào <strong>github.com/new</strong> → tạo 1 repo tên{' '}
                    <code className="bg-white px-1.5 py-0.5 rounded">yen-nhi-study-data</code>{' '}
                    (nên chọn <strong>Private</strong> để giữ riêng tư).
                  </li>
                  <li>
                    Vào <strong>Settings → Developer settings → Fine-grained tokens → Generate new token</strong>.
                  </li>
                  <li>
                    Ở mục <em>Repository access</em>, chọn <strong>Only select repositories</strong> → chọn repo vừa tạo.
                  </li>
                  <li>
                    Ở mục <em>Permissions → Repository permissions</em>, chọn{' '}
                    <strong>Contents: Read and write</strong> rồi bấm Generate.
                  </li>
                  <li>
                    Copy token dán vào tab <strong>Kết nối</strong> → bấm{' '}
                    <strong>Lưu lên GitHub</strong> là xong! 🎉
                  </li>
                </ol>
              </div>

              <div className="rounded-2xl bg-amber-50/60 border border-amber-200 p-4 space-y-3">
                <h3 className="font-display font-bold text-sm text-amber-800">
                  Sao lưu offline (file JSON)
                </h3>
                <p className="text-xs text-amber-900/80">
                  Kể cả khi chưa kết nối GitHub, dữ liệu vẫn tự lưu trong trình duyệt. Em bé có thể xuất file JSON dự phòng bất cứ lúc nào!
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={onExportJson}
                    className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Xuất file JSON
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="cute-btn inline-flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Nhập file JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
