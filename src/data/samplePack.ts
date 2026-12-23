import type { StudyPack } from '../types/study';

export const SAMPLE_STUDY_PACK: StudyPack = {
  id: 'sample-memory-science',
  subject: 'Kỹ năng học tập',
  title: 'Bí Kíp Nhớ Lâu & Ôn Thi Nhẹ Tênh',
  emoji: '🧠',
  colorTheme: 'pink',
  summary:
    'Tổng hợp 4 phương pháp khoa học giúp em bé học ít nhưng nhớ siêu lâu: Active Recall, Spaced Repetition, Kỹ thuật Feynman và Pomodoro. Đây là bài mẫu có sẵn để Nhi thử ngay tính năng sơ đồ tư duy, flashcard và trắc nghiệm!',
  estimatedMinutes: 12,
  createdAt: '2026-12-23T06:00:00.000Z',
  updatedAt: '2026-12-23T06:00:00.000Z',
  lessons: [
    {
      id: 'l1',
      title: 'Chủ động gợi nhớ (Active Recall)',
      icon: '✨',
      keyPoint:
        'Thay vì đọc đi đọc lại tài liệu thụ động, hãy gấp sách lại và tự kiểm tra xem mình nhớ được gì.',
      bullets: [
        'Mỗi lần bộ não cố gắng "lôi" kiến thức ra, đường dẫn thần kinh sẽ dày và bền hơn.',
        'Đọc lại nhiều lần tạo ảo giác quen mắt nhưng dễ quên ngay khi vào phòng thi.',
        'Ứng dụng cực dễ: dùng Flashcard, làm trắc nghiệm trộn đề hoặc tự viết ra giấy nháp.',
      ],
      example:
        'Sau khi học xong 1 trang, em bé che trang đó lại và tự kể lại 3 ý chính trước khi xem đáp án.',
      memoryTip: 'Càng chịu khó "vắt óc" nhớ lại lúc ôn, vào phòng thi càng bật ra nhanh!',
    },
    {
      id: 'l2',
      title: 'Lặp lại ngắt quãng (Spaced Repetition)',
      icon: '⏰',
      keyPoint:
        'Ôn lại kiến thức đúng thời điểm sắp quên theo chu kỳ tăng dần: 1 ngày → 3 ngày → 7 ngày → 14 ngày.',
      bullets: [
        'Dựa trên Đường cong lãng quên của Ebbinghaus: não quên nhanh nhất trong 24 giờ đầu.',
        'Mỗi lần ôn đúng lúc "hơi khó nhớ", đường cong quên sẽ thoai thoải hơn rất nhiều.',
        'Giúp tiết kiệm hơn một nửa thời gian học so với học dồn đêm trước ngày thi.',
      ],
      example:
        'Thay vì học 4 tiếng liên tục vào Chủ Nhật, hãy chia thành 4 buổi 30 phút cách nhau vài ngày.',
      memoryTip: 'Nhớ công thức vàng: 1 - 3 - 7 - 14 ngày!',
    },
    {
      id: 'l3',
      title: 'Kỹ thuật Feynman — Hiểu tận gốc',
      icon: '🧸',
      keyPoint:
        'Nếu em chưa thể giải thích một khái niệm thật đơn giản như nói với trẻ em, nghĩa là em chưa hiểu sâu nó.',
      bullets: [
        'Bước 1: Viết tên khái niệm lên đầu trang giấy.',
        'Bước 2: Giải thích lại bằng lời của chính mình, tránh dùng từ ngữ phức tạp.',
        'Bước 3: Chỗ nào bị khựng lại thì quay về đọc tài liệu đúng chỗ đó.',
        'Bước 4: Rút gọn và gắn thêm ví dụ đời thường thật dễ thương.',
      ],
      example:
        'Thử giảng lại bài cho A.Phúc hoặc bé thỏ bông trên bàn học — giảng được là nhớ cả đời!',
      memoryTip: 'Giảng lại được bằng lời thường = hiểu 100%!',
    },
    {
      id: 'l4',
      title: 'Pomodoro & Ngủ đủ giấc',
      icon: '🍅',
      keyPoint:
        'Học tập trung 25 phút rồi nghỉ 5 phút giúp não luôn tỉnh táo, và giấc ngủ mới là lúc não "lưu file".',
      bullets: [
        'Mỗi phiên 25 phút: tắt thông báo điện thoại, chỉ làm đúng 1 nhiệm vụ.',
        'Nghỉ 5 phút: đứng dậy vươn vai, uống nước, nhìn xa để mắt không mỏi.',
        'Sau 4 phiên Pomodoro, thưởng cho mình một giấc nghỉ dài 15–20 phút.',
        'Ngủ đủ 7–8 tiếng giúp chuyển trí nhớ ngắn hạn sang trí nhớ dài hạn.',
      ],
      example:
        'Học 2 Pomodoro là xong 1 bài ngắn, xong rồi lại có thời gian nhắn tin với A.Phúc 💖',
      memoryTip: '25 làm – 5 nghỉ – ngủ ngon để não lưu bài!',
    },
  ],
  mindMap: {
    id: 'root',
    label: 'Ôn thi nhẹ tênh',
    emoji: '🧠',
    note: '4 trụ cột khoa học giúp học ít, hiểu sâu, nhớ lâu và không bị áp lực trước kỳ thi.',
    children: [
      {
        id: 'mm-1',
        label: 'Active Recall',
        emoji: '✨',
        note: 'Chủ động kéo kiến thức ra khỏi trí nhớ thay vì chỉ nhìn thụ động.',
        children: [
          {
            id: 'mm-1-1',
            label: 'Tự kiểm tra bằng Flashcard',
            note: 'Nhìn câu hỏi trước, đoán đáp án rồi mới lật mặt sau kiểm tra.',
          },
          {
            id: 'mm-1-2',
            label: 'Làm trắc nghiệm trộn đề',
            note: 'Trộn câu hỏi và đáp án giúp tránh nhớ vẹt vị trí A/B/C/D.',
          },
          {
            id: 'mm-1-3',
            label: 'Gấp sách tự tóm tắt',
            note: 'Viết ra tất cả những gì nhớ được sau mỗi chương học.',
          },
        ],
      },
      {
        id: 'mm-2',
        label: 'Spaced Repetition',
        emoji: '⏰',
        note: 'Chiến thắng đường cong lãng quên Ebbinghaus bằng cách ôn giãn cách.',
        children: [
          {
            id: 'mm-2-1',
            label: 'Chu kỳ 1 - 3 - 7 - 14 ngày',
            note: 'Mỗi lần ôn lại, khoảng cách cho lần tiếp theo sẽ tăng lên.',
          },
          {
            id: 'mm-2-2',
            label: 'Ưu tiên phần hay sai',
            note: 'Thẻ nào chưa thuộc hoặc câu nào sai thì ôn lại sớm hơn.',
          },
        ],
      },
      {
        id: 'mm-3',
        label: 'Kỹ thuật Feynman',
        emoji: '🧸',
        note: 'Đơn giản hóa kiến thức phức tạp thành ngôn ngữ đời thường.',
        children: [
          {
            id: 'mm-3-1',
            label: 'Giải thích bằng lời mình',
            note: 'Không học thuộc từng chữ nguyên văn, hãy nói theo cách hiểu tự nhiên.',
          },
          {
            id: 'mm-3-2',
            label: 'Tìm lỗ hổng kiến thức',
            note: 'Chỗ nào nói bị vấp chính là chỗ cần mở sách xem lại.',
          },
          {
            id: 'mm-3-3',
            label: 'Gắn ví dụ thực tế',
            note: 'Ví dụ càng gần gũi, hài hước thì não càng khó quên.',
          },
        ],
      },
      {
        id: 'mm-4',
        label: 'Pomodoro & Giấc ngủ',
        emoji: '🍅',
        note: 'Giữ năng lượng tươi mới và giúp não củng cố trí nhớ bền vững.',
        children: [
          {
            id: 'mm-4-1',
            label: '25 phút học – 5 phút nghỉ',
            note: 'Độ dài lý tưởng để não giữ sự tập trung tối đa mà không kiệt sức.',
          },
          {
            id: 'mm-4-2',
            label: 'Ngủ đủ 7–8 tiếng',
            note: 'Trong giấc ngủ sâu, não sắp xếp và khóa chặt kiến thức vừa học.',
          },
        ],
      },
    ],
  },
  flashcards: [
    {
      id: 'f1',
      front: 'Active Recall là gì?',
      back: 'Là phương pháp chủ động gợi nhớ kiến thức (gấp sách tự kiểm tra, flashcard, làm quiz) thay vì đọc thụ động.',
      hint: 'Ngược lại với việc đọc đi đọc lại nhiều lần',
    },
    {
      id: 'f2',
      front: 'Chu kỳ vàng của Spaced Repetition thường là?',
      back: 'Ôn lại sau 1 ngày → 3 ngày → 7 ngày → 14 ngày để giữ kiến thức trong trí nhớ dài hạn.',
      hint: '4 con số tăng dần',
    },
    {
      id: 'f3',
      front: 'Đường cong lãng quên do ai phát hiện?',
      back: 'Hermann Ebbinghaus — chỉ ra rằng con người quên nhanh nhất ngay trong 24 giờ đầu nếu không ôn lại.',
      hint: 'Nhà tâm lý học người Đức bắt đầu bằng chữ E',
    },
    {
      id: 'f4',
      front: 'Dấu hiệu cho thấy em đã hiểu sâu theo kỹ thuật Feynman?',
      back: 'Em có thể giải thích khái niệm đó thật ngắn gọn, đơn giản bằng lời của chính mình kèm ví dụ dễ hiểu.',
      hint: 'Hãy nghĩ đến việc giảng cho một em bé',
    },
    {
      id: 'f5',
      front: '1 phiên Pomodoro tiêu chuẩn kéo dài bao lâu?',
      back: '25 phút tập trung cao độ + 5 phút nghỉ ngơi nhẹ nhàng. Sau 4 phiên thì nghỉ dài 15–20 phút.',
      hint: '25 + 5',
    },
    {
      id: 'f6',
      front: 'Vì sao việc trộn câu hỏi & đáp án khi ôn rất hiệu quả?',
      back: 'Vì nó tránh việc não "nhớ vẹt vị trí" (như câu 1 luôn là B) và buộc mình hiểu đúng nội dung.',
      hint: 'Chống học tủ theo thứ tự',
    },
    {
      id: 'f7',
      front: 'Giai đoạn nào não "lưu file" từ trí nhớ ngắn hạn sang dài hạn?',
      back: 'Trong khi ngủ đủ và ngủ sâu (7–8 tiếng mỗi đêm).',
      hint: 'Không phải thức trắng đêm đâu nhé!',
    },
    {
      id: 'f8',
      front: 'Bí quyết giữ tinh thần vui vẻ khi ôn thi?',
      back: 'Chia nhỏ bài học, ăn uống đầy đủ, thưởng cho bản thân sau mỗi mục tiêu nhỏ và nhận cái ôm động viên từ A.Phúc 💖',
      hint: 'Chăm sóc cả trái tim lẫn bộ não',
    },
  ],
  quizzes: [
    {
      id: 'q1',
      question: 'Phương pháp nào dưới đây là ví dụ chuẩn nhất của Active Recall?',
      options: [
        'Gấp sách lại và tự kiểm tra bằng flashcard hoặc câu hỏi trắc nghiệm',
        'Highlight thật nhiều màu rực rỡ trên toàn bộ trang sách',
        'Đọc thầm đi đọc thầm lại cùng một đoạn văn 10 lần liên tiếp',
        'Chép lại nguyên văn giáo trình mà không suy nghĩ',
      ],
      correctIndex: 0,
      explanation:
        'Active Recall đòi hỏi não phải chủ động "truy xuất" thông tin từ trí nhớ như khi làm flashcard hoặc trắc nghiệm.',
      difficulty: 'easy',
    },
    {
      id: 'q2',
      question: 'Vì sao đọc đi đọc lại tài liệu thường không hiệu quả như tự kiểm tra?',
      options: [
        'Vì nó tốn quá nhiều mực bút',
        'Vì nó tạo cảm giác "quen mắt" (ảo giác đã thuộc) nhưng khó nhớ ra khi cần',
        'Vì mắt không thể đọc chữ tiếng Việt nhiều lần',
        'Vì tài liệu luôn bị sai chính tả',
      ],
      correctIndex: 1,
      explanation:
        'Sự quen thuộc khi nhìn thấy chữ khiến não tưởng nhầm là mình đã nhớ, nhưng lúc tự gọi ra lại bị trống rỗng.',
      difficulty: 'medium',
    },
    {
      id: 'q3',
      question: 'Chu kỳ ôn tập giãn cách (Spaced Repetition) phổ biến là?',
      options: [
        '1 giờ - 2 giờ - 3 giờ - 4 giờ',
        'Học dồn 10 tiếng liên tục đêm trước ngày thi',
        '1 ngày - 3 ngày - 7 ngày - 14 ngày',
        'Chỉ ôn 1 lần duy nhất trước khi thi 5 phút',
      ],
      correctIndex: 2,
      explanation:
        'Ôn lại sau 1 → 3 → 7 → 14 ngày giúp đánh trúng thời điểm não bắt đầu quên và làm phẳng đường cong lãng quên.',
      difficulty: 'easy',
    },
    {
      id: 'q4',
      question: 'Đường cong lãng quên (Forgetting Curve) là khái niệm nổi tiếng của ai?',
      options: [
        'Albert Einstein',
        'Isaac Newton',
        'Sigmund Freud',
        'Hermann Ebbinghaus',
      ],
      correctIndex: 3,
      explanation:
        'Hermann Ebbinghaus là nhà tâm lý học đầu tiên nghiên cứu thực nghiệm và vẽ ra đường cong lãng quên.',
      difficulty: 'medium',
    },
    {
      id: 'q5',
      question: 'Trong kỹ thuật Feynman, khi em giải thích bị vấp hoặc lúng túng thì nên làm gì?',
      options: [
        'Bỏ qua phần đó luôn không học nữa',
        'Quay lại tài liệu đọc kỹ đúng chỗ bị khựng rồi giải thích lại đơn giản hơn',
        'Cố dùng nhiều thuật ngữ khó hơn để nghe cho chuyên nghiệp',
        'Thức trắng đêm để chép phạt phần đó',
      ],
      correctIndex: 1,
      explanation:
        'Chỗ bị vấp chính là lỗ hổng kiến thức quý giá giúp em biết mình cần bổ sung đúng chỗ nào.',
      difficulty: 'easy',
    },
    {
      id: 'q6',
      question: 'Thời lượng chuẩn của 1 phiên học Pomodoro là bao nhiêu?',
      options: [
        '25 phút tập trung và 5 phút nghỉ ngắn',
        '60 phút học và không nghỉ',
        '5 phút học và 25 phút lướt điện thoại',
        '90 phút học liên tục',
      ],
      correctIndex: 0,
      explanation:
        'Công thức gốc của Pomodoro là 25 phút làm việc tập trung + 5 phút nghỉ ngắn giúp duy trì sự minh mẫn.',
      difficulty: 'easy',
    },
    {
      id: 'q7',
      question: 'Sau khi hoàn thành 4 phiên Pomodoro liên tiếp, chúng ta nên làm gì?',
      options: [
        'Tăng gấp đôi thời gian học thành 50 phút',
        'Nghỉ giải lao dài hơn khoảng 15–20 phút để não nạp năng lượng',
        'Bỏ luôn việc ôn bài trong tuần đó',
        'Uống 5 ly cà phê liên tiếp',
      ],
      correctIndex: 1,
      explanation:
        'Nghỉ dài sau mỗi 4 phiên giúp não thư giãn thực sự, tránh kiệt sức và giữ hiệu suất cao cho buổi học tiếp theo.',
      difficulty: 'medium',
    },
    {
      id: 'q8',
      question: 'Tại sao việc ngủ đủ giấc đặc biệt quan trọng trong mùa ôn thi?',
      options: [
        'Vì ngủ giúp bài tự động viết vào giấy',
        'Vì khi ngủ sâu, não củng cố và chuyển kiến thức sang trí nhớ dài hạn',
        'Vì ngủ sẽ giúp giảm số câu trong đề thi',
        'Vì ngủ làm tăng tốc độ viết chữ',
      ],
      correctIndex: 1,
      explanation:
        'Trong giấc ngủ, não sắp xếp thông tin mới và củng cố kết nối thần kinh, giúp em nhớ chắc chắn hơn nhiều so với thức khuya.',
      difficulty: 'easy',
    },
    {
      id: 'q9',
      question: 'Chức năng "Trộn câu hỏi và trộn đáp án" trên web giúp em tránh lỗi nào?',
      options: [
        'Tránh lỗi mất mạng Internet',
        'Tránh nhớ máy móc vị trí đáp án A/B/C/D thay vì hiểu câu hỏi',
        'Tránh phải đọc đề bài',
        'Tránh làm bài quá nhanh',
      ],
      correctIndex: 1,
      explanation:
        'Khi đáp án đổi chỗ liên tục, em phải thực sự hiểu nội dung mới chọn đúng được — vào thi đề có đảo mã cũng không sợ!',
      difficulty: 'medium',
    },
    {
      id: 'q10',
      question: 'Sự kết hợp nào sau đây giúp tối ưu nhất khi ôn một môn khó?',
      options: [
        'Đọc lướt một lần rồi đi ngủ luôn không cần làm bài tập',
        'Thức đến 4h sáng học nhồi trước giờ thi',
        'Học hiểu theo ý chính + vẽ sơ đồ tư duy + làm quiz/flashcard lặp lại giãn cách',
        'Chỉ xem ảnh meme trên mạng rồi hy vọng may mắn',
      ],
      correctIndex: 2,
      explanation:
        'Kết hợp Hiểu sâu (Sơ đồ tư duy/Feynman) + Active Recall (Quiz/Flashcard) + Spaced Repetition là combo bất bại!',
      difficulty: 'easy',
    },
  ],
};
