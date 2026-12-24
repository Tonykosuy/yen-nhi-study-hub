export interface MoodCheckInOption {
  id: string;
  emoji: string;
  label: string;
  tone: string;
}

export interface CheckInQuestionItem {
  id: string;
  category: string;
  emoji: string;
  question: string;
}

export const MOOD_CHECKIN_OPTIONS: MoodCheckInOption[] = [
  { id: 'happy', emoji: '😊', label: 'Hạnh phúc', tone: 'bg-amber-50 border-amber-200 text-amber-800' },
  { id: 'peaceful', emoji: '🌸', label: 'Bình yên', tone: 'bg-pink-50 border-pink-200 text-pink-800' },
  { id: 'miss_phuc', emoji: '🥰', label: 'Nhớ Phúc', tone: 'bg-rose-50 border-rose-200 text-rose-800' },
  { id: 'excited', emoji: '✨', label: 'Háo hức', tone: 'bg-violet-50 border-violet-200 text-violet-800' },
  { id: 'tired', emoji: '🥺', label: 'Hơi mệt', tone: 'bg-orange-50 border-orange-200 text-orange-800' },
  { id: 'sleepy', emoji: '😴', label: 'Buồn ngủ', tone: 'bg-indigo-50 border-indigo-200 text-indigo-800' },
  { id: 'stressed', emoji: '😵', label: 'Căng thẳng', tone: 'bg-slate-100 border-slate-300 text-slate-800' },
  { id: 'sensitive', emoji: '🌧️', label: 'Nhạy cảm', tone: 'bg-sky-50 border-sky-200 text-sky-800' },
  { id: 'hungry', emoji: '🍜', label: 'Đói bụng', tone: 'bg-yellow-50 border-yellow-200 text-yellow-800' },
  { id: 'need_hug', emoji: '🤗', label: 'Cần ôm', tone: 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-800' },
];

/**
 * 36 câu hỏi mở chân thành — KHÔNG hiện đáp án sẵn để Nhi tự chia sẻ cảm xúc thật của mình.
 */
export const CHECKIN_QUESTIONS: CheckInQuestionItem[] = [
  // Tâm trạng (6)
  { id: 'cq-01', category: 'Tâm trạng', emoji: '🌤️', question: 'Ngay lúc mở app này, điều gì đang chiếm nhiều tâm trí em nhất?' },
  { id: 'cq-02', category: 'Tâm trạng', emoji: '🫧', question: 'Nếu mô tả cảm xúc hiện tại bằng một kiểu thời tiết, em thấy hôm nay giống trời nào và vì sao?' },
  { id: 'cq-03', category: 'Tâm trạng', emoji: '💭', question: 'Có chuyện nhỏ nào hôm nay làm em hơi chùng xuống hoặc vui âm ỉ không? Kể anh nghe với.' },
  { id: 'cq-04', category: 'Tâm trạng', emoji: '🌈', question: 'Lúc này em thấy năng lượng của mình khoảng mấy trên 10, điều gì sẽ kéo nó lên cao hơn?' },
  { id: 'cq-05', category: 'Tâm trạng', emoji: '🧸', question: 'Bây giờ em đang cần được nghe một lời như thế nào nhất?' },
  { id: 'cq-06', category: 'Tâm trạng', emoji: '🎀', question: 'Nếu được chọn một điều để tâm trạng dịu lại ngay lập tức, em sẽ chọn gì?' },

  // Giấc ngủ (6)
  { id: 'cq-07', category: 'Giấc ngủ', emoji: '🌙', question: 'Đêm qua em đi ngủ lúc mấy giờ và sáng nay thức dậy có thấy thoải mái không?' },
  { id: 'cq-08', category: 'Giấc ngủ', emoji: '🛌', question: 'Hôm qua em có trằn trọc hay nằm mơ thấy gì thú vị không nè?' },
  { id: 'cq-09', category: 'Giấc ngủ', emoji: '🥱', question: 'Bây giờ em có đang thiếu ngủ không? Tối nay em định đi ngủ lúc mấy giờ?' },
  { id: 'cq-10', category: 'Giấc ngủ', emoji: '☀️', question: 'Khoảnh khắc đầu tiên khi mở mắt dậy hôm nay em nghĩ tới điều gì?' },
  { id: 'cq-11', category: 'Giấc ngủ', emoji: '💤', question: 'Gần đây em ngủ có sâu giấc không, có gì làm em khó ngủ không kể anh biết nhé?' },
  { id: 'cq-12', category: 'Giấc ngủ', emoji: '🕯️', question: 'Trước khi ngủ tối nay em muốn hai đứa cùng làm gì nhỏ nhỏ để ngủ ngon hơn?' },

  // Sức khỏe (6)
  { id: 'cq-13', category: 'Sức khỏe', emoji: '💧', question: 'Từ sáng tới giờ em đã uống được khoảng bao nhiêu nước rồi?' },
  { id: 'cq-14', category: 'Sức khỏe', emoji: '🍵', question: 'Cơ thể em hôm nay có chỗ nào đau mỏi, nhức đầu hay khó chịu không?' },
  { id: 'cq-15', category: 'Sức khỏe', emoji: '🥗', question: 'Bữa ăn gần nhất của em là món gì, ăn có ngon miệng và đủ no không?' },
  { id: 'cq-16', category: 'Sức khỏe', emoji: '🫂', question: 'Có triệu chứng nào dạo này làm em thấy phiền hay mệt hơn bình thường không?' },
  { id: 'cq-17', category: 'Sức khỏe', emoji: '🏃‍♀️', question: 'Hôm nay em có muốn vận động nhẹ hoặc vươn vai giãn cơ lúc nào không?' },
  { id: 'cq-18', category: 'Sức khỏe', emoji: '🫖', question: 'Thời tiết chỗ em hôm nay thế nào, em có nhớ giữ ấm và chăm bản thân không?' },

  // Tình cảm (6)
  { id: 'cq-19', category: 'Tình cảm', emoji: '💖', question: 'Có điều gì nhỏ xíu hôm nay em muốn nhắn riêng cho Phúc nghe không?' },
  { id: 'cq-20', category: 'Tình cảm', emoji: '💌', question: 'Dạo gần đây điều gì ở Phúc khiến em thấy yên tâm hoặc thương nhất?' },
  { id: 'cq-21', category: 'Tình cảm', emoji: '🫶', question: 'Nếu tối nay được gặp nhau ngay, hành động đầu tiên em muốn làm cùng anh là gì?' },
  { id: 'cq-22', category: 'Tình cảm', emoji: '📸', question: 'Kỷ niệm nào gần đây của hai đứa cứ khiến em nhớ lại là bật cười?' },
  { id: 'cq-23', category: 'Tình cảm', emoji: '🌷', question: 'Em muốn Phúc quan tâm hoặc nhắc nhở em điều gì nhiều hơn trong tuần này?' },
  { id: 'cq-24', category: 'Tình cảm', emoji: '✨', question: 'Nếu viết một câu ngắn gửi cho bản thân hai đứa tháng sau, em sẽ viết gì?' },

  // Học tập (6)
  { id: 'cq-25', category: 'Học tập', emoji: '📚', question: 'Việc hoặc môn học nào em muốn hoàn thành nhất trong buổi hôm nay?' },
  { id: 'cq-26', category: 'Học tập', emoji: '🎯', question: 'Có phần bài nào đang làm em thấy hơi ngán hoặc khó hiểu không?' },
  { id: 'cq-27', category: 'Học tập', emoji: '⏱️', question: 'Hôm nay em định dành bao nhiêu phút để tập trung học thật chất lượng?' },
  { id: 'cq-28', category: 'Học tập', emoji: '🧠', question: 'Một kiến thức hoặc kỹ năng thú vị nhất em vừa học được gần đây là gì?' },
  { id: 'cq-29', category: 'Học tập', emoji: '🎵', question: 'Em thích không gian học thế nào hôm nay để đỡ bị xao nhãng?' },
  { id: 'cq-30', category: 'Học tập', emoji: '🏆', question: 'Học xong mục tiêu hôm nay em muốn tự khen mình một câu thế nào?' },

  // Mong muốn (6)
  { id: 'cq-31', category: 'Mong muốn', emoji: '🧋', question: 'Món ăn hoặc đồ uống nào em đang thèm nhất ngay lúc này?' },
  { id: 'cq-32', category: 'Mong muốn', emoji: '🎬', question: 'Cuối tuần này em muốn hai đứa đi đâu hoặc xem bộ phim nào cùng nhau?' },
  { id: 'cq-33', category: 'Mong muốn', emoji: '🎁', question: 'Một điều ước nhỏ xíu em muốn trở thành sự thật trong tuần này là gì?' },
  { id: 'cq-34', category: 'Mong muốn', emoji: '🎧', question: 'Bài hát nào đang lặp đi lặp lại trong đầu em mấy hôm nay?' },
  { id: 'cq-35', category: 'Mong muốn', emoji: '🐾', question: 'Hôm nay em muốn cùng Phúc dẫn bé thú cưng đi làm gì nhất?' },
  { id: 'cq-36', category: 'Mong muốn', emoji: '🌟', question: 'Điều gì em đang mong chờ nhất trong những ngày sắp tới?' },
];

export function pickRandomCheckInQuestion(excludeId?: string): CheckInQuestionItem {
  const pool =
    excludeId && CHECKIN_QUESTIONS.length > 1
      ? CHECKIN_QUESTIONS.filter((q) => q.id !== excludeId)
      : CHECKIN_QUESTIONS;
  return pool[Math.floor(Math.random() * pool.length)];
}
