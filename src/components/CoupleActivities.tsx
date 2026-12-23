import { useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Bell,
  Camera,
  Check,
  Eraser,
  Heart,
  Palette,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Ticket,
  Trash2,
} from 'lucide-react';
import { assetUrl, STICKERS } from '../data/memories';
import { todayKey } from '../hooks/useStudyStore';
import { playChime } from '../utils/soundEffects';
import type {
  AppData,
  BucketItem,
  ChatMessage,
  LoveCoupon,
  UserRole,
} from '../types/study';

interface CoupleActivitiesProps {
  data: AppData;
  role: UserRole;
  secondsUntilPhoto: number;
  photoReminderHours: number;
  onTriggerPhotoReminder: () => void;
  onSendPoke: (p: { type: string; emoji: string; label: string; alsoSendToChat?: boolean }) => void;
  onSaveDailyAnswer: (date: string, questionId: string, text: string) => void;
  onAddCoupon: (title: string, emoji: string) => void;
  onRedeemCoupon: (id: string) => void;
  onDeleteCoupon: (id: string) => void;
  onAddBucket: (title: string, emoji: string) => void;
  onToggleBucket: (id: string) => void;
  onDeleteBucket: (id: string) => void;
  onSendChat: (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  onAddMemory: (payload: {
    photoDataUrl: string;
    caption: string;
    tag: string;
    date?: string;
    alsoSendToChat?: boolean;
  }) => void;
}

const LOVE_POKES = [
  { type: 'hug', emoji: '🤗', label: 'Gửi cái ôm ấm áp' },
  { type: 'kiss', emoji: '😘', label: 'Hôn má cái nè' },
  { type: 'miss', emoji: '🥺', label: 'Nhớ người yêu quá à' },
  { type: 'boba', emoji: '🧋', label: 'Đòi 1 ly trà sữa' },
  { type: 'photo', emoji: '📸', label: 'Đòi gửi ảnh ngay!' },
  { type: 'pat', emoji: '💆‍♀️', label: 'Xoa đầu thương thương' },
];

const DAILY_QUESTIONS = [
  'Hôm nay điều nhỏ xíu nào làm em mỉm cười nhiều nhất?',
  'Nếu ngay lúc này hai đứa được dịch chuyển đến 1 nơi, em muốn đi đâu?',
  'Kỷ niệm nào kể từ ngày 16/11/2026 tới giờ làm em nhớ mãi?',
  'Món ăn nào tụi mình nhất định phải đi ăn cùng nhau tuần này?',
  'Một thói quen dễ thương của người yêu mà em cực kỳ thích?',
  'Bài hát nào nghe lên là em nghĩ ngay tới tụi mình?',
  'Khi em buồn hoặc áp lực, điều gì từ đối phương giúp em thấy nhẹ lòng nhất?',
  'Chuyến du lịch đầu tiên mơ ước của hai đứa là đi đâu?',
  'Em muốn hẹn hò buổi tối lý tưởng diễn ra như thế nào?',
  '3 từ để mô tả cảm giác của em khi ở cạnh người yêu?',
  'Món quà nhỏ nào không cần đắt tiền nhưng làm em siêu vui?',
  'Sau mùa thi này, tụi mình sẽ ăn mừng kiểu gì cho thật hoành tráng?',
  'Khoảnh khắc nào gần đây làm em thấy được yêu thương nhất?',
  'Nếu làm 1 bộ phim ngắn về tụi mình, em sẽ đặt tên là gì?',
];

const WHEEL_CATEGORIES: Record<string, { label: string; defaultItems: string[] }> = {
  food: {
    label: '🍜 Ăn gì hôm nay?',
    defaultItems: ['Ramen nóng hổi', 'Bún đậu mắm tôm', 'Cơm tấm sườn', 'Lẩu tokbokki', 'Gà rán giòn', 'Sushi xinh'],
  },
  date: {
    label: '🎬 Làm gì tối nay?',
    defaultItems: ['Coi phim chung', 'Học Pomodoro 2 phiên', 'Nghe nhạc & chat', 'Call tâm sự đêm', 'Chơi quiz trắc nghiệm', 'Vẽ tranh tặng nhau'],
  },
  reward: {
    label: '🎁 Thưởng học xong!',
    defaultItems: ['1 ly trà sữa', 'Ôm 10 phút', 'Chọn phim tự do', 'Đi dạo hóng gió', 'Kem mát lạnh', 'Hôn má 5 cái'],
  },
};

const WHEEL_COLORS = ['#fbcfe8', '#ddd6fe', '#fed7aa', '#bbf7d0', '#bae6fd', '#fde68a', '#fecdd3', '#e9d5ff'];
const DOODLE_COLORS = ['#e11d48', '#f472b6', '#8b5cf6', '#0ea5e9', '#10b981', '#f97316', '#3f2d38'];

function formatHMS(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}g ${String(m).padStart(2, '0')}p`;
}

export function CoupleActivities({
  data,
  role,
  secondsUntilPhoto,
  photoReminderHours,
  onTriggerPhotoReminder,
  onSendPoke,
  onSaveDailyAnswer,
  onAddCoupon,
  onRedeemCoupon,
  onDeleteCoupon,
  onAddBucket,
  onToggleBucket,
  onDeleteBucket,
  onSendChat,
  onAddMemory,
}: CoupleActivitiesProps) {
  const today = todayKey();
  const loveLevel = Math.floor((data.lovePoints || 0) / 100) + 1;
  const levelProgress = (data.lovePoints || 0) % 100;

  // Daily Q&A
  const [qOffset, setQOffset] = useState(0);
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
  );
  const qIdx = (dayOfYear + qOffset) % DAILY_QUESTIONS.length;
  const activeQuestion = DAILY_QUESTIONS[qIdx];
  const todayAns = data.dailyAnswers[today];
  const [ansDraft, setAnsDraft] = useState('');

  // Spin Wheel
  const [wheelCat, setWheelCat] = useState<'food' | 'date' | 'reward'>('food');
  const [customItems, setCustomItems] = useState<Record<string, string[]>>({
    food: [...WHEEL_CATEGORIES.food.defaultItems],
    date: [...WHEEL_CATEGORIES.date.defaultItems],
    reward: [...WHEEL_CATEGORIES.reward.defaultItems],
  });
  const [newWheelOpt, setNewWheelOpt] = useState('');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  // Coupons
  const [cpTitle, setCpTitle] = useState('');
  const [cpEmoji, setCpEmoji] = useState('🎟️');

  // Bucket List
  const [blTitle, setBlTitle] = useState('');
  const [blEmoji, setBlEmoji] = useState('✨');

  // Doodle Canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [brushColor, setBrushColor] = useState(DOODLE_COLORS[0]);
  const [brushSize, setBrushSize] = useState(5);
  const [hasDrawn, setHasDrawn] = useState(false);

  const items = customItems[wheelCat];
  const sliceDeg = 360 / items.length;

  const handlePoke = (poke: (typeof LOVE_POKES)[number]) => {
    onSendPoke({ ...poke, alsoSendToChat: true });
    playChime('success');
    confetti({
      particleCount: 45,
      spread: 55,
      origin: { y: 0.65 },
      colors: ['#f472b6', '#fb7185', '#c084fc', '#fde047'],
    });
  };

  const handleSpin = () => {
    if (spinning || items.length === 0) return;
    setSpinning(true);
    setWinner(null);
    const winIdx = Math.floor(Math.random() * items.length);
    const targetSliceCenter = winIdx * sliceDeg + sliceDeg / 2;
    const extraSpins = 360 * 5;
    const currentMod = rotation % 360;
    const delta = extraSpins + (360 - targetSliceCenter - currentMod);
    const nextRot = rotation + delta;
    setRotation(nextRot);

    window.setTimeout(() => {
      setSpinning(false);
      setWinner(items[winIdx]);
      playChime('success');
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#f472b6', '#a78bfa', '#34d399', '#fbbf24'],
      });
    }, 3600);
  };

  // Canvas drawing handlers
  const getCanvasPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setHasDrawn(true);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const exportCanvasDataUrl = (): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    // Ensure white background under transparent pixels
    const tmp = document.createElement('canvas');
    tmp.width = canvas.width;
    tmp.height = canvas.height;
    const tctx = tmp.getContext('2d');
    if (!tctx) return null;
    tctx.fillStyle = '#ffffff';
    tctx.fillRect(0, 0, tmp.width, tmp.height);
    tctx.drawImage(canvas, 0, 0);
    return tmp.toDataURL('image/jpeg', 0.85);
  };

  const sendDoodleToChat = () => {
    const url = exportCanvasDataUrl();
    if (!url) return;
    onSendChat({
      sender: role,
      text: `🎨 Tranh vẽ tay siêu dễ thương của ${role === 'nhi' ? 'Nhi' : 'Phúc'} nè!`,
      photoDataUrl: url,
    });
    confetti({ particleCount: 50, spread: 55, origin: { y: 0.7 } });
    playChime('success');
  };

  const saveDoodleToMemories = () => {
    const url = exportCanvasDataUrl();
    if (!url) return;
    onAddMemory({
      photoDataUrl: url,
      caption: `Tranh vẽ tay gửi nhau 🎨 (${role === 'nhi' ? 'Nhi' : 'Phúc'})`,
      tag: 'Đời thường 🧸',
      alsoSendToChat: true,
    });
    confetti({ particleCount: 60, spread: 65, origin: { y: 0.65 } });
  };

  const bucketDoneCount = useMemo(
    () => data.bucketList.filter((b) => b.done).length,
    [data.bucketList]
  );

  // SVG wheel path helper
  const wheelSlices = useMemo(() => {
    const cx = 130;
    const cy = 130;
    const r = 122;
    return items.map((label, i) => {
      const startAngle = ((i * sliceDeg - 90) * Math.PI) / 180;
      const endAngle = (((i + 1) * sliceDeg - 90) * Math.PI) / 180;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = sliceDeg > 180 ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      const midAngle = ((i * sliceDeg + sliceDeg / 2 - 90) * Math.PI) / 180;
      const tx = cx + r * 0.62 * Math.cos(midAngle);
      const ty = cy + r * 0.62 * Math.sin(midAngle);
      const textRot = i * sliceDeg + sliceDeg / 2;
      return { d, tx, ty, textRot, label, color: WHEEL_COLORS[i % WHEEL_COLORS.length] };
    });
  }, [items, sliceDeg]);

  return (
    <div className="space-y-6 pb-28 lg:pb-12">
      {/* Love Level & 6-Hour Photo Status Banner */}
      <section className="cute-card p-5 sm:p-6 bg-gradient-to-br from-white via-pink-50/80 to-purple-50/60 flex flex-col lg:flex-row items-center gap-5">
        <img
          src={assetUrl(STICKERS.cheer)}
          alt="Hoạt động 2 đứa"
          className="w-24 h-24 object-contain sticker-img shrink-0 animate-float"
        />
        <div className="flex-1 w-full space-y-2 text-center lg:text-left">
          <div className="inline-flex items-center gap-1.5 bg-pink-100 text-pink-700 text-xs font-bold px-3 py-1 rounded-full">
            <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400 animate-heartbeat" />
            Góc Hoạt Động Của Phúc & Nhi • Level {loveLevel}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-rose-900">
            Nhiều hoạt động cute làm chung 💖
          </h1>
          <div className="space-y-1 max-w-md mx-auto lg:mx-0">
            <div className="flex justify-between text-xs font-bold text-rose-700">
              <span>Điểm tình yêu: {data.lovePoints} tim</span>
              <span>{levelProgress}/100 lên Lv.{loveLevel + 1}</span>
            </div>
            <div className="h-2.5 bg-pink-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 transition-all duration-500"
                style={{ width: `${levelProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* 6-hour photo reminder quick card */}
        <div className="bg-white/95 border-2 border-pink-200 rounded-2xl p-4 text-center space-y-2 shrink-0 w-full lg:w-auto">
          <div className="text-[11px] font-bold text-rose-500 flex items-center justify-center gap-1">
            <Camera className="w-3.5 h-3.5" />
            Nhắc gửi ảnh mỗi {photoReminderHours} tiếng
          </div>
          <div className="font-display font-bold text-lg text-rose-900">
            {secondsUntilPhoto > 0
              ? `Còn ${formatHMS(secondsUntilPhoto)}`
              : '🥺 Tới giờ gửi ảnh rồi!'}
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={onTriggerPhotoReminder}
              className="cute-btn inline-flex items-center gap-1 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold px-3.5 py-2 rounded-full cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Gửi ảnh ngay
            </button>
            <button
              onClick={onTriggerPhotoReminder}
              className="cute-btn inline-flex items-center gap-1 bg-pink-50 text-rose-700 border border-pink-200 text-xs font-bold px-2.5 py-2 rounded-full cursor-pointer"
              title="Bấm thử nhắc 6 tiếng"
            >
              <Bell className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Activity 1: Love Pokes + Activity 2: Daily Couple Question */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* 1. Love Pokes */}
        <section className="cute-card p-5 space-y-4">
          <div>
            <h2 className="font-display font-bold text-xl text-rose-900">
              💓 Bấm gửi tín hiệu yêu thương
            </h2>
            <p className="text-xs text-rose-600/80">
              Mỗi lần bấm sẽ gửi sang Nhắn tin + cộng <strong>+5 tim</strong> cho hai đứa!
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {LOVE_POKES.map((p) => (
              <button
                key={p.type}
                onClick={() => handlePoke(p)}
                className="cute-btn p-3 rounded-2xl border-2 border-pink-100 bg-gradient-to-br from-white to-pink-50 hover:border-rose-300 text-center space-y-1 cursor-pointer shadow-sm"
              >
                <div className="text-2xl">{p.emoji}</div>
                <div className="text-[11px] font-bold text-rose-800 leading-tight">{p.label}</div>
              </button>
            ))}
          </div>

          {data.lovePokes.length > 0 && (
            <div className="bg-pink-50/60 border border-pink-100 rounded-2xl p-3 space-y-1 max-h-28 overflow-y-auto">
              <div className="text-[10px] font-bold text-rose-400 uppercase">Tín hiệu gần đây</div>
              {data.lovePokes.slice(0, 5).map((pk) => (
                <div key={pk.id} className="text-xs text-rose-800 flex items-center justify-between gap-2">
                  <span>
                    <strong>{pk.from === 'nhi' ? '💖 Nhi' : '💙 Phúc'}:</strong> {pk.emoji} {pk.label}
                  </span>
                  <span className="text-[10px] text-rose-400 shrink-0">
                    {new Date(pk.timestamp).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Daily Couple Question */}
        <section className="cute-card p-5 space-y-4 bg-gradient-to-br from-white to-violet-50/40">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-xl text-rose-900">
              💌 Câu hỏi hôm nay
            </h2>
            <button
              onClick={() => setQOffset((o) => o + 1)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 bg-violet-50 hover:bg-violet-100 border border-violet-200 px-3 py-1 rounded-full cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Đổi câu
            </button>
          </div>

          <div className="rounded-2xl bg-violet-50 border border-violet-200 p-4 font-display font-bold text-base text-violet-900 leading-snug">
            "{activeQuestion}"
          </div>

          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-pink-50/80 border border-pink-200 p-3 space-y-1">
              <div className="text-[11px] font-bold text-pink-700">💖 Câu trả lời của Nhi</div>
              <p className="text-xs text-rose-900 min-h-[32px]">
                {todayAns?.nhi || <span className="italic text-rose-400">Chưa trả lời...</span>}
              </p>
            </div>
            <div className="rounded-2xl bg-sky-50/80 border border-sky-200 p-3 space-y-1">
              <div className="text-[11px] font-bold text-sky-700">💙 Câu trả lời của Phúc</div>
              <p className="text-xs text-sky-900 min-h-[32px]">
                {todayAns?.phuc || <span className="italic text-sky-400">Chưa trả lời...</span>}
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ansDraft.trim()) return;
              onSaveDailyAnswer(today, `q-${qIdx}`, ansDraft);
              setAnsDraft('');
              confetti({ particleCount: 40, spread: 50, origin: { y: 0.7 } });
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={ansDraft}
              onChange={(e) => setAnsDraft(e.target.value)}
              placeholder={`Viết câu trả lời của ${role === 'nhi' ? 'Nhi' : 'Phúc'}...`}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white border-2 border-violet-200 text-xs focus:outline-none focus:border-violet-400"
            />
            <button
              type="submit"
              className="cute-btn bg-violet-500 hover:bg-violet-600 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer shrink-0"
            >
              Gửi (+10 tim)
            </button>
          </form>
        </section>
      </div>

      {/* Activity 3: Spin Wheel + Activity 6: Mini Doodle Canvas */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* 3. SVG Spin Wheel */}
        <section className="cute-card p-5 space-y-4">
          <h2 className="font-display font-bold text-xl text-rose-900">
            🎡 Vòng quay hôm nay
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {(['food', 'date', 'reward'] as const).map((k) => (
              <button
                key={k}
                onClick={() => {
                  setWheelCat(k);
                  setWinner(null);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer border ${
                  wheelCat === k
                    ? 'bg-rose-500 text-white border-rose-500'
                    : 'bg-white text-rose-700 border-pink-200'
                }`}
              >
                {WHEEL_CATEGORIES[k].label}
              </button>
            ))}
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="relative w-[240px] h-[240px] sm:w-[260px] sm:h-[260px]">
              {/* Top Pointer */}
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-rose-500 drop-shadow" />
              <svg
                viewBox="0 0 260 260"
                className="w-full h-full drop-shadow-md"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning
                    ? 'transform 3.6s cubic-bezier(0.18, 0.85, 0.25, 1)'
                    : 'none',
                }}
              >
                {wheelSlices.map((s, idx) => (
                  <g key={idx}>
                    <path d={s.d} fill={s.color} stroke="#ffffff" strokeWidth={2.5} />
                    <text
                      x={s.tx}
                      y={s.ty}
                      fill="#5a2a3f"
                      fontSize="11"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${s.textRot}, ${s.tx}, ${s.ty})`}
                    >
                      {s.label.length > 13 ? `${s.label.slice(0, 12)}…` : s.label}
                    </text>
                  </g>
                ))}
                <circle cx="130" cy="130" r="20" fill="#ffffff" stroke="#f472b6" strokeWidth="3" />
                <text x="130" y="132" textAnchor="middle" dominantBaseline="middle" fontSize="14">
                  💖
                </text>
              </svg>
            </div>

            <button
              disabled={spinning}
              onClick={handleSpin}
              className="cute-btn bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 text-white font-display font-bold px-8 py-2.5 rounded-full shadow-md cursor-pointer disabled:opacity-60"
            >
              {spinning ? 'Đang quay hồi hộp...' : '🎯 Quay ngay!'}
            </button>

            {winner && (
              <div className="w-full rounded-2xl bg-amber-50 border-2 border-amber-200 p-3 flex flex-wrap items-center justify-between gap-2 animate-pop-in">
                <span className="font-display font-bold text-sm text-amber-900">
                  🎉 Kết quả: {winner}
                </span>
                <button
                  onClick={() =>
                    onSendChat({
                      sender: role,
                      text: `🎡 Vòng quay chọn rồi nè: **${winner}**! Tụi mình chốt luôn nha 💖`,
                    })
                  }
                  className="text-xs font-bold bg-amber-500 text-white px-3 py-1 rounded-full cursor-pointer"
                >
                  Gửi sang Chat
                </button>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newWheelOpt.trim()) return;
              setCustomItems((prev) => ({
                ...prev,
                [wheelCat]: [...prev[wheelCat], newWheelOpt.trim()],
              }));
              setNewWheelOpt('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newWheelOpt}
              onChange={(e) => setNewWheelOpt(e.target.value)}
              placeholder="+ Thêm lựa chọn mới vào vòng quay..."
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-rose-50/40 border border-pink-200 text-xs"
            />
            <button
              type="submit"
              className="bg-pink-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              Thêm
            </button>
          </form>
        </section>

        {/* 6. Doodle Pad */}
        <section className="cute-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-xl text-rose-900 flex items-center gap-1.5">
                <Palette className="w-5 h-5 text-pink-500" />
                Bảng vẽ cute gửi nhau
              </h2>
              <p className="text-xs text-rose-600/80">Vẽ trái tim, mặt cười hay viết chữ gửi người yêu!</p>
            </div>
            <button
              onClick={clearCanvas}
              className="inline-flex items-center gap-1 text-xs font-bold text-rose-500 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-full cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" /> Xóa
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {DOODLE_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setBrushColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform ${
                    brushColor === c ? 'border-rose-900 scale-115' : 'border-white shadow-sm'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              {[3, 6, 10].map((sz) => (
                <button
                  key={sz}
                  onClick={() => setBrushSize(sz)}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer ${
                    brushSize === sz
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'bg-white text-rose-600 border-pink-200'
                  }`}
                >
                  {sz === 3 ? 'Nhỏ' : sz === 6 ? 'Vừa' : 'To'}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border-2 border-pink-200 bg-white touch-none">
            <canvas
              ref={canvasRef}
              width={480}
              height={300}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerCancel={endDraw}
              className="w-full aspect-[8/5] cursor-crosshair block bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={!hasDrawn}
              onClick={sendDoodleToChat}
              className="cute-btn inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-400 to-rose-400 text-white text-xs font-bold py-2.5 rounded-xl cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Gửi sang Chat
            </button>
            <button
              disabled={!hasDrawn}
              onClick={saveDoodleToMemories}
              className="cute-btn inline-flex items-center justify-center gap-1.5 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold py-2.5 rounded-xl cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" /> Lưu vào Kỷ niệm
            </button>
          </div>
        </section>
      </div>

      {/* Activity 4: Love Coupons + Activity 5: Bucket List */}
      <div className="grid lg:grid-cols-2 gap-5">
        {/* 4. Love Coupons */}
        <section className="cute-card p-5 space-y-4">
          <h2 className="font-display font-bold text-xl text-rose-900 flex items-center gap-2">
            <Ticket className="w-5 h-5 text-pink-500" />
            Phiếu quà tình yêu ({data.coupons.filter((c) => !c.redeemed).length} còn hạn)
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cpTitle.trim()) return;
              onAddCoupon(cpTitle, cpEmoji);
              setCpTitle('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={cpEmoji}
              onChange={(e) => setCpEmoji(e.target.value)}
              className="w-10 text-center rounded-xl border border-pink-200 bg-white text-sm"
            />
            <input
              type="text"
              value={cpTitle}
              onChange={(e) => setCpTitle(e.target.value)}
              placeholder="Tạo phiếu quà mới tặng người yêu..."
              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-pink-200 bg-white text-xs"
            />
            <button
              type="submit"
              className="bg-pink-500 text-white text-xs font-bold px-3.5 rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="grid sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {data.coupons.map((cp: LoveCoupon) => (
              <div
                key={cp.id}
                className={`rounded-2xl border-2 border-dashed p-3.5 flex flex-col justify-between gap-2 relative ${
                  cp.redeemed
                    ? 'bg-gray-50 border-gray-200 opacity-70'
                    : 'bg-gradient-to-br from-pink-50 to-amber-50 border-pink-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-2xl">{cp.emoji}</span>
                  <button
                    onClick={() => onDeleteCoupon(cp.id)}
                    className="text-rose-300 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className={`font-display font-bold text-sm leading-snug ${cp.redeemed ? 'line-through text-gray-500' : 'text-rose-900'}`}>
                  {cp.title}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[10px] text-rose-500">
                    Từ {cp.from === 'nhi' ? 'Nhi' : 'Phúc'}
                  </span>
                  {cp.redeemed ? (
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                      ĐÃ ĐỔI 💖
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        onRedeemCoupon(cp.id);
                        confetti({ particleCount: 55, spread: 60, origin: { y: 0.7 } });
                      }}
                      className="cute-btn text-[10px] font-bold bg-rose-500 text-white px-2.5 py-1 rounded-full cursor-pointer"
                    >
                      Đổi ngay!
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Bucket List */}
        <section className="cute-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl text-rose-900">
              ✨ Bucket List hai đứa
            </h2>
            <span className="text-xs font-bold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">
              {bucketDoneCount}/{data.bucketList.length} đã làm
            </span>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!blTitle.trim()) return;
              onAddBucket(blTitle, blEmoji);
              setBlTitle('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={blEmoji}
              onChange={(e) => setBlEmoji(e.target.value)}
              className="w-10 text-center rounded-xl border border-pink-200 bg-white text-sm"
            />
            <input
              type="text"
              value={blTitle}
              onChange={(e) => setBlTitle(e.target.value)}
              placeholder="Thêm ước mơ làm cùng nhau..."
              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-pink-200 bg-white text-xs"
            />
            <button
              type="submit"
              className="bg-emerald-500 text-white text-xs font-bold px-3.5 rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {data.bucketList.map((b: BucketItem) => (
              <div
                key={b.id}
                className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all ${
                  b.done ? 'bg-emerald-50/70 border-emerald-200' : 'bg-white border-pink-100'
                }`}
              >
                <button
                  onClick={() => {
                    onToggleBucket(b.id);
                    if (!b.done) {
                      confetti({ particleCount: 45, spread: 55, origin: { y: 0.7 } });
                    }
                  }}
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                    b.done ? 'bg-emerald-500 text-white' : 'border-2 border-pink-300'
                  }`}
                >
                  {b.done && <Check className="w-3.5 h-3.5" />}
                </button>
                <span className="text-lg">{b.emoji}</span>
                <span
                  className={`flex-1 text-sm font-semibold ${
                    b.done ? 'line-through text-emerald-700' : 'text-rose-900'
                  }`}
                >
                  {b.title}
                </span>
                <button
                  onClick={() => onDeleteBucket(b.id)}
                  className="text-rose-300 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
