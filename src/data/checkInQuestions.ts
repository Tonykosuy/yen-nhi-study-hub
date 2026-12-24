export interface CheckInQuestionItem {
  id: string;
  category: string;
  emoji: string;
  question: string;
  quickAnswers: string[];
}

export const CHECKIN_QUESTIONS: CheckInQuestionItem[] = [
  {
    id: 'cq-01',
    category: 'Tâm trạng',
    emoji: '🌤️',
    question: 'Hôm nay năng lượng của em bé đang ở mức mấy trên 10 nè?',
    quickAnswers: ['10/10 siêu sung!', '8/10 ổn áp lắm ✨', '6/10 hơi buồn ngủ xíu', 'Cần 1 cái ôm sạc pin 🥺'],
  },
  {
    id: 'cq-02',
    category: 'Mục tiêu học',
    emoji: '🎯',
    question: 'Mục tiêu nhỏ nhất em muốn chinh phục xong hôm nay là gì?',
    quickAnswers: ['Làm xong 20 câu trắc nghiệm', 'Học 2 phiên Pomodoro tập trung', 'Lật hết 1 bộ Flashcard', 'Đọc tóm tắt 1 chương'],
  },
  {
    id: 'cq-03',
    category: 'Ngọt ngào',
    emoji: '💖',
    question: 'Hôm nay em bé muốn gửi 1 lời ngắn gì tới Phúc trước khi vào bàn học?',
    quickAnswers: ['Nhớ Phúc nhiều lắm 💖', 'Tối nay học xong đi ăn nha 🍜', 'Cổ vũ em thi tốt đi anh!', 'Thương anh số 1 thế giới'],
  },
  {
    id: 'cq-04',
    category: 'Tự thưởng',
    emoji: '🧋',
    question: 'Nếu hôm nay học thật ngoan, em muốn tự thưởng cho mình món gì?',
    quickAnswers: ['1 ly trà sữa full topping 🧋', 'Xem 1 tập phim thật chill 🎬', 'Ngủ sớm thật ngon giấc 😴', '1 cái ôm chặt từ Phúc 🤗'],
  },
  {
    id: 'cq-05',
    category: 'Chăm sóc',
    emoji: '💧',
    question: 'Trước khi bắt đầu học, em đã uống ngụm nước mát và duỗi vai chưa?',
    quickAnswers: ['Uống rồi nè anh 💧', 'Đang chuẩn bị ly nước ấm', 'Vừa duỗi vai xong ✨', 'Nhắc em uống đều nhé!'],
  },
  {
    id: 'cq-06',
    category: 'Hẹn hò',
    emoji: '🍜',
    question: 'Cuối tuần này nếu được chọn, em muốn Phúc chở đi đâu nhất?',
    quickAnswers: ['Ăn ramen / lẩu nóng hổi', 'Quán cafe xinh học cùng nhau', 'Đi dạo ngắm hoàng hôn 🌅', 'Chụp photobooth thật nhây 📸'],
  },
  {
    id: 'cq-07',
    category: 'Niềm vui nhỏ',
    emoji: '🌸',
    question: 'Điều nhỏ xíu nào hôm nay khiến em thấy dễ chịu hoặc mỉm cười?',
    quickAnswers: ['Tin nhắn đáng yêu của Phúc', 'Trời mát dịu dễ chịu', 'Bữa ăn ngon miệng lắm', 'Mở web học cute này nè'],
  },
  {
    id: 'cq-08',
    category: 'Tập trung',
    emoji: '📚',
    question: 'Môn học nào em muốn ưu tiên “xử đẹp” đầu tiên trong buổi này?',
    quickAnswers: ['Triết học Mác-Lênin 🏛️', 'Ôn câu hay sai trước', 'Xem sơ đồ tư duy cho dễ nhớ', 'Tạo bộ bài mới bằng Gemini'],
  },
  {
    id: 'cq-09',
    category: 'Tâm sự',
    emoji: '☁️',
    question: 'Lúc này trong đầu em đang nghĩ tới điều gì đầu tiên?',
    quickAnswers: ['Nghĩ tới bài thi sắp tới', 'Nghĩ tới Phúc nè 💙', 'Thèm đồ ăn ngon quá trời', 'Muốn học xong nhanh rồi nghỉ'],
  },
  {
    id: 'cq-10',
    category: 'Ngủ nghỉ',
    emoji: '🌙',
    question: 'Đêm qua em bé ngủ có ngon và đủ giấc không?',
    quickAnswers: ['Ngủ siêu ngon luôn!', 'Tạm ổn, vẫn tỉnh táo', 'Hơi thiếu ngủ xíu 🥺', 'Khó ngủ chút, nay ngủ bù'],
  },
  {
    id: 'cq-11',
    category: 'Âm nhạc',
    emoji: '🎵',
    question: 'Hôm nay em thích bật nhạc kiểu gì khi ôn bài?',
    quickAnswers: ['Lofi Girl nhẹ nhàng ☕', 'Tiếng mưa rơi thư giãn 🌧️', 'Nhạc piano Ghibli 🎹', 'Im lặng tập trung tuyệt đối'],
  },
  {
    id: 'cq-12',
    category: 'Cảm xúc',
    emoji: '🥰',
    question: 'Dùng đúng 3 từ để miêu tả tâm trạng của em ngay lúc này đi!',
    quickAnswers: ['Vui, khỏe, ngoan ✨', 'Nhớ anh quá 🥺', 'Bình tĩnh, cố gắng', 'Hơi mệt, cần ôm'],
  },
  {
    id: 'cq-13',
    category: 'Sức khỏe',
    emoji: '🍵',
    question: 'Cơ thể em hôm nay có chỗ nào mỏi hay khó chịu không?',
    quickAnswers: ['Khỏe re, mọi thứ ổn 👍', 'Hơi mỏi lưng / vai gáy', 'Hơi đau đầu nhẹ xíu', 'Hơi đau bụng, cần nước ấm'],
  },
  {
    id: 'cq-14',
    category: 'Động lực',
    emoji: '🚀',
    question: 'Câu thần chú giúp em tự tin bước vào giờ học hôm nay là gì?',
    quickAnswers: ['Mình làm được mà!', 'Mỗi ngày tiến bộ thêm 1 chút', 'Học xong điểm 10 tròn trĩnh', 'Có Phúc cổ vũ sau lưng!'],
  },
  {
    id: 'cq-15',
    category: 'Kỷ niệm',
    emoji: '✨',
    question: 'Nếu lưu lại 1 tấm thẻ ký ức của hôm nay, em muốn đặt tên là gì?',
    quickAnswers: ['Ngày chăm chỉ của Yến Nhi', 'Ngày nhớ nhau thiệt nhiều', 'Ngày vượt qua bài khó!', 'Một ngày bình yên ngọt ngào'],
  },
  {
    id: 'cq-16',
    category: 'Ăn uống',
    emoji: '🥗',
    question: 'Em bé đã ăn bữa gần nhất chưa đó, có ngon miệng không?',
    quickAnswers: ['Ăn no căng bụng rồi!', 'Ăn nhẹ thôi, lát ăn thêm', 'Chưa ăn nữa, ăn xong học', 'Hôm nay ăn siêu ngon 🤤'],
  },
  {
    id: 'cq-17',
    category: 'Đáng yêu',
    emoji: '🐰',
    question: 'Nếu hôm nay em là 1 loài vật dễ thương, em thấy mình giống con gì?',
    quickAnswers: ['Thỏ hồng ham học 🐰', 'Mèo lười thích được vuốt 🐱', 'Gấu bông ấm áp 🧸', 'Sóc nhỏ đầy năng lượng 🐿️'],
  },
  {
    id: 'cq-18',
    category: 'Thời tiết',
    emoji: '🌈',
    question: 'Bầu trời ngoài cửa sổ chỗ em bây giờ trông như thế nào?',
    quickAnswers: ['Nắng đẹp trong veo ☀️', 'Mát rượi nhiều mây ☁️', 'Sắp mưa / đang mưa 🌧️', 'Buổi tối lung linh đèn 🌃'],
  },
  {
    id: 'cq-19',
    category: 'Học thông minh',
    emoji: '🧠',
    question: 'Hôm nay em định áp dụng mẹo học nào cho nhớ lâu nhất?',
    quickAnswers: ['Học 25p nghỉ 5p Pomodoro', 'Làm trắc nghiệm trộn đáp án', 'Tự nhẩm lại ý chính', 'Ghi chú lại câu hay sai'],
  },
  {
    id: 'cq-20',
    category: 'Ngọt ngào',
    emoji: '💌',
    question: 'Một việc nhỏ Phúc có thể làm hôm nay để em vui hơn gấp đôi?',
    quickAnswers: ['Nhắc em uống nước đều đặn', 'Gọi điện / nhắn tin buổi tối', 'Khen em học giỏi nha 🥰', 'Gửi 1 tấm ảnh dễ thương'],
  },
  {
    id: 'cq-21',
    category: 'Mùa thi',
    emoji: '🏆',
    question: 'Sau khi hoàn thành xong đợt ôn tập này, điều em mong chờ nhất là gì?',
    quickAnswers: ['Đi ăn sập phố cùng Phúc!', 'Ngủ một giấc không báo thức', 'Đi du lịch đổi gió ✈️', 'Thoải mái cày phim cả tối'],
  },
  {
    id: 'cq-22',
    category: 'Tình cảm',
    emoji: '🫶',
    question: 'Kể tên 1 điều ở tụi mình kể từ 16/11/2026 khiến em thấy trân trọng nhất?',
    quickAnswers: ['Luôn quan tâm nhau từng chút', 'Có app riêng cute này nè 💖', 'Nói chuyện hoài không chán', 'Luôn cổ vũ nhau cố gắng'],
  },
  {
    id: 'cq-23',
    category: 'Năng lượng',
    emoji: '☕',
    question: 'Hôm nay em muốn ngồi học trong khung thời gian bao lâu?',
    quickAnswers: ['Nhẹ nhàng 30 phút thôi', 'Vừa sức 60 phút', 'Chăm chỉ 90 phút 🔥', 'Làm theo từng chặng ngắn'],
  },
  {
    id: 'cq-24',
    category: 'Ước mơ nhỏ',
    emoji: '🌷',
    question: 'Một điều tốt đẹp em muốn gửi lời cảm ơn tới bản thân hôm nay?',
    quickAnswers: ['Cảm ơn mình đã mở app học!', 'Mình đang cố gắng rất tốt', 'Không bỏ cuộc dù hơi mệt', 'Đã biết chăm sóc sức khỏe'],
  },
];

export function pickRandomCheckInQuestion(excludeId?: string): CheckInQuestionItem {
  const pool =
    excludeId && CHECKIN_QUESTIONS.length > 1
      ? CHECKIN_QUESTIONS.filter((q) => q.id !== excludeId)
      : CHECKIN_QUESTIONS;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] || CHECKIN_QUESTIONS[0];
}
