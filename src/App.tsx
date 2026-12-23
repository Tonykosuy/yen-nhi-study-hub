import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { GeminiImporter } from './components/GeminiImporter';
import { GitHubSyncModal } from './components/GitHubSyncModal';
import { MemoriesGallery } from './components/MemoriesGallery';
import { Navbar } from './components/Navbar';
import { StudyWorkspace } from './components/StudyWorkspace';
import { useStudyStore } from './hooks/useStudyStore';
import type { AppView, StudyPack, WorkspaceTab } from './types/study';

export function App() {
  const store = useStudyStore();
  const [view, setView] = useState<AppView>('dashboard');
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('lessons');
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const selectedPack = store.data.packs.find((p) => p.id === selectedPackId) || null;

  const handleOpenPack = (packId: string, tab: WorkspaceTab = 'lessons') => {
    setSelectedPackId(packId);
    setWorkspaceTab(tab);
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreatePack = (pack: StudyPack) => {
    store.addPack(pack);
    handleOpenPack(pack.id, 'lessons');
  };

  const handleDeletePack = (packId: string) => {
    store.deletePack(packId);
    if (selectedPackId === packId) {
      setSelectedPackId(null);
      setView('dashboard');
    }
  };

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        currentView={view}
        onNavigate={handleNavigate}
        syncStatus={store.syncStatus}
        onOpenSync={() => setSyncModalOpen(true)}
        packCount={store.data.packs.length}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {view === 'dashboard' && (
          <Dashboard
            data={store.data}
            onOpenPack={handleOpenPack}
            onDeletePack={handleDeletePack}
            onOpenImporter={() => handleNavigate('importer')}
            onOpenMemories={() => handleNavigate('memories')}
          />
        )}

        {view === 'importer' && <GeminiImporter onCreatePack={handleCreatePack} />}

        {view === 'workspace' && selectedPack && (
          <StudyWorkspace
            pack={selectedPack}
            progress={store.data.progress[selectedPack.id]}
            activeTab={workspaceTab}
            onChangeTab={setWorkspaceTab}
            onBack={() => handleNavigate('dashboard')}
            onToggleLesson={(lessonId) => store.toggleLessonComplete(selectedPack.id, lessonId)}
            onRateFlashcard={(cardId, rating) =>
              store.rateFlashcard(selectedPack.id, cardId, rating)
            }
            onRecordQuiz={store.recordQuizAttempt}
          />
        )}

        {view === 'workspace' && !selectedPack && (
          <Dashboard
            data={store.data}
            onOpenPack={handleOpenPack}
            onDeletePack={handleDeletePack}
            onOpenImporter={() => handleNavigate('importer')}
            onOpenMemories={() => handleNavigate('memories')}
          />
        )}

        {view === 'memories' && <MemoriesGallery />}
      </main>

      <footer className="text-center py-6 pb-20 md:pb-6 text-xs text-rose-500/80 flex items-center justify-center gap-1.5">
        <span>Made with</span>
        <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
        <span>by A.Phúc dành riêng cho Vũ Hà Yến Nhi</span>
      </footer>

      <GitHubSyncModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        config={store.syncConfig}
        syncStatus={store.syncStatus}
        syncError={store.syncError}
        lastSyncedAt={store.lastSyncedAt}
        onSaveConfig={store.updateSyncConfig}
        onPull={store.pullNow}
        onPush={store.pushNow}
        onExportJson={store.exportJson}
        onImportJson={store.importJson}
      />
    </div>
  );
}

export default App;
