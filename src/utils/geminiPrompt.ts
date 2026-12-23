export interface GeminiPromptOptions {
  subjectHint?: string;
  questionCount?: number;
  difficulty?: 'easy' | 'medium' | 'hard';
}

const DIFFICULTY_LABELS: Record<'easy' | 'medium' | 'hard', string> = {
  easy: 'Cơ bản, dễ nhớ, sát ý chính trong tài liệu',
  medium: 'Vừa phải (kết hợp ghi nhớ + hiểu bản chất + vận dụng nhẹ)',
  hard: 'Nâng cao, có câu hỏi phân tích tình huống và bẫy dễ nhầm',
};

export function buildGeminiPrompt(options: GeminiPromptOptions = {}): string {
  const subjectLine = options.subjectHint?.trim()
    ? `Môn học / Chủ đề: ${options.subjectHint.trim()}`
    : 'Môn học / Chủ đề: (tự xác định từ tài liệu đính kèm)';
  const count = options.questionCount ?? 15;
  const diffLabel = DIFFICULTY_LABELS[options.difficulty ?? 'medium'];

  return `Bạn là một trợ lý học tập xuất sắc, dịu dàng và giỏi sư phạm, đang soạn bộ bài ôn tập siêu trực quan cho bạn Vũ Hà Yến Nhi.

${subjectLine}
Số câu trắc nghiệm mong muốn: ${count} câu
Mức độ: ${diffLabel}

Hãy đọc thật kỹ TÀI LIỆU / ĐỀ CƯƠNG mà mình gửi kèm (ngay phía dưới hoặc file đính kèm), rồi chắt lọc toàn bộ kiến thức quan trọng nhất.

YÊU CẦU ĐẦU RA CỰC KỲ QUAN TRỌNG:
1. CHỈ trả về DUY NHẤT MỘT khối code JSON hợp lệ (\`\`\`json ... \`\`\`), KHÔNG viết thêm lời mở đầu hay kết luận ngoài khối JSON.
2. Viết hoàn toàn bằng tiếng Việt tự nhiên, ngắn gọn, súc tích, dễ hiểu, giữ nguyên thuật ngữ chuyên ngành quan trọng.
3. Không dùng dấu ngoặc kép thừa bên trong chuỗi JSON (nếu cần trích dẫn thì dùng dấu nháy đơn ' hoặc escape \\"). Không để dấu phẩy thừa ở cuối mảng/object.
4. Sơ đồ tư duy ("mindMap") cần có 1 nút gốc -> 3 đến 5 nhánh lớn -> mỗi nhánh lớn có 2 đến 4 nhánh con, mỗi nút có trường "note" giải thích ngắn gọn.
5. Mỗi câu trắc nghiệm PHẢI có ĐÚNG 4 đáp án trong "options", "correctIndex" là số nguyên từ 0 đến 3 (0=đáp án đầu tiên, 1=thứ hai, 2=thứ ba, 3=thứ tư). Đa dạng vị trí đáp án đúng, kèm "explanation" giải thích rõ vì sao đúng.

CẤU TRÚC JSON BẮT BUỘC:
\`\`\`json
{
  "subject": "Tên môn học ngắn gọn (vd: Kinh tế vi mô, Tâm lý học, Tiếng Anh...)",
  "title": "Tên bài học ngắn gọn, dễ nhớ",
  "emoji": "1 emoji xinh xắn phù hợp chủ đề",
  "colorTheme": "pink",
  "summary": "Tóm tắt toàn bài trong 2-3 câu ngắn gọn, truyền cảm hứng",
  "estimatedMinutes": 15,
  "lessons": [
    {
      "id": "l1",
      "title": "Tên phần kiến thức 1",
      "icon": "💡",
      "keyPoint": "1 câu chốt cốt lõi nhất của phần này",
      "bullets": [
        "Ý ngắn gọn 1 (tối đa 1-2 dòng)",
        "Ý ngắn gọn 2",
        "Ý ngắn gọn 3"
      ],
      "example": "Ví dụ thực tế siêu dễ hiểu (nếu có)",
      "memoryTip": "Mẹo nhớ nhanh / câu thần chú dễ thuộc"
    }
  ],
  "mindMap": {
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
          },
          {
            "id": "n1-2",
            "label": "Ý con 1.2",
            "note": "Giải thích chi tiết ý 1.2"
          }
        ]
      }
    ]
  },
  "flashcards": [
    {
      "id": "f1",
      "front": "Câu hỏi / thuật ngữ mặt trước",
      "back": "Đáp án / định nghĩa ngắn gọn, dễ nhớ mặt sau",
      "hint": "Gợi ý nhỏ (có thể để trống)"
    }
  ],
  "quizzes": [
    {
      "id": "q1",
      "question": "Nội dung câu hỏi trắc nghiệm rõ ràng?",
      "options": [
        "Đáp án thứ nhất",
        "Đáp án thứ hai",
        "Đáp án thứ ba",
        "Đáp án thứ tư"
      ],
      "correctIndex": 0,
      "explanation": "Giải thích ngắn gọn, dễ hiểu vì sao đáp án này đúng.",
      "difficulty": "easy"
    }
  ]
}
\`\`\`

Ghi chú về "colorTheme": chỉ chọn 1 trong 5 giá trị: "pink", "lavender", "peach", "mint", "sky".
Tạo từ 3-6 phần "lessons", 6-12 thẻ "flashcards", và đúng ${count} câu "quizzes".

---
👇 TÀI LIỆU CỦA MÌNH BẮT ĐẦU TỪ ĐÂY (hoặc xem file đính kèm):
`;
}

export const GEMINI_FIX_PROMPT = `Khối JSON vừa rồi bị lỗi cú pháp hoặc thiếu dấu đóng ngoặc. Hãy sửa lại và CHỈ trả về DUY NHẤT một khối JSON hoàn chỉnh, hợp lệ (\`\`\`json ... \`\`\`), không cắt giữa chừng, không thêm bình luận bên ngoài nhé!`;
