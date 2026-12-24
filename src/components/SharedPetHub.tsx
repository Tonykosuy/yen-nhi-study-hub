import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Edit3,
  Flame,
  Gamepad2,
  Heart,
  History,
  Lock,
  Palette,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  PET_ACCESSORIES,
  PET_ACTIVITIES,
  PET_CATEGORY_META,
  PET_SCENES,
  PET_SPECIES,
  PET_STAGES,
  getActivityDef,
  getSpeciesMeta,
} from '../data/petCatalog';
import {
  computeEffectivePetStats,
  formatLocalDateKey,
  getCooldownRemainingSec,
  getPetLevelInfo,
  getPetMood,
  getPetQuestProgress,
  type PetActionResult,
} from '../utils/petEngine';
import { fireConfetti } from '../utils/confetti';
import { PetSceneBackground } from './PetSceneBackground';
import { PetSprite } from './PetSprite';
import type {
  PetAccessoryId,
  PetActivityCategory,
  PetAnimType,
  PetSceneId,
  PetSpeciesId,
  SharedPetState,
  UserRole,
} from '../types/study';

interface SharedPetHubProps {
  pet: SharedPetState;
  role: UserRole;
  liteMode?: boolean;
  onPerformActivity: (activityId: string) => PetActionResult;
  onTapPet: () => PetActionResult;
  onClaimQuest: (questId: string) => {
    ok: boolean;
    xpReward: number;
    coinReward: number;
    lovePointsReward: number;
    error?: string;
  };
  onUpdateProfile: (patch: { name?: string; species?: PetSpeciesId }) => void;
  onEquipOrBuyAccessory: (id: PetAccessoryId) => { ok: boolean; message: string };
  onEquipOrBuyScene: (id: PetSceneId) => { ok: boolean; message: string };
}

type PetSubTab = 'actions' | 'quests' | 'customize' | 'logs';

const STAT_BAR_META: {
  key: keyof SharedPetState['stats'];
  label: string;
  emoji: string;
  barClass: string;
}[] = [
  { key: 'hunger', label: 'Độ no', emoji: '🍙', barClass: 'bg-amber-400' },
  { key: 'happiness', label: 'Hạnh phúc', emoji: '😊', barClass: 'bg-pink-400' },
  { key: 'hygiene', label: 'Sạch sẽ', emoji: '🫧', barClass: 'bg-sky-400' },
  { key: 'energy', label: 'Năng lượng', emoji: '⚡', barClass: 'bg-emerald-400' },
  { key: 'intellect', label: 'Trí tuệ', emoji: '🧠', barClass: 'bg-violet-400' },
  { key: 'bond', label: 'Gắn kết', emoji: '💞', barClass: 'bg-rose-400' },
];

const QUICK_TAMA_IDS = [
  'eat_bento',
  'drink_milk',
  'bubble_bath',
  'pet_head',
  'go_school',
  'park_walk',
  'tuck_sleep',
  'couple_gift',
];

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
}

function formatEffectsText(effects: Partial<SharedPetState['stats']>): string {
  const labelMap: Record<keyof SharedPetState['stats'], string> = {
    hunger: 'No',
    happiness: 'Vui',
    hygiene: 'Sạch',
    energy: 'Sức',
    intellect: 'Trí',
    bond: 'Yêu',
  };
  return Object.entries(effects)
    .filter(([, v]) => typeof v === 'number' && v !== 0)
    .map(([k, v]) => `${labelMap[k as keyof SharedPetState['stats']]} ${v! > 0 ? `+${v}` : v}`)
    .join(' • ');
}

export const SharedPetHub = memo(function SharedPetHub({
  pet,
  role,
  liteMode = false,
  onPerformActivity,
  onTapPet,
  onClaimQuest,
  onUpdateProfile,
  onEquipOrBuyAccessory,
  onEquipOrBuyScene,
}: SharedPetHubProps) {
  const [subTab, setSubTab] = useState<PetSubTab>('actions');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PetActivityCategory>('all');
  const [pocketMode, setPocketMode] = useState(false);
  const [tamaIndex, setTamaIndex] = useState(0);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(pet.name);

  const [speech, setSpeech] = useState<string>(
    `Chào ${role === 'phuc' ? 'Phúc' : 'Nhi'}! Bấm vào bé hoặc chọn hoạt động bên dưới nha!`
  );
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [activeAnim, setActiveAnim] = useState<PetAnimType | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const animTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Recompute lazy stat decay once every 60s (zero idle churn!)
  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    setNameDraft(pet.name);
  }, [pet.name]);

  useEffect(() => {
    return () => {
      if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (ok: boolean, text: string) => {
    setToast({ ok, text });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  const triggerAnim = (anim: PetAnimType, durationMs = 2000) => {
    setActiveAnim(anim);
    if (animTimerRef.current) window.clearTimeout(animTimerRef.current);
    animTimerRef.current = window.setTimeout(() => setActiveAnim(null), durationMs);
  };

  const speciesMeta = getSpeciesMeta(pet.species);
  const effectiveStats = useMemo(() => computeEffectivePetStats(pet, nowMs), [pet, nowMs]);
  const levelInfo = useMemo(
    () => getPetLevelInfo(pet.xp, pet.adoptedAt, nowMs),
    [pet.xp, pet.adoptedAt, nowMs]
  );
  const mood = useMemo(() => getPetMood(effectiveStats, activeAnim), [effectiveStats, activeAnim]);
  const todayStr = formatLocalDateKey(new Date(nowMs));
  const quests = useMemo(() => getPetQuestProgress(pet, todayStr), [pet, todayStr]);
  const claimableCount = quests.filter((q) => q.completed && !q.claimed).length;
  const bothCaredToday =
    pet.daily?.date === todayStr &&
    (pet.daily.actors || []).includes('nhi') &&
    (pet.daily.actors || []).includes('phuc');

  const needHint = useMemo(() => {
    if (effectiveStats.hunger < 40) return { text: 'Bé đang hơi đói bụng nè, cho bé ăn nha!', activityId: 'eat_bento' };
    if (effectiveStats.hygiene < 40) return { text: 'Bé hơi bẩn rồi, tắm bọt xà phòng cho bé nhé!', activityId: 'bubble_bath' };
    if (effectiveStats.energy < 35) return { text: 'Bé buồn ngủ quá rồi, đắp chăn cho bé nghỉ nào!', activityId: 'tuck_sleep' };
    if (effectiveStats.happiness < 45) return { text: 'Bé nhớ hai đứa quá, vuốt ve hoặc chơi bóng nha!', activityId: 'warm_hug' };
    return null;
  }, [effectiveStats]);

  const filteredActivities = useMemo(() => {
    if (categoryFilter === 'all') return PET_ACTIVITIES;
    return PET_ACTIVITIES.filter((a) => a.category === categoryFilter);
  }, [categoryFilter]);

  const handleRunActivity = (activityId: string) => {
    const def = getActivityDef(activityId);
    const res = onPerformActivity(activityId);
    setNowMs(Date.now());
    if (!res.ok) {
      showToast(false, res.error || 'Chưa thực hiện được hoạt động này.');
      return;
    }
    setSpeech(res.reactionText);
    if (def) triggerAnim(def.animType, 2200);

    if (res.hatched) {
      showToast(true, `Trứng nở rồi! Chào mừng ${pet.name} chào đời (+${res.xpGained} XP, +${res.coinsGained} xu)`);
      fireConfetti({ particleCount: 70, spread: 70, origin: { y: 0.5 } });
    } else if (res.stageChanged) {
      showToast(true, `Tiến hóa lên giai đoạn mới! Cấp ${res.newLevel} (+${res.xpGained} XP)`);
      fireConfetti({ particleCount: 65, spread: 65, origin: { y: 0.5 } });
    } else if (res.leveledUp) {
      showToast(true, `Lên cấp ${res.newLevel}! +${res.xpGained} XP • +${res.coinsGained} xu`);
      fireConfetti({ particleCount: 45, spread: 55, origin: { y: 0.55 } });
    } else {
      showToast(true, `+${res.xpGained} XP • +${res.coinsGained} xu sao`);
    }
  };

  const handleTap = () => {
    const res = onTapPet();
    setNowMs(Date.now());
    setSpeech(res.reactionText);
    triggerAnim('love', 1400);
    if (res.xpGained > 0) {
      showToast(true, `Vuốt ve ${pet.name}! +${res.xpGained} XP • +${res.coinsGained} xu`);
    }
  };

  const handleSaveName = () => {
    const clean = nameDraft.trim().slice(0, 22);
    if (clean) {
      onUpdateProfile({ name: clean });
      showToast(true, `Đã đổi tên bé thành ${clean}!`);
    }
    setEditingName(false);
  };

  const selectedTamaDef = getActivityDef(QUICK_TAMA_IDS[tamaIndex % QUICK_TAMA_IDS.length]) || PET_ACTIVITIES[0];

  return (
    <div className="space-y-5 pb-28 lg:pb-12">
      {/* Header Summary Card */}
      <section className="cute-card p-4 sm:p-6 bg-gradient-to-br from-white via-pink-50/75 to-amber-50/60 border-pink-200 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {editingName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSaveName();
                  }}
                  className="inline-flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    maxLength={22}
                    autoFocus
                    className="px-3 py-1 rounded-xl border-2 border-pink-300 bg-white text-sm font-bold text-rose-900 focus:outline-none w-40"
                  />
                  <button
                    type="submit"
                    className="cute-btn px-2.5 py-1 rounded-xl bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <>
                  <h1 className="font-display text-2xl font-bold text-rose-900 flex items-center gap-2">
                    <span>{pet.name}</span>
                    <button
                      type="button"
                      onClick={() => setEditingName(true)}
                      className="text-rose-400 hover:text-rose-600 cursor-pointer"
                      title="Đổi tên thú cưng"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </h1>
                </>
              )}

              <span className="text-[11px] font-bold bg-pink-100 text-pink-700 px-2.5 py-0.5 rounded-full">
                {speciesMeta.emoji} {speciesMeta.name}
              </span>
              <span className="text-[11px] font-bold bg-violet-100 text-violet-700 px-2.5 py-0.5 rounded-full">
                {levelInfo.stage.emoji} {levelInfo.stage.title}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-rose-700/85">
              <span>Ngày thứ {levelInfo.ageDays}</span>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                Chuỗi chăm {pet.careStreak} ngày
              </span>
              <span className="inline-flex items-center gap-1 text-amber-700">
                <Coins className="w-3.5 h-3.5 text-amber-500" />
                <strong>{pet.coins}</strong> Xu sao
              </span>
              <span>
                {bothCaredToday
                  ? 'Cả Phúc & Nhi đều đã chăm hôm nay!'
                  : `Hôm nay: ${pet.daily?.date === todayStr && pet.daily.actors.includes('nhi') ? 'Nhi xong' : 'Chờ Nhi'} • ${pet.daily?.date === todayStr && pet.daily.actors.includes('phuc') ? 'Phúc xong' : 'Chờ Phúc'}`}
              </span>
            </div>
          </div>

          {/* Mode Toggle: Diorama vs Classic Tamagotchi Pocket */}
          <button
            type="button"
            onClick={() => setPocketMode((v) => !v)}
            className={`cute-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer shrink-0 ${
              pocketMode
                ? 'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white border-violet-500 shadow-sm'
                : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            {pocketMode ? 'Chế độ Toàn cảnh' : 'Máy Tamagotchi'}
          </button>
        </div>

        {/* Level & XP Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-rose-800">
            <span>
              Cấp {levelInfo.level} • {levelInfo.xpInLevel}/{levelInfo.xpForNext} XP
            </span>
            <span className="text-rose-500">
              {levelInfo.nextStage
                ? `Mốc tiếp: ${levelInfo.nextStage.title} (Lv.${levelInfo.nextStage.minLevel})`
                : 'Đã đạt cấp Linh Thú tối đa!'}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-pink-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-amber-400 transition-all duration-300"
              style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
            />
          </div>
        </div>

        {/* Live Feedback Toast */}
        {toast && (
          <div
            className={`rounded-2xl px-4 py-2 text-xs font-bold border ${
              toast.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Pet Stage */}
        {!pocketMode ? (
          <PetSceneBackground sceneId={pet.equippedScene} activeAnim={activeAnim} liteMode={liteMode}>
            {/* Speech Bubble */}
            <div className="max-w-[90%] sm:max-w-md mb-1 bg-white/95 border-2 border-pink-200 rounded-2xl px-3.5 py-2 text-xs font-semibold text-rose-900 shadow-sm text-center">
              {speech}
            </div>
            <button
              type="button"
              onClick={handleTap}
              className="cursor-pointer focus:outline-none active:scale-95 transition-transform"
              title="Bấm vào bé để vuốt ve!"
            >
              <PetSprite
                species={pet.species}
                stage={levelInfo.stage.id}
                level={levelInfo.level}
                mood={mood}
                accessory={pet.equippedAccessory}
                anim={activeAnim}
                size="lg"
                liteMode={liteMode}
              />
            </button>
          </PetSceneBackground>
        ) : (
          /* Classic Handheld Tamagotchi Shell */
          <div className="flex flex-col items-center py-2">
            <div className="w-7 h-5 rounded-t-full border-4 border-b-0 border-pink-300 mb-[-4px]" />
            <div className="w-full max-w-[320px] rounded-[46%_46%_42%_42%/38%_38%_30%_30%] bg-gradient-to-b from-pink-200 via-rose-200 to-fuchsia-200 border-4 border-pink-300 shadow-xl px-6 pt-6 pb-7 flex flex-col items-center gap-3">
              <div className="font-display font-bold text-[11px] tracking-widest uppercase text-rose-800">
                Phúc &amp; Nhi Pocket • Lv.{levelInfo.level}
              </div>

              {/* Recessed LCD Screen */}
              <div className="w-full rounded-2xl bg-[#dce9d5] border-4 border-rose-300/90 shadow-inner p-2.5 flex flex-col items-center gap-1.5">
                <div className="w-full flex items-center justify-between text-[10px] font-bold text-slate-700 font-mono">
                  <span>NO:{effectiveStats.hunger}</span>
                  <span>VUI:{effectiveStats.happiness}</span>
                  <span>SẠCH:{effectiveStats.hygiene}</span>
                </div>
                <button
                  type="button"
                  onClick={handleTap}
                  className="cursor-pointer focus:outline-none"
                  title="Vuốt ve bé!"
                >
                  <PetSprite
                    species={pet.species}
                    stage={levelInfo.stage.id}
                    level={levelInfo.level}
                    mood={mood}
                    accessory={pet.equippedAccessory}
                    anim={activeAnim}
                    size="md"
                    liteMode={liteMode}
                  />
                </button>
                <div className="w-full text-center text-[10px] font-bold text-slate-700 truncate">
                  {selectedTamaDef.emoji} {selectedTamaDef.title}
                </div>
              </div>

              <div className="text-[11px] font-semibold text-rose-900 text-center min-h-[2.2em] px-2">
                {speech}
              </div>

              {/* 3 Physical Buttons A / B / C */}
              <div className="grid grid-cols-3 gap-5 pt-1">
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTamaIndex((i) => (i + 1) % QUICK_TAMA_IDS.length)}
                    className="cute-btn w-11 h-11 rounded-full bg-white border-2 border-rose-300 shadow-md font-display font-bold text-rose-700 text-xs cursor-pointer"
                  >
                    A
                  </button>
                  <span className="text-[9px] font-bold text-rose-800">Chọn</span>
                </div>
                <div className="flex flex-col items-center gap-1 translate-y-2">
                  <button
                    type="button"
                    onClick={() => handleRunActivity(selectedTamaDef.id)}
                    className="cute-btn w-11 h-11 rounded-full bg-amber-300 border-2 border-amber-500 shadow-md font-display font-bold text-amber-950 text-xs cursor-pointer"
                  >
                    B
                  </button>
                  <span className="text-[9px] font-bold text-rose-800">Làm</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    onClick={handleTap}
                    className="cute-btn w-11 h-11 rounded-full bg-pink-400 border-2 border-rose-500 shadow-md font-display font-bold text-white text-xs cursor-pointer"
                  >
                    C
                  </button>
                  <span className="text-[9px] font-bold text-rose-800">Vuốt</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Smart Need Hint */}
        {needHint && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-amber-900">
            <span>{needHint.text}</span>
            <button
              type="button"
              onClick={() => handleRunActivity(needHint.activityId)}
              className="cute-btn px-3 py-1 rounded-full bg-amber-500 text-white font-bold cursor-pointer"
            >
              Chăm ngay
            </button>
          </div>
        )}

        {/* 6 Stat Bars */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {STAT_BAR_META.map((st) => {
            const val = effectiveStats[st.key];
            return (
              <div
                key={st.key}
                className="bg-white/90 border border-pink-100 rounded-2xl px-3 py-2 space-y-1"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-rose-900">
                  <span>
                    {st.emoji} {st.label}
                  </span>
                  <span>{val}%</span>
                </div>
                <div className="h-2 rounded-full bg-rose-100/70 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${st.barClass} transition-all duration-300`}
                    style={{ width: `${Math.max(3, val)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'actions', label: `Hoạt động (${PET_ACTIVITIES.length})`, icon: Sparkles },
            {
              id: 'quests',
              label: `Nhiệm vụ & Trưởng thành${claimableCount > 0 ? ` (${claimableCount})` : ''}`,
              icon: Trophy,
            },
            { id: 'customize', label: 'Chọn thú & Khung cảnh', icon: Palette },
            { id: 'logs', label: `Nhật ký chung (${pet.recentLogs.length})`, icon: History },
          ] as { id: PetSubTab; label: string; icon: typeof Sparkles }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`cute-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white border-pink-400 shadow-sm'
                  : 'bg-white text-rose-800 border-pink-200 hover:bg-pink-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: 24 ACTIVITIES */}
      {subTab === 'actions' && (
        <section className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`cute-btn px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
              }`}
            >
              Tất cả ({PET_ACTIVITIES.length})
            </button>
            {(Object.keys(PET_CATEGORY_META) as PetActivityCategory[]).map((cat) => {
              const cm = PET_CATEGORY_META[cat];
              const count = PET_ACTIVITIES.filter((a) => a.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`cute-btn px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-white text-rose-700 border-pink-200 hover:bg-pink-50'
                  }`}
                >
                  {cm.emoji} {cm.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 cv-auto">
            {filteredActivities.map((act) => {
              const remSec = getCooldownRemainingSec(pet, act.id, act.cooldownSec, nowMs);
              const isFavorite = speciesMeta.favoriteActivityId === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleRunActivity(act.id)}
                  className={`cute-btn text-left p-4 rounded-2xl border-2 transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                    remSec > 0
                      ? 'bg-rose-50/50 border-pink-100 opacity-80'
                      : 'bg-white border-pink-100 hover:border-pink-300 shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-pink-50 border border-pink-100 flex items-center justify-center text-xl shrink-0">
                      {act.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display font-bold text-sm text-rose-900">
                          {act.title}
                        </span>
                        {isFavorite && (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">
                            Ưa thích
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-rose-600/85 mt-0.5">{act.shortDesc}</p>
                    </div>
                  </div>
                  <div className="text-[10px] font-semibold text-slate-600">
                    {formatEffectsText(act.effects)}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold pt-1 border-t border-pink-50">
                    <span className="text-emerald-700">
                      +{act.xp + (isFavorite ? 5 : 0)} XP • +{act.coins + (isFavorite ? 3 : 0)} xu
                    </span>
                    <span className={remSec > 0 ? 'text-amber-600' : 'text-rose-500'}>
                      {remSec > 0 ? `Chờ ${remSec}s` : 'Thực hiện'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: QUESTS & EVOLUTION TIMELINE */}
      {subTab === 'quests' && (
        <section className="space-y-5">
          <div className="cute-card p-4 sm:p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-rose-900">
              Nhiệm vụ hằng ngày của hai đứa
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {quests.map((q) => (
                <div
                  key={q.def.id}
                  className={`rounded-2xl border-2 p-3.5 space-y-2 ${
                    q.claimed
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : q.completed
                        ? 'bg-amber-50/80 border-amber-300'
                        : 'bg-white border-pink-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xl shrink-0">{q.def.emoji}</span>
                      <div>
                        <div className="font-display font-bold text-sm text-rose-900">
                          {q.def.title}
                        </div>
                        <p className="text-[11px] text-rose-700/80">{q.def.description}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-rose-600 shrink-0">
                      {q.progress}/{q.def.target}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-bold text-amber-700">
                      +{q.def.xpReward} XP • +{q.def.coinReward} xu • +{q.def.lovePointsReward} điểm yêu
                    </span>
                    {q.claimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <Check className="w-3.5 h-3.5" /> Đã nhận
                      </span>
                    ) : q.completed ? (
                      <button
                        type="button"
                        onClick={() => {
                          const res = onClaimQuest(q.def.id);
                          if (res.ok) {
                            showToast(
                              true,
                              `Nhận thưởng +${res.xpReward} XP • +${res.coinReward} xu • +${res.lovePointsReward} điểm yêu!`
                            );
                            fireConfetti({ particleCount: 55, spread: 60 });
                          } else {
                            showToast(false, res.error || 'Không nhận được thưởng.');
                          }
                        }}
                        className="cute-btn px-3 py-1 rounded-full bg-amber-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Nhận thưởng
                      </button>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-400">Đang làm</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="cute-card p-4 sm:p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-rose-900">
              Lộ trình trưởng thành (6 cấp độ)
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PET_STAGES.map((st) => {
                const unlocked = levelInfo.level >= st.minLevel;
                const isCurrent = levelInfo.stage.id === st.id;
                return (
                  <div
                    key={st.id}
                    className={`rounded-2xl border-2 p-3.5 flex items-center gap-3 ${
                      isCurrent
                        ? 'bg-pink-50 border-pink-400'
                        : unlocked
                          ? 'bg-white border-emerald-200'
                          : 'bg-slate-50 border-slate-200 opacity-75'
                    }`}
                  >
                    <div className="shrink-0">
                      <PetSprite
                        species={pet.species}
                        stage={st.id}
                        level={st.minLevel}
                        size="sm"
                        liteMode
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-rose-500">
                        Cấp {st.minLevel}+ {isCurrent ? '• Hiện tại' : unlocked ? '• Đã mở' : ''}
                      </div>
                      <div className="font-display font-bold text-sm text-rose-900">
                        {st.emoji} {st.title}
                      </div>
                      <p className="text-[11px] text-rose-700/80">{st.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: SPECIES, ACCESSORIES & SCENES */}
      {subTab === 'customize' && (
        <section className="space-y-5">
          {/* 8 Species */}
          <div className="cute-card p-4 sm:p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-rose-900">
              Chọn loài thú cưng ({PET_SPECIES.length} loài dễ thương)
            </h2>
            <p className="text-xs text-rose-600/85">
              Đổi loài bất kỳ lúc nào — toàn bộ cấp độ, phụ kiện, xu &amp; kỷ niệm đều được giữ nguyên!
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PET_SPECIES.map((sp) => {
                const selected = pet.species === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      onUpdateProfile({ species: sp.id });
                      showToast(true, `Đã chọn ${sp.emoji} ${sp.name}!`);
                    }}
                    className={`cute-btn rounded-2xl border-2 p-3 flex flex-col items-center text-center gap-1 cursor-pointer ${
                      selected
                        ? 'bg-pink-50 border-pink-400 shadow-sm'
                        : 'bg-white border-pink-100 hover:border-pink-300'
                    }`}
                  >
                    <PetSprite
                      species={sp.id}
                      stage={levelInfo.stage.id === 'egg' ? 'baby' : levelInfo.stage.id}
                      size="sm"
                      liteMode
                    />
                    <div className="font-display font-bold text-xs text-rose-900">
                      {sp.emoji} {sp.name}
                    </div>
                    <p className="text-[10px] text-rose-600/80 line-clamp-2">{sp.subtitle}</p>
                    {selected && (
                      <span className="text-[10px] font-bold text-pink-600">Đang chọn</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 8 Accessories */}
          <div className="cute-card p-4 sm:p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-rose-900">
              Phụ kiện cho bé ({PET_ACCESSORIES.length} món)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PET_ACCESSORIES.map((acc) => {
                const unlocked = acc.price === 0 || pet.unlockedAccessories.includes(acc.id);
                const equipped = pet.equippedAccessory === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      const res = onEquipOrBuyAccessory(acc.id);
                      showToast(res.ok, res.message);
                    }}
                    className={`cute-btn rounded-2xl border-2 p-3 text-left flex flex-col gap-1 cursor-pointer ${
                      equipped
                        ? 'bg-violet-50 border-violet-400'
                        : unlocked
                          ? 'bg-white border-pink-100 hover:border-pink-300'
                          : 'bg-amber-50/40 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{acc.emoji}</span>
                      {equipped ? (
                        <span className="text-[10px] font-bold text-violet-700">Đang đeo</span>
                      ) : unlocked ? (
                        <span className="text-[10px] font-bold text-emerald-700">Đã có</span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700">
                          <Lock className="w-3 h-3" /> {acc.price} xu
                        </span>
                      )}
                    </div>
                    <div className="font-display font-bold text-xs text-rose-900">{acc.name}</div>
                    <p className="text-[10px] text-rose-600/80">{acc.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6 Scenes */}
          <div className="cute-card p-4 sm:p-5 space-y-3">
            <h2 className="font-display font-bold text-lg text-rose-900">
              Khung cảnh sống của bé ({PET_SCENES.length} bối cảnh)
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PET_SCENES.map((sc) => {
                const unlocked = sc.price === 0 || pet.unlockedScenes.includes(sc.id);
                const equipped = pet.equippedScene === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      const res = onEquipOrBuyScene(sc.id);
                      showToast(res.ok, res.message);
                    }}
                    className={`cute-btn rounded-2xl border-2 p-3 text-left space-y-2 cursor-pointer ${
                      equipped
                        ? 'bg-emerald-50 border-emerald-400'
                        : unlocked
                          ? 'bg-white border-pink-100 hover:border-pink-300'
                          : 'bg-amber-50/40 border-amber-200'
                    }`}
                  >
                    <div
                      className="h-12 w-full rounded-xl border border-white/80 flex items-center justify-center text-2xl"
                      style={{
                        background: `linear-gradient(180deg, ${sc.skyTop} 0%, ${sc.skyBottom} 68%, ${sc.groundColor} 100%)`,
                      }}
                    >
                      {sc.emoji}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-xs text-rose-900">{sc.name}</span>
                      {equipped ? (
                        <span className="text-[10px] font-bold text-emerald-700">Đang dùng</span>
                      ) : unlocked ? (
                        <span className="text-[10px] font-bold text-sky-700">Đã mở</span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700">
                          <Lock className="w-3 h-3" /> {sc.price} xu
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-rose-600/80">{sc.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: SHARED CARE LOG */}
      {subTab === 'logs' && (
        <section className="cute-card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-rose-900 flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-400 fill-rose-400" />
              Nhật ký chăm bé chung của Phúc &amp; Nhi
            </h2>
            <span className="text-[11px] font-bold bg-pink-100 text-pink-700 px-3 py-1 rounded-full">
              Tổng {pet.totalInteractions} lần tương tác
            </span>
          </div>

          {pet.recentLogs.length === 0 ? (
            <p className="text-xs text-rose-600/80 py-6 text-center">
              Chưa có hoạt động nào — chọn 1 hoạt động ở tab đầu tiên để bắt đầu hành trình nuôi {pet.name} nhé!
            </p>
          ) : (
            <div className="space-y-2">
              {pet.recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl bg-rose-50/50 border border-pink-100 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xl shrink-0">{log.emoji}</span>
                    <div className="min-w-0">
                      <div className="font-bold text-rose-900 truncate">
                        {log.actor === 'phuc' ? 'Phúc 💙' : 'Nhi 💖'} • {log.title}
                      </div>
                      <div className="text-[10px] text-rose-600/80">
                        {formatRelativeTime(log.timestamp)}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                    +{log.xpGained} XP • +{log.coinsGained} xu
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
});
