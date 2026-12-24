import type {
  DischargeId,
  FlowIntensity,
  HealthMoodId,
  HealthSymptomId,
  LibidoLevel,
  OcPillStatus,
  SexActivityId,
} from '../types/study';

export interface CatalogItem<T extends string> {
  id: T;
  label: string;
  emoji: string;
  keywords: string;
  tone?: 'normal' | 'alert' | 'positive';
}

export const FLOW_OPTIONS: CatalogItem<FlowIntensity>[] = [
  { id: 'spotting', label: 'Đốm máu', emoji: '💧', keywords: 'dom mau it nhat' },
  { id: 'light', label: 'Nhẹ', emoji: '🩸', keywords: 'nhe it kinh nguyet' },
  { id: 'medium', label: 'Vừa', emoji: '🩸', keywords: 'vua binh thuong kinh nguyet' },
  { id: 'heavy', label: 'Nhiều', emoji: '🌊', keywords: 'nhieu ra nhieu mau', tone: 'alert' },
  { id: 'clots', label: 'Có cục máu đông', emoji: '🫀', keywords: 'cuc mau dong', tone: 'alert' },
];

export const SEX_ACTIVITY_OPTIONS: CatalogItem<SexActivityId>[] = [
  { id: 'no_sex', label: 'Không quan hệ tình dục', emoji: '🚫', keywords: 'khong quan he tinh duc nghi' },
  { id: 'protected_sex', label: 'Quan hệ tình dục có bảo vệ', emoji: '🛡️', keywords: 'quan he bao ve bao cao su' },
  { id: 'unprotected_sex', label: 'Quan hệ tình dục không bảo vệ', emoji: '💗', keywords: 'quan he khong bao ve', tone: 'alert' },
  { id: 'oral_sex', label: 'Quan hệ tình dục bằng miệng', emoji: '💋', keywords: 'quan he bang mieng oral' },
  { id: 'anal_sex', label: 'Quan hệ tình dục qua đường hậu môn', emoji: '💞', keywords: 'hau mon anal' },
  { id: 'masturbation', label: 'Thủ dâm', emoji: '💓', keywords: 'thu dam tu suong' },
  { id: 'sensual_touch', label: 'Vuốt ve cơ thể', emoji: '🤍', keywords: 'vuot ve co the au yem om' },
  { id: 'sex_toys', label: 'Đồ chơi tình dục', emoji: '✨', keywords: 'do choi tinh duc toy' },
  { id: 'orgasm', label: 'Cực khoái', emoji: '💖', keywords: 'cuc khoai thang hoa' },
];

export const LIBIDO_OPTIONS: CatalogItem<LibidoLevel>[] = [
  { id: 'high', label: 'Nhu cầu tình dục cao', emoji: '🔥', keywords: 'nhu cau cao ham muon nhieu' },
  { id: 'normal', label: 'Nhu cầu tình dục bình thường', emoji: '💗', keywords: 'nhu cau binh thuong' },
  { id: 'low', label: 'Nhu cầu tình dục thấp', emoji: '🌙', keywords: 'nhu cau thap it ham muon' },
];

export const HEALTH_MOOD_OPTIONS: CatalogItem<HealthMoodId>[] = [
  { id: 'calm', label: 'Bình tĩnh', emoji: '😌', keywords: 'binh tinh thu gian yen on', tone: 'positive' },
  { id: 'happy', label: 'Vui vẻ', emoji: '😊', keywords: 'vui ve hanh phuc cuoi', tone: 'positive' },
  { id: 'energetic', label: 'Mạnh mẽ', emoji: '⚡', keywords: 'manh me nang luong sung suc', tone: 'positive' },
  { id: 'frisky', label: 'Phấn chấn', emoji: '🤩', keywords: 'phan chan hao hung vui', tone: 'positive' },
  { id: 'mood_swings', label: 'Thất thường', emoji: '🥺', keywords: 'that thuong thay doi tam trang' },
  { id: 'irritated', label: 'Bực bội', emoji: '😤', keywords: 'buc boi tuc gian cau kinh', tone: 'alert' },
  { id: 'sad', label: 'Buồn', emoji: '😔', keywords: 'buon ba khoc tui than' },
  { id: 'anxious', label: 'Lo lắng', emoji: '😰', keywords: 'lo lang bat an cang thang' },
  { id: 'depressed', label: 'Trầm cảm', emoji: '😞', keywords: 'tram cam nang ne chan nan', tone: 'alert' },
  { id: 'guilty', label: 'Cảm thấy có lỗi', emoji: '😟', keywords: 'cam thay co loi hoi han' },
  { id: 'obsessive_thoughts', label: 'Suy nghĩ ám ảnh', emoji: '🤯', keywords: 'suy nghi am anh qua tai' },
  { id: 'low_energy', label: 'Thiếu năng lượng', emoji: '🫠', keywords: 'thieu nang luong uoai met' },
  { id: 'apathetic', label: 'Lãnh đạm', emoji: '😐', keywords: 'lanh dam tho o khong cam xuc' },
  { id: 'confused', label: 'Bối rối', emoji: '😕', keywords: 'boi roi hoang mang' },
  { id: 'self_critical', label: 'Rất hay tự trách mình', emoji: '😣', keywords: 'tu trach minh tu ti' },
];

export const HEALTH_SYMPTOM_OPTIONS: CatalogItem<HealthSymptomId>[] = [
  { id: 'everything_fine', label: 'Mọi thứ đều ổn', emoji: '👍', keywords: 'moi thu deu on tot khoe', tone: 'positive' },
  { id: 'cramps', label: 'Chuột rút', emoji: '💢', keywords: 'chuot rut co that dau bung kinh', tone: 'alert' },
  { id: 'tender_breasts', label: 'Sưng đau ngực', emoji: '🌸', keywords: 'sung dau nguc cang nguc' },
  { id: 'headache', label: 'Đau đầu', emoji: '🤕', keywords: 'dau dau nhuc dau' },
  { id: 'acne', label: 'Mụn', emoji: '✨', keywords: 'mun noi mun da' },
  { id: 'backache', label: 'Đau lưng', emoji: '🦴', keywords: 'dau lung moi lung' },
  { id: 'fatigue', label: 'Mệt mỏi', emoji: '🪫', keywords: 'met moi kiet suc' },
  { id: 'cravings', label: 'Thèm ăn', emoji: '🍜', keywords: 'them an an vat doi' },
  { id: 'insomnia', label: 'Mất ngủ', emoji: '🌙', keywords: 'mat ngu kho ngu thuc dem' },
  { id: 'abdominal_pain', label: 'Đau bụng', emoji: '🫧', keywords: 'dau bung duoi bung kinh', tone: 'alert' },
  { id: 'vaginal_itching', label: 'Ngứa âm đạo', emoji: '⚠️', keywords: 'ngua am dao viem ngua', tone: 'alert' },
  { id: 'vaginal_dryness', label: 'Khô âm đạo', emoji: '💧', keywords: 'kho am dao kho han' },
];

export const DISCHARGE_OPTIONS: CatalogItem<DischargeId>[] = [
  { id: 'no_discharge', label: 'Không có dịch', emoji: '🚫', keywords: 'khong co dich kho' },
  { id: 'creamy', label: 'Trắng đục', emoji: '🫧', keywords: 'trang duc kem' },
  { id: 'watery', label: 'Ẩm ướt', emoji: '💧', keywords: 'am uot long nuoc' },
  { id: 'sticky', label: 'Dạng dính', emoji: '🟣', keywords: 'dang dinh keo' },
  { id: 'egg_white', label: 'Như lòng trắng trứng', emoji: '🥚', keywords: 'long trang trung rung trung dau thai', tone: 'positive' },
  { id: 'spotting', label: 'Dạng đốm', emoji: '🔸', keywords: 'dang dom mau it' },
  { id: 'unusual', label: 'Bất thường', emoji: '⚠️', keywords: 'bat thuong hoi la', tone: 'alert' },
  { id: 'clumpy_white', label: 'Trắng, vón cục', emoji: '🧫', keywords: 'trang von cuc ba dau nam', tone: 'alert' },
  { id: 'gray', label: 'Xám', emoji: '⚪', keywords: 'xam mau xam viem', tone: 'alert' },
];

export const OC_PILL_OPTIONS: CatalogItem<OcPillStatus>[] = [
  { id: 'on_time', label: 'Uống đúng giờ', emoji: '💊', keywords: 'uong dung gio thuoc tranh thai oc', tone: 'positive' },
  { id: 'yesterday', label: 'Thuốc uống hôm qua', emoji: '🕐', keywords: 'thuoc uong hom qua bu oc' },
  { id: 'late', label: 'Uống trễ', emoji: '⏰', keywords: 'uong tre muon oc', tone: 'alert' },
  { id: 'missed', label: 'Quên uống', emoji: '❗', keywords: 'quen uong bo lo oc', tone: 'alert' },
];

export const OTHER_MED_PRESETS: string[] = [
  'Giảm đau bụng kinh (Panadol/Ibuprofen)',
  'Sắt & Axit Folic',
  'Vitamin C',
  'Vitamin E',
  'Men vi sinh phụ khoa',
  'Canxi / Vitamin D3',
  'Thuốc cảm / ho',
];

export const HEALTH_MOOD_LABEL: Record<HealthMoodId, string> = Object.fromEntries(
  HEALTH_MOOD_OPTIONS.map((i) => [i.id, i.label])
) as Record<HealthMoodId, string>;

export const HEALTH_SYMPTOM_LABEL: Record<HealthSymptomId, string> = Object.fromEntries(
  HEALTH_SYMPTOM_OPTIONS.map((i) => [i.id, i.label])
) as Record<HealthSymptomId, string>;

export const DISCHARGE_LABEL: Record<DischargeId, string> = Object.fromEntries(
  DISCHARGE_OPTIONS.map((i) => [i.id, i.label])
) as Record<DischargeId, string>;

export const FLOW_LABEL: Record<FlowIntensity, string> = Object.fromEntries(
  FLOW_OPTIONS.map((i) => [i.id, i.label])
) as Record<FlowIntensity, string>;

export const ABNORMAL_DISCHARGE_IDS: DischargeId[] = ['unusual', 'clumpy_white', 'gray'];
