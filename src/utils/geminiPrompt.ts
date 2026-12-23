export type StudyGoal = 'cram' | 'focused' | 'deep';
export type QuestionMode = 'custom' | 'all_from_doc';

export interface GeminiPromptOptions {
  subjectHint?: string;
  studyGoal?: StudyGoal;
  questionMode?: QuestionMode;
  questionCount?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  includeMindMap?: boolean;
  includeFlashcards?: boolean;
  detailedExplanations?: boolean;
}

const DIFFICULTY_LABELS: Record<'easy' | 'medium' | 'hard', string> = {
  easy: 'Cơ bản, dễ nhớ, sát ý chính trong tài liệu',
  medium: 'Vừa phải (kết hợp ghi nhớ + hiểu bản chất + vận dụng nhẹ)',
  hard: 'Nâng cao, có câu hỏi phân tích tình huống và bẫy dễ nhầm',
};

const GOAL_INSTRUCTIONS: Record<StudyGoal, { title: string; guide: string; lessonCount: string; flashcardCount: string }> = {
  cram: {
    title: 'Ôn gấp (Cấp tốc trước giờ thi)',
    guide:
      'Ưu tiên siêu cô đọng, gạch đầu dòng ngắn gọn (tối đa 1 dòng/ý), tập trung 100% vào từ khóa dễ trúng tủ, định nghĩa then chốt và mẹo nhớ thần tốc (memoryTip thật bắt tai).',
    lessonCount: '2–3 phần tóm tắt cực ngắn',
    flashcardCount: '6–8 thẻ từ khóa vàng',
  },
  focused: {
    title: 'Ôn trọng tâm (Hiệu quả & chắc điểm)',
    guide:
      'Cân bằng giữa lý thuyết cốt lõi và vận dụng; nhấn mạnh các khái niệm dễ nhầm lẫn, phân biệt rõ ràng các cặp phạm trù/công thức hay ra thi.',
    lessonCount: '3–5 phần kiến thức trọng tâm',
    flashcardCount: '10–14 thẻ trọng tâm',
  },
  deep: {
    title: 'Ôn vững sâu rộng (Hiểu tận gốc, nắm trọn bài)',
    guide:
      'Bao phủ toàn diện mọi chương/mục trong tài liệu, KHÔNG bỏ sót ý quan trọng; phân tích sâu bản chất, đưa ví dụ thực tế sinh động, mở rộng liên hệ giữa các ý.',
    lessonCount: '5–7 phần phân tích sâu',
    flashcardCount: '15–20 thẻ chuyên sâu',
  },
};

export function buildGeminiPrompt(options: GeminiPromptOptions = {}): string {
  const goal = options.studyGoal ?? 'focused';
  const goalMeta = GOAL_INSTRUCTIONS[goal];
  const questionMode = options.questionMode ?? 'custom';
  const count = Math.min(300, Math.max(5, Math.round(options.questionCount ?? 20)));
  const diffLabel = DIFFICULTY_LABELS[options.difficulty ?? 'medium'];
  const includeMindMap = options.includeMindMap ?? true;
  const includeFlashcards = options.includeFlashcards ?? true;
  const detailedExplanations = options.detailedExplanations ?? true;

  const subjectLine = options.subjectHint?.trim()
    ? `Môn học / Chủ đề: ${options.subjectHint.trim()}`
    : 'Môn học / Chủ đề: (tự xác định từ tài liệu đính kèm)';

  const questionRequirement =
    questionMode === 'all_from_doc'
      ? 'Xuất TOÀN BỘ câu hỏi trắc nghiệm có trong tài liệu (KHÔNG cắt bớt, KHÔNG bỏ sót bất kỳ câu nào). Tự sửa nhẹ lỗi chính tả OCR nếu có nhưng giữ nguyên nghĩa gốc.'
      : `Tạo đúng ${count} câu trắc nghiệm chất lượng cao bám sát tài liệu.`;

  const mindMapRule = includeMindMap
    ? '4. Sơ đồ tư duy ("mindMap") cần có 1 nút gốc -> 3 đến 6 nhánh lớn -> mỗi nhánh lớn có 2 đến 4 nhánh con, mỗi nút có trường "note" giải thích ngắn gọn.'
    : '4. Không cần vẽ sơ đồ tư duy phức tạp: chỉ cần để "mindMap" tối giản với 1 nút gốc và mảng "children": [].';

  const flashcardRule = includeFlashcards
    ? `6. Tạo ${goalMeta.flashcardCount} trong mảng "flashcards" bám sát mục tiêu "${goalMeta.title}".`
    : '6. Để mảng "flashcards": [] (không cần tạo flashcard ở lượt này).';

  const explanationRule = detailedExplanations
    ? 'Mỗi câu PHẢI có "explanation" giải thích rõ ràng, dễ hiểu vì sao đáp án đó đúng (và chỉ ra bẫy nếu có).'
    : 'Trường "explanation" viết cực ngắn gọn 1 câu chốt hoặc bỏ trống nếu không cần.';

  const mindMapJson = includeMindMap
    ? `{
    "id": "root",
    "label": "Chủ đề trung tâm",
    "emoji": "🌸",
    "note": "Giải thích tổng quan chủ đề",
    "children": [
      {
        "id": "n1",
        "label": "Nhánh chính 1",
        "emoji": "📌",
        "note": "Ghi chú ngắn gọn cho nhánh 1",
        "children": [
          {
            "id": "n1-1",
            "label": "Ý con 1.1",
            "note": "Giải thích chi tiết ý 1.1"
          }
        ]
      }
    ]
  }`
    : `{
    "id": "root",
    "label": "Chủ đề chính",
    "emoji": "📌",
    "note": "Tóm tắt nhanh",
    "children": []
  }`;

  const flashcardJson = includeFlashcards
    ? `[
    {
      "id": "f1",
      "front": "Câu hỏi / thuật ngữ mặt trước",
      "back": "Đáp án / định nghĩa ngắn gọn, dễ nhớ mặt sau",
      "hint": "Gợi ý nhỏ (có thể để trống)"
    }
  ]`
    : `[]`;

  return `Bạn là một trợ lý học tập xuất sắc, dịu dàng và giỏi sư phạm, đang soạn bộ bài ôn tập siêu trực quan cho bạn Vũ Hà Yến Nhi.

${subjectLine}
Chế độ ôn tập: ${goalMeta.title}
Yêu cầu sư phạm: ${goalMeta.guide}
Số lượng câu trắc nghiệm: ${questionMode === 'all_from_doc' ? 'TOÀN BỘ câu hỏi trong tài liệu' : `${count} câu`}
Mức độ câu hỏi: ${diffLabel}

Hãy đọc thật kỹ TÀI LIỆU / ĐỀ CƯƠNG mà mình gửi kèm (ngay phía dưới hoặc file đính kèm), rồi chắt lọc toàn bộ kiến thức phù hợp với chế độ đã chọn.

YÊU CẦU ĐẦU RA CỰC KỲ QUAN TRỌNG:
1. CHỈ trả về DUY NHẤT MỘT khối code JSON hợp lệ (\`\`\`json ... \`\`\`), KHÔNG viết thêm lời mở đầu hay kết luận ngoài khối JSON.
2. Viết hoàn toàn bằng tiếng Việt tự nhiên, dễ hiểu, giữ nguyên thuật ngữ chuyên ngành quan trọng.
3. Không dùng dấu ngoặc kép thừa bên trong chuỗi JSON (nếu cần trích dẫn thì dùng dấu nháy đơn ' hoặc escape \\"). Không để dấu phẩy thừa ở cuối mảng/object.
${mindMapRule}
5. ${questionRequirement} Mỗi câu trắc nghiệm PHẢI có ĐÚNG 4 đáp án trong "options", "correctIndex" là số nguyên từ 0 đến 3 (0=A, 1=B, 2=C, 3=D). ${explanationRule}
${flashcardRule}
7. Tạo ${goalMeta.lessonCount} trong mảng "lessons".

CẤU TRÚC JSON BẮT BUỘC:
\`\`\`json
{
  "subject": "Tên môn học ngắn gọn (vd: Triết học Mác-Lênin, Kinh tế vi mô...)",
  "title": "Tên bài học ngắn gọn, dễ nhớ",
  "emoji": "1 emoji xinh xắn phù hợp chủ đề",
  "colorTheme": "pink",
  "summary": "Tóm tắt toàn bài trong 2-3 câu ngắn gọn, truyền cảm hứng",
  "estimatedMinutes": 20,
  "lessons": [
    {
      "id": "l1",
      "title": "Tên phần kiến thức 1",
      "icon": "💡",
      "keyPoint": "1 câu chốt cốt lõi nhất của phần này",
      "bullets": [
        "Ý ngắn gọn 1",
        "Ý ngắn gọn 2",
        "Ý ngắn gọn 3"
      ],
      "example": "Ví dụ thực tế siêu dễ hiểu (nếu có)",
      "memoryTip": "Mẹo nhớ nhanh / câu thần chú dễ thuộc"
    }
  ],
  "mindMap": ${mindMapJson},
  "flashcards": ${flashcardJson},
  "quizzes": [
    {
      "id": "q1",
      "question": "Nội dung câu hỏi trắc nghiệm rõ ràng?",
      "options": [
        "Đáp án A",
        "Đáp án B",
        "Đáp án C",
        "Đáp án D"
      ],
      "correctIndex": 0,
      "explanation": "${detailedExplanations ? 'Giải thích rõ ràng, dễ hiểu vì sao đáp án này đúng.' : '1 câu chốt ngắn gọn.'}",
      "difficulty": "${options.difficulty ?? 'medium'}"
    }
  ]
}
\`\`\`

Ghi chú về "colorTheme": chỉ chọn 1 trong 5 giá trị: "pink", "lavender", "peach", "mint", "sky".

---
👇 TÀI LIỆU CỦA MÌNH BẮT ĐẦU TỪ ĐÂY (hoặc xem file đính kèm):
`;
}

export const GEMINI_FIX_PROMPT = `Khối JSON vừa rồi bị lỗi cú pháp hoặc thiếu dấu đóng ngoặc. Hãy sửa lại và CHỈ trả về DUY NHẤT một khối JSON hoàn chỉnh, hợp lệ (\`\`\`json ... \`\`\`), không cắt giữa chừng, không thêm bình luận bên ngoài nhé!`;
