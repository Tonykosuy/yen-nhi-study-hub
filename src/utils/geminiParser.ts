import type {
  Flashcard,
  LessonSection,
  MindMapNode,
  QuizQuestion,
  StudyPack,
  ThemeColor,
} from '../types/study';

export type ParseResult =
  | { ok: true; pack: StudyPack; warnings: string[] }
  | { ok: false; error: string };

const VALID_THEMES: ThemeColor[] = ['pink', 'lavender', 'peach', 'mint', 'sky'];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function cleanJsonString(raw: string): string {
  let s = raw.trim();
  // Remove BOM if present
  s = s.replace(/^\uFEFF/, '');
  // Extract fenced JSON block if present
  const fenceMatch = s.match(/```(?:json|JSON)?\s*([\s\S]*?)```/);
  if (fenceMatch && fenceMatch[1]) {
    s = fenceMatch[1].trim();
  } else {
    const firstBrace = s.indexOf('{');
    const lastBrace = s.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      s = s.slice(firstBrace, lastBrace + 1);
    }
  }
  // Normalize smart quotes that Gemini sometimes inserts
  s = s.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
  // Remove trailing commas before closing } or ]
  s = s.replace(/,\s*([}\]])/g, '$1');
  return s;
}

function normalizeAnswerIndex(raw: unknown, optionsLen: number): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const idx = Math.round(raw);
    return Math.min(Math.max(idx, 0), Math.max(0, optionsLen - 1));
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim().toUpperCase();
    const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, E: 4 };
    if (trimmed in letterMap) {
      return Math.min(letterMap[trimmed], Math.max(0, optionsLen - 1));
    }
    const num = Number(trimmed);
    if (Number.isFinite(num)) {
      return Math.min(Math.max(Math.round(num), 0), Math.max(0, optionsLen - 1));
    }
  }
  return 0;
}

function normalizeMindMapNode(raw: unknown, fallbackId: string): MindMapNode | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const label = String(obj.label ?? obj.title ?? obj.name ?? '').trim();
  if (!label) return null;
  const childrenRaw = Array.isArray(obj.children) ? obj.children : [];
  const children = childrenRaw
    .map((child, idx) => normalizeMindMapNode(child, `${fallbackId}-${idx + 1}`))
    .filter((c): c is MindMapNode => c !== null);

  return {
    id: String(obj.id ?? fallbackId),
    label,
    emoji: typeof obj.emoji === 'string' ? obj.emoji.trim() : undefined,
    note: typeof obj.note === 'string' ? obj.note.trim() : undefined,
    children: children.length > 0 ? children : undefined,
  };
}

function buildFallbackMindMap(title: string, emoji: string, lessons: LessonSection[]): MindMapNode {
  return {
    id: 'root',
    label: title,
    emoji,
    note: 'Sơ đồ tổng hợp tự động từ các phần kiến thức chính của bài học.',
    children: lessons.map((l, idx) => ({
      id: `auto-n${idx + 1}`,
      label: l.title,
      emoji: l.icon || '📌',
      note: l.keyPoint,
      children: l.bullets.slice(0, 4).map((b, bIdx) => ({
        id: `auto-n${idx + 1}-${bIdx + 1}`,
        label: b.length > 52 ? `${b.slice(0, 50).trim()}…` : b,
        note: b,
      })),
    })),
  };
}

function buildFallbackFlashcards(lessons: LessonSection[]): Flashcard[] {
  return lessons.map((l, idx) => ({
    id: `auto-f${idx + 1}`,
    front: `Ý cốt lõi của phần "${l.title}" là gì?`,
    back: l.keyPoint || l.bullets[0] || 'Hãy xem lại phần kiến thức tương ứng nhé!',
    hint: l.memoryTip,
  }));
}

export function parseGeminiOutput(rawText: string): ParseResult {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'Chưa có nội dung nào để phân tích. Em bé dán kết quả từ Gemini vào ô nhé!' };
  }

  const cleaned = cleanJsonString(rawText);
  let parsed: unknown;

  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi cú pháp JSON';
    return {
      ok: false,
      error: `Không đọc được JSON (${message}). Có thể Gemini trả lời thiếu dấu đóng ngoặc hoặc có ký tự lạ. Em bé bấm nút "Copy câu nhắc Gemini sửa JSON" rồi dán lại bản sửa nhé!`,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Dữ liệu JSON phải là một đối tượng { ... } chứa thông tin bài học.',
    };
  }

  const obj = parsed as Record<string, unknown>;
  const warnings: string[] = [];

  const subject = String(obj.subject ?? 'Môn học chung').trim() || 'Môn học chung';
  const title = String(obj.title ?? 'Bài ôn tập mới').trim() || 'Bài ôn tập mới';
  const emoji = String(obj.emoji ?? '📚').trim() || '📚';
  const rawTheme = String(obj.colorTheme ?? 'pink').toLowerCase() as ThemeColor;
  const colorTheme: ThemeColor = VALID_THEMES.includes(rawTheme) ? rawTheme : 'pink';
  const summary =
    String(obj.summary ?? 'Bộ kiến thức và câu hỏi ôn tập được tạo từ tài liệu của Yến Nhi.').trim();
  const estimatedMinutesRaw = Number(obj.estimatedMinutes);
  const estimatedMinutes =
    Number.isFinite(estimatedMinutesRaw) && estimatedMinutesRaw > 0
      ? Math.round(estimatedMinutesRaw)
      : 15;

  // Lessons
  const lessonsRaw = Array.isArray(obj.lessons) ? obj.lessons : [];
  const lessons: LessonSection[] = lessonsRaw
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const l = item as Record<string, unknown>;
      const lTitle = String(l.title ?? `Phần ${idx + 1}`).trim();
      const bullets = Array.isArray(l.bullets)
        ? l.bullets.map((b) => String(b).trim()).filter(Boolean)
        : [];
      const keyPoint = String(l.keyPoint ?? bullets[0] ?? '').trim();
      if (!lTitle && !keyPoint && bullets.length === 0) return null;
      const section: LessonSection = {
        id: String(l.id ?? `l${idx + 1}`).trim() || `l${idx + 1}`,
        title: lTitle,
        icon: typeof l.icon === 'string' && l.icon.trim() ? l.icon.trim() : '✨',
        keyPoint: keyPoint || lTitle,
        bullets,
        example: typeof l.example === 'string' && l.example.trim() ? l.example.trim() : undefined,
        memoryTip:
          typeof l.memoryTip === 'string' && l.memoryTip.trim() ? l.memoryTip.trim() : undefined,
      };
      return section;
    })
    .filter((l): l is LessonSection => l !== null);

  // Quizzes
  const quizzesRaw = Array.isArray(obj.quizzes) ? obj.quizzes : [];
  const quizzes: QuizQuestion[] = quizzesRaw
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const q = item as Record<string, unknown>;
      const question = String(q.question ?? '').trim();
      const options = Array.isArray(q.options)
        ? q.options.map((o) => String(o).trim()).filter(Boolean)
        : [];
      if (!question || options.length < 2) return null;
      const correctIndex = normalizeAnswerIndex(
        q.correctIndex ?? q.answer ?? q.correctAnswer,
        options.length
      );
      const diffRaw = String(q.difficulty ?? 'medium').toLowerCase();
      const difficulty =
        diffRaw === 'easy' || diffRaw === 'medium' || diffRaw === 'hard'
          ? diffRaw
          : undefined;
      return {
        id: String(q.id ?? `q${idx + 1}`).trim() || `q${idx + 1}`,
        question,
        options: options.slice(0, 4),
        correctIndex: Math.min(correctIndex, Math.min(options.length, 4) - 1),
        explanation:
          typeof q.explanation === 'string' && q.explanation.trim()
            ? q.explanation.trim()
            : undefined,
        difficulty,
      } as QuizQuestion;
    })
    .filter((q): q is QuizQuestion => q !== null);

  if (lessons.length === 0 && quizzes.length === 0) {
    return {
      ok: false,
      error: 'JSON chưa có phần "lessons" (kiến thức) hay "quizzes" (câu hỏi trắc nghiệm). Em bé kiểm tra lại kết quả từ Gemini nhé!',
    };
  }

  // Mind map (with auto fallback)
  let mindMap = normalizeMindMapNode(obj.mindMap, 'root');
  if (!mindMap) {
    mindMap = buildFallbackMindMap(title, emoji, lessons);
    if (lessons.length > 0) {
      warnings.push('Gemini chưa trả sơ đồ tư duy nên web đã tự dựng sơ đồ từ các phần kiến thức.');
    }
  }

  // Flashcards (with auto fallback)
  const flashcardsRaw = Array.isArray(obj.flashcards) ? obj.flashcards : [];
  let flashcards: Flashcard[] = flashcardsRaw
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const f = item as Record<string, unknown>;
      const front = String(f.front ?? f.question ?? '').trim();
      const back = String(f.back ?? f.answer ?? '').trim();
      if (!front || !back) return null;
      return {
        id: String(f.id ?? `f${idx + 1}`).trim() || `f${idx + 1}`,
        front,
        back,
        hint: typeof f.hint === 'string' && f.hint.trim() ? f.hint.trim() : undefined,
      } as Flashcard;
    })
    .filter((f): f is Flashcard => f !== null);

  if (flashcards.length === 0 && lessons.length > 0) {
    flashcards = buildFallbackFlashcards(lessons);
    warnings.push('Web đã tự tạo thêm flashcard từ ý chính của các phần kiến thức.');
  }

  if (quizzes.length === 0) {
    warnings.push('Bài này chưa có câu hỏi trắc nghiệm (có thể bổ sung sau).');
  }

  const now = new Date().toISOString();
  const pack: StudyPack = {
    id: makeId('pack'),
    subject,
    title,
    emoji,
    colorTheme,
    summary,
    estimatedMinutes,
    createdAt: now,
    updatedAt: now,
    lessons,
    mindMap,
    flashcards,
    quizzes,
  };

  return { ok: true, pack, warnings };
}
