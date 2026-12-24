import { memo, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Heart,
  LayoutGrid,
  Moon,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sun,
} from 'lucide-react';
import {
  fetchNativeSleepStatus,
  isNativeAndroid,
  openNativeAccessibilitySettings,
  requestPinNativeWidget,
  type NativeSleepStatus,
} from '../services/nativeCompanion';
import { getSpeciesMeta } from '../data/petCatalog';
import { computeEffectivePetStats, getPetLevelInfo } from '../utils/petEngine';
import { formatLitersVi } from '../utils/cycleEngine';
import type {
  MoodJournalEntry,
  PartnerStatus,
  SharedPetState,
  SleepSessionRecord,
  UserRole,
} from '../types/study';

interface SleepWidgetHubProps {
  role: UserRole;
  pet: SharedPetState;
  moodJournal: MoodJournalEntry[];
  sleepLogs: SleepSessionRecord[];
  partnerStatuses: { nhi: PartnerStatus; phuc: PartnerStatus };
  anniversaryDate: string;
  waterMlToday: number;
  waterGoalMl: number;
  onRecordSleep: (entry: SleepSessionRecord) => void;
  onImportNativeSleep: () => Promise<{ ok: boolean; count: number; message: string }>;
}

const SLEEP_TIMER_KEY = 'phuc_nhi_active_sleep_start_v1';

function formatDuration(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}g ${String(m).padStart(2, '0')}p`;
}

function formatHM(iso: string): string {
  try {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '--:--';
  }
}

function qualityBadge(q: SleepSessionRecord['quality']) {
  switch (q) {
    case 'great':
      return { text: 'Ngủ sâu & đủ giấc', cls: 'bg-emerald-100 text-emerald-800' };
    case 'good':
      return { text: 'Tạm đủ giấc', cls: 'bg-sky-100 text-sky-800' };
    case 'short':
      return { text: 'Hơi thiếu ngủ', cls: 'bg-amber-100 text-amber-800' };
    default:
      return { text: 'Cần ngủ bù nhé', cls: 'bg-rose-100 text-rose-800' };
  }
}

function daysTogetherCount(anniv: string): number {
  const start = new Date(`${anniv || '2026-11-16'}T00:00:00`).getTime();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.max(1, Math.round((today.getTime() - start) / 86400000) + 1);
}

export const SleepWidgetHub = memo(function SleepWidgetHub({
  role,
  pet,
  moodJournal,
  sleepLogs,
  partnerStatuses,
  anniversaryDate,
  waterMlToday,
  waterGoalMl,
  onRecordSleep,
  onImportNativeSleep,
}: SleepWidgetHubProps) {
  const [nativeStatus, setNativeStatus] = useState<NativeSleepStatus>({
    isNative: isNativeAndroid(),
    accessibilityEnabled: false,
    lastScreenOffMs: 0,
    lastActiveMs: 0,
    sleepLogs: [],
  });
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [sleepingSinceIso, setSleepingSinceIso] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SLEEP_TIMER_KEY);
    } catch {
      return null;
    }
  });
  const [manualStart, setManualStart] = useState('23:00');
  const [manualEnd, setManualEnd] = useState('07:00');
  const [manualNote, setManualNote] = useState('');

  useEffect(() => {
    if (!isNativeAndroid()) return;
    void fetchNativeSleepStatus().then(setNativeStatus);
  }, []);

  const latestNhiSleep = useMemo(
    () => sleepLogs.find((s) => s.role === 'nhi') || sleepLogs[0] || null,
    [sleepLogs]
  );
  const latestPhucSleep = useMemo(
    () => sleepLogs.find((s) => s.role === 'phuc') || null,
    [sleepLogs]
  );
  const chartDays = useMemo(() => sleepLogs.slice(0, 7).reverse(), [sleepLogs]);

  const petStats = computeEffectivePetStats(pet);
  const petLv = getPetLevelInfo(pet.xp, pet.adoptedAt);
  const species = getSpeciesMeta(pet.species);
  const daysTogether = daysTogetherCount(anniversaryDate);
  const latestMood = moodJournal[0] || null;

  const handleStartSleep = () => {
    const iso = new Date().toISOString();
    setSleepingSinceIso(iso);
    try {
      localStorage.setItem(SLEEP_TIMER_KEY, iso);
    } catch {
      // ignore
    }
    setFeedback({ ok: true, text: `Chúc ${role === 'phuc' ? 'Phúc' : 'Nhi'} ngủ thật ngon! Đã bấm giờ lúc ${formatHM(iso)}.` });
  };

  const handleWakeUp = () => {
    if (!sleepingSinceIso) return;
    const startMs = new Date(sleepingSinceIso).getTime();
    const wakeDate = new Date();
    const wakeMs = wakeDate.getTime();
    const durationMinutes = Math.max(1, Math.round((wakeMs - startMs) / 60000));
    const dateKey = `${wakeDate.getFullYear()}-${String(wakeDate.getMonth() + 1).padStart(2, '0')}-${String(wakeDate.getDate()).padStart(2, '0')}`;
    const quality: SleepSessionRecord['quality'] =
      durationMinutes >= 420 ? 'great' : durationMinutes >= 360 ? 'good' : durationMinutes >= 270 ? 'short' : 'late';

    onRecordSleep({
      id: `sl-man-${wakeMs}`,
      date: dateKey,
      role,
      sleepStartIso: sleepingSinceIso,
      wakeTimeIso: wakeDate.toISOString(),
      durationMinutes,
      quality,
      source: 'manual',
      updatedAt: wakeDate.toISOString(),
    });
    setSleepingSinceIso(null);
    try {
      localStorage.removeItem(SLEEP_TIMER_KEY);
    } catch {
      // ignore
    }
    setFeedback({ ok: true, text: `Chào buổi sáng! Bạn đã ngủ ${formatDuration(durationMinutes)} — đã mở khóa nhiệm vụ Giấc ngủ!` });
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    const [sh, sm] = manualStart.split(':').map(Number);
    const [eh, em] = manualEnd.split(':').map(Number);
    if (!Number.isFinite(sh) || !Number.isFinite(eh)) return;

    const wake = new Date();
    wake.setHours(eh, em || 0, 0, 0);
    const sleep = new Date(wake);
    sleep.setHours(sh, sm || 0, 0, 0);
    if (sleep.getTime() >= wake.getTime()) {
      sleep.setDate(sleep.getDate() - 1);
    }
    const durationMinutes = Math.max(1, Math.round((wake.getTime() - sleep.getTime()) / 60000));
    const dateKey = `${wake.getFullYear()}-${String(wake.getMonth() + 1).padStart(2, '0')}-${String(wake.getDate()).padStart(2, '0')}`;
    const quality: SleepSessionRecord['quality'] =
      durationMinutes >= 420 ? 'great' : durationMinutes >= 360 ? 'good' : durationMinutes >= 270 ? 'short' : 'late';

    onRecordSleep({
      id: `sl-form-${Date.now()}`,
      date: dateKey,
      role,
      sleepStartIso: sleep.toISOString(),
      wakeTimeIso: wake.toISOString(),
      durationMinutes,
      quality,
      source: 'manual',
      note: manualNote.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    setManualNote('');
    setFeedback({ ok: true, text: `Đã lưu giấc ngủ ${formatDuration(durationMinutes)} (${manualStart} → ${manualEnd})!` });
  };

  return (
    <div className="space-y-5 pb-28 lg:pb-12">
      {feedback && (
        <div
          className={`rounded-2xl px-4 py-2.5 text-xs font-bold border ${
            feedback.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* SECTION 1: SAMSUNG ACCESSIBILITY SLEEP TRACKER */}
      <section className="cute-card p-5 space-y-4 bg-gradient-to-br from-indigo-50 via-white to-purple-50 border-indigo-200">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-indigo-950 flex items-center gap-2">
              <Moon className="w-6 h-6 text-indigo-500" />
              Giấc ngủ (Trợ năng) &amp; Widget Samsung
            </h1>
            <p className="text-xs text-indigo-800/80">
              Tự tính giờ đi ngủ, giờ thức dậy &amp; tổng thời gian ngủ bằng dịch vụ Trợ năng siêu nhẹ trên Android Samsung — không hao pin, không lag!
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold border shrink-0 ${
              !nativeStatus.isNative
                ? 'bg-sky-50 text-sky-700 border-sky-200'
                : nativeStatus.accessibilityEnabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {!nativeStatus.isNative
              ? '🌐 Bản Web (dùng ghi thủ công)'
              : nativeStatus.accessibilityEnabled
                ? '🟢 Trợ năng đang bật'
                : '⚪ Chưa bật Trợ năng'}
          </span>
        </div>

        <div className="rounded-2xl bg-white/90 border border-indigo-100 p-3.5 text-xs text-slate-700 flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <strong>Cam kết riêng tư 100%:</strong> Dịch vụ Trợ năng được cấu hình{' '}
            <code>canRetrieveWindowContent=&quot;false&quot;</code> — chỉ nhận sự kiện{' '}
            <strong>tắt / mở màn hình</strong> để ước tính giờ ngủ/dậy, tuyệt đối không đọc tin nhắn, mật khẩu hay nội dung ứng dụng nào khác.
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const r = await openNativeAccessibilitySettings();
              setFeedback({ ok: r.ok, text: r.message });
            }}
            className="cute-btn inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            Mở Cài đặt Trợ năng Samsung
          </button>
          <button
            type="button"
            onClick={async () => {
              const r = await onImportNativeSleep();
              if (isNativeAndroid()) {
                setNativeStatus(await fetchNativeSleepStatus());
              }
              setFeedback({ ok: r.ok, text: r.message });
            }}
            className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Đồng bộ dữ liệu ngủ ngay
          </button>
        </div>
      </section>

      {/* SECTION 2: SLEEP TIMER, SUMMARY & 7-DAY CHART */}
      <section className="grid lg:grid-cols-2 gap-4">
        <div className="cute-card p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-rose-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-500" />
            Bấm giờ ngủ nhanh &amp; Ghi tay
          </h2>

          <div className="flex flex-wrap gap-2">
            {!sleepingSinceIso ? (
              <button
                type="button"
                onClick={handleStartSleep}
                className="cute-btn flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-bold py-3 px-4 rounded-2xl shadow-sm cursor-pointer"
              >
                <Moon className="w-4 h-4" />
                Bắt đầu đi ngủ ngay
              </button>
            ) : (
              <button
                type="button"
                onClick={handleWakeUp}
                className="cute-btn flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 to-rose-400 text-white text-xs font-bold py-3 px-4 rounded-2xl shadow-sm cursor-pointer"
              >
                <Sun className="w-4 h-4" />
                Vừa thức dậy (đang ngủ từ {formatHM(sleepingSinceIso)})
              </button>
            )}
          </div>

          <form onSubmit={handleSaveManual} className="space-y-2.5 pt-2 border-t border-pink-100">
            <div className="text-xs font-bold text-rose-800">Hoặc nhập giấc ngủ đêm qua:</div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-[11px] font-bold text-indigo-800 space-y-1">
                Giờ đi ngủ
                <input
                  type="time"
                  value={manualStart}
                  onChange={(e) => setManualStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-indigo-50/50 border border-indigo-200 text-xs font-bold"
                />
              </label>
              <label className="text-[11px] font-bold text-amber-800 space-y-1">
                Giờ thức dậy
                <input
                  type="time"
                  value={manualEnd}
                  onChange={(e) => setManualEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-amber-50/50 border border-amber-200 text-xs font-bold"
                />
              </label>
            </div>
            <input
              type="text"
              value={manualNote}
              onChange={(e) => setManualNote(e.target.value)}
              placeholder="Ghi chú nhỏ (vd: ngủ ngon, hơi trằn trọc)..."
              className="w-full px-3 py-2 rounded-xl bg-rose-50/40 border border-pink-100 text-xs"
            />
            <button
              type="submit"
              className="cute-btn w-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold py-2.5 rounded-xl cursor-pointer"
            >
              Lưu giấc ngủ (mở khóa nhiệm vụ Bé cưng!)
            </button>
          </form>
        </div>

        <div className="cute-card p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-rose-900">
            Thống kê giấc ngủ mới nhất
          </h2>

          <div className="grid sm:grid-cols-2 gap-2.5">
            {[
              { label: 'Yến Nhi 💖', rec: latestNhiSleep },
              { label: 'Phúc 💙', rec: latestPhucSleep },
            ].map(({ label, rec }) => {
              const badge = rec ? qualityBadge(rec.quality) : null;
              return (
                <div key={label} className="rounded-2xl bg-indigo-50/60 border border-indigo-100 p-3 space-y-1">
                  <div className="text-xs font-bold text-indigo-900">{label}</div>
                  {rec ? (
                    <>
                      <div className="font-display font-bold text-xl text-indigo-950">
                        {formatDuration(rec.durationMinutes)}
                      </div>
                      <div className="text-[11px] text-indigo-700/85">
                        {formatHM(rec.sleepStartIso)} → {formatHM(rec.wakeTimeIso)} ({rec.source === 'accessibility' ? 'Tự động' : 'Ghi tay'})
                      </div>
                      {badge && (
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${badge.cls}`}>
                          {badge.text}
                        </span>
                      )}
                    </>
                  ) : (
                    <div className="text-xs text-slate-500 py-2">Chưa có dữ liệu ngủ</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Crisp SVG 7-day Sleep Chart */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold text-indigo-900">Biểu đồ 7 đêm gần nhất (mục tiêu 8 giờ)</div>
            {chartDays.length === 0 ? (
              <div className="text-xs text-slate-400 bg-slate-50 rounded-2xl p-4 text-center">
                Ghi nhận đêm đầu tiên để xem biểu đồ trực quan nha!
              </div>
            ) : (
              <div className="flex items-end gap-2 h-28 bg-slate-50 rounded-2xl p-3 border border-slate-100">
                {chartDays.map((s) => {
                  const pct = Math.min(100, Math.max(12, Math.round((s.durationMinutes / 540) * 100)));
                  const color = s.durationMinutes >= 420 ? 'bg-emerald-400' : s.durationMinutes >= 360 ? 'bg-sky-400' : 'bg-amber-400';
                  return (
                    <div key={s.id} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <span className="text-[9px] font-bold text-slate-600">
                        {(s.durationMinutes / 60).toFixed(1)}h
                      </span>
                      <div className={`w-full max-w-[30px] rounded-t-lg ${color}`} style={{ height: `${pct}%` }} />
                      <span className="text-[9px] text-slate-500">{s.date.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 3: 3 NATIVE SAMSUNG HOME-SCREEN WIDGETS */}
      <section className="cute-card p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display font-bold text-lg text-rose-900 flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-pink-500" />
            3 Widget Màn hình chính Samsung (Zero-Lag Native XML)
          </h2>
          <p className="text-xs text-rose-700/85">
            Được viết thuần XML <code>RemoteViews</code> của Android — tiêu thụ gần như 0 RAM, hiển thị đẹp ngay trên One UI mà không cần mở app!
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-3">
          {/* Preview 1: Pet */}
          <div className="rounded-3xl bg-gradient-to-br from-pink-50 to-rose-100/80 border-2 border-pink-300 p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{species.emoji}</span>
              <div className="min-w-0">
                <div className="font-display font-bold text-sm text-rose-900 truncate">
                  {pet.name} • Cấp {petLv.level}
                </div>
                <div className="text-[11px] font-semibold text-rose-700">
                  No {petStats.hunger}% • Vui {petStats.happiness}% • {pet.coins} xu
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const r = await requestPinNativeWidget('pet');
                setFeedback({ ok: r.ok, text: r.message });
              }}
              className="cute-btn w-full bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold py-2 rounded-xl cursor-pointer"
            >
              Ghim Widget Thú cưng
            </button>
          </div>

          {/* Preview 2: Couple & Mood */}
          <div className="rounded-3xl bg-gradient-to-br from-amber-50 to-rose-50 border-2 border-amber-300 p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="font-display font-bold text-sm text-rose-900">
                💖 Phúc &amp; Nhi • Ngày thứ {daysTogether}
              </div>
              <div className="text-[11px] font-semibold text-rose-700 truncate">
                Nhi: {partnerStatuses.nhi.mood} • Phúc: {partnerStatuses.phuc.mood}
              </div>
              <div className="text-[10.5px] text-slate-600 line-clamp-2">
                {latestMood ? `“${latestMood.answer}”` : 'Chia sẻ tâm trạng để hiện lên màn hình chính!'}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const r = await requestPinNativeWidget('couple');
                setFeedback({ ok: r.ok, text: r.message });
              }}
              className="cute-btn w-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold py-2 rounded-xl cursor-pointer"
            >
              Ghim Widget Tâm trạng
            </button>
          </div>

          {/* Preview 3: Sleep & Water */}
          <div className="rounded-3xl bg-gradient-to-br from-indigo-950 to-indigo-800 border-2 border-indigo-400 p-4 flex flex-col justify-between gap-3 text-white">
            <div className="space-y-1">
              <div className="font-display font-bold text-sm text-amber-200">
                🌙 Ngủ đêm qua: {latestNhiSleep ? formatDuration(latestNhiSleep.durationMinutes) : 'Chưa ghi nhận'}
              </div>
              <div className="text-[11px] text-indigo-100">
                {latestNhiSleep
                  ? `${formatHM(latestNhiSleep.sleepStartIso)} → ${formatHM(latestNhiSleep.wakeTimeIso)}`
                  : 'Bật Trợ năng để tự đo giờ ngủ/dậy'}
              </div>
              <div className="text-[10.5px] text-indigo-200">
                💧 Nước: {formatLitersVi(waterMlToday)} / {formatLitersVi(waterGoalMl)} L
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                const r = await requestPinNativeWidget('sleep');
                setFeedback({ ok: r.ok, text: r.message });
              }}
              className="cute-btn w-full bg-indigo-400 hover:bg-indigo-300 text-indigo-950 text-xs font-bold py-2 rounded-xl cursor-pointer"
            >
              Ghim Widget Giấc ngủ
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 4: MOOD JOURNAL TIMELINE (OPEN-ENDED ANSWERS) */}
      <section className="cute-card p-5 space-y-3">
        <h2 className="font-display font-bold text-lg text-rose-900 flex items-center gap-2">
          <Heart className="w-5 h-5 text-rose-400 fill-rose-400" />
          Nhật ký Tâm trạng &amp; Câu trả lời thật của Nhi ({moodJournal.length})
        </h2>
        {moodJournal.length === 0 ? (
          <p className="text-xs text-rose-600/80 text-center py-4">
            Chưa có câu trả lời nào — mỗi khi Nhi mở app, em sẽ chọn tâm trạng và tự viết câu trả lời hiện ngay ở đây!
          </p>
        ) : (
          <div className="space-y-2.5">
            {moodJournal.slice(0, 15).map((entry) => (
              <div key={entry.id} className="rounded-2xl bg-pink-50/60 border border-pink-100 p-3.5 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-rose-900 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />
                    {entry.moodEmoji} {entry.moodLabel} • {entry.role === 'phuc' ? 'Phúc' : 'Nhi'}
                  </span>
                  <span className="text-[10.5px] text-rose-500 font-semibold">
                    {entry.date} • {formatHM(entry.timestamp)}
                  </span>
                </div>
                <div className="text-[11px] text-violet-700 font-semibold">Hỏi: {entry.question}</div>
                <p className="text-xs text-rose-950 bg-white rounded-xl px-3 py-2 border border-pink-100">
                  “{entry.answer}”
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
});
