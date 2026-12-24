import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Heart,
  HeartPulse,
  Lock,
  Minus,
  Pencil,
  Pill,
  Plus,
  Search,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ABNORMAL_DISCHARGE_IDS,
  DISCHARGE_OPTIONS,
  FLOW_LABEL,
  FLOW_OPTIONS,
  HEALTH_MOOD_LABEL,
  HEALTH_MOOD_OPTIONS,
  HEALTH_SYMPTOM_LABEL,
  HEALTH_SYMPTOM_OPTIONS,
  LIBIDO_OPTIONS,
  OC_PILL_OPTIONS,
  OTHER_MED_PRESETS,
  SEX_ACTIVITY_OPTIONS,
  type CatalogItem,
} from '../data/healthCatalog';
import { todayKey } from '../hooks/useStudyStore';
import type {
  ChatMessage,
  CycleHealthData,
  CycleSettings,
  DailyHealthLog,
  DischargeId,
  FlowIntensity,
  HealthMoodId,
  HealthReminder,
  HealthReminderType,
  HealthSymptomId,
  LibidoLevel,
  OcPillStatus,
  OtherMedicationItem,
  SexActivityId,
  UserRole,
} from '../types/study';
import {
  addDays,
  computeCycleStats,
  formatDateHeaderVi,
  formatLitersVi,
  formatNumberVi,
  formatShortDateVi,
  getCycleDayInfo,
  getPhaseGuidance,
  getUpcomingPredictions,
  normalizeTextVi,
  PHASE_META,
} from '../utils/cycleEngine';
import {
  HealthChartsModal,
  HealthChartsPanel,
  type HealthChartMetric,
} from './HealthChartsModal';
import { HealthReminderModal } from './HealthReminderModal';

export type HealthSubTab = 'overview' | 'log' | 'calendar' | 'charts';

interface CycleHealthTrackerProps {
  cycleHealth: CycleHealthData;
  role: UserRole;
  initialTab?: HealthSubTab;
  onUpsertDailyLog: (date: string, patch: Partial<DailyHealthLog>) => void;
  onDeleteDailyField: (date: string, field: 'weightKg' | 'bbtCelsius' | 'note') => void;
  onStartPeriod: (startDate: string) => void;
  onEndPeriod: (periodId: string, endDate: string) => void;
  onTogglePeriodDay: (date: string) => void;
  onDeletePeriod: (id: string) => void;
  onUpsertReminder: (r: HealthReminder) => void;
  onDeleteReminder: (id: string) => void;
  onUpdateSettings: (patch: Partial<CycleSettings>) => void;
  onSendChat: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function emptyLog(date: string): DailyHealthLog {
  return {
    date,
    sexActivities: [],
    moods: [],
    symptoms: [],
    discharge: [],
    otherMeds: [],
    updatedAt: '',
  };
}

function buildMonthGrid(year: number, monthIdx0: number): (string | null)[] {
  const first = new Date(Date.UTC(year, monthIdx0, 1, 12));
  const daysInMonth = new Date(Date.UTC(year, monthIdx0 + 1, 0, 12)).getUTCDate();
  const jsDow = first.getUTCDay(); // 0 = Sun
  const leadEmpty = jsDow === 0 ? 6 : jsDow - 1;
  const cells: (string | null)[] = Array(leadEmpty).fill(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(monthIdx0 + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function CycleHealthTracker({
  cycleHealth,
  role,
  initialTab = 'overview',
  onUpsertDailyLog,
  onDeleteDailyField,
  onStartPeriod,
  onEndPeriod,
  onTogglePeriodDay,
  onDeletePeriod,
  onUpsertReminder,
  onDeleteReminder,
  onUpdateSettings,
  onSendChat,
}: CycleHealthTrackerProps) {
  const today = todayKey();
  const [subTab, setSubTab] = useState<HealthSubTab>(initialTab);
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [searchQuery, setSearchQuery] = useState('');
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  // Inline editors for Weight, BBT, Note, Other Meds
  const [editingWeight, setEditingWeight] = useState(false);
  const [weightDraft, setWeightDraft] = useState('');
  const [editingBbt, setEditingBbt] = useState(false);
  const [bbtDraft, setBbtDraft] = useState('');
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [showAddMed, setShowAddMed] = useState(false);
  const [medNameDraft, setMedNameDraft] = useState('');
  const [medDoseDraft, setMedDoseDraft] = useState('');
  const [medTimeDraft, setMedTimeDraft] = useState('');

  // Quick modals
  const [chartModalMetric, setChartModalMetric] = useState<HealthChartMetric | null>(null);
  const [reminderModalType, setReminderModalType] = useState<HealthReminderType | null>(null);
  const [chartTabMetric, setChartTabMetric] = useState<HealthChartMetric>('cycles');
  const [sentCareToast, setSentCareToast] = useState<string | null>(null);

  const settings = cycleHealth.settings;
  const periods = cycleHealth.periods;
  const dayLog = cycleHealth.dailyLogs[selectedDate] || emptyLog(selectedDate);
  const todayLog = cycleHealth.dailyLogs[today] || emptyLog(today);

  const stats = useMemo(() => computeCycleStats(periods, settings), [periods, settings]);
  const dayInfo = useMemo(
    () => getCycleDayInfo(selectedDate, periods, settings),
    [selectedDate, periods, settings]
  );
  const todayInfo = useMemo(
    () => getCycleDayInfo(today, periods, settings),
    [today, periods, settings]
  );
  const upcoming = useMemo(
    () => getUpcomingPredictions(periods, settings, 3),
    [periods, settings]
  );
  const guidance = useMemo(
    () => getPhaseGuidance(todayInfo, todayLog, role),
    [todayInfo, todayLog, role]
  );

  // Privacy guard when Phúc is viewing
  const isPhuc = role === 'phuc';
  const canViewPhase = !isPhuc || settings.shareCyclePhase;
  const canViewMoodSymptoms = !isPhuc || settings.shareMoodSymptoms;
  const canViewIntimate = !isPhuc || settings.shareIntimate;

  // Search filtering for Daily Log tab (Vietnamese accent-insensitive)
  const normQuery = normalizeTextVi(searchQuery);
  const matchesQuery = (label: string, keywords = '') => {
    if (!normQuery) return true;
    return (
      normalizeTextVi(label).includes(normQuery) || normalizeTextVi(keywords).includes(normQuery)
    );
  };

  // Top frequent symptoms & moods for Biểu đồ tab
  const frequencyStats = useMemo(() => {
    const symCounts: Record<string, number> = {};
    const moodCounts: Record<string, number> = {};
    for (const l of Object.values(cycleHealth.dailyLogs)) {
      for (const s of l.symptoms || []) {
        if (s === 'everything_fine') continue;
        symCounts[s] = (symCounts[s] || 0) + 1;
      }
      for (const m of l.moods || []) {
        moodCounts[m] = (moodCounts[m] || 0) + 1;
      }
    }
    const topSymptoms = Object.entries(symCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const topMoods = Object.entries(moodCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    return { topSymptoms, topMoods };
  }, [cycleHealth.dailyLogs]);

  // Toggle helpers with smart mutual exclusion
  const toggleFlow = (flow: FlowIntensity) => {
    const next = dayLog.flow === flow ? undefined : flow;
    onUpsertDailyLog(selectedDate, { flow: next });
    if (next && !dayInfo.isLoggedPeriod) {
      onTogglePeriodDay(selectedDate);
    }
  };

  const toggleSexActivity = (id: SexActivityId) => {
    const cur = dayLog.sexActivities || [];
    let next: SexActivityId[];
    if (cur.includes(id)) {
      next = cur.filter((x) => x !== id);
    } else if (id === 'no_sex') {
      next = ['no_sex'];
    } else {
      next = [...cur.filter((x) => x !== 'no_sex'), id];
    }
    onUpsertDailyLog(selectedDate, { sexActivities: next });
  };

  const toggleLibido = (level: LibidoLevel) => {
    onUpsertDailyLog(selectedDate, { libido: dayLog.libido === level ? undefined : level });
  };

  const toggleMood = (id: HealthMoodId) => {
    const cur = dayLog.moods || [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    onUpsertDailyLog(selectedDate, { moods: next });
  };

  const toggleSymptom = (id: HealthSymptomId) => {
    const cur = dayLog.symptoms || [];
    let next: HealthSymptomId[];
    if (cur.includes(id)) {
      next = cur.filter((x) => x !== id);
    } else if (id === 'everything_fine') {
      next = ['everything_fine'];
    } else {
      next = [...cur.filter((x) => x !== 'everything_fine'), id];
    }
    onUpsertDailyLog(selectedDate, { symptoms: next });
  };

  const toggleDischarge = (id: DischargeId) => {
    const cur = dayLog.discharge || [];
    let next: DischargeId[];
    if (cur.includes(id)) {
      next = cur.filter((x) => x !== id);
    } else if (id === 'no_discharge') {
      next = ['no_discharge'];
    } else {
      next = [...cur.filter((x) => x !== 'no_discharge'), id];
    }
    onUpsertDailyLog(selectedDate, { discharge: next });
  };

  const toggleOc = (status: OcPillStatus) => {
    const next = dayLog.ocStatus === status ? undefined : status;
    const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    onUpsertDailyLog(selectedDate, {
      ocStatus: next,
      ocTime: next === 'on_time' || next === 'late' ? nowTime : dayLog.ocTime,
    });
  };

  const handleAddOtherMed = (presetName?: string) => {
    const name = (presetName ?? medNameDraft).trim();
    if (!name) return;
    const item: OtherMedicationItem = {
      id: `med-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 4)}`,
      name,
      dosage: presetName ? undefined : medDoseDraft.trim() || undefined,
      time:
        presetName
          ? new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
          : medTimeDraft.trim() || undefined,
    };
    onUpsertDailyLog(selectedDate, { otherMeds: [...(dayLog.otherMeds || []), item] });
    if (!presetName) {
      setMedNameDraft('');
      setMedDoseDraft('');
      setMedTimeDraft('');
      setShowAddMed(false);
    }
  };

  const removeOtherMed = (id: string) => {
    onUpsertDailyLog(selectedDate, {
      otherMeds: (dayLog.otherMeds || []).filter((m) => m.id !== id),
    });
  };

  const stepWater = (deltaSteps: number) => {
    const stepMl = settings.waterCupMl || 250;
    const curMl = dayLog.waterMl || 0;
    const nextMl = Math.max(0, Math.min(8000, curMl + deltaSteps * stepMl));
    onUpsertDailyLog(selectedDate, { waterMl: nextMl });
  };

  const saveWeight = () => {
    const num = parseFloat(weightDraft.replace(',', '.'));
    if (Number.isFinite(num) && num >= 20 && num <= 200) {
      onUpsertDailyLog(selectedDate, { weightKg: Math.round(num * 10) / 10 });
    }
    setEditingWeight(false);
  };

  const saveBbt = () => {
    const num = parseFloat(bbtDraft.replace(',', '.'));
    if (Number.isFinite(num) && num >= 34 && num <= 42) {
      onUpsertDailyLog(selectedDate, { bbtCelsius: Math.round(num * 100) / 100 });
    }
    setEditingBbt(false);
  };

  const saveNote = () => {
    const clean = noteDraft.trim();
    if (clean) onUpsertDailyLog(selectedDate, { note: clean });
    else onDeleteDailyField(selectedDate, 'note');
    setEditingNote(false);
  };

  const handleSendCareMessage = (text: string) => {
    onSendChat({ sender: role, text });
    setSentCareToast('Đã gửi lời quan tâm tới hộp tin nhắn của Nhi! 💖');
    window.setTimeout(() => setSentCareToast(null), 2600);
  };

  const renderChip = <T extends string>(
    item: CatalogItem<T>,
    selected: boolean,
    onClick: () => void,
    palette: 'pink' | 'amber' | 'lavender' | 'sky'
  ) => {
    const colors = {
      pink: selected
        ? 'bg-rose-100 border-rose-400 text-rose-950 shadow-sm ring-2 ring-rose-200'
        : 'bg-rose-50/75 border-rose-100/90 text-rose-900 hover:bg-rose-100/60',
      amber: selected
        ? 'bg-amber-100 border-amber-400 text-amber-950 shadow-sm ring-2 ring-amber-200'
        : 'bg-amber-50/80 border-amber-100/90 text-amber-950 hover:bg-amber-100/60',
      lavender: selected
        ? 'bg-fuchsia-100 border-fuchsia-400 text-fuchsia-950 shadow-sm ring-2 ring-fuchsia-200'
        : 'bg-purple-50/75 border-purple-100/90 text-purple-950 hover:bg-purple-100/60',
      sky: selected
        ? 'bg-indigo-100 border-indigo-400 text-indigo-950 shadow-sm ring-2 ring-indigo-200'
        : 'bg-indigo-50/75 border-indigo-100/90 text-indigo-950 hover:bg-indigo-100/60',
    }[palette];

    return (
      <button
        key={item.id}
        type="button"
        onClick={onClick}
        className={`relative cute-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs sm:text-[13px] font-semibold cursor-pointer transition-all ${colors}`}
      >
        <span className="text-sm leading-none">{item.emoji}</span>
        <span>{item.label}</span>
        {selected && (
          <span className="w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center ml-0.5 shadow-sm">
            <Check className="w-2.5 h-2.5 stroke-[3]" />
          </span>
        )}
      </button>
    );
  };

  /* ==================== CIRCULAR CYCLE WHEEL (SVG) ==================== */
  const renderCycleWheel = () => {
    const cycleLen = stats.avgCycleLength || 28;
    const pLen = stats.avgPeriodLength || 5;
    const ovDay = Math.max(8, cycleLen - 14);
    const fertStart = Math.max(pLen + 1, ovDay - 5);
    const fertEnd = Math.min(cycleLen, ovDay + 1);
    const dayNum = todayInfo.cycleDay ? ((todayInfo.cycleDay - 1) % cycleLen) + 1 : 1;

    const R = 104;
    const CX = 130;
    const CY = 130;
    const C = 2 * Math.PI * R;

    const arcDash = (startDay: number, endDay: number) => {
      const span = Math.max(0.5, endDay - startDay + 1);
      const len = (span / cycleLen) * C;
      const offset = -(((startDay - 1) / cycleLen) * C);
      return { dasharray: `${Math.max(2, len - 3)} ${C}`, dashoffset: offset };
    };

    const dotAngle = ((dayNum - 0.5) / cycleLen) * 2 * Math.PI - Math.PI / 2;
    const dotX = CX + R * Math.cos(dotAngle);
    const dotY = CY + R * Math.sin(dotAngle);

    const activeMeta = PHASE_META[todayInfo.phase];

    return (
      <div className="relative w-[260px] h-[260px] mx-auto shrink-0">
        <svg viewBox="0 0 260 260" className="w-full h-full">
          {/* Base soft ring */}
          <circle cx={CX} cy={CY} r={R} fill="none" stroke="#fce7f3" strokeWidth="18" />
          {/* Menstrual arc */}
          <circle
            cx={CX}
            cy={CY}
            r={R}
            fill="none"
            stroke="#fb7185"
            strokeWidth="18"
            strokeLinecap="round"
            transform={`rotate(-90 ${CX} ${CY})`}
            strokeDasharray={arcDash(1, pLen).dasharray}
            strokeDashoffset={arcDash(1, pLen).dashoffset}
          />
          {/* Fertile window arc */}
          <circle
            cx={CX}
            cy={CY}
            r={R}
            fill="none"
            stroke="#2dd4bf"
            strokeWidth="18"
            strokeLinecap="round"
            transform={`rotate(-90 ${CX} ${CY})`}
            strokeDasharray={arcDash(fertStart, fertEnd).dasharray}
            strokeDashoffset={arcDash(fertStart, fertEnd).dashoffset}
          />
          {/* Luteal subtle arc */}
          {fertEnd < cycleLen && (
            <circle
              cx={CX}
              cy={CY}
              r={R}
              fill="none"
              stroke="#c4b5fd"
              strokeWidth="14"
              strokeLinecap="round"
              strokeOpacity="0.65"
              transform={`rotate(-90 ${CX} ${CY})`}
              strokeDasharray={arcDash(fertEnd + 1, cycleLen).dasharray}
              strokeDashoffset={arcDash(fertEnd + 1, cycleLen).dashoffset}
            />
          )}
          {/* Current day indicator dot */}
          {todayInfo.cycleDay && (
            <g>
              <circle cx={dotX} cy={dotY} r="12" fill="#fff" stroke={activeMeta.color} strokeWidth="4" />
              <circle cx={dotX} cy={dotY} r="4" fill={activeMeta.color} />
            </g>
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          {todayInfo.cycleDay ? (
            <>
              <span className="text-[11px] font-bold uppercase tracking-wide text-rose-500">
                {todayInfo.isLoggedPeriod ? 'Ngày hành kinh' : todayInfo.phaseEmoji + ' ' + todayInfo.phaseLabel}
              </span>
              <div className="font-display font-bold text-3xl sm:text-4xl text-rose-950 leading-tight mt-0.5">
                Ngày {todayInfo.cycleDay}
              </div>
              {todayInfo.isLate ? (
                <div className="text-xs font-bold text-amber-600 mt-1">
                  Trễ kỳ {todayInfo.lateDays} ngày
                </div>
              ) : todayInfo.daysUntilNextPeriod !== null && todayInfo.daysUntilNextPeriod > 0 ? (
                <div className="text-xs font-semibold text-rose-700/80 mt-1">
                  Còn <strong>{todayInfo.daysUntilNextPeriod} ngày</strong> đến kỳ tiếp
                </div>
              ) : (
                <div className="text-xs font-semibold text-rose-600 mt-1">
                  {todayInfo.nextPeriodDate ? `Dự kiến ${formatShortDateVi(todayInfo.nextPeriodDate)}` : ''}
                </div>
              )}
              <span
                className={`mt-2 inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                  todayInfo.fertilityChance === 'Cao'
                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                    : todayInfo.fertilityChance === 'Trung bình'
                      ? 'bg-cyan-50 text-cyan-700 border-cyan-200'
                      : 'bg-rose-50 text-rose-600 border-pink-200'
                }`}
              >
                Khả năng thụ thai: {todayInfo.fertilityChance}
              </span>
            </>
          ) : (
            <>
              <span className="text-3xl mb-1">🌷</span>
              <div className="font-display font-bold text-lg text-rose-900">
                Chưa có kỳ kinh
              </div>
              <p className="text-[11px] text-rose-600/80 mt-1 leading-snug">
                Bấm “Bắt đầu kỳ kinh” để mở khóa dự đoán chu kỳ & rụng trứng!
              </p>
            </>
          )}
        </div>
      </div>
    );
  };

  /* ==================== SUB-TAB 1: OVERVIEW ==================== */
  const renderOverview = () => (
    <div className="space-y-5">
      {!canViewPhase ? (
        <div className="cute-card p-8 text-center space-y-2">
          <Lock className="w-8 h-8 text-rose-400 mx-auto" />
          <h3 className="font-display font-bold text-lg text-rose-900">
            Nhi đang giữ riêng tư thông tin chu kỳ
          </h3>
          <p className="text-xs text-rose-600/80">
            Khi Nhi bật chia sẻ trong mục Biểu đồ & Cài đặt, Phúc sẽ xem được giai đoạn chu kỳ để quan tâm em bé nha!
          </p>
        </div>
      ) : (
        <div className="cute-card p-5 sm:p-6 bg-gradient-to-br from-white via-rose-50/50 to-violet-50/40">
          <div className="grid md:grid-cols-[280px_1fr] gap-6 items-center">
            {renderCycleWheel()}

            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5 bg-white border border-rose-200 px-2.5 py-1 rounded-full text-rose-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Hành kinh ({stats.avgPeriodLength} ngày)
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white border border-teal-200 px-2.5 py-1 rounded-full text-teal-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-400" /> Dễ thụ thai
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white border border-violet-200 px-2.5 py-1 rounded-full text-violet-700">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-300" /> Hoàng thể
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-white border border-pink-100 p-3 text-center shadow-sm">
                  <div className="text-[10px] font-bold text-rose-500 uppercase">TB Chu kỳ</div>
                  <div className="font-display font-bold text-xl text-rose-900">
                    {stats.avgCycleLength} ngày
                  </div>
                </div>
                <div className="rounded-2xl bg-white border border-sky-100 p-3 text-center shadow-sm">
                  <div className="text-[10px] font-bold text-sky-500 uppercase">Nước hôm nay</div>
                  <div className="font-display font-bold text-xl text-sky-900">
                    {formatLitersVi(todayLog.waterMl || 0)} L
                  </div>
                </div>
                <div className="rounded-2xl bg-white border border-violet-100 p-3 text-center shadow-sm">
                  <div className="text-[10px] font-bold text-violet-500 uppercase">Độ đều</div>
                  <div className="font-display font-bold text-xs text-violet-900 pt-1">
                    {stats.regularityLabel}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2.5">
                {!isPhuc && (
                  todayInfo.activePeriodId ? (
                    <button
                      type="button"
                      onClick={() => onEndPeriod(todayInfo.activePeriodId!, today)}
                      className="cute-btn inline-flex items-center gap-2 bg-rose-500 hover:bg-rose-600 text-white font-display font-bold text-sm px-5 py-2.5 rounded-2xl shadow-md cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      Kết thúc kỳ kinh hôm nay
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartPeriod(selectedDate)}
                      className="cute-btn inline-flex items-center gap-2 bg-gradient-to-r from-rose-400 to-pink-500 hover:from-rose-500 hover:to-pink-600 text-white font-display font-bold text-sm px-5 py-2.5 rounded-2xl shadow-md cursor-pointer"
                    >
                      🩸 Bắt đầu kỳ kinh ({formatShortDateVi(selectedDate)})
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setSubTab('log')}
                  className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-pink-50 text-rose-700 border-2 border-pink-200 font-display font-bold text-sm px-4 py-2.5 rounded-2xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ghi nhận hôm nay
                </button>
                <button
                  type="button"
                  onClick={() => setReminderModalType('oc')}
                  className="cute-btn inline-flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold px-3.5 py-2.5 rounded-2xl cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  Lời nhắc
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Partner Care Card for Phúc OR Self-Care Guidance for Nhi */}
      {canViewPhase && (
        <div
          className={`cute-card p-5 space-y-3 border-2 ${
            isPhuc
              ? 'bg-gradient-to-r from-sky-50 via-white to-pink-50 border-sky-200'
              : 'bg-gradient-to-r from-pink-50/70 via-white to-amber-50/60 border-pink-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="font-display font-bold text-base sm:text-lg text-rose-900 flex items-center gap-2">
              {isPhuc ? '💙 Góc Chăm Sóc Em Bé Yến Nhi' : '🌸 Lời khuyên chăm sóc hôm nay'}
            </h3>
            {isPhuc && (
              <span className="text-[11px] font-bold bg-sky-100 text-sky-700 px-2.5 py-0.5 rounded-full">
                Partner Care Mode
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-rose-900">{guidance.title}</p>
          <p className="text-xs text-rose-700/85 leading-relaxed">{guidance.summary}</p>
          <ul className="space-y-1.5 text-xs text-rose-800/90">
            {guidance.tips.map((t) => (
              <li key={t} className="flex items-start gap-2">
                <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-300 shrink-0 mt-0.5" />
                <span>{t}</span>
              </li>
            ))}
          </ul>

          {isPhuc && guidance.careMessages.length > 0 && (
            <div className="pt-2 space-y-2 border-t border-sky-100">
              <div className="text-[11px] font-bold text-sky-800">
                Gửi nhanh 1 lời nhắn quan tâm tới Nhi:
              </div>
              <div className="flex flex-wrap gap-2">
                {guidance.careMessages.map((msg) => (
                  <button
                    key={msg}
                    type="button"
                    onClick={() => handleSendCareMessage(msg)}
                    className="cute-btn inline-flex items-center gap-1.5 bg-white hover:bg-sky-50 border border-sky-200 text-sky-900 text-xs font-semibold px-3 py-1.5 rounded-full cursor-pointer shadow-sm"
                  >
                    <Send className="w-3 h-3 text-sky-500" />
                    {msg}
                  </button>
                ))}
              </div>
              {sentCareToast && (
                <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl inline-block animate-pop-in">
                  {sentCareToast}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Gentle Medical Awareness Banner for abnormal discharge */}
      {canViewIntimate && guidance.hasAbnormalDischarge && (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 leading-relaxed">
            <strong>Lưu ý sức khỏe nhẹ nhàng:</strong> Hôm nay bạn có ghi nhận dấu hiệu tiết dịch cần chú ý (<em>Bất thường / Trắng, vón cục / Xám</em>). Nếu kèm theo mùi lạ, ngứa rát kéo dài hoặc sốt, hãy cân nhắc đi khám phụ khoa để được bác sĩ kiểm tra an tâm nhé! 💗
          </div>
        </div>
      )}

      {/* Upcoming 3 predicted cycles */}
      {canViewPhase && upcoming.length > 0 && (
        <div className="cute-card p-5 space-y-3">
          <h3 className="font-display font-bold text-base text-rose-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-500" />
            Dự đoán 3 chu kỳ sắp tới
          </h3>
          <div className="grid sm:grid-cols-3 gap-3">
            {upcoming.map((c) => (
              <div
                key={c.cycleNumber}
                className="rounded-2xl bg-gradient-to-br from-rose-50/70 to-white border border-pink-100 p-3.5 space-y-1.5"
              >
                <div className="text-[11px] font-bold text-rose-500">
                  Chu kỳ +{c.cycleNumber}
                </div>
                <div className="font-display font-bold text-sm text-rose-900">
                  🩸 {formatShortDateVi(c.periodStart)} – {formatShortDateVi(c.periodEnd)}
                </div>
                <div className="text-xs text-teal-700 font-semibold">
                  ✨ Dự kiến rụng trứng: {formatShortDateVi(c.ovulationDate)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  /* ==================== SUB-TAB 2: DAILY LOG (FLO-GRADE) ==================== */
  const renderDailyLog = () => {
    const filteredSex = SEX_ACTIVITY_OPTIONS.filter((i) => matchesQuery(i.label, i.keywords));
    const filteredLibido = LIBIDO_OPTIONS.filter((i) => matchesQuery(i.label, i.keywords));
    const filteredMoods = HEALTH_MOOD_OPTIONS.filter((i) => matchesQuery(i.label, i.keywords));
    const filteredSymptoms = HEALTH_SYMPTOM_OPTIONS.filter((i) => matchesQuery(i.label, i.keywords));
    const filteredDischarge = DISCHARGE_OPTIONS.filter((i) => matchesQuery(i.label, i.keywords));
    const filteredOc = OC_PILL_OPTIONS.filter((i) => matchesQuery(i.label, i.keywords));
    const filteredFlow = FLOW_OPTIONS.filter((i) => matchesQuery(i.label, i.keywords));

    const waterGoalMl = settings.waterGoalMl || 2250;
    const waterMl = dayLog.waterMl || 0;
    const waterPct = Math.min(100, Math.round((waterMl / waterGoalMl) * 100));

    const hasAbnormalToday = Boolean(
      dayLog.discharge?.some((d) => ABNORMAL_DISCHARGE_IDS.includes(d))
    );

    const showOtherMeds =
      !normQuery || matchesQuery('thuốc khác ngoài oc thêm thuốc', 'thuoc khac bo sung vitamin giam dau');
    const showWater = !normQuery || matchesQuery('nước uống', 'nuoc uong lit water');
    const showWeight = !normQuery || matchesQuery('cân nặng', 'can nang kg weight');
    const showBbt = !normQuery || matchesQuery('nhiệt độ cơ bản cơ thể', 'nhiet do co ban bbt do c');
    const showNote = !normQuery || matchesQuery('ghi chú triệu chứng cảm giác', 'ghi chu note');

    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Search bar matching Screenshot 1 */}
        <div className="relative">
          <Search className="w-4 h-4 text-rose-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm (vd: đau bụng, cực khoái, buồn, nước...)"
            className="w-full pl-11 pr-10 py-3 rounded-full bg-white border-2 border-pink-100 focus:border-pink-400 focus:outline-none text-sm shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-rose-400 hover:text-rose-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Period Flow Quick Selector */}
        {filteredFlow.length > 0 && canViewPhase && (
          <div className="cute-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-display font-bold text-base text-rose-950">
                Kỳ kinh & lượng kinh
              </h3>
              {!isPhuc && (
                <button
                  type="button"
                  onClick={() => onTogglePeriodDay(selectedDate)}
                  className={`text-[11px] font-bold px-3 py-1 rounded-full cursor-pointer border transition-all ${
                    dayInfo.isLoggedPeriod
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                  }`}
                >
                  {dayInfo.isLoggedPeriod ? '✓ Đang có kinh ngày này' : '+ Đánh dấu ngày hành kinh'}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {filteredFlow.map((item) =>
                renderChip(item, dayLog.flow === item.id, () => toggleFlow(item.id), 'pink')
              )}
            </div>
          </div>
        )}

        {/* Section 1: Hoạt động tình dục và nhu cầu tình dục (12 exact chips) */}
        {(filteredSex.length > 0 || filteredLibido.length > 0) && (
          canViewIntimate ? (
            <div className="cute-card p-4 sm:p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-rose-950">
                Hoạt động tình dục và nhu cầu tình dục
              </h3>
              <div className="flex flex-wrap gap-2">
                {filteredSex.map((item) =>
                  renderChip(
                    item,
                    (dayLog.sexActivities || []).includes(item.id),
                    () => toggleSexActivity(item.id),
                    'pink'
                  )
                )}
                {filteredLibido.map((item) =>
                  renderChip(
                    item,
                    dayLog.libido === item.id,
                    () => toggleLibido(item.id),
                    'pink'
                  )
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-rose-50/70 border border-pink-200 px-4 py-3 text-xs text-rose-700 flex items-center gap-2">
              <Lock className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Mục <strong>Hoạt động tình dục</strong> đang ở chế độ riêng tư của Nhi.</span>
            </div>
          )
        )}

        {/* Section 2: Tâm trạng (15 exact chips) */}
        {filteredMoods.length > 0 && (
          canViewMoodSymptoms ? (
            <div className="cute-card p-4 sm:p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-rose-950">Tâm trạng</h3>
              <div className="flex flex-wrap gap-2">
                {filteredMoods.map((item) =>
                  renderChip(
                    item,
                    (dayLog.moods || []).includes(item.id),
                    () => toggleMood(item.id),
                    'amber'
                  )
                )}
              </div>
            </div>
          ) : null
        )}

        {/* Section 3: Triệu chứng (12 exact chips) */}
        {filteredSymptoms.length > 0 && (
          canViewMoodSymptoms ? (
            <div className="cute-card p-4 sm:p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-rose-950">Triệu chứng</h3>
              <div className="flex flex-wrap gap-2">
                {filteredSymptoms.map((item) =>
                  renderChip(
                    item,
                    (dayLog.symptoms || []).includes(item.id),
                    () => toggleSymptom(item.id),
                    'lavender'
                  )
                )}
              </div>
            </div>
          ) : null
        )}

        {/* Section 4: Tiết dịch âm đạo (9 exact chips) */}
        {filteredDischarge.length > 0 && (
          canViewIntimate ? (
            <div className="cute-card p-4 sm:p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-rose-950">
                Tiết dịch âm đạo
              </h3>
              <div className="flex flex-wrap gap-2">
                {filteredDischarge.map((item) =>
                  renderChip(
                    item,
                    (dayLog.discharge || []).includes(item.id),
                    () => toggleDischarge(item.id),
                    'sky'
                  )
                )}
              </div>
              {hasAbnormalToday && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Nếu dịch <em>Bất thường / Trắng, vón cục / Xám</em> kéo dài kèm ngứa, rát hoặc mùi lạ, hãy đi khám phụ khoa để an tâm hơn nhé!
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-indigo-50/60 border border-indigo-200 px-4 py-3 text-xs text-indigo-800 flex items-center gap-2">
              <Lock className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Mục <strong>Tiết dịch âm đạo</strong> đang ở chế độ riêng tư của Nhi.</span>
            </div>
          )
        )}

        {/* Section 5: Thuốc tránh thai hàng ngày (OC) */}
        {filteredOc.length > 0 && canViewIntimate && (
          <div className="cute-card overflow-hidden">
            <div className="p-4 sm:p-5 space-y-3">
              <h3 className="font-display font-bold text-base text-rose-950 flex items-center gap-1.5">
                <Pill className="w-4 h-4 text-sky-500" />
                Thuốc tránh thai hàng ngày (OC)
              </h3>
              <div className="flex flex-wrap gap-2">
                {filteredOc.map((item) =>
                  renderChip(item, dayLog.ocStatus === item.id, () => toggleOc(item.id), 'sky')
                )}
              </div>
              {dayLog.ocTime && (dayLog.ocStatus === 'on_time' || dayLog.ocStatus === 'late') && (
                <p className="text-[11px] text-sky-700 font-semibold">
                  Đã ghi nhận lúc {dayLog.ocTime}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setReminderModalType('oc')}
              className="w-full px-5 py-3 border-t border-pink-100 hover:bg-rose-50/60 flex items-center justify-between text-xs font-bold text-rose-900 cursor-pointer"
            >
              <span>Đặt lời nhắc</span>
              <ChevronRight className="w-4 h-4 text-rose-400" />
            </button>
          </div>
        )}

        {/* Section 6: Thuốc khác (ngoài OC) */}
        {showOtherMeds && canViewMoodSymptoms && (
          <div className="cute-card overflow-hidden">
            <div className="p-4 sm:p-5 space-y-3">
              <div>
                <h3 className="font-display font-bold text-base text-rose-950">
                  Thuốc khác (ngoài OC)
                </h3>
                <p className="text-xs text-rose-600/80">
                  Ghi lại các loại thuốc khác bạn dùng trong ngày
                </p>
              </div>

              {(dayLog.otherMeds || []).length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {(dayLog.otherMeds || []).map((m) => (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-1.5 bg-sky-50 border border-sky-200 text-sky-900 text-xs font-semibold px-3 py-1.5 rounded-full"
                    >
                      💊 {m.name}
                      {m.dosage ? ` (${m.dosage})` : ''}
                      {m.time ? ` • ${m.time}` : ''}
                      <button
                        type="button"
                        onClick={() => removeOtherMed(m.id)}
                        className="text-sky-400 hover:text-rose-500 cursor-pointer"
                        title="Xóa thuốc"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {!showAddMed ? (
                <button
                  type="button"
                  onClick={() => setShowAddMed(true)}
                  className="cute-btn inline-flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer"
                >
                  <span>💊 Thêm thuốc</span>
                  <span className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                </button>
              ) : (
                <div className="rounded-2xl bg-sky-50/70 border border-sky-200 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {OTHER_MED_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleAddOtherMed(preset)}
                        className="text-[11px] font-semibold bg-white hover:bg-sky-100 text-sky-800 border border-sky-200 px-2.5 py-1 rounded-full cursor-pointer"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                  <div className="grid sm:grid-cols-[1fr_90px_90px] gap-2">
                    <input
                      type="text"
                      value={medNameDraft}
                      onChange={(e) => setMedNameDraft(e.target.value)}
                      placeholder="Tên thuốc..."
                      className="px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs focus:outline-none focus:border-sky-400"
                    />
                    <input
                      type="text"
                      value={medDoseDraft}
                      onChange={(e) => setMedDoseDraft(e.target.value)}
                      placeholder="Liều (1v)"
                      className="px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs focus:outline-none"
                    />
                    <input
                      type="time"
                      value={medTimeDraft}
                      onChange={(e) => setMedTimeDraft(e.target.value)}
                      className="px-2 py-2 rounded-xl bg-white border border-sky-200 text-xs focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowAddMed(false)}
                      className="text-xs font-bold text-rose-500 px-3 py-1.5 cursor-pointer"
                    >
                      Đóng
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddOtherMed()}
                      className="bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold px-4 py-1.5 rounded-xl cursor-pointer"
                    >
                      Lưu thuốc
                    </button>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setReminderModalType('other_med')}
              className="w-full px-5 py-3 border-t border-pink-100 hover:bg-rose-50/60 flex items-center justify-between text-xs font-bold text-rose-900 cursor-pointer"
            >
              <span>Đặt lời nhắc</span>
              <ChevronRight className="w-4 h-4 text-rose-400" />
            </button>
          </div>
        )}

        {/* Section 7: Nước (0 / 2,25 L) */}
        {showWater && (
          <div className="cute-card overflow-hidden">
            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-display font-bold text-base text-rose-950">
                    <Droplets className="w-4 h-4 text-sky-500" />
                    Nước
                  </div>
                  <div className="font-display font-bold text-2xl text-rose-950">
                    {formatLitersVi(waterMl)}{' '}
                    <span className="text-base text-rose-400 font-semibold">
                      / {formatLitersVi(waterGoalMl)} L
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepWater(-1)}
                    className="cute-btn w-11 h-11 rounded-full bg-rose-50 hover:bg-rose-100 border border-pink-200 flex items-center justify-center text-rose-700 cursor-pointer"
                    title="Giảm 1 ly"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepWater(1)}
                    className="cute-btn w-11 h-11 rounded-full bg-sky-500 hover:bg-sky-600 text-white shadow-md flex items-center justify-center cursor-pointer"
                    title={`Thêm ${settings.waterCupMl || 250} ml`}
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="h-2.5 bg-sky-50 rounded-full overflow-hidden border border-sky-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-teal-400 transition-all duration-300"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
              <p className="text-[11px] text-sky-700/80">
                Mỗi lần bấm +{settings.waterCupMl || 250} ml • Tự động đồng bộ với widget Uống Nước trên Trang chủ!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setReminderModalType('water')}
              className="w-full px-5 py-3 border-t border-pink-100 hover:bg-rose-50/60 flex items-center justify-between text-xs font-bold text-rose-900 cursor-pointer"
            >
              <span>Lời nhắc và cài đặt</span>
              <ChevronRight className="w-4 h-4 text-rose-400" />
            </button>
          </div>
        )}

        {/* Section 8: Cân nặng */}
        {showWeight && (
          <div className="cute-card overflow-hidden">
            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-rose-950">⚖️ Cân nặng</h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={dayLog.weightKg === undefined}
                    onClick={() => onDeleteDailyField(selectedDate, 'weightKg')}
                    className="w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 disabled:opacity-35 text-rose-500 flex items-center justify-center cursor-pointer"
                    title="Xóa cân nặng ngày này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeightDraft(dayLog.weightKg !== undefined ? String(dayLog.weightKg) : '');
                      setEditingWeight((v) => !v);
                    }}
                    className="w-9 h-9 rounded-full bg-pink-50 hover:bg-pink-100 text-rose-700 flex items-center justify-center cursor-pointer"
                    title="Nhập cân nặng"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {editingWeight ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.1"
                    min="20"
                    max="200"
                    value={weightDraft}
                    onChange={(e) => setWeightDraft(e.target.value)}
                    placeholder="vd: 48.5"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-rose-50/50 border-2 border-pink-200 focus:border-pink-400 focus:outline-none text-sm font-bold"
                    autoFocus
                  />
                  <span className="text-sm font-bold text-rose-600">kg</span>
                  <button
                    type="button"
                    onClick={saveWeight}
                    className="bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    Lưu
                  </button>
                </div>
              ) : dayLog.weightKg !== undefined ? (
                <div className="font-display font-bold text-2xl text-rose-900">
                  {formatNumberVi(dayLog.weightKg, 1)} kg
                </div>
              ) : (
                <p className="text-sm text-rose-400 font-medium">Ghi lại cân nặng của bạn</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setChartModalMetric('weight')}
              className="w-full px-5 py-3 border-t border-pink-100 hover:bg-rose-50/60 flex items-center justify-between text-xs font-bold text-rose-900 cursor-pointer"
            >
              <span>Xem biểu đồ</span>
              <ChevronRight className="w-4 h-4 text-rose-400" />
            </button>
          </div>
        )}

        {/* Section 9: Nhiệt độ cơ bản (BBT) */}
        {showBbt && (
          <div className="cute-card overflow-hidden">
            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-rose-950">
                  🌡️ Nhiệt độ cơ bản
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={dayLog.bbtCelsius === undefined}
                    onClick={() => onDeleteDailyField(selectedDate, 'bbtCelsius')}
                    className="w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 disabled:opacity-35 text-rose-500 flex items-center justify-center cursor-pointer"
                    title="Xóa nhiệt độ ngày này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBbtDraft(dayLog.bbtCelsius !== undefined ? String(dayLog.bbtCelsius) : '36.50');
                      setEditingBbt((v) => !v);
                    }}
                    className="w-9 h-9 rounded-full bg-violet-50 hover:bg-violet-100 text-violet-700 flex items-center justify-center cursor-pointer"
                    title="Nhập nhiệt độ cơ thể"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {editingBbt ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="34"
                    max="42"
                    value={bbtDraft}
                    onChange={(e) => setBbtDraft(e.target.value)}
                    placeholder="vd: 36.55"
                    className="flex-1 px-3.5 py-2 rounded-xl bg-violet-50/50 border-2 border-violet-200 focus:border-violet-400 focus:outline-none text-sm font-bold"
                    autoFocus
                  />
                  <span className="text-sm font-bold text-violet-600">°C</span>
                  <button
                    type="button"
                    onClick={saveBbt}
                    className="bg-violet-500 hover:bg-violet-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    Lưu
                  </button>
                </div>
              ) : dayLog.bbtCelsius !== undefined ? (
                <div className="font-display font-bold text-2xl text-violet-900">
                  {formatNumberVi(dayLog.bbtCelsius, 2)} °C
                </div>
              ) : (
                <p className="text-sm text-rose-400 font-medium">Ghi lại nhiệt độ cơ thể</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setChartModalMetric('bbt')}
              className="w-full px-5 py-3 border-t border-pink-100 hover:bg-rose-50/60 flex items-center justify-between text-xs font-bold text-rose-900 cursor-pointer"
            >
              <span>Xem biểu đồ</span>
              <ChevronRight className="w-4 h-4 text-rose-400" />
            </button>
          </div>
        )}

        {/* Section 10: Ghi chú */}
        {showNote && (
          canViewIntimate ? (
            <div className="cute-card p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-base text-rose-950">📝 Ghi chú</h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!dayLog.note}
                    onClick={() => onDeleteDailyField(selectedDate, 'note')}
                    className="w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 disabled:opacity-35 text-rose-500 flex items-center justify-center cursor-pointer"
                    title="Xóa ghi chú"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNoteDraft(dayLog.note || '');
                      setEditingNote((v) => !v);
                    }}
                    className="w-9 h-9 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center cursor-pointer"
                    title="Sửa ghi chú"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {editingNote ? (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Thêm ghi chú, triệu chứng khác hoặc cảm giác của bạn..."
                    className="w-full p-3 rounded-xl bg-rose-50/40 border-2 border-pink-200 focus:border-pink-400 focus:outline-none text-xs leading-relaxed"
                    autoFocus
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingNote(false)}
                      className="text-xs font-bold text-rose-500 px-3 py-1.5 cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={saveNote}
                      className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-4 py-1.5 rounded-xl cursor-pointer"
                    >
                      Lưu ghi chú
                    </button>
                  </div>
                </div>
              ) : dayLog.note ? (
                <p className="text-sm text-rose-900 whitespace-pre-wrap leading-relaxed">
                  {dayLog.note}
                </p>
              ) : (
                <p className="text-sm text-rose-400 font-medium">
                  Thêm ghi chú, triệu chứng khác hoặc cảm giác của bạn.
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200 px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
              <Lock className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Mục <strong>Ghi chú cá nhân</strong> đang ở chế độ riêng tư của Nhi.</span>
            </div>
          )
        )}
      </div>
    );
  };

  /* ==================== SUB-TAB 3: CALENDAR ==================== */
  const renderCalendar = () => {
    const cells = buildMonthGrid(calMonth.year, calMonth.month);
    const shiftMonth = (delta: number) => {
      const d = new Date(Date.UTC(calMonth.year, calMonth.month + delta, 1, 12));
      setCalMonth({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
    };

    const selLog = cycleHealth.dailyLogs[selectedDate];

    return (
      <div className="space-y-4">
        <div className="cute-card p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="cute-btn w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h3 className="font-display font-bold text-lg text-rose-900">
              Tháng {calMonth.month + 1} năm {calMonth.year}
            </h3>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="cute-btn w-9 h-9 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-rose-500">
            {WEEKDAY_LABELS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((dateStr, idx) => {
              if (!dateStr) return <div key={`e-${idx}`} />;
              const info = getCycleDayInfo(dateStr, periods, settings);
              const l = cycleHealth.dailyLogs[dateStr];
              const isSelected = dateStr === selectedDate;
              const isToday = dateStr === today;
              const hasAnyLog = Boolean(
                l &&
                  ((l.symptoms?.length || 0) > 0 ||
                    (l.moods?.length || 0) > 0 ||
                    (l.discharge?.length || 0) > 0 ||
                    l.ocStatus ||
                    l.note ||
                    l.weightKg !== undefined ||
                    l.bbtCelsius !== undefined)
              );

              let cellCls = 'bg-white border-pink-100 text-rose-900 hover:bg-pink-50';
              if (canViewPhase && info.isLoggedPeriod) {
                cellCls = 'bg-rose-500 border-rose-500 text-white shadow-sm';
              } else if (canViewPhase && info.isPredictedPeriod) {
                cellCls = 'bg-rose-50 border-2 border-dashed border-rose-400 text-rose-700';
              } else if (canViewPhase && info.isOvulationDay) {
                cellCls = 'bg-teal-500 border-teal-500 text-white shadow-sm';
              } else if (canViewPhase && info.isFertileWindow) {
                cellCls = 'bg-teal-50 border-teal-300 text-teal-900';
              }

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`relative h-12 sm:h-14 rounded-2xl border flex flex-col items-center justify-center cursor-pointer transition-all ${cellCls} ${
                    isSelected ? 'ring-2 ring-offset-1 ring-purple-500 scale-[1.03]' : ''
                  }`}
                >
                  <span className={`text-xs sm:text-sm font-bold ${isToday && !info.isLoggedPeriod && !info.isOvulationDay ? 'underline decoration-2 decoration-rose-500' : ''}`}>
                    {parseInt(dateStr.slice(8), 10)}
                  </span>
                  {canViewPhase && info.isOvulationDay && (
                    <span className="text-[9px] leading-none">✨</span>
                  )}
                  <div className="flex items-center gap-0.5 mt-0.5 h-1.5">
                    {hasAnyLog && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          info.isLoggedPeriod || info.isOvulationDay ? 'bg-white' : 'bg-violet-500'
                        }`}
                      />
                    )}
                    {l?.waterMl && l.waterMl >= (settings.waterGoalMl || 2250) && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          info.isLoggedPeriod || info.isOvulationDay ? 'bg-sky-200' : 'bg-sky-500'
                        }`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-rose-700 pt-2 border-t border-pink-100">
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-rose-500" /> Đã hành kinh
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-rose-50 border border-dashed border-rose-400" /> Dự đoán kỳ kinh
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-teal-50 border border-teal-300" /> Dễ thụ thai
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-teal-500" /> Ngày rụng trứng ✨
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-violet-500" /> Có ghi nhận
            </span>
          </div>
        </div>

        {/* Selected Day Summary */}
        <div className="cute-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display font-bold text-base text-rose-900">
                Ngày {formatDateHeaderVi(selectedDate)}
              </h4>
              <p className="text-xs text-rose-600/85">
                {dayInfo.cycleDay ? `Ngày chu kỳ ${dayInfo.cycleDay} • ` : ''}
                {canViewPhase ? `${dayInfo.phaseEmoji} ${dayInfo.phaseLabel}` : 'Chế độ riêng tư'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!isPhuc && (
                <button
                  type="button"
                  onClick={() => onTogglePeriodDay(selectedDate)}
                  className={`cute-btn text-xs font-bold px-3.5 py-2 rounded-xl border cursor-pointer ${
                    dayInfo.isLoggedPeriod
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {dayInfo.isLoggedPeriod ? 'Bỏ đánh dấu kỳ kinh' : '🩸 Đánh dấu ngày kinh'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSubTab('log')}
                className="cute-btn bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
              >
                Mở ghi nhận
              </button>
            </div>
          </div>

          {selLog ? (
            <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
              {selLog.flow && canViewPhase && (
                <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-full">
                  🩸 {FLOW_LABEL[selLog.flow]}
                </span>
              )}
              {canViewMoodSymptoms &&
                (selLog.moods || []).map((m) => (
                  <span key={m} className="bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-full">
                    {HEALTH_MOOD_LABEL[m]}
                  </span>
                ))}
              {canViewMoodSymptoms &&
                (selLog.symptoms || []).map((s) => (
                  <span key={s} className="bg-purple-50 text-purple-800 border border-purple-200 px-2.5 py-1 rounded-full">
                    {HEALTH_SYMPTOM_LABEL[s]}
                  </span>
                ))}
              {selLog.waterMl ? (
                <span className="bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-full">
                  💧 {formatLitersVi(selLog.waterMl)} L
                </span>
              ) : null}
              {selLog.weightKg !== undefined && (
                <span className="bg-pink-50 text-pink-700 border border-pink-200 px-2.5 py-1 rounded-full">
                  ⚖️ {formatNumberVi(selLog.weightKg, 1)} kg
                </span>
              )}
              {selLog.bbtCelsius !== undefined && (
                <span className="bg-violet-50 text-violet-700 border border-violet-200 px-2.5 py-1 rounded-full">
                  🌡️ {formatNumberVi(selLog.bbtCelsius, 2)} °C
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-rose-500/80 italic">Chưa có ghi nhận nào trong ngày này.</p>
          )}
        </div>

        {/* Recorded Period History */}
        {canViewPhase && periods.length > 0 && (
          <div className="cute-card p-5 space-y-2.5">
            <h4 className="font-display font-bold text-sm text-rose-900">
              Lịch sử kỳ kinh đã ghi nhận ({periods.length})
            </h4>
            <div className="space-y-2">
              {periods.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 bg-rose-50/60 border border-pink-100 rounded-xl px-3.5 py-2 text-xs"
                >
                  <span className="font-semibold text-rose-900">
                    🩸 Từ <strong>{formatShortDateVi(p.startDate)}</strong>
                    {p.endDate ? ` → ${formatShortDateVi(p.endDate)}` : ' (chưa kết thúc)'}
                  </span>
                  {!isPhuc && (
                    <button
                      type="button"
                      onClick={() => onDeletePeriod(p.id)}
                      className="text-rose-300 hover:text-rose-600 cursor-pointer p-1"
                      title="Xóa kỳ kinh này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  /* ==================== SUB-TAB 4: CHARTS & SETTINGS ==================== */
  const renderChartsAndSettings = () => (
    <div className="space-y-5">
      <div className="cute-card p-5 sm:p-6 space-y-4">
        <h3 className="font-display font-bold text-lg text-rose-900 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-pink-500" />
          Biểu đồ & phân tích sức khỏe
        </h3>
        <HealthChartsPanel
          metric={chartTabMetric}
          onChangeMetric={setChartTabMetric}
          dailyLogs={cycleHealth.dailyLogs}
          periods={periods}
          settings={settings}
        />
      </div>

      {/* Top Symptoms & Moods */}
      {canViewMoodSymptoms && (frequencyStats.topSymptoms.length > 0 || frequencyStats.topMoods.length > 0) && (
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="cute-card p-5 space-y-2.5">
            <h4 className="font-display font-bold text-sm text-rose-900">
              Triệu chứng thường gặp
            </h4>
            {frequencyStats.topSymptoms.length === 0 ? (
              <p className="text-xs text-rose-500/80 italic">Chưa đủ dữ liệu.</p>
            ) : (
              frequencyStats.topSymptoms.map(([id, cnt]) => (
                <div key={id} className="flex items-center justify-between text-xs font-semibold text-purple-900 bg-purple-50/60 border border-purple-100 rounded-xl px-3 py-1.5">
                  <span>{HEALTH_SYMPTOM_LABEL[id as HealthSymptomId] || id}</span>
                  <span className="font-bold text-purple-700">{cnt} ngày</span>
                </div>
              ))
            )}
          </div>
          <div className="cute-card p-5 space-y-2.5">
            <h4 className="font-display font-bold text-sm text-rose-900">
              Tâm trạng hay xuất hiện
            </h4>
            {frequencyStats.topMoods.length === 0 ? (
              <p className="text-xs text-rose-500/80 italic">Chưa đủ dữ liệu.</p>
            ) : (
              frequencyStats.topMoods.map(([id, cnt]) => (
                <div key={id} className="flex items-center justify-between text-xs font-semibold text-amber-900 bg-amber-50/60 border border-amber-100 rounded-xl px-3 py-1.5">
                  <span>{HEALTH_MOOD_LABEL[id as HealthMoodId] || id}</span>
                  <span className="font-bold text-amber-700">{cnt} ngày</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Cycle Defaults & Privacy */}
      <div className="cute-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-rose-900 flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-violet-500" />
            Cài đặt chu kỳ & quyền riêng tư
          </h3>
          <button
            type="button"
            onClick={() => setReminderModalType('oc')}
            className="cute-btn inline-flex items-center gap-1 bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            Lời nhắc ({cycleHealth.reminders.length})
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="space-y-1 text-xs font-bold text-rose-800">
            Độ dài chu kỳ mặc định (ngày)
            <input
              type="number"
              min={21}
              max={45}
              value={settings.defaultCycleLength}
              onChange={(e) =>
                onUpdateSettings({
                  defaultCycleLength: Math.min(45, Math.max(21, Number(e.target.value) || 28)),
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-rose-50/50 border-2 border-pink-100 text-sm font-bold focus:outline-none focus:border-pink-400"
            />
          </label>
          <label className="space-y-1 text-xs font-bold text-rose-800">
            Số ngày hành kinh TB (ngày)
            <input
              type="number"
              min={2}
              max={10}
              value={settings.defaultPeriodLength}
              onChange={(e) =>
                onUpdateSettings({
                  defaultPeriodLength: Math.min(10, Math.max(2, Number(e.target.value) || 5)),
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-rose-50/50 border-2 border-pink-100 text-sm font-bold focus:outline-none focus:border-pink-400"
            />
          </label>
          <label className="space-y-1 text-xs font-bold text-sky-800">
            Mục tiêu nước (ml / ngày)
            <input
              type="number"
              step={250}
              min={1000}
              max={5000}
              value={settings.waterGoalMl}
              onChange={(e) =>
                onUpdateSettings({
                  waterGoalMl: Math.min(5000, Math.max(1000, Number(e.target.value) || 2250)),
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-sky-50/50 border-2 border-sky-100 text-sm font-bold focus:outline-none focus:border-sky-400"
            />
          </label>
        </div>

        <div className="space-y-2.5 pt-3 border-t border-pink-100">
          <div className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-rose-500" />
            Quyền riêng tư khi Phúc mở tab Sức khỏe
          </div>
          {(
            [
              {
                key: 'shareCyclePhase',
                title: 'Chia sẻ ngày & giai đoạn chu kỳ',
                desc: 'Giúp Phúc biết khi nào Nhi đang tới kỳ hoặc PMS để chăm sóc dịu dàng hơn.',
              },
              {
                key: 'shareMoodSymptoms',
                title: 'Chia sẻ tâm trạng, triệu chứng & thuốc khác',
                desc: 'Để Phúc kịp hỏi thăm khi em bé đau bụng, mệt mỏi hoặc buồn ngủ.',
              },
              {
                key: 'shareIntimate',
                title: 'Chia sẻ mục nhạy cảm, tiết dịch, OC & ghi chú riêng',
                desc: 'Mặc định TẮT để đảm bảo không gian riêng tư của Nhi.',
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-3 bg-rose-50/40 border border-pink-100 rounded-2xl p-3 cursor-pointer"
            >
              <div>
                <div className="text-xs font-bold text-rose-900">{item.title}</div>
                <div className="text-[11px] text-rose-600/80">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings[item.key])}
                onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                className="w-5 h-5 accent-pink-500 mt-0.5 shrink-0"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 pb-24 md:pb-12">
      {/* Flo-inspired Date Stepper Header */}
      <div className="cute-card p-4 sm:p-5 bg-gradient-to-r from-rose-50 via-white to-pink-50 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDays(d, -1))}
            className="cute-btn w-10 h-10 rounded-full bg-white hover:bg-pink-50 border border-pink-200 flex items-center justify-center text-rose-700 cursor-pointer shrink-0"
            title="Ngày trước"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center">
            <h1 className="font-display font-bold text-xl sm:text-2xl text-rose-950 flex items-center justify-center gap-2">
              <HeartPulse className="w-5 h-5 text-rose-500" />
              {formatDateHeaderVi(selectedDate)}
            </h1>
            <div className="text-xs font-semibold text-rose-600 flex items-center justify-center gap-2 mt-0.5">
              <span>
                {canViewPhase && dayInfo.cycleDay
                  ? `Ngày chu kỳ ${dayInfo.cycleDay}`
                  : 'Theo dõi chu kỳ & sức khỏe'}
              </span>
              {selectedDate !== today && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(today)}
                  className="bg-pink-100 hover:bg-pink-200 text-pink-700 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer"
                >
                  Về hôm nay
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDays(d, 1))}
            className="cute-btn w-10 h-10 rounded-full bg-white hover:bg-pink-50 border border-pink-200 flex items-center justify-center text-rose-700 cursor-pointer shrink-0"
            title="Ngày sau"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Sub-tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'overview', label: 'Tổng quan', icon: HeartPulse },
              { id: 'log', label: 'Ghi nhận', icon: Plus },
              { id: 'calendar', label: 'Lịch chu kỳ', icon: Calendar },
              { id: 'charts', label: 'Biểu đồ & Cài đặt', icon: BarChart3 },
            ] as { id: HealthSubTab; label: string; icon: typeof HeartPulse }[]
          ).map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`cute-btn inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl text-xs font-display font-bold cursor-pointer transition-all ${
                  active
                    ? 'bg-gradient-to-r from-rose-400 to-pink-500 text-white shadow-md'
                    : 'bg-white text-rose-800 border border-pink-100 hover:bg-pink-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sub-tab Body */}
      <div className="animate-pop-in">
        {subTab === 'overview' && renderOverview()}
        {subTab === 'log' && renderDailyLog()}
        {subTab === 'calendar' && renderCalendar()}
        {subTab === 'charts' && renderChartsAndSettings()}
      </div>

      {/* Modals */}
      <HealthChartsModal
        open={chartModalMetric !== null}
        initialMetric={chartModalMetric || 'weight'}
        onClose={() => setChartModalMetric(null)}
        dailyLogs={cycleHealth.dailyLogs}
        periods={periods}
        settings={settings}
      />

      <HealthReminderModal
        open={reminderModalType !== null}
        focusType={reminderModalType || 'oc'}
        reminders={cycleHealth.reminders}
        settings={settings}
        onClose={() => setReminderModalType(null)}
        onUpsertReminder={onUpsertReminder}
        onDeleteReminder={onDeleteReminder}
        onUpdateSettings={onUpdateSettings}
      />
    </div>
  );
}
