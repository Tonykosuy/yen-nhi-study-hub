import type {
  PetAccessoryId,
  PetActivityCategory,
  PetAnimType,
  PetSceneId,
  PetSpeciesId,
  PetStageId,
  PetStats,
} from '../types/study';

export interface PetSpeciesMeta {
  id: PetSpeciesId;
  name: string;
  subtitle: string;
  emoji: string;
  bodyColor: string;
  accentColor: string;
  bellyColor: string;
  earInnerColor: string;
  favoriteActivityId: string;
}

export interface PetStageMeta {
  id: PetStageId;
  minLevel: number;
  title: string;
  emoji: string;
  description: string;
  scale: number;
}

export type PetActivityRarity = 'basic' | 'special' | 'legendary';

export interface PetActivityDef {
  id: string;
  category: PetActivityCategory;
  title: string;
  emoji: string;
  shortDesc: string;
  cooldownSec: number;
  animType: PetAnimType;
  rarity: PetActivityRarity;
  requiresPantry?: boolean;
  pantryBuyCost?: number;
  unlockQuestId?: string;
  effects: Partial<PetStats>;
  xp: number;
  coins: number;
  reactionTemplate: string;
}

export interface PetUnlockQuestDef {
  id: string;
  title: string;
  emoji: string;
  description: string;
  metric: 'mood' | 'study' | 'water' | 'sleep' | 'coop';
  target: number;
  unitLabel: string;
  unlockActivityIds: string[];
  foodRewards: Record<string, number>;
  xpReward: number;
  coinReward: number;
  lovePointsReward: number;
}

export interface PetQuestDef {
  id: string;
  title: string;
  emoji: string;
  description: string;
  target: number;
  xpReward: number;
  coinReward: number;
  lovePointsReward: number;
  foodRewards?: Record<string, number>;
  metric: 'feed' | 'care' | 'study' | 'outdoor' | 'total' | 'coop';
}

export interface PetAccessoryDef {
  id: PetAccessoryId;
  name: string;
  emoji: string;
  price: number;
  description: string;
}

export interface PetSceneDef {
  id: PetSceneId;
  name: string;
  emoji: string;
  price: number;
  description: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
}

export const STARTER_UNLOCKED_ACTIVITIES: string[] = [
  'drink_milk',
  'brush_teeth',
  'pet_head',
  'warm_hug',
  'tell_story',
  'do_homework',
  'tuck_sleep',
  'lofi_relax',
];

export const PET_UNLOCK_QUESTS: PetUnlockQuestDef[] = [
  {
    id: 'uq_mood',
    title: 'Chia sẻ tâm trạng thật hôm nay',
    emoji: '💌',
    description: 'Chọn tâm trạng & tự viết câu trả lời cho câu hỏi hôm nay để mở khóa bánh dâu tây & chải lông!',
    metric: 'mood',
    target: 1,
    unitLabel: 'lần tâm trạng',
    unlockActivityIds: ['brush_fur', 'take_photo', 'eat_cake'],
    foodRewards: { eat_cake: 2 },
    xpReward: 30,
    coinReward: 20,
    lovePointsReward: 6,
  },
  {
    id: 'uq_study',
    title: 'Chăm chỉ học bài cùng nhau',
    emoji: '📚',
    description: 'Học ≥ 10 phút hoặc làm trắc nghiệm / hoàn thành 1 bài học để mở khóa đưa bé đi học & cơm bento!',
    metric: 'study',
    target: 1,
    unitLabel: 'hoạt động học',
    unlockActivityIds: ['go_school', 'read_book', 'music_art', 'eat_bento'],
    foodRewards: { eat_bento: 2 },
    xpReward: 40,
    coinReward: 25,
    lovePointsReward: 8,
  },
  {
    id: 'uq_water',
    title: 'Uống đủ nước giữ da xinh',
    emoji: '💧',
    description: 'Uống tối thiểu 3 ly nước (750 ml) hôm nay để mở khóa tắm bọt xà phòng & trà sữa trân châu!',
    metric: 'water',
    target: 750,
    unitLabel: 'ml nước',
    unlockActivityIds: ['bubble_bath', 'health_check', 'drink_tea'],
    foodRewards: { drink_tea: 2 },
    xpReward: 35,
    coinReward: 25,
    lovePointsReward: 6,
  },
  {
    id: 'uq_sleep',
    title: 'Theo dõi giấc ngủ đêm qua',
    emoji: '🌙',
    description: 'Ghi nhận hoặc đồng bộ giấc ngủ qua Trợ năng Android để mở khóa đi dạo công viên & dã ngoại!',
    metric: 'sleep',
    target: 1,
    unitLabel: 'lần ghi ngủ',
    unlockActivityIds: ['park_walk', 'grass_picnic', 'play_ball'],
    foodRewards: { eat_bento: 2 },
    xpReward: 40,
    coinReward: 25,
    lovePointsReward: 8,
  },
  {
    id: 'uq_coop',
    title: 'Phúc & Nhi cùng vào gắn kết',
    emoji: '💞',
    description: 'Cả hai đứa đều vào chăm bé hoặc nhắn tin hôm nay để mở khóa ngắm sao, siêu thị & hộp quà tình yêu!',
    metric: 'coop',
    target: 2,
    unitLabel: 'người tham gia',
    unlockActivityIds: ['stargazing', 'toy_shopping', 'couple_gift'],
    foodRewards: { eat_cake: 2, drink_tea: 2 },
    xpReward: 60,
    coinReward: 40,
    lovePointsReward: 15,
  },
];

export const PET_SPECIES: PetSpeciesMeta[] = [
  {
    id: 'cat',
    name: 'Mèo Mochi',
    subtitle: 'Tròn xoe, thích ngủ nướng & được gãi cằm',
    emoji: '🐱',
    bodyColor: '#fde2d4',
    accentColor: '#f5b3a0',
    bellyColor: '#fff9f5',
    earInnerColor: '#f9a8c4',
    favoriteActivityId: 'drink_milk',
  },
  {
    id: 'corgi',
    name: 'Cún Corgi',
    subtitle: 'Mông tim lắc lư, siêu trung thành & ham chơi',
    emoji: '🐶',
    bodyColor: '#f6c38d',
    accentColor: '#d98c4a',
    bellyColor: '#fffaf0',
    earInnerColor: '#f5b7c6',
    favoriteActivityId: 'park_walk',
  },
  {
    id: 'bunny',
    name: 'Thỏ Bông',
    subtitle: 'Tai dài hồng phấn, chăm học bài cùng Nhi',
    emoji: '🐰',
    bodyColor: '#fff4f8',
    accentColor: '#f8d2e2',
    bellyColor: '#ffffff',
    earInnerColor: '#f9a8d4',
    favoriteActivityId: 'read_book',
  },
  {
    id: 'red_panda',
    name: 'Gấu Trúc Đỏ',
    subtitle: 'Đuôi bông xù mềm mại, mê ăn bánh ngọt',
    emoji: '🐼',
    bodyColor: '#e47a55',
    accentColor: '#7b3e2d',
    bellyColor: '#fff3ea',
    earInnerColor: '#fde2d1',
    favoriteActivityId: 'eat_cake',
  },
  {
    id: 'duck',
    name: 'Vịt Vàng',
    subtitle: 'Má hồng phúng phính, khoái tắm bọt xà phòng',
    emoji: '🐥',
    bodyColor: '#fde68a',
    accentColor: '#f59e0b',
    bellyColor: '#fefce8',
    earInnerColor: '#fb923c',
    favoriteActivityId: 'bubble_bath',
  },
  {
    id: 'fox',
    name: 'Cáo Pastel',
    subtitle: 'Lanh lợi tinh nghịch, thích ngắm sao đêm',
    emoji: '🦊',
    bodyColor: '#fdba74',
    accentColor: '#ea580c',
    bellyColor: '#fffaf5',
    earInnerColor: '#431407',
    favoriteActivityId: 'stargazing',
  },
  {
    id: 'capybara',
    name: 'Capybara Quýt',
    subtitle: 'Điềm tĩnh siêu chill, đội trái quýt may mắn',
    emoji: '🍊',
    bodyColor: '#c9a07a',
    accentColor: '#8d6646',
    bellyColor: '#f5e6d8',
    earInnerColor: '#6f4e37',
    favoriteActivityId: 'lofi_relax',
  },
  {
    id: 'dragon',
    name: 'Rồng Sữa Nhỏ',
    subtitle: 'Đôi cánh pastel bé xíu, biểu tượng may mắn',
    emoji: '🐉',
    bodyColor: '#a7f3d0',
    accentColor: '#34d399',
    bellyColor: '#ecfdf5',
    earInnerColor: '#fde68a',
    favoriteActivityId: 'go_school',
  },
];

export const PET_STAGES: PetStageMeta[] = [
  {
    id: 'egg',
    minLevel: 1,
    title: 'Quả Trứng Ấm Áp',
    emoji: '🥚',
    description: 'Chăm sóc bé vài hoạt động đầu tiên để trứng nở nha!',
    scale: 0.9,
  },
  {
    id: 'baby',
    minLevel: 3,
    title: 'Bé Sơ Sinh',
    emoji: '🍼',
    description: 'Mới chào đời, đôi mắt tròn xoe luôn ngóng Phúc & Nhi!',
    scale: 0.84,
  },
  {
    id: 'toddler',
    minLevel: 7,
    title: 'Bé Tập Đi',
    emoji: '🌱',
    description: 'Hiếu động, thích chạy nhảy và bắt đầu đi học mẫu giáo.',
    scale: 0.92,
  },
  {
    id: 'teen',
    minLevel: 13,
    title: 'Thiếu Niên Tinh Nghịch',
    emoji: '🎒',
    description: 'Tự tin khám phá công viên, chăm chỉ ôn bài mỗi ngày.',
    scale: 0.98,
  },
  {
    id: 'adult',
    minLevel: 21,
    title: 'Trưởng Thành Rạng Rỡ',
    emoji: '✨',
    description: 'Khỏe mạnh, thông minh và luôn tỏa ánh sáng dễ thương!',
    scale: 1.04,
  },
  {
    id: 'legend',
    minLevel: 35,
    title: 'Linh Thú Huyền Thoại',
    emoji: '👑',
    description: 'Biểu tượng tình yêu bền bỉ của Phúc & Vũ Hà Yến Nhi!',
    scale: 1.08,
  },
];

export const PET_CATEGORY_META: Record<PetActivityCategory, { label: string; emoji: string }> = {
  food: { label: 'Ăn uống', emoji: '🍱' },
  care: { label: 'Vệ sinh', emoji: '🛁' },
  play: { label: 'Chơi đùa', emoji: '🎾' },
  study: { label: 'Học tập', emoji: '📚' },
  outdoor: { label: 'Ra ngoài', emoji: '🌳' },
  rest: { label: 'Nghỉ ngơi', emoji: '🌙' },
};

export const PET_ACTIVITIES: PetActivityDef[] = [
  // === 1. FOOD (4) ===
  {
    id: 'drink_milk',
    category: 'food',
    title: 'Uống sữa ấm',
    emoji: '🥛',
    shortDesc: 'Món cơ bản miễn phí, bổ sung năng lượng nhẹ nhàng',
    cooldownSec: 20,
    animType: 'eat',
    rarity: 'basic',
    effects: { hunger: 16, happiness: 5, energy: 8, bond: 2 },
    xp: 14,
    coins: 5,
    reactionTemplate: '{pet} tu hết bình sữa ấm mà {actor} pha, liếm mép ngon lành!',
  },
  {
    id: 'eat_bento',
    category: 'food',
    title: 'Ăn cơm bento',
    emoji: '🍱',
    shortDesc: 'Bữa chính cao cấp từ nhiệm vụ Học tập / Giấc ngủ',
    cooldownSec: 35,
    animType: 'eat',
    rarity: 'special',
    requiresPantry: true,
    pantryBuyCost: 18,
    unlockQuestId: 'uq_study',
    effects: { hunger: 32, happiness: 10, energy: 12, bond: 4 },
    xp: 26,
    coins: 10,
    reactionTemplate: '{pet} măm hết hộp cơm bento hình trái tim của {actor}!',
  },
  {
    id: 'eat_cake',
    category: 'food',
    title: 'Ăn bánh dâu tây',
    emoji: '🍰',
    shortDesc: 'Món ngọt cao cấp từ nhiệm vụ Tâm trạng',
    cooldownSec: 30,
    animType: 'eat',
    rarity: 'special',
    requiresPantry: true,
    pantryBuyCost: 15,
    unlockQuestId: 'uq_mood',
    effects: { hunger: 16, happiness: 24, hygiene: -4, bond: 5 },
    xp: 24,
    coins: 9,
    reactionTemplate: '{pet} ăn miếng bánh dâu dính kem lên mũi, nhìn {actor} cười tít mắt!',
  },
  {
    id: 'drink_tea',
    category: 'food',
    title: 'Uống trà sữa trân châu',
    emoji: '🧋',
    shortDesc: 'Món đặc biệt từ nhiệm vụ Uống nước / Cặp đôi',
    cooldownSec: 40,
    animType: 'eat',
    rarity: 'legendary',
    requiresPantry: true,
    pantryBuyCost: 22,
    unlockQuestId: 'uq_water',
    effects: { hunger: 14, happiness: 28, energy: 8, bond: 6 },
    xp: 30,
    coins: 12,
    reactionTemplate: '{pet} hút rột rột ly trà sữa full topping {actor} mua cho!',
  },

  // === 2. CARE (4) ===
  {
    id: 'bubble_bath',
    category: 'care',
    title: 'Tắm bọt xà phòng',
    emoji: '🛁',
    shortDesc: 'Sạch bong kin kít, thơm mùi phấn em bé',
    cooldownSec: 45,
    animType: 'bath',
    rarity: 'special',
    unlockQuestId: 'uq_water',
    effects: { hygiene: 32, happiness: 10, energy: -4, bond: 4 },
    xp: 24,
    coins: 10,
    reactionTemplate: '{pet} chơi với bong bóng xà phòng do {actor} thổi, thơm nức luôn!',
  },
  {
    id: 'brush_fur',
    category: 'care',
    title: 'Chải lông mượt mà',
    emoji: '🪮',
    shortDesc: 'Tút lại vẻ đẹp trai/xinh gái mỗi ngày',
    cooldownSec: 25,
    animType: 'bath',
    rarity: 'special',
    unlockQuestId: 'uq_mood',
    effects: { hygiene: 18, happiness: 12, bond: 5 },
    xp: 18,
    coins: 7,
    reactionTemplate: '{pet} lim dim sung sướng khi {actor} chải bộ lông bông mềm!',
  },
  {
    id: 'brush_teeth',
    category: 'care',
    title: 'Đánh răng sạch xinh',
    emoji: '🪥',
    shortDesc: 'Bảo vệ nụ cười lấp lánh sau bữa ăn',
    cooldownSec: 30,
    animType: 'bath',
    rarity: 'basic',
    effects: { hygiene: 22, happiness: 4, intellect: 2, bond: 2 },
    xp: 15,
    coins: 6,
    reactionTemplate: '{pet} nhe hàm răng trắng tinh khoe với {actor} nè!',
  },
  {
    id: 'health_check',
    category: 'care',
    title: 'Khám sức khỏe định kỳ',
    emoji: '🩺',
    shortDesc: 'Kiểm tra nhịp tim, bổ sung vitamin',
    cooldownSec: 60,
    animType: 'bath',
    rarity: 'special',
    unlockQuestId: 'uq_water',
    effects: { hygiene: 15, energy: 16, happiness: 6, intellect: 3, bond: 5 },
    xp: 26,
    coins: 11,
    reactionTemplate: '{actor} kiểm tra sức khỏe cho {pet}: Bé khỏe mạnh 100 điểm!',
  },

  // === 3. PLAY (5) ===
  {
    id: 'pet_head',
    category: 'play',
    title: 'Vuốt ve đầu',
    emoji: '🥰',
    shortDesc: 'Xoa đầu nhẹ nhàng tăng gắn kết',
    cooldownSec: 15,
    animType: 'love',
    rarity: 'basic',
    effects: { happiness: 14, bond: 6, energy: 2 },
    xp: 12,
    coins: 5,
    reactionTemplate: '{pet} dụi má vào tay {actor} nũng nịu mãi không thôi!',
  },
  {
    id: 'warm_hug',
    category: 'play',
    title: 'Ôm thật chặt',
    emoji: '🤗',
    shortDesc: 'Truyền hơi ấm yêu thương từ hai đứa',
    cooldownSec: 20,
    animType: 'love',
    rarity: 'basic',
    effects: { happiness: 16, bond: 8, energy: 4 },
    xp: 15,
    coins: 6,
    reactionTemplate: '{pet} vòng tay ôm chặt lấy {actor}, tim đập bình yên quá!',
  },
  {
    id: 'play_ball',
    category: 'play',
    title: 'Ném bóng nảy',
    emoji: '🎾',
    shortDesc: 'Chạy nhảy tung tăng siêu vui nhộn',
    cooldownSec: 30,
    animType: 'play',
    rarity: 'special',
    unlockQuestId: 'uq_sleep',
    effects: { happiness: 22, energy: -10, hunger: -6, hygiene: -6, bond: 5 },
    xp: 22,
    coins: 9,
    reactionTemplate: '{pet} lon ton chạy bắt quả bóng {actor} ném rồi mang về khoe!',
  },
  {
    id: 'tell_story',
    category: 'play',
    title: 'Kể chuyện cười',
    emoji: '📖',
    shortDesc: 'Chuyện dễ thương giúp cả nhà vui vẻ',
    cooldownSec: 25,
    animType: 'play',
    rarity: 'basic',
    effects: { happiness: 15, intellect: 5, bond: 5 },
    xp: 16,
    coins: 6,
    reactionTemplate: '{pet} nghe {actor} kể chuyện mà cười lăn ra sàn luôn!',
  },
  {
    id: 'take_photo',
    category: 'play',
    title: 'Chụp ảnh kỷ niệm',
    emoji: '📸',
    shortDesc: 'Tạo dáng đáng yêu lưu vào album',
    cooldownSec: 35,
    animType: 'play',
    rarity: 'special',
    unlockQuestId: 'uq_mood',
    effects: { happiness: 14, bond: 7, hygiene: -2 },
    xp: 20,
    coins: 9,
    reactionTemplate: '{pet} giơ tay tạo dáng chữ V trước ống kính của {actor}!',
  },

  // === 4. STUDY (4) ===
  {
    id: 'go_school',
    category: 'study',
    title: 'Đưa bé đi học',
    emoji: '🎒',
    shortDesc: 'Tới lớp gặp bạn mới, tăng trí tuệ mạnh',
    cooldownSec: 90,
    animType: 'study',
    rarity: 'legendary',
    unlockQuestId: 'uq_study',
    effects: { intellect: 14, energy: -12, hunger: -8, happiness: 8, bond: 4 },
    xp: 36,
    coins: 16,
    reactionTemplate: '{actor} đeo balo cho {pet} đi học — hôm nay bé được 10 điểm!',
  },
  {
    id: 'do_homework',
    category: 'study',
    title: 'Làm bài tập cùng nhau',
    emoji: '✏️',
    shortDesc: 'Ngồi ngay ngắn giải toán & ôn Triết',
    cooldownSec: 50,
    animType: 'study',
    rarity: 'basic',
    effects: { intellect: 10, energy: -8, happiness: 5, bond: 6 },
    xp: 25,
    coins: 11,
    reactionTemplate: '{pet} cặm cụi viết bài cùng {actor}, chăm chỉ số 1!',
  },
  {
    id: 'read_book',
    category: 'study',
    title: 'Đọc sách mở mang',
    emoji: '📚',
    shortDesc: 'Bổ sung kiến thức hay mỗi tối',
    cooldownSec: 40,
    animType: 'study',
    rarity: 'special',
    unlockQuestId: 'uq_study',
    effects: { intellect: 9, happiness: 8, energy: -4, bond: 3 },
    xp: 22,
    coins: 9,
    reactionTemplate: '{pet} đeo kính tròn lật từng trang sách bên cạnh {actor}!',
  },
  {
    id: 'music_art',
    category: 'study',
    title: 'Học vẽ & đàn piano',
    emoji: '🎨',
    shortDesc: 'Nuôi dưỡng tâm hồn nghệ thuật bay bổng',
    cooldownSec: 45,
    animType: 'study',
    rarity: 'special',
    unlockQuestId: 'uq_study',
    effects: { intellect: 8, happiness: 14, energy: -5, bond: 5 },
    xp: 24,
    coins: 10,
    reactionTemplate: '{pet} vẽ một bức tranh hai trái tim tặng riêng {actor}!',
  },

  // === 5. OUTDOOR (4) ===
  {
    id: 'park_walk',
    category: 'outdoor',
    title: 'Đi dạo công viên',
    emoji: '🌳',
    shortDesc: 'Hít thở không khí trong lành dưới hoa anh đào',
    cooldownSec: 50,
    animType: 'outdoor',
    rarity: 'special',
    unlockQuestId: 'uq_sleep',
    effects: { happiness: 18, energy: -8, hygiene: -5, bond: 7, intellect: 2 },
    xp: 25,
    coins: 11,
    reactionTemplate: '{pet} lon ton dạo bộ cùng {actor}, vẫy đuôi chào mọi người!',
  },
  {
    id: 'grass_picnic',
    category: 'outdoor',
    title: 'Dã ngoại bãi cỏ',
    emoji: '🧺',
    shortDesc: 'Trải thảm ăn trái cây & chụp ảnh nắng vàng',
    cooldownSec: 65,
    animType: 'outdoor',
    rarity: 'special',
    unlockQuestId: 'uq_sleep',
    effects: { happiness: 22, hunger: 12, energy: -6, hygiene: -4, bond: 9 },
    xp: 28,
    coins: 12,
    reactionTemplate: '{actor} trải khăn caro, cùng {pet} ngắm mây trôi thật chill!',
  },
  {
    id: 'stargazing',
    category: 'outdoor',
    title: 'Ngắm sao đêm',
    emoji: '🌠',
    shortDesc: 'Ước điều ước nhỏ cho hai đứa luôn hạnh phúc',
    cooldownSec: 60,
    animType: 'outdoor',
    rarity: 'legendary',
    unlockQuestId: 'uq_coop',
    effects: { happiness: 20, bond: 10, intellect: 4, energy: -4 },
    xp: 28,
    coins: 13,
    reactionTemplate: '{pet} chỉ lên sao băng cùng {actor}, lặng lẽ ước thật nhiều yêu thương!',
  },
  {
    id: 'toy_shopping',
    category: 'outdoor',
    title: 'Đi siêu thị mua đồ chơi',
    emoji: '🛍️',
    shortDesc: 'Chọn quà nhỏ & thưởng thêm xu sao',
    cooldownSec: 75,
    animType: 'outdoor',
    rarity: 'legendary',
    unlockQuestId: 'uq_coop',
    effects: { happiness: 24, energy: -8, bond: 6 },
    xp: 28,
    coins: 18,
    reactionTemplate: '{pet} ôm xe đẩy mini theo {actor}, chọn được món quà siêu xinh!',
  },

  // === 6. REST & SPECIAL (3) ===
  {
    id: 'tuck_sleep',
    category: 'rest',
    title: 'Đắp chăn đi ngủ',
    emoji: '😴',
    shortDesc: 'Giấc ngủ ngon hồi phục thật nhiều năng lượng',
    cooldownSec: 45,
    animType: 'sleep',
    rarity: 'basic',
    effects: { energy: 36, happiness: 8, hunger: -4, bond: 4 },
    xp: 20,
    coins: 8,
    reactionTemplate: '{actor} đắp chăn kéo tận cằm, {pet} khò khò mơ toàn giấc mơ ngọt!',
  },
  {
    id: 'lofi_relax',
    category: 'rest',
    title: 'Nghe nhạc lofi chill',
    emoji: '🎧',
    shortDesc: 'Thư giãn nhẹ nhàng cùng giai điệu mưa rơi',
    cooldownSec: 30,
    animType: 'sleep',
    rarity: 'basic',
    effects: { energy: 18, happiness: 14, intellect: 3, bond: 4 },
    xp: 17,
    coins: 7,
    reactionTemplate: '{pet} lắc lư đầu theo tiếng nhạc lofi {actor} bật!',
  },
  {
    id: 'couple_gift',
    category: 'rest',
    title: 'Nhận quà từ Phúc & Nhi',
    emoji: '🎁',
    shortDesc: 'Món quà tình yêu cộng dồi dào gắn kết & xu',
    cooldownSec: 90,
    animType: 'love',
    rarity: 'legendary',
    unlockQuestId: 'uq_coop',
    effects: { happiness: 25, bond: 14, energy: 10, hunger: 8 },
    xp: 36,
    coins: 22,
    reactionTemplate: '{pet} mở hộp quà hồng của {actor}, nhảy tưng tưng hạnh phúc!',
  },
];

export const PET_QUESTS: PetQuestDef[] = [
  {
    id: 'q_feed_2',
    title: 'Bếp trưởng chu đáo',
    emoji: '🍱',
    description: 'Cho bé ăn/uống 2 lần trong hôm nay',
    target: 2,
    xpReward: 35,
    coinReward: 20,
    lovePointsReward: 5,
    foodRewards: { eat_cake: 1 },
    metric: 'feed',
  },
  {
    id: 'q_care_1',
    title: 'Bé sạch thơm tho',
    emoji: '🛁',
    description: 'Thực hiện 1 hoạt động vệ sinh hoặc khám sức khỏe',
    target: 1,
    xpReward: 30,
    coinReward: 15,
    lovePointsReward: 5,
    foodRewards: { drink_tea: 1 },
    metric: 'care',
  },
  {
    id: 'q_study_1',
    title: 'Đôi bạn cùng tiến',
    emoji: '🎒',
    description: 'Học cùng bé 1 lần hôm nay',
    target: 1,
    xpReward: 40,
    coinReward: 22,
    lovePointsReward: 5,
    foodRewards: { eat_bento: 1 },
    metric: 'study',
  },
  {
    id: 'q_outdoor_1',
    title: 'Hít thở khí trời',
    emoji: '🌳',
    description: 'Cho bé ra ngoài dạo chơi, dã ngoại hoặc ngắm sao',
    target: 1,
    xpReward: 35,
    coinReward: 18,
    lovePointsReward: 5,
    foodRewards: { eat_cake: 1 },
    metric: 'outdoor',
  },
  {
    id: 'q_total_5',
    title: 'Chăm sóc tận tình',
    emoji: '⭐',
    description: 'Hoàn thành tổng cộng 5 tương tác hôm nay',
    target: 5,
    xpReward: 55,
    coinReward: 35,
    lovePointsReward: 5,
    foodRewards: { eat_bento: 1, drink_tea: 1 },
    metric: 'total',
  },
  {
    id: 'q_coop_both',
    title: 'Cặp đôi vàng chăm bé',
    emoji: '💞',
    description: 'Cả Phúc và Nhi đều vào chăm bé trong hôm nay!',
    target: 2,
    xpReward: 80,
    coinReward: 50,
    lovePointsReward: 15,
    foodRewards: { eat_bento: 2, eat_cake: 2, drink_tea: 2 },
    metric: 'coop',
  },
];

export const PET_ACCESSORIES: PetAccessoryDef[] = [
  { id: 'none', name: 'Tự nhiên', emoji: '✨', price: 0, description: 'Giữ nét đáng yêu nguyên bản' },
  { id: 'pink_bow', name: 'Nơ hồng xinh', emoji: '🎀', price: 0, description: 'Quà chào mừng miễn phí!' },
  { id: 'glasses', name: 'Kính tròn học bá', emoji: '👓', price: 40, description: 'Phong thái chăm học siêu ngầu' },
  { id: 'scarf', name: 'Khăn len ấm áp', emoji: '🧣', price: 50, description: 'Giữ ấm những tối gió lạnh' },
  { id: 'beret', name: 'Mũ nồi họa sĩ', emoji: '🎨', price: 65, description: 'Vibe Paris lãng mạn dễ thương' },
  { id: 'headphones', name: 'Tai nghe Lofi', emoji: '🎧', price: 80, description: 'Cùng chill khi làm Pomodoro' },
  { id: 'grad_cap', name: 'Mũ tốt nghiệp', emoji: '🎓', price: 110, description: 'Chinh phục mọi kỳ thi 10 điểm!' },
  { id: 'crown', name: 'Vương miện hoàng gia', emoji: '👑', price: 150, description: 'Đỉnh cao linh thú của Phúc & Nhi' },
];

export const PET_SCENES: PetSceneDef[] = [
  {
    id: 'pastel_room',
    name: 'Phòng Ngủ Pastel',
    emoji: '🏠',
    price: 0,
    description: 'Phòng ấm áp có cửa sổ nắng mai & thảm bông',
    skyTop: '#fff1f5',
    skyBottom: '#fde7ef',
    groundColor: '#f5d0dc',
  },
  {
    id: 'sakura_park',
    name: 'Công Viên Anh Đào',
    emoji: '🌸',
    price: 0,
    description: 'Cây hoa anh đào nở rộ trên đồi cỏ xanh dịu',
    skyTop: '#ffe4ef',
    skyBottom: '#e0f2fe',
    groundColor: '#bbf7d0',
  },
  {
    id: 'classroom',
    name: 'Lớp Học Nắng Sớm',
    emoji: '🏫',
    price: 35,
    description: 'Bảng xanh phấn trắng & bàn gỗ cùng học bài',
    skyTop: '#fef9c3',
    skyBottom: '#e0f2fe',
    groundColor: '#e7d5c0',
  },
  {
    id: 'sunset_beach',
    name: 'Biển Hoàng Hôn',
    emoji: '🌅',
    price: 55,
    description: 'Sóng vỗ êm đềm dưới bầu trời cam hồng dịu nhẹ',
    skyTop: '#fed7aa',
    skyBottom: '#fbcfe8',
    groundColor: '#fde68a',
  },
  {
    id: 'starry_garden',
    name: 'Vườn Đêm Ngắm Sao',
    emoji: '🌌',
    price: 70,
    description: 'Trăng lưỡi liềm và ngàn sao lung linh yên bình',
    skyTop: '#1e1b4b',
    skyBottom: '#4c1d95',
    groundColor: '#1e3a2f',
  },
  {
    id: 'milk_tea_cafe',
    name: 'Tiệm Trà Sữa Nhỏ',
    emoji: '🧋',
    price: 80,
    description: 'Mái hiên kẻ sọc đáng yêu & bàn gỗ hẹn hò',
    skyTop: '#fef3c7',
    skyBottom: '#ffedd5',
    groundColor: '#d6b494',
  },
];

export const PET_TAP_MESSAGES: string[] = [
  'Hihi nhột quá nha {actor} ơi~',
  '{actor} nhớ uống nước đầy đủ khi học bài nhé!',
  'Bé thương Phúc & Nhi nhất trên đời luôn!',
  'Xoa đầu thêm cái nữa đi mà~',
  'Hôm nay hai đứa nhớ khen nhau thật nhiều nha!',
  'Có {actor} ở đây nên bé thấy ấm áp lắm!',
  'Chăm chỉ thêm 1 Pomodoro rồi chơi với bé tiếp nhé!',
  'Chụt chụt! Gửi ngàn năng lượng tích cực tới {actor}!',
  'Đừng thức khuya quá nha, bé lo lắm đó!',
  'Mỗi ngày được gặp {actor} là ngày vui nhất!',
  'Bé đang lớn lên từng ngày nhờ tình yêu của hai đứa!',
  'Cố lên nhé, kỳ thi nào rồi cũng 10 điểm thôi!',
];

export function getSpeciesMeta(id: PetSpeciesId): PetSpeciesMeta {
  return PET_SPECIES.find((s) => s.id === id) || PET_SPECIES[0];
}

export function getActivityDef(id: string): PetActivityDef | undefined {
  return PET_ACTIVITIES.find((a) => a.id === id);
}

export function getUnlockQuestDef(id: string): PetUnlockQuestDef | undefined {
  return PET_UNLOCK_QUESTS.find((q) => q.id === id);
}

export function getSceneDef(id: PetSceneId): PetSceneDef {
  return PET_SCENES.find((s) => s.id === id) || PET_SCENES[0];
}

export function getAccessoryDef(id: PetAccessoryId): PetAccessoryDef {
  return PET_ACCESSORIES.find((a) => a.id === id) || PET_ACCESSORIES[0];
}
