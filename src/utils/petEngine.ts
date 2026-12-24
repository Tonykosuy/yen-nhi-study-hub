import {
  PET_QUESTS,
  PET_STAGES,
  PET_TAP_MESSAGES,
  PET_UNLOCK_QUESTS,
  STARTER_UNLOCKED_ACTIVITIES,
  getActivityDef,
  getSpeciesMeta,
  getUnlockQuestDef,
  type PetQuestDef,
  type PetStageMeta,
  type PetUnlockQuestDef,
} from '../data/petCatalog';
import type {
  PetAccessoryId,
  PetActivityLog,
  PetDailyProgress,
  PetMoodKey,
  PetSceneId,
  PetStats,
  SharedPetState,
  UserRole,
} from '../types/study';

function clampStat(val: number): number {
  if (!Number.isFinite(val)) return 50;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function formatLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function yesterdayLocalKey(now = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() - 1);
  return formatLocalDateKey(d);
}

function actorLabel(role: UserRole): string {
  return role === 'phuc' ? 'Phúc' : 'Nhi';
}

export function xpForLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return 40 + (lv - 1) * 25;
}

export function getPetStageForLevel(level: number): PetStageMeta {
  let active = PET_STAGES[0];
  for (const stage of PET_STAGES) {
    if (level >= stage.minLevel) active = stage;
  }
  return active;
}

export function getPetLevelInfo(xp: number, adoptedAt: string, nowMs = Date.now()) {
  let remaining = Math.max(0, Math.floor(xp || 0));
  let level = 1;
  while (remaining >= xpForLevel(level) && level < 99) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  const xpForNext = xpForLevel(level);
  const progressPct = Math.min(100, Math.round((remaining / xpForNext) * 100));
  const stage = getPetStageForLevel(level);
  const stageIdx = PET_STAGES.findIndex((s) => s.id === stage.id);
  const nextStage = stageIdx >= 0 && stageIdx < PET_STAGES.length - 1 ? PET_STAGES[stageIdx + 1] : null;
  const adoptedMs = new Date(adoptedAt || nowMs).getTime();
  const ageDays = Math.max(1, Math.floor((nowMs - adoptedMs) / 86400000) + 1);
  return {
    level,
    xpInLevel: remaining,
    xpForNext,
    progressPct,
    stage,
    nextStage,
    ageDays,
  };
}

export function createDefaultDaily(dateKey: string): PetDailyProgress {
  return {
    date: dateKey,
    feedCount: 0,
    careCount: 0,
    studyCount: 0,
    outdoorCount: 0,
    totalCount: 0,
    actors: [],
    claimedQuestIds: [],
  };
}

export function createDefaultSharedPet(now = new Date()): SharedPetState {
  const iso = now.toISOString();
  const today = formatLocalDateKey(now);
  return {
    id: 'pet-phuc-nhi',
    name: 'Mochi',
    species: 'cat',
    adoptedAt: iso,
    xp: 0,
    coins: 40,
    stats: {
      hunger: 82,
      happiness: 85,
      hygiene: 88,
      energy: 90,
      intellect: 20,
      bond: 30,
    },
    lastDecayAt: iso,
    equippedAccessory: 'pink_bow',
    unlockedAccessories: ['none', 'pink_bow'],
    equippedScene: 'pastel_room',
    unlockedScenes: ['pastel_room', 'sakura_park'],
    careStreak: 0,
    lastCareDate: null,
    totalInteractions: 0,
    cooldowns: {},
    daily: createDefaultDaily(today),
    recentLogs: [],
    foodInventory: {
      eat_bento: 1,
      eat_cake: 1,
      drink_tea: 1,
    },
    unlockedActivities: [...STARTER_UNLOCKED_ACTIVITIES],
    claimedUnlockQuestIds: [],
    updatedAt: iso,
  };
}

export function isActivityUnlocked(pet: SharedPetState, activityId: string): boolean {
  const def = getActivityDef(activityId);
  if (!def) return false;
  if (!def.unlockQuestId) return true;
  if (STARTER_UNLOCKED_ACTIVITIES.includes(activityId)) return true;
  return (pet.unlockedActivities || []).includes(activityId);
}

export function getPantryCount(pet: SharedPetState, activityId: string): number {
  const inv = pet.foodInventory || {};
  return Math.max(0, Math.floor(Number(inv[activityId] || 0)));
}

export function normalizeDailyForDate(daily: PetDailyProgress | undefined, dateKey: string): PetDailyProgress {
  if (!daily || daily.date !== dateKey) return createDefaultDaily(dateKey);
  return {
    date: dateKey,
    feedCount: Number(daily.feedCount || 0),
    careCount: Number(daily.careCount || 0),
    studyCount: Number(daily.studyCount || 0),
    outdoorCount: Number(daily.outdoorCount || 0),
    totalCount: Number(daily.totalCount || 0),
    actors: Array.isArray(daily.actors) ? Array.from(new Set(daily.actors)) : [],
    claimedQuestIds: Array.isArray(daily.claimedQuestIds) ? Array.from(new Set(daily.claimedQuestIds)) : [],
  };
}

export function computeEffectivePetStats(pet: SharedPetState, nowMs = Date.now()): PetStats {
  const base = pet.stats || createDefaultSharedPet().stats;
  const lastMs = new Date(pet.lastDecayAt || pet.updatedAt || nowMs).getTime();
  const elapsedHours = Number.isFinite(lastMs) ? Math.max(0, (nowMs - lastMs) / 3600000) : 0;

  const decay = (val: number, ratePerHour: number) => {
    const safe = clampStat(val);
    if (safe <= 15) return safe;
    return Math.max(15, Math.round(safe - elapsedHours * ratePerHour));
  };

  return {
    hunger: decay(base.hunger, 3.2),
    hygiene: decay(base.hygiene, 2.0),
    energy: decay(base.energy, 2.2),
    happiness: decay(base.happiness, 1.8),
    intellect: clampStat(base.intellect),
    bond: clampStat(base.bond),
  };
}

export function getPetMood(stats: PetStats, activeAnim?: string | null): PetMoodKey {
  if (activeAnim === 'eat') return 'eating';
  if (activeAnim === 'bath') return 'bathing';
  if (activeAnim === 'sleep') return 'sleeping';
  if (activeAnim === 'study') return 'studying';
  if (activeAnim === 'love') return 'love';
  if (stats.hunger < 38) return 'hungry';
  if (stats.energy < 32) return 'tired';
  if (stats.hygiene < 35) return 'dirty';
  return 'happy';
}

export function getCooldownRemainingSec(
  pet: SharedPetState,
  key: string,
  cooldownSec: number,
  nowMs = Date.now()
): number {
  const lastIso = pet.cooldowns?.[key];
  if (!lastIso) return 0;
  const elapsedSec = (nowMs - new Date(lastIso).getTime()) / 1000;
  if (!Number.isFinite(elapsedSec) || elapsedSec >= cooldownSec) return 0;
  return Math.ceil(cooldownSec - elapsedSec);
}

export interface PetActionResult {
  ok: boolean;
  nextPet: SharedPetState;
  reactionText: string;
  xpGained: number;
  coinsGained: number;
  leveledUp: boolean;
  hatched: boolean;
  stageChanged: boolean;
  newLevel: number;
  cooldownRemainingSec?: number;
  lockedQuestId?: string;
  outOfStock?: boolean;
  error?: string;
}

function nextStreakInfo(pet: SharedPetState, todayKey: string, yesterday: string) {
  if (pet.lastCareDate === todayKey) {
    return { careStreak: Math.max(1, pet.careStreak || 1), lastCareDate: todayKey };
  }
  if (pet.lastCareDate === yesterday) {
    return { careStreak: (pet.careStreak || 0) + 1, lastCareDate: todayKey };
  }
  return { careStreak: 1, lastCareDate: todayKey };
}

export function applyPetActivity(
  pet: SharedPetState,
  activityId: string,
  actor: UserRole,
  nowIso = new Date().toISOString()
): PetActionResult {
  const def = getActivityDef(activityId);
  if (!def) {
    return {
      ok: false,
      nextPet: pet,
      reactionText: '',
      xpGained: 0,
      coinsGained: 0,
      leveledUp: false,
      hatched: false,
      stageChanged: false,
      newLevel: getPetLevelInfo(pet.xp, pet.adoptedAt).level,
      error: 'Không tìm thấy hoạt động này.',
    };
  }

  // Quest-gate check
  if (!isActivityUnlocked(pet, activityId)) {
    const q = def.unlockQuestId ? getUnlockQuestDef(def.unlockQuestId) : undefined;
    return {
      ok: false,
      nextPet: pet,
      reactionText: '',
      xpGained: 0,
      coinsGained: 0,
      leveledUp: false,
      hatched: false,
      stageChanged: false,
      newLevel: getPetLevelInfo(pet.xp, pet.adoptedAt).level,
      lockedQuestId: def.unlockQuestId,
      error: q
        ? `Cần hoàn thành nhiệm vụ «${q.title}» để mở khóa ${def.title}!`
        : 'Hoạt động này đang bị khóa — làm nhiệm vụ để mở khóa nhé!',
    };
  }

  // Pantry stock check for premium food items
  if (def.requiresPantry) {
    const stock = getPantryCount(pet, activityId);
    if (stock <= 0) {
      return {
        ok: false,
        nextPet: pet,
        reactionText: '',
        xpGained: 0,
        coinsGained: 0,
        leveledUp: false,
        hatched: false,
        stageChanged: false,
        newLevel: getPetLevelInfo(pet.xp, pet.adoptedAt).level,
        outOfStock: true,
        error: `Đã hết ${def.title} trong kho! Hoàn thành nhiệm vụ hằng ngày hoặc mua thêm bằng xu nhé.`,
      };
    }
  }

  const nowDate = new Date(nowIso);
  const nowMs = nowDate.getTime();
  const rem = getCooldownRemainingSec(pet, activityId, def.cooldownSec, nowMs);
  if (rem > 0) {
    return {
      ok: false,
      nextPet: pet,
      reactionText: '',
      xpGained: 0,
      coinsGained: 0,
      leveledUp: false,
      hatched: false,
      stageChanged: false,
      newLevel: getPetLevelInfo(pet.xp, pet.adoptedAt, nowMs).level,
      cooldownRemainingSec: rem,
      error: `Bé đang tận hưởng rồi, chờ thêm ${rem}s nha!`,
    };
  }

  const decayed = computeEffectivePetStats(pet, nowMs);
  const nextStats: PetStats = {
    hunger: clampStat(decayed.hunger + (def.effects.hunger || 0)),
    happiness: clampStat(decayed.happiness + (def.effects.happiness || 0)),
    hygiene: clampStat(decayed.hygiene + (def.effects.hygiene || 0)),
    energy: clampStat(decayed.energy + (def.effects.energy || 0)),
    intellect: clampStat(decayed.intellect + (def.effects.intellect || 0)),
    bond: clampStat(decayed.bond + (def.effects.bond || 0)),
  };

  const nextInventory: Record<string, number> = { ...(pet.foodInventory || {}) };
  if (def.requiresPantry) {
    nextInventory[activityId] = Math.max(0, getPantryCount(pet, activityId) - 1);
  }

  const species = getSpeciesMeta(pet.species);
  const isFavorite = species.favoriteActivityId === activityId;
  const xpGained = def.xp + (isFavorite ? 5 : 0);
  const coinsGained = def.coins + (isFavorite ? 3 : 0);

  const beforeInfo = getPetLevelInfo(pet.xp, pet.adoptedAt, nowMs);
  const nextXp = (pet.xp || 0) + xpGained;
  const afterInfo = getPetLevelInfo(nextXp, pet.adoptedAt, nowMs);

  const today = formatLocalDateKey(nowDate);
  const yest = yesterdayLocalKey(nowDate);
  const daily = normalizeDailyForDate(pet.daily, today);
  if (def.category === 'food') daily.feedCount += 1;
  if (def.category === 'care') daily.careCount += 1;
  if (def.category === 'study') daily.studyCount += 1;
  if (def.category === 'outdoor') daily.outdoorCount += 1;
  daily.totalCount += 1;
  if (!daily.actors.includes(actor)) daily.actors.push(actor);

  const streak = nextStreakInfo(pet, today, yest);
  const logEntry: PetActivityLog = {
    id: `pl-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    activityId: def.id,
    title: def.title,
    emoji: def.emoji,
    actor,
    xpGained,
    coinsGained,
    timestamp: nowIso,
  };

  const nextPet: SharedPetState = {
    ...pet,
    xp: nextXp,
    coins: (pet.coins || 0) + coinsGained,
    stats: nextStats,
    lastDecayAt: nowIso,
    careStreak: streak.careStreak,
    lastCareDate: streak.lastCareDate,
    totalInteractions: (pet.totalInteractions || 0) + 1,
    cooldowns: { ...(pet.cooldowns || {}), [activityId]: nowIso },
    daily,
    foodInventory: nextInventory,
    recentLogs: [logEntry, ...(pet.recentLogs || [])].slice(0, 30),
    updatedAt: nowIso,
  };

  const favSuffix = isFavorite ? ' (Món khoái khẩu! +5 XP)' : '';
  const reactionText =
    def.reactionTemplate.replace(/\{pet\}/g, pet.name).replace(/\{actor\}/g, actorLabel(actor)) +
    favSuffix;

  return {
    ok: true,
    nextPet,
    reactionText,
    xpGained,
    coinsGained,
    leveledUp: afterInfo.level > beforeInfo.level,
    hatched: beforeInfo.stage.id === 'egg' && afterInfo.stage.id !== 'egg',
    stageChanged: afterInfo.stage.id !== beforeInfo.stage.id,
    newLevel: afterInfo.level,
  };
}

export function applyTapPet(
  pet: SharedPetState,
  actor: UserRole,
  nowIso = new Date().toISOString()
): PetActionResult {
  const nowDate = new Date(nowIso);
  const nowMs = nowDate.getTime();
  const msgTemplate = PET_TAP_MESSAGES[Math.floor(Math.random() * PET_TAP_MESSAGES.length)];
  const speech = msgTemplate.replace(/\{actor\}/g, actorLabel(actor));

  const rem = getCooldownRemainingSec(pet, '__tap__', 5, nowMs);
  if (rem > 0) {
    return {
      ok: true,
      nextPet: pet,
      reactionText: speech,
      xpGained: 0,
      coinsGained: 0,
      leveledUp: false,
      hatched: false,
      stageChanged: false,
      newLevel: getPetLevelInfo(pet.xp, pet.adoptedAt, nowMs).level,
      cooldownRemainingSec: rem,
    };
  }

  const decayed = computeEffectivePetStats(pet, nowMs);
  const nextStats: PetStats = {
    ...decayed,
    happiness: clampStat(decayed.happiness + 2),
    bond: clampStat(decayed.bond + 2),
  };

  const beforeInfo = getPetLevelInfo(pet.xp, pet.adoptedAt, nowMs);
  const nextXp = (pet.xp || 0) + 3;
  const afterInfo = getPetLevelInfo(nextXp, pet.adoptedAt, nowMs);

  const today = formatLocalDateKey(nowDate);
  const daily = normalizeDailyForDate(pet.daily, today);
  if (!daily.actors.includes(actor)) daily.actors.push(actor);
  const streak = nextStreakInfo(pet, today, yesterdayLocalKey(nowDate));

  const nextPet: SharedPetState = {
    ...pet,
    xp: nextXp,
    coins: (pet.coins || 0) + 1,
    stats: nextStats,
    lastDecayAt: nowIso,
    careStreak: streak.careStreak,
    lastCareDate: streak.lastCareDate,
    totalInteractions: (pet.totalInteractions || 0) + 1,
    cooldowns: { ...(pet.cooldowns || {}), __tap__: nowIso },
    daily,
    updatedAt: nowIso,
  };

  return {
    ok: true,
    nextPet,
    reactionText: speech,
    xpGained: 3,
    coinsGained: 1,
    leveledUp: afterInfo.level > beforeInfo.level,
    hatched: beforeInfo.stage.id === 'egg' && afterInfo.stage.id !== 'egg',
    stageChanged: afterInfo.stage.id !== beforeInfo.stage.id,
    newLevel: afterInfo.level,
  };
}

export interface CrossAppQuestContext {
  hasMoodToday: boolean;
  studyMinutesToday: number;
  quizAttemptsToday: number;
  completedLessonsCount: number;
  waterMlToday: number;
  hasSleepToday: boolean;
  bothActiveToday: boolean;
}

export interface UnlockQuestStatus {
  def: PetUnlockQuestDef;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export function getCrossAppUnlockQuestProgress(
  pet: SharedPetState,
  ctx: CrossAppQuestContext
): UnlockQuestStatus[] {
  const claimedIds = pet.claimedUnlockQuestIds || [];
  return PET_UNLOCK_QUESTS.map((def) => {
    let progress = 0;
    switch (def.metric) {
      case 'mood':
        progress = ctx.hasMoodToday ? 1 : 0;
        break;
      case 'study':
        progress =
          ctx.studyMinutesToday >= 10 || ctx.quizAttemptsToday > 0 || ctx.completedLessonsCount > 0
            ? 1
            : 0;
        break;
      case 'water':
        progress = Math.min(def.target, Math.max(0, Math.round(ctx.waterMlToday)));
        break;
      case 'sleep':
        progress = ctx.hasSleepToday ? 1 : 0;
        break;
      case 'coop':
        progress = ctx.bothActiveToday ? 2 : 1;
        break;
    }
    const completed = progress >= def.target;
    return {
      def,
      progress,
      completed,
      claimed: claimedIds.includes(def.id),
    };
  });
}

export function claimUnlockQuest(
  pet: SharedPetState,
  questId: string,
  ctx: CrossAppQuestContext,
  nowIso = new Date().toISOString()
): {
  ok: boolean;
  nextPet: SharedPetState;
  xpReward: number;
  coinReward: number;
  lovePointsReward: number;
  unlockedTitles: string[];
  foodRewards: Record<string, number>;
  error?: string;
} {
  const status = getCrossAppUnlockQuestProgress(pet, ctx).find((q) => q.def.id === questId);
  if (!status) {
    return {
      ok: false,
      nextPet: pet,
      xpReward: 0,
      coinReward: 0,
      lovePointsReward: 0,
      unlockedTitles: [],
      foodRewards: {},
      error: 'Không tìm thấy nhiệm vụ mở khóa này.',
    };
  }
  if (status.claimed) {
    return {
      ok: false,
      nextPet: pet,
      xpReward: 0,
      coinReward: 0,
      lovePointsReward: 0,
      unlockedTitles: [],
      foodRewards: {},
      error: 'Bạn đã mở khóa nhiệm vụ này rồi!',
    };
  }
  if (!status.completed) {
    return {
      ok: false,
      nextPet: pet,
      xpReward: 0,
      coinReward: 0,
      lovePointsReward: 0,
      unlockedTitles: [],
      foodRewards: {},
      error: `Chưa hoàn thành yêu cầu: ${status.def.title}`,
    };
  }

  const nextUnlocked = Array.from(
    new Set([
      ...STARTER_UNLOCKED_ACTIVITIES,
      ...(pet.unlockedActivities || []),
      ...status.def.unlockActivityIds,
    ])
  );
  const nextClaimed = Array.from(new Set([...(pet.claimedUnlockQuestIds || []), questId]));
  const nextInv: Record<string, number> = { ...(pet.foodInventory || {}) };
  for (const [fid, qty] of Object.entries(status.def.foodRewards)) {
    nextInv[fid] = getPantryCount(pet, fid) + qty;
  }

  const unlockedTitles = status.def.unlockActivityIds.map(
    (aid) => getActivityDef(aid)?.title || aid
  );

  const nextPet: SharedPetState = {
    ...pet,
    xp: (pet.xp || 0) + status.def.xpReward,
    coins: (pet.coins || 0) + status.def.coinReward,
    unlockedActivities: nextUnlocked,
    claimedUnlockQuestIds: nextClaimed,
    foodInventory: nextInv,
    recentLogs: [
      {
        id: `puq-${Date.now().toString(36)}`,
        activityId: `unlock:${questId}`,
        title: `Mở khóa: ${status.def.title}`,
        emoji: status.def.emoji,
        actor: 'nhi' as UserRole,
        xpGained: status.def.xpReward,
        coinsGained: status.def.coinReward,
        timestamp: nowIso,
      },
      ...(pet.recentLogs || []),
    ].slice(0, 30),
    updatedAt: nowIso,
  };

  return {
    ok: true,
    nextPet,
    xpReward: status.def.xpReward,
    coinReward: status.def.coinReward,
    lovePointsReward: status.def.lovePointsReward,
    unlockedTitles,
    foodRewards: status.def.foodRewards,
  };
}

export function buyPantryFood(
  pet: SharedPetState,
  activityId: string,
  nowIso = new Date().toISOString()
): { ok: boolean; nextPet: SharedPetState; message: string } {
  const def = getActivityDef(activityId);
  if (!def || !def.requiresPantry || !def.pantryBuyCost) {
    return { ok: false, nextPet: pet, message: 'Món này không cần mua thêm trong kho.' };
  }
  if (!isActivityUnlocked(pet, activityId)) {
    return { ok: false, nextPet: pet, message: `Hãy làm nhiệm vụ để mở khóa ${def.title} trước nhé!` };
  }
  if ((pet.coins || 0) < def.pantryBuyCost) {
    return {
      ok: false,
      nextPet: pet,
      message: `Cần ${def.pantryBuyCost} xu sao (hiện có ${pet.coins} xu).`,
    };
  }
  const nextInv: Record<string, number> = { ...(pet.foodInventory || {}) };
  nextInv[activityId] = getPantryCount(pet, activityId) + 1;
  return {
    ok: true,
    nextPet: {
      ...pet,
      coins: pet.coins - def.pantryBuyCost,
      foodInventory: nextInv,
      updatedAt: nowIso,
    },
    message: `Đã mua thêm 1 ${def.emoji} ${def.title} vào kho!`,
  };
}

export interface PetQuestStatus {
  def: PetQuestDef;
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export function getPetQuestProgress(pet: SharedPetState, todayStr: string): PetQuestStatus[] {
  const daily = normalizeDailyForDate(pet.daily, todayStr);
  return PET_QUESTS.map((def) => {
    let progress = 0;
    switch (def.metric) {
      case 'feed':
        progress = daily.feedCount;
        break;
      case 'care':
        progress = daily.careCount;
        break;
      case 'study':
        progress = daily.studyCount;
        break;
      case 'outdoor':
        progress = daily.outdoorCount;
        break;
      case 'total':
        progress = daily.totalCount;
        break;
      case 'coop':
        progress = daily.actors.length;
        break;
    }
    return {
      def,
      progress: Math.min(def.target, progress),
      completed: progress >= def.target,
      claimed: daily.claimedQuestIds.includes(def.id),
    };
  });
}

export function claimPetQuest(
  pet: SharedPetState,
  questId: string,
  todayStr: string,
  nowIso = new Date().toISOString()
): {
  ok: boolean;
  nextPet: SharedPetState;
  xpReward: number;
  coinReward: number;
  lovePointsReward: number;
  foodRewards: Record<string, number>;
  error?: string;
} {
  const status = getPetQuestProgress(pet, todayStr).find((q) => q.def.id === questId);
  if (!status) {
    return { ok: false, nextPet: pet, xpReward: 0, coinReward: 0, lovePointsReward: 0, foodRewards: {}, error: 'Nhiệm vụ không tồn tại.' };
  }
  if (!status.completed) {
    return { ok: false, nextPet: pet, xpReward: 0, coinReward: 0, lovePointsReward: 0, foodRewards: {}, error: 'Chưa đủ điều kiện nhận thưởng.' };
  }
  if (status.claimed) {
    return { ok: false, nextPet: pet, xpReward: 0, coinReward: 0, lovePointsReward: 0, foodRewards: {}, error: 'Đã nhận thưởng hôm nay rồi.' };
  }

  const daily = normalizeDailyForDate(pet.daily, todayStr);
  daily.claimedQuestIds = [...daily.claimedQuestIds, questId];
  const nextInv: Record<string, number> = { ...(pet.foodInventory || {}) };
  const foodRewards = status.def.foodRewards || {};
  for (const [fid, qty] of Object.entries(foodRewards)) {
    nextInv[fid] = getPantryCount(pet, fid) + qty;
  }

  const nextPet: SharedPetState = {
    ...pet,
    xp: (pet.xp || 0) + status.def.xpReward,
    coins: (pet.coins || 0) + status.def.coinReward,
    daily,
    foodInventory: nextInv,
    recentLogs: [
      {
        id: `pq-${Date.now().toString(36)}`,
        activityId: `quest:${questId}`,
        title: `Hoàn thành: ${status.def.title}`,
        emoji: status.def.emoji,
        actor: daily.actors[daily.actors.length - 1] || 'nhi',
        xpGained: status.def.xpReward,
        coinsGained: status.def.coinReward,
        timestamp: nowIso,
      },
      ...(pet.recentLogs || []),
    ].slice(0, 30),
    updatedAt: nowIso,
  };

  return {
    ok: true,
    nextPet,
    xpReward: status.def.xpReward,
    coinReward: status.def.coinReward,
    lovePointsReward: status.def.lovePointsReward,
    foodRewards,
  };
}

export function mergeSharedPet(
  remote?: SharedPetState | null,
  local?: SharedPetState | null
): SharedPetState {
  if (!remote && !local) return createDefaultSharedPet();
  if (remote && !local) {
    const def = createDefaultSharedPet();
    return {
      ...def,
      ...remote,
      foodInventory: remote.foodInventory ?? def.foodInventory,
      unlockedActivities: Array.from(
        new Set([...STARTER_UNLOCKED_ACTIVITIES, ...(remote.unlockedActivities || [])])
      ),
      claimedUnlockQuestIds: remote.claimedUnlockQuestIds || [],
    };
  }
  if (!remote && local) {
    const def = createDefaultSharedPet();
    return {
      ...def,
      ...local,
      foodInventory: local.foodInventory ?? def.foodInventory,
      unlockedActivities: Array.from(
        new Set([...STARTER_UNLOCKED_ACTIVITIES, ...(local.unlockedActivities || [])])
      ),
      claimedUnlockQuestIds: local.claimedUnlockQuestIds || [],
    };
  }

  const r = remote!;
  const l = local!;
  const newer = (l.updatedAt || '') >= (r.updatedAt || '') ? l : r;
  const older = newer === l ? r : l;

  const unlockedAccessories = Array.from(
    new Set<PetAccessoryId>([
      'none',
      'pink_bow',
      ...(r.unlockedAccessories || []),
      ...(l.unlockedAccessories || []),
    ])
  );
  const unlockedScenes = Array.from(
    new Set<PetSceneId>([
      'pastel_room',
      'sakura_park',
      ...(r.unlockedScenes || []),
      ...(l.unlockedScenes || []),
    ])
  );
  const unlockedActivities = Array.from(
    new Set<string>([
      ...STARTER_UNLOCKED_ACTIVITIES,
      ...(r.unlockedActivities || []),
      ...(l.unlockedActivities || []),
    ])
  );
  const claimedUnlockQuestIds = Array.from(
    new Set<string>([...(r.claimedUnlockQuestIds || []), ...(l.claimedUnlockQuestIds || [])])
  );

  // Merge food inventory: if exact same timestamp take max per item, else newer wins
  let foodInventory: Record<string, number> = { eat_bento: 1, eat_cake: 1, drink_tea: 1 };
  if ((r.updatedAt || '') === (l.updatedAt || '')) {
    const keys = new Set([
      ...Object.keys(r.foodInventory || {}),
      ...Object.keys(l.foodInventory || {}),
    ]);
    for (const k of keys) {
      foodInventory[k] = Math.max(
        Number(r.foodInventory?.[k] || 0),
        Number(l.foodInventory?.[k] || 0)
      );
    }
  } else {
    foodInventory = {
      ...(older.foodInventory || {}),
      ...(newer.foodInventory || {}),
    };
  }

  // Merge logs deduplicated by id
  const logMap = new Map<string, PetActivityLog>();
  for (const item of [...(r.recentLogs || []), ...(l.recentLogs || [])]) {
    if (item && item.id) logMap.set(item.id, item);
  }
  const recentLogs = Array.from(logMap.values())
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, 30);

  // Merge daily progress for the newest day
  const rDate = r.daily?.date || '';
  const lDate = l.daily?.date || '';
  let daily: PetDailyProgress;
  if (rDate === lDate && rDate) {
    daily = {
      date: rDate,
      feedCount: Math.max(r.daily.feedCount || 0, l.daily.feedCount || 0),
      careCount: Math.max(r.daily.careCount || 0, l.daily.careCount || 0),
      studyCount: Math.max(r.daily.studyCount || 0, l.daily.studyCount || 0),
      outdoorCount: Math.max(r.daily.outdoorCount || 0, l.daily.outdoorCount || 0),
      totalCount: Math.max(r.daily.totalCount || 0, l.daily.totalCount || 0),
      actors: Array.from(new Set([...(r.daily.actors || []), ...(l.daily.actors || [])])),
      claimedQuestIds: Array.from(
        new Set([...(r.daily.claimedQuestIds || []), ...(l.daily.claimedQuestIds || [])])
      ),
    };
  } else {
    daily = lDate >= rDate ? l.daily : r.daily;
  }

  const cooldowns: Record<string, string> = { ...(older.cooldowns || {}) };
  for (const [k, v] of Object.entries(newer.cooldowns || {})) {
    if (!cooldowns[k] || v > cooldowns[k]) cooldowns[k] = v;
  }

  const adoptedAt =
    (r.adoptedAt || '') && (l.adoptedAt || '')
      ? r.adoptedAt < l.adoptedAt
        ? r.adoptedAt
        : l.adoptedAt
      : newer.adoptedAt || older.adoptedAt;

  return {
    ...older,
    ...newer,
    id: newer.id || older.id || 'pet-phuc-nhi',
    adoptedAt,
    xp: Math.max(r.xp || 0, l.xp || 0),
    coins: Math.max(0, newer.coins ?? older.coins ?? 40),
    careStreak: Math.max(r.careStreak || 0, l.careStreak || 0),
    lastCareDate:
      (l.lastCareDate || '') >= (r.lastCareDate || '') ? l.lastCareDate : r.lastCareDate,
    totalInteractions: Math.max(r.totalInteractions || 0, l.totalInteractions || 0),
    stats: newer.stats || older.stats,
    unlockedAccessories,
    unlockedScenes,
    unlockedActivities,
    claimedUnlockQuestIds,
    foodInventory,
    cooldowns,
    daily,
    recentLogs,
  };
}
