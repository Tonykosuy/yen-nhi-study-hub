export type ThemeColor = 'pink' | 'lavender' | 'peach' | 'mint' | 'sky';
export type UserRole = 'nhi' | 'phuc';
export type StickerKey = 'study' | 'cheer' | 'trophy' | 'hug' | 'bunny';

export interface LessonSection {
  id: string;
  title: string;
  icon?: string;
  keyPoint: string;
  bullets: string[];
  example?: string;
  memoryTip?: string;
}

export interface MindMapNode {
  id: string;
  label: string;
  note?: string;
  emoji?: string;
  children?: MindMapNode[];
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string] | string[];
  correctIndex: number;
  explanation?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface StudyPack {
  id: string;
  subject: string;
  title: string;
  emoji: string;
  colorTheme: ThemeColor;
  summary: string;
  estimatedMinutes: number;
  createdAt: string;
  updatedAt: string;
  lessons: LessonSection[];
  mindMap: MindMapNode;
  flashcards: Flashcard[];
  quizzes: QuizQuestion[];
}

export type QuizMode = 'practice' | 'unmastered' | 'exam' | 'mistakes';

export interface QuizAttempt {
  id: string;
  packId: string;
  date: string;
  score: number;
  total: number;
  mode: QuizMode;
  durationSec: number;
  wrongQuestionIds: string[];
}

export interface PackProgress {
  completedLessonIds: string[];
  masteredFlashcardIds: string[];
  reviewFlashcardIds: string[];
  wrongQuestionIds: string[];
  masteredQuestionIds?: string[];
  bestScorePercent: number;
  attempts: QuizAttempt[];
  lastStudiedAt?: string;
}

export interface StreakInfo {
  current: number;
  best: number;
  lastStudyDate: string | null;
}

export interface DailyStudyLog {
  minutes: number;
  pomodoroCount: number;
}

export interface DailyWellness {
  waterCups: number;
  waterGoal: number;
  mood?: string;
  updatedAt?: string;
}

export interface CheckInRecord {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  mode?: 'photo' | 'question';
  photoDataUrl?: string;
  question?: string;
  caption: string;
  subject?: string;
}

export interface ChatMessage {
  id: string;
  sender: UserRole;
  text?: string;
  photoDataUrl?: string;
  stickerKey?: StickerKey;
  isCheckIn?: boolean;
  liked?: boolean;
  timestamp: string;
}

export interface ScheduleItem {
  id: string;
  dayOfWeek: number; // 0 = Hằng ngày, 1 = T2 ... 7 = CN
  time: string;
  title: string;
  subject: string;
  doneDates: string[];
  color: ThemeColor;
  updatedAt?: string;
}

export interface TodoItem {
  id: string;
  title: string;
  done: boolean;
  priority: 'high' | 'normal' | 'low';
  dueDate?: string;
  category?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PartnerStatus {
  mood: string;
  statusText: string;
  updatedAt: string;
}

export interface PartnerLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  placeLabel?: string;
  note?: string;
  updatedAt: string;
}

export type MediaKind = 'youtube' | 'music' | 'movie';

export interface MediaItem {
  id: string;
  title: string;
  url: string;
  kind: MediaKind;
  addedBy: UserRole;
  addedAt: string;
}

export interface TogetherRoom {
  currentUrl: string;
  currentTitle: string;
  currentKind: MediaKind;
  timestampNote?: string;
  updatedBy?: UserRole;
  updatedAt?: string;
  playlist: MediaItem[];
}

export interface CountdownItem {
  id: string;
  title: string;
  targetDate: string; // YYYY-MM-DD
  emoji: string;
}

export interface MemoryComment {
  id: string;
  sender: UserRole;
  text: string;
  timestamp: string;
}

export interface SharedMemory {
  id: string;
  photoDataUrl: string;
  caption: string;
  tag: string;
  date: string; // YYYY-MM-DD
  uploadedBy: UserRole;
  likes: number;
  comments: MemoryComment[];
  timestamp: string;
}

export interface LovePoke {
  id: string;
  from: UserRole;
  type: string;
  emoji: string;
  label: string;
  timestamp: string;
}

export interface DailyQuestionAnswer {
  questionId: string;
  date: string;
  nhi?: string;
  phuc?: string;
  updatedAt: string;
}

export interface LoveCoupon {
  id: string;
  title: string;
  emoji: string;
  from: UserRole;
  redeemed: boolean;
  redeemedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BucketItem {
  id: string;
  title: string;
  emoji: string;
  done: boolean;
  doneDate?: string;
  createdBy: UserRole;
  createdAt: string;
  updatedAt?: string;
}

export interface MoodJournalEntry {
  id: string;
  role: UserRole;
  moodId: string;
  moodEmoji: string;
  moodLabel: string;
  question: string;
  answer: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
}

export interface SleepSessionRecord {
  id: string;
  date: string; // YYYY-MM-DD (wake date)
  role: UserRole;
  sleepStartIso: string;
  wakeTimeIso: string;
  durationMinutes: number;
  quality: 'great' | 'good' | 'short' | 'late';
  source: 'accessibility' | 'manual';
  note?: string;
  updatedAt: string;
}

export interface CoupleMeta {
  anniversaryDate: string; // YYYY-MM-DD
  dailyGoalMinutes: number;
  waterReminderMinutes: number;
  photoReminderHours?: number;
  countdowns: CountdownItem[];
  sharedPet?: SharedPetState;
  moodJournal?: MoodJournalEntry[];
  sleepLogs?: SleepSessionRecord[];
  updatedAt?: string;
}

/* ==================== SHARED VIRTUAL PET (TAMAGOTCHI) ==================== */

export type PetSpeciesId =
  | 'cat'
  | 'corgi'
  | 'bunny'
  | 'red_panda'
  | 'duck'
  | 'fox'
  | 'capybara'
  | 'dragon';

export type PetStageId = 'egg' | 'baby' | 'toddler' | 'teen' | 'adult' | 'legend';

export type PetActivityCategory = 'food' | 'care' | 'play' | 'study' | 'outdoor' | 'rest';

export type PetAccessoryId =
  | 'none'
  | 'pink_bow'
  | 'glasses'
  | 'scarf'
  | 'beret'
  | 'headphones'
  | 'grad_cap'
  | 'crown';

export type PetSceneId =
  | 'pastel_room'
  | 'sakura_park'
  | 'classroom'
  | 'sunset_beach'
  | 'starry_garden'
  | 'milk_tea_cafe';

export type PetAnimType = 'eat' | 'bath' | 'love' | 'play' | 'study' | 'outdoor' | 'sleep';

export type PetMoodKey =
  | 'happy'
  | 'love'
  | 'eating'
  | 'bathing'
  | 'sleeping'
  | 'studying'
  | 'hungry'
  | 'tired'
  | 'dirty';

export interface PetStats {
  hunger: number;
  happiness: number;
  hygiene: number;
  energy: number;
  intellect: number;
  bond: number;
}

export interface PetActivityLog {
  id: string;
  activityId: string;
  title: string;
  emoji: string;
  actor: UserRole;
  xpGained: number;
  coinsGained: number;
  timestamp: string;
}

export interface PetDailyProgress {
  date: string;
  feedCount: number;
  careCount: number;
  studyCount: number;
  outdoorCount: number;
  totalCount: number;
  actors: UserRole[];
  claimedQuestIds: string[];
}

export interface SharedPetState {
  id: string;
  name: string;
  species: PetSpeciesId;
  adoptedAt: string;
  xp: number;
  coins: number;
  stats: PetStats;
  lastDecayAt: string;
  equippedAccessory: PetAccessoryId;
  unlockedAccessories: PetAccessoryId[];
  equippedScene: PetSceneId;
  unlockedScenes: PetSceneId[];
  careStreak: number;
  lastCareDate: string | null;
  totalInteractions: number;
  cooldowns: Record<string, string>;
  daily: PetDailyProgress;
  recentLogs: PetActivityLog[];
  foodInventory?: Record<string, number>;
  unlockedActivities?: string[];
  claimedUnlockQuestIds?: string[];
  updatedAt: string;
}

/* ==================== MENSTRUAL CYCLE & WOMEN'S HEALTH ==================== */

export type FlowIntensity = 'none' | 'spotting' | 'light' | 'medium' | 'heavy' | 'clots';

export type SexActivityId =
  | 'no_sex'
  | 'protected_sex'
  | 'unprotected_sex'
  | 'oral_sex'
  | 'anal_sex'
  | 'masturbation'
  | 'sensual_touch'
  | 'sex_toys'
  | 'orgasm';

export type LibidoLevel = 'high' | 'normal' | 'low';

export type HealthMoodId =
  | 'calm'
  | 'happy'
  | 'energetic'
  | 'frisky'
  | 'mood_swings'
  | 'irritated'
  | 'sad'
  | 'anxious'
  | 'depressed'
  | 'guilty'
  | 'obsessive_thoughts'
  | 'low_energy'
  | 'apathetic'
  | 'confused'
  | 'self_critical';

export type HealthSymptomId =
  | 'everything_fine'
  | 'cramps'
  | 'tender_breasts'
  | 'headache'
  | 'acne'
  | 'backache'
  | 'fatigue'
  | 'cravings'
  | 'insomnia'
  | 'abdominal_pain'
  | 'vaginal_itching'
  | 'vaginal_dryness';

export type DischargeId =
  | 'no_discharge'
  | 'creamy'
  | 'watery'
  | 'sticky'
  | 'egg_white'
  | 'spotting'
  | 'unusual'
  | 'clumpy_white'
  | 'gray';

export type OcPillStatus = 'on_time' | 'yesterday' | 'late' | 'missed';

export interface OtherMedicationItem {
  id: string;
  name: string;
  dosage?: string;
  time?: string;
}

export interface DailyHealthLog {
  date: string; // YYYY-MM-DD
  flow?: FlowIntensity;
  sexActivities: SexActivityId[];
  libido?: LibidoLevel;
  moods: HealthMoodId[];
  symptoms: HealthSymptomId[];
  discharge: DischargeId[];
  ocStatus?: OcPillStatus;
  ocTime?: string;
  otherMeds: OtherMedicationItem[];
  waterMl?: number;
  weightKg?: number;
  bbtCelsius?: number;
  note?: string;
  updatedAt: string;
}

export interface CyclePeriod {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  note?: string;
  updatedAt: string;
}

export type HealthReminderType = 'oc' | 'other_med' | 'water' | 'period';

export interface HealthReminder {
  id: string;
  type: HealthReminderType;
  label: string;
  time: string; // HH:MM
  enabled: boolean;
  daysOfWeek: number[]; // 1 = T2 ... 7 = CN, empty = every day
  updatedAt: string;
}

export interface CycleSettings {
  defaultCycleLength: number;
  defaultPeriodLength: number;
  waterGoalMl: number;
  waterCupMl: number;
  shareCyclePhase: boolean;
  shareMoodSymptoms: boolean;
  shareIntimate: boolean;
  periodAlertDaysBefore: number;
  updatedAt?: string;
}

export interface CycleHealthData {
  periods: CyclePeriod[];
  dailyLogs: Record<string, DailyHealthLog>;
  reminders: HealthReminder[];
  settings: CycleSettings;
}

export interface AppData {
  version: 1;
  updatedAt: string;
  streak: StreakInfo;
  packs: StudyPack[];
  progress: Record<string, PackProgress>;
  studyLogs: Record<string, DailyStudyLog>;
  wellness: Record<string, DailyWellness>;
  checkIns: CheckInRecord[];
  chatMessages: ChatMessage[];
  schedule: ScheduleItem[];
  todos: TodoItem[];
  partnerStatuses: { nhi: PartnerStatus; phuc: PartnerStatus };
  locations: { nhi?: PartnerLocation; phuc?: PartnerLocation };
  togetherRoom: TogetherRoom;
  sharedMemories: SharedMemory[];
  lovePokes: LovePoke[];
  dailyAnswers: Record<string, DailyQuestionAnswer>;
  coupons: LoveCoupon[];
  bucketList: BucketItem[];
  lovePoints: number;
  coupleMeta: CoupleMeta;
  cycleHealth: CycleHealthData;
  sharedPet?: SharedPetState;
  moodJournal?: MoodJournalEntry[];
  sleepLogs?: SleepSessionRecord[];
  deletedIds?: Record<string, string>;
}

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  token: string;
  autoSync: boolean;
}

export interface SheetsSyncConfig {
  webAppUrl: string;
  roomKey: string;
  autoSync: boolean;
  pollIntervalMs?: number;
}

export interface PartnerPresenceInfo {
  lastSeen: number;
  typing?: boolean;
  view?: AppView;
}

export interface PartnerPresenceState {
  nhi?: PartnerPresenceInfo;
  phuc?: PartnerPresenceInfo;
}

export type SyncChannelRevs = Record<string, number>;

export type SyncOpType =
  | 'chat_send'
  | 'chat_like'
  | 'progress_upsert'
  | 'study_log_upsert'
  | 'wellness_upsert'
  | 'meta_patch'
  | 'schedule_upsert'
  | 'schedule_delete'
  | 'todo_upsert'
  | 'todo_delete'
  | 'pack_upsert'
  | 'pack_delete'
  | 'couple_upsert'
  | 'couple_delete'
  | 'cycle_period_upsert'
  | 'cycle_period_delete'
  | 'health_log_upsert'
  | 'health_log_delete'
  | 'health_reminder_upsert'
  | 'health_reminder_delete';

export interface SyncOp {
  opId: string;
  type: SyncOpType;
  key?: string;
  payload: unknown;
  createdAt: string;
}

export interface EmailDigestSettings {
  enabled: boolean;
  recipients: string[];
  morningHour: number;
  eveningHour: number;
  updatedAt?: string;
}

export interface EmailDigestStatus {
  settings: EmailDigestSettings;
  triggersInstalled: boolean;
  triggerHours: number[];
  lastMorningSent?: string;
  lastEveningSent?: string;
  scriptVersion?: string;
}

export interface SheetDiagnostics {
  ok: boolean;
  spreadsheetName?: string;
  scriptVersion?: string;
  rev: number;
  channelRevs?: SyncChannelRevs;
  stats: Record<string, number>;
  serverTime: string;
  presence?: PartnerPresenceState;
  emailStatus?: EmailDigestStatus;
  message?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';
export type AppView =
  | 'dashboard'
  | 'importer'
  | 'workspace'
  | 'memories'
  | 'stats'
  | 'together'
  | 'location'
  | 'chat'
  | 'love'
  | 'health'
  | 'pet'
  | 'sleep';
export type WorkspaceTab = 'lessons' | 'mindmap' | 'flashcards' | 'quiz';
