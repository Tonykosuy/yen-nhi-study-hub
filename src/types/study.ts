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
  photoDataUrl: string;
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
}

export interface BucketItem {
  id: string;
  title: string;
  emoji: string;
  done: boolean;
  doneDate?: string;
  createdBy: UserRole;
  createdAt: string;
}

export interface CoupleMeta {
  anniversaryDate: string; // YYYY-MM-DD
  dailyGoalMinutes: number;
  waterReminderMinutes: number;
  photoReminderHours?: number;
  countdowns: CountdownItem[];
  updatedAt?: string;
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
}

export interface GitHubSyncConfig {
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  token: string;
  autoSync: boolean;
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
  | 'love';
export type WorkspaceTab = 'lessons' | 'mindmap' | 'flashcards' | 'quiz';
