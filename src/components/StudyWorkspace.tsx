import { ArrowLeft, BookOpen, GitBranch, Layers, Target } from 'lucide-react';
import { THEME_STYLES } from '../data/themes';
import type { PackProgress, QuizAttempt, StudyPack, WorkspaceTab } from '../types/study';
import { FlashcardView } from './FlashcardView';
import { LessonView } from './LessonView';
import { MindMapView } from './MindMapView';
import { QuizView } from './QuizView';

interface StudyWorkspaceProps {
  pack: StudyPack;
  progress?: PackProgress;
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  onBack: () => void;
  onToggleLesson: (lessonId: string) => void;
  onRateFlashcard: (cardId: string, rating: 'mastered' | 'review') => void;
  onRecordSingleAnswer: (packId: string, questionId: string, isCorrect: boolean) => void;
  onRecordQuiz: (attempt: QuizAttempt, answeredCorrectIds: string[]) => void;
}

export function StudyWorkspace({
  pack,
  progress,
  activeTab,
  onChangeTab,
  onBack,
  onToggleLesson,
  onRateFlashcard,
  onRecordSingleAnswer,
  onRecordQuiz,
}: StudyWorkspaceProps) {
  const style = THEME_STYLES[pack.colorTheme] || THEME_STYLES.pink;
  const completedLessons = progress?.completedLessonIds || [];
  const masteredCards = progress?.masteredFlashcardIds || [];
  const reviewCards = progress?.reviewFlashcardIds || [];
  const wrongIds = progress?.wrongQuestionIds || [];

  const tabs: { id: WorkspaceTab; label: string; icon: typeof BookOpen; badge?: string }[] = [
    {
      id: 'lessons',
      label: 'Kiến Thức',
      icon: BookOpen,
      badge: `${completedLessons.length}/${pack.lessons.length}`,
    },
    {
      id: 'mindmap',
      label: 'Sơ Đồ Tư Duy',
      icon: GitBranch,
    },
    {
      id: 'flashcards',
      label: 'Flashcard',
      icon: Layers,
      badge: `${masteredCards.length}/${pack.flashcards.length}`,
    },
    {
      id: 'quiz',
      label: 'Trắc Nghiệm',
      icon: Target,
      badge: wrongIds.length > 0 ? `${wrongIds.length} sai` : `${pack.quizzes.length} câu`,
    },
  ];

  return (
    <div className="space-y-5 pb-24 md:pb-12">
      {/* Pack Header Card */}
      <div className={`rounded-[1.75rem] border-2 ${style.border} ${style.headerBg} p-5 sm:p-6 shadow-md`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onBack}
            className="cute-btn inline-flex items-center gap-1.5 bg-white/85 hover:bg-white text-rose-700 text-xs font-bold px-3.5 py-2 rounded-full border border-white shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại thư viện
          </button>

          <span className={`text-xs font-bold px-3 py-1 rounded-full ${style.badgeBg} ${style.badgeText}`}>
            {pack.subject} • ~{pack.estimatedMinutes} phút
          </span>
        </div>

        <div className="mt-4 flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-white/85 border border-white shadow-sm flex items-center justify-center text-3xl shrink-0">
            {pack.emoji}
          </div>
          <div className="min-w-0">
            <h1 className={`font-display text-2xl sm:text-3xl font-bold leading-tight ${style.headerText}`}>
              {pack.title}
            </h1>
            <p className="text-sm text-rose-800/80 mt-1 line-clamp-2">{pack.summary}</p>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`cute-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-display font-bold cursor-pointer transition-all ${
                  active
                    ? 'bg-white text-rose-800 shadow-md border-2 border-pink-200 scale-[1.02]'
                    : 'bg-white/55 hover:bg-white/85 text-rose-800/75 border-2 border-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      active ? 'bg-pink-100 text-pink-600' : 'bg-white/70 text-rose-600/80'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <div className="animate-pop-in">
        {activeTab === 'lessons' && (
          <LessonView
            pack={pack}
            completedLessonIds={completedLessons}
            onToggleLesson={onToggleLesson}
            onGoMindMap={() => onChangeTab('mindmap')}
            onGoQuiz={() => onChangeTab('quiz')}
          />
        )}

        {activeTab === 'mindmap' && (
          <MindMapView
            rootNode={pack.mindMap}
            colorTheme={pack.colorTheme}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardView
            pack={pack}
            masteredIds={masteredCards}
            reviewIds={reviewCards}
            onRate={onRateFlashcard}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizView
            pack={pack}
            progress={progress}
            onRecordSingleAnswer={(questionId, isCorrect) =>
              onRecordSingleAnswer(pack.id, questionId, isCorrect)
            }
            onRecordAttempt={onRecordQuiz}
          />
        )}
      </div>
    </div>
  );
}
