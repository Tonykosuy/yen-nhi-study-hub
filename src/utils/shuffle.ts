import type { QuizQuestion } from '../types/study';

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface PrepareQuizOptions {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  limit?: number | null;
  onlyIds?: string[];
}

export function prepareQuizQuestions(
  questions: QuizQuestion[],
  options: PrepareQuizOptions
): QuizQuestion[] {
  let pool = options.onlyIds?.length
    ? questions.filter((q) => options.onlyIds!.includes(q.id))
    : [...questions];

  if (options.shuffleQuestions) {
    pool = shuffleArray(pool);
  }

  if (options.limit && options.limit > 0 && options.limit < pool.length) {
    pool = pool.slice(0, options.limit);
  }

  if (!options.shuffleOptions) {
    return pool.map((q) => ({ ...q, options: [...q.options] }));
  }

  return pool.map((q) => {
    const indexed = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    const shuffled = shuffleArray(indexed);
    const newCorrectIndex = Math.max(
      0,
      shuffled.findIndex((item) => item.isCorrect)
    );
    return {
      ...q,
      options: shuffled.map((item) => item.text),
      correctIndex: newCorrectIndex,
    };
  });
}

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
