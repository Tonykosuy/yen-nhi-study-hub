import type {
  CyclePeriod,
  CycleSettings,
  DailyHealthLog,
  UserRole,
} from '../types/study';
import {
  ABNORMAL_DISCHARGE_IDS,
  HEALTH_SYMPTOM_LABEL,
} from '../data/healthCatalog';

export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | 'unknown';

export interface CycleHistoryEntry {
  periodId: string;
  startDate: string;
  endDate?: string;
  periodLength: number;
  cycleLength?: number;
}

export interface CycleStats {
  avgCycleLength: number;
  avgPeriodLength: number;
  minCycleLength: number;
  maxCycleLength: number;
  recordedCycles: number;
  regularityLabel: string;
  history: CycleHistoryEntry[];
}

export interface CycleDayInfo {
  date: string;
  cycleDay: number | null;
  phase: CyclePhase;
  phaseLabel: string;
  phaseEmoji: string;
  isLoggedPeriod: boolean;
  isPredictedPeriod: boolean;
  isFertileWindow: boolean;
  isOvulationDay: boolean;
  isLate: boolean;
  lateDays: number;
  fertilityChance: 'Thấp' | 'Trung bình' | 'Cao' | 'Chưa rõ';
  daysUntilNextPeriod: number | null;
  nextPeriodDate: string | null;
  ovulationDate: string | null;
  activePeriodId: string | null;
  currentCycleStart: string | null;
}

export interface PhaseGuidance {
  title: string;
  summary: string;
  tips: string[];
  careMessages: string[];
  hasAbnormalDischarge: boolean;
}

/* ==================== PURE CALENDAR MATH (UTC NOON SAFE) ==================== */

export function normalizeTextVi(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .trim();
}

export function addDays(dateStr: string, delta: number): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export function diffDays(fromStr: string, toStr: string): number {
  const from = new Date(`${fromStr}T12:00:00Z`).getTime();
  const to = new Date(`${toStr}T12:00:00Z`).getTime();
  return Math.round((to - from) / 86400000);
}

export function formatDateHeaderVi(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  return `${day} tháng ${month}`;
}

export function formatShortDateVi(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}`;
}

export function formatLitersVi(ml: number): string {
  const val = Math.max(0, ml) / 1000;
  // Match screenshot formatting: 0 / 2,25 L
  if (val === 0) return '0';
  const rounded = Math.round(val * 100) / 100;
  return String(rounded).replace('.', ',');
}

export function formatNumberVi(num: number, decimals = 1): string {
  return num.toFixed(decimals).replace('.', ',');
}

/* ==================== CYCLE STATISTICS ==================== */

export function computeCycleStats(
  periods: CyclePeriod[],
  settings: CycleSettings
): CycleStats {
  const sortedAsc = [...periods]
    .filter((p) => p && /^\d{4}-\d{2}-\d{2}$/.test(p.startDate))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const fallbackCycle = Math.min(45, Math.max(21, settings.defaultCycleLength || 28));
  const fallbackPeriod = Math.min(10, Math.max(2, settings.defaultPeriodLength || 5));

  const periodLengths: number[] = [];
  const cycleLengths: number[] = [];
  const history: CycleHistoryEntry[] = [];

  for (let i = 0; i < sortedAsc.length; i++) {
    const p = sortedAsc[i];
    const pLen = p.endDate && p.endDate >= p.startDate ? diffDays(p.startDate, p.endDate) + 1 : fallbackPeriod;
    if (pLen >= 1 && pLen <= 14 && p.endDate) {
      periodLengths.push(pLen);
    }

    let cLen: number | undefined;
    if (i < sortedAsc.length - 1) {
      const gap = diffDays(p.startDate, sortedAsc[i + 1].startDate);
      if (gap >= 15 && gap <= 60) {
        cLen = gap;
        cycleLengths.push(gap);
      }
    }

    history.push({
      periodId: p.id,
      startDate: p.startDate,
      endDate: p.endDate,
      periodLength: pLen,
      cycleLength: cLen,
    });
  }

  const avgCycleLength =
    cycleLengths.length > 0
      ? Math.round(cycleLengths.reduce((s, n) => s + n, 0) / cycleLengths.length)
      : fallbackCycle;

  const avgPeriodLength =
    periodLengths.length > 0
      ? Math.round(periodLengths.reduce((s, n) => s + n, 0) / periodLengths.length)
      : fallbackPeriod;

  const minCycleLength = cycleLengths.length > 0 ? Math.min(...cycleLengths) : avgCycleLength;
  const maxCycleLength = cycleLengths.length > 0 ? Math.max(...cycleLengths) : avgCycleLength;
  const spread = maxCycleLength - minCycleLength;

  let regularityLabel = 'Chưa đủ dữ liệu';
  if (cycleLengths.length >= 2) {
    regularityLabel =
      spread <= 4 ? 'Khá đều đặn ✨' : spread <= 8 ? 'Biến động nhẹ' : 'Chưa đều lắm';
  } else if (sortedAsc.length === 1) {
    regularityLabel = 'Mới bắt đầu theo dõi';
  }

  return {
    avgCycleLength,
    avgPeriodLength,
    minCycleLength,
    maxCycleLength,
    recordedCycles: cycleLengths.length,
    regularityLabel,
    history: history.reverse(),
  };
}

export const PHASE_META: Record<CyclePhase, { label: string; emoji: string; color: string }> = {
  menstrual: { label: 'Hành kinh', emoji: '🩸', color: '#f43f5e' },
  follicular: { label: 'Pha nang trứng', emoji: '🌱', color: '#f472b6' },
  ovulation: { label: 'Rụng trứng / Dễ thụ thai', emoji: '✨', color: '#14b8a6' },
  luteal: { label: 'Pha hoàng thể', emoji: '🌙', color: '#8b5cf6' },
  unknown: { label: 'Chưa ghi nhận chu kỳ', emoji: '💗', color: '#ec4899' },
};

export function getCycleDayInfo(
  dateStr: string,
  periods: CyclePeriod[],
  settings: CycleSettings
): CycleDayInfo {
  const stats = computeCycleStats(periods, settings);
  const sortedAsc = [...periods]
    .filter((p) => p && /^\d{4}-\d{2}-\d{2}$/.test(p.startDate))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  if (sortedAsc.length === 0) {
    return {
      date: dateStr,
      cycleDay: null,
      phase: 'unknown',
      phaseLabel: PHASE_META.unknown.label,
      phaseEmoji: PHASE_META.unknown.emoji,
      isLoggedPeriod: false,
      isPredictedPeriod: false,
      isFertileWindow: false,
      isOvulationDay: false,
      isLate: false,
      lateDays: 0,
      fertilityChance: 'Chưa rõ',
      daysUntilNextPeriod: null,
      nextPeriodDate: null,
      ovulationDate: null,
      activePeriodId: null,
      currentCycleStart: null,
    };
  }

  // Check if date falls inside any logged period
  let loggedPeriod: CyclePeriod | null = null;
  for (const p of sortedAsc) {
    const end = p.endDate && p.endDate >= p.startDate ? p.endDate : addDays(p.startDate, stats.avgPeriodLength - 1);
    if (p.endDate) {
      if (dateStr >= p.startDate && dateStr <= p.endDate) {
        loggedPeriod = p;
        break;
      }
    } else if (dateStr === p.startDate) {
      loggedPeriod = p;
      break;
    } else if (dateStr > p.startDate && dateStr <= end) {
      // Ongoing unclosed period: treat within avgPeriodLength only if it's the latest period
      if (p === sortedAsc[sortedAsc.length - 1] && diffDays(p.startDate, dateStr) < stats.avgPeriodLength) {
        loggedPeriod = p;
      }
    }
  }

  // Find latest period starting on or before dateStr
  let anchor: CyclePeriod | null = null;
  let nextRecorded: CyclePeriod | null = null;
  for (let i = 0; i < sortedAsc.length; i++) {
    if (sortedAsc[i].startDate <= dateStr) {
      anchor = sortedAsc[i];
      nextRecorded = sortedAsc[i + 1] || null;
    }
  }

  if (!anchor) {
    // Date is before the first recorded period
    const first = sortedAsc[0];
    const daysUntil = diffDays(dateStr, first.startDate);
    return {
      date: dateStr,
      cycleDay: null,
      phase: 'unknown',
      phaseLabel: PHASE_META.unknown.label,
      phaseEmoji: PHASE_META.unknown.emoji,
      isLoggedPeriod: false,
      isPredictedPeriod: false,
      isFertileWindow: false,
      isOvulationDay: false,
      isLate: false,
      lateDays: 0,
      fertilityChance: 'Thấp',
      daysUntilNextPeriod: daysUntil,
      nextPeriodDate: first.startDate,
      ovulationDate: null,
      activePeriodId: null,
      currentCycleStart: null,
    };
  }

  const daysSinceStart = diffDays(anchor.startDate, dateStr);
  const cycleDay = daysSinceStart + 1;
  const cycleLen = nextRecorded
    ? diffDays(anchor.startDate, nextRecorded.startDate)
    : stats.avgCycleLength;

  const isLatest = !nextRecorded;
  const effectiveCycleLen = isLatest ? stats.avgCycleLength : cycleLen;
  const nextPeriodDate = nextRecorded
    ? nextRecorded.startDate
    : addDays(anchor.startDate, stats.avgCycleLength);
  const daysUntilNextPeriod = diffDays(dateStr, nextPeriodDate);

  // Predicted future cycles (for calendar dates beyond current predicted period)
  let isPredictedPeriod = false;
  let isFertileWindow = false;
  let isOvulationDay = false;
  const ovulationOffset = Math.max(8, effectiveCycleLen - 14);
  let ovulationDate = addDays(anchor.startDate, ovulationOffset - 1);

  if (isLatest && daysSinceStart >= stats.avgCycleLength) {
    // Project repeating future cycles on the calendar
    const mod = daysSinceStart % stats.avgCycleLength;
    const futureCycleStart = addDays(dateStr, -mod);
    const futureOv = addDays(futureCycleStart, Math.max(8, stats.avgCycleLength - 14) - 1);
    ovulationDate = futureOv;
    isPredictedPeriod = mod < stats.avgPeriodLength;
    const dToOv = diffDays(dateStr, futureOv);
    isOvulationDay = dToOv === 0;
    isFertileWindow = dToOv >= -5 && dToOv <= 1;
  } else {
    const dToOv = diffDays(dateStr, ovulationDate);
    isOvulationDay = dToOv === 0;
    isFertileWindow = dToOv >= -5 && dToOv <= 1;
  }

  const isLate = isLatest && !loggedPeriod && daysSinceStart >= stats.avgCycleLength;
  const lateDays = isLate ? daysSinceStart - stats.avgCycleLength + 1 : 0;

  let phase: CyclePhase = 'luteal';
  if (loggedPeriod || (cycleDay <= stats.avgPeriodLength && !anchor.endDate)) {
    phase = 'menstrual';
  } else if (isFertileWindow || isOvulationDay) {
    phase = 'ovulation';
  } else if (cycleDay < ovulationOffset - 5) {
    phase = 'follicular';
  } else {
    phase = 'luteal';
  }

  let fertilityChance: CycleDayInfo['fertilityChance'] = 'Thấp';
  if (isOvulationDay || (ovulationDate && diffDays(dateStr, ovulationDate) === 1) || (ovulationDate && diffDays(dateStr, ovulationDate) === -1)) {
    fertilityChance = 'Cao';
  } else if (isFertileWindow) {
    fertilityChance = 'Trung bình';
  }

  return {
    date: dateStr,
    cycleDay,
    phase,
    phaseLabel: PHASE_META[phase].label,
    phaseEmoji: PHASE_META[phase].emoji,
    isLoggedPeriod: Boolean(loggedPeriod),
    isPredictedPeriod,
    isFertileWindow,
    isOvulationDay,
    isLate,
    lateDays,
    fertilityChance,
    daysUntilNextPeriod,
    nextPeriodDate,
    ovulationDate,
    activePeriodId: loggedPeriod?.id || null,
    currentCycleStart: anchor.startDate,
  };
}

export function getUpcomingPredictions(
  periods: CyclePeriod[],
  settings: CycleSettings,
  count = 3
): { cycleNumber: number; periodStart: string; periodEnd: string; ovulationDate: string }[] {
  const stats = computeCycleStats(periods, settings);
  const sortedDesc = [...periods].sort((a, b) => b.startDate.localeCompare(a.startDate));
  if (sortedDesc.length === 0) return [];
  const latestStart = sortedDesc[0].startDate;
  const out = [];
  for (let i = 1; i <= count; i++) {
    const start = addDays(latestStart, stats.avgCycleLength * i);
    const end = addDays(start, stats.avgPeriodLength - 1);
    const ovOffset = Math.max(8, stats.avgCycleLength - 14);
    const ov = addDays(start, ovOffset - 1);
    out.push({ cycleNumber: i, periodStart: start, periodEnd: end, ovulationDate: ov });
  }
  return out;
}

export function getPhaseGuidance(
  info: CycleDayInfo,
  log: DailyHealthLog | undefined,
  role: UserRole
): PhaseGuidance {
  const hasAbnormalDischarge = Boolean(
    log?.discharge?.some((d) => ABNORMAL_DISCHARGE_IDS.includes(d))
  );

  if (role === 'phuc') {
    const symptomNote =
      log?.symptoms && log.symptoms.length > 0 && !log.symptoms.includes('everything_fine')
        ? `Hôm nay Nhi đang có: ${log.symptoms
            .slice(0, 3)
            .map((s) => HEALTH_SYMPTOM_LABEL[s])
            .join(', ')}.`
        : '';

    const map: Record<CyclePhase, Omit<PhaseGuidance, 'hasAbnormalDischarge'>> = {
      menstrual: {
        title: 'Em bé đang trong ngày "đèn đỏ" 🩸',
        summary: symptomNote || 'Cơ thể Nhi có thể hơi mỏi và nhạy cảm hơn, rất cần sự quan tâm nhẹ nhàng của Phúc.',
        tips: [
          'Nhắc Nhi uống nước ấm, trà gừng hoặc chườm ấm bụng dưới.',
          'Tránh đồ uống quá lạnh; ưu tiên món ấm nóng, dễ tiêu.',
          'Khen ngợi & dỗ ngọt khi em học bài — đừng tạo áp lực điểm số nhé!',
        ],
        careMessages: [
          'Em bé nhớ uống nước ấm và chườm bụng nha, thương em nhiều lắm 🫖💖',
          'Nay học nhẹ thôi nha, mỏi lưng thì nghỉ sớm chút đi em 🥰',
          'Phúc order đồ ấm/đồ ngọt cho Nhi ăn cho đỡ mệt nha? 🍲💕',
        ],
      },
      follicular: {
        title: 'Pha nang trứng — Năng lượng tích cực 🌱',
        summary: symptomNote || 'Tinh thần và sự tập trung của Nhi thường tươi tỉnh nhất trong giai đoạn này!',
        tips: [
          'Thời điểm tuyệt vời để cùng Nhi học các môn khó hoặc lên kế hoạch hẹn hò.',
          'Gợi ý chụp ảnh check-in học tập và khen em bé xinh tươi nhé!',
        ],
        careMessages: [
          'Hôm nay em bé trông tràn đầy năng lượng ghê, cố lên nha! ✨💖',
          'Cuối tuần mình đi cafe chụp ảnh xinh ăn ngon nha Nhi ơi ☕📸',
        ],
      },
      ovulation: {
        title: 'Cửa sổ dễ thụ thai / Rụng trứng ✨',
        summary: symptomNote || 'Giai đoạn rạng rỡ nhất chu kỳ. Lưu ý an toàn nếu cả hai gần gũi nha!',
        tips: [
          'Giai đoạn này thường có nhu cầu gắn kết và tình cảm cao hơn.',
          'Nếu chưa có kế hoạch, cả hai nhớ chủ động biện pháp bảo vệ an toàn nhé.',
        ],
        careMessages: [
          'Nhớ em bé quá, hôm nay đi học vui vẻ nha cô gái xinh nhất! 💕',
          'Đừng quên uống đủ 2,25 L nước hôm nay nha em 💧💖',
        ],
      },
      luteal: {
        title: 'Pha hoàng thể — Dễ nhạy cảm & thèm ăn 🌙',
        summary: symptomNote || 'Trước kỳ kinh vài ngày, Nhi dễ buồn ngủ, mệt mỏi hoặc thay đổi tâm trạng (PMS).',
        tips: [
          'Kiên nhẫn và lắng nghe em bé nhiều hơn, hạn chế tranh luận chuyện nhỏ.',
          'Tặng 1 ly trà sữa ấm / đồ ngọt nhẹ hoặc ngủ sớm cùng nhau!',
        ],
        careMessages: [
          'Thương em bé của anh, lúc nào mệt hay khó chịu cứ kể Phúc nghe nha 🤗💖',
          'Thèm món gì tối nay Phúc mua cho công chúa ăn nè? 🍜✨',
          'Nhớ đi ngủ sớm giữ sức nha em yêu 🌙💗',
        ],
      },
      unknown: {
        title: 'Chăm sóc sức khỏe cùng Yến Nhi 💗',
        summary: 'Khi Nhi ghi ngày bắt đầu kỳ kinh đầu tiên, Phúc sẽ nhận được gợi ý chăm sóc đúng từng giai đoạn!',
        tips: ['Nhắc Nhi uống đủ nước ấm mỗi ngày.', 'Hỏi thăm giấc ngủ & tâm trạng buổi tối.'],
        careMessages: ['Em bé nhớ uống nước & nghỉ ngơi đúng giờ nha! 💧💖'],
      },
    };
    return { ...map[info.phase], hasAbnormalDischarge };
  }

  const selfMap: Record<CyclePhase, Omit<PhaseGuidance, 'hasAbnormalDischarge'>> = {
    menstrual: {
      title: 'Nghỉ ngơi & giữ ấm ngày "đèn đỏ" 🩸',
      summary: 'Cơ thể đang tái tạo năng lượng. Đừng ép bản thân học quá sức nhé Nhi ơi!',
      tips: [
        'Chườm ấm bụng dưới 15–20 phút giúp giảm co thắt & đau lưng.',
        'Bổ sung nước ấm, sắt (thịt bò, rau bina), tránh đá lạnh & cà phê đậm.',
        'Ưu tiên Pomodoro ngắn, ngủ đủ 7–8 tiếng.',
      ],
      careMessages: [],
    },
    follicular: {
      title: 'Pha nang trứng — Não bộ siêu tập trung 🌱',
      summary: 'Estrogen tăng dần giúp da đẹp, tâm trạng tích cực và tiếp thu kiến thức rất nhanh!',
      tips: [
        'Tận dụng làm các chặng trắc nghiệm khó hoặc học bài mới.',
        'Uống đủ nước & vận động nhẹ 15–20 phút mỗi ngày.',
      ],
      careMessages: [],
    },
    ovulation: {
      title: 'Đỉnh cao năng lượng & rụng trứng ✨',
      summary: 'Giai đoạn tự tin, rạng rỡ nhất chu kỳ và khả năng thụ thai ở mức cao.',
      tips: [
        'Để ý dịch cổ tử cung (như lòng trắng trứng là dấu hiệu bình thường lúc rụng trứng).',
        'Giữ vệ sinh vùng kín khô thoáng & nhớ an toàn khi gần gũi.',
      ],
      careMessages: [],
    },
    luteal: {
      title: 'Pha hoàng thể — Lắng nghe cảm xúc 🌙',
      summary: 'Cơ thể dễ giữ nước, thèm ăn, nổi mụn hoặc hơi nhạy cảm hơn bình thường.',
      tips: [
        'Giảm đồ quá mặn/ngọt để đỡ căng tức ngực & đầy bụng.',
        'Ghi lại tâm trạng mỗi ngày để tự hiểu nhịp sinh học của mình.',
      ],
      careMessages: [],
    },
    unknown: {
      title: 'Bắt đầu hành trình theo dõi chu kỳ 💗',
      summary: 'Chạm "Bắt đầu kỳ kinh" ở trên để app tự dự đoán chu kỳ, ngày rụng trứng và nhắc nhở cho em bé!',
      tips: [
        'Mọi ghi chép đều được đồng bộ tự động qua Google Sheets.',
        'Có thể tùy chỉnh quyền riêng tư những mục chia sẻ với Phúc bất cứ lúc nào.',
      ],
      careMessages: [],
    },
  };

  return { ...selfMap[info.phase], hasAbnormalDischarge };
}
