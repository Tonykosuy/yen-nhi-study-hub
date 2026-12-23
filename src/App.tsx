import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { CoupleChat } from './components/CoupleChat';
import { Dashboard } from './components/Dashboard';
import { GeminiImporter } from './components/GeminiImporter';
import { GitHubSyncModal } from './components/GitHubSyncModal';
import { MemoriesGallery } from './components/MemoriesGallery';
import { Navbar } from './components/Navbar';
import {
  FloatingPomodoroBar,
  MandatoryBreakModal,
  StudyCheckInGate,
  WaterReminderToast,
} from './components/Overlays';
import { StudyStatsSchedule } from './components/StudyStatsSchedule';
import { StudyWorkspace } from './components/StudyWorkspace';
import { useStudyStore } from './hooks/useStudyStore';
import { useWellnessTimers } from './hooks/useWellnessTimers';
import type { AppView, StudyPack, WorkspaceTab } from './types/study';

export function App() {
  const store = useStudyStore();
  const [view, setView] = useState<AppView>('dashboard');
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('lessons');
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);

  const isGateLocked = store.role === 'nhi' && !store.hasCheckedInToday;

  const timers = useWellnessTimers({
    waterReminderMinutes: store.data.coupleMeta.waterReminderMinutes || 30,
    enabled: !isGateLocked,
    onLogStudyMinute: (incrementPomodoro) => store.logStudyMinutes(1, incrementPomodoro),
    onAddWater: store.addWaterCup,
  });

  // Passive study time tracking when actively studying in workspace (avoid double count with Pomodoro)
  useEffect(() => {
    if (isGateLocked || view !== 'workspace' || timers.isRunning) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        store.logStudyMinutes(1, false);
      }
    }, 60000);
    return () => window.clearInterval(t);
  }, [isGateLocked, view, timers.isRunning, store.logStudyMinutes]);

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

  const renderDashboard = () => (
    <Dashboard
      data={store.data}
      role={store.role}
      todayCheckIn={store.todayCheckIn}
      onOpenPack={handleOpenPack}
      onDeletePack={handleDeletePack}
      onOpenImporter={() => handleNavigate('importer')}
      onOpenMemories={() => handleNavigate('memories')}
      onOpenStats={() => handleNavigate('stats')}
      onOpenCheckInModal={() => setCheckInModalOpen(true)}
      pomoMode={timers.pomoMode}
      secondsLeft={timers.secondsLeft}
      isRunning={timers.isRunning}
      onTogglePomo={timers.togglePomodoro}
      onResetPomo={timers.resetPomodoro}
      secondsUntilWater={timers.secondsUntilWater}
      onAddWater={store.addWaterCup}
      onTestWaterReminder={timers.triggerWaterReminderNow}
      onRequestNotifPerm={timers.requestNotificationPermission}
      onSetMood={store.setTodayMood}
      onUpdateCoupleMeta={store.updateCoupleMeta}
      onToggleSchedule={(id) => store.toggleScheduleDone(id)}
      onQuickAddSchedule={(title) =>
        store.addScheduleItem({
          dayOfWeek: 0,
          time: '20:00',
          title,
          subject: 'Hôm nay',
          color: 'lavender',
        })
      }
    />
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        currentView={view}
        onNavigate={handleNavigate}
        syncStatus={store.syncStatus}
        onOpenSync={() => setSyncModalOpen(true)}
        packCount={store.data.packs.length}
        role={store.role}
        onToggleRole={() => store.setRole(store.role === 'nhi' ? 'phuc' : 'nhi')}
        chatCount={store.data.chatMessages.length}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {view === 'dashboard' && renderDashboard()}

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

        {view === 'workspace' && !selectedPack && renderDashboard()}

        {view === 'stats' && (
          <StudyStatsSchedule
            data={store.data}
            onLogManualMinutes={(mins) => store.logStudyMinutes(mins, false)}
            onChangeDailyGoal={(mins) => store.updateCoupleMeta({ dailyGoalMinutes: mins })}
            onAddSchedule={store.addScheduleItem}
            onToggleSchedule={(id) => store.toggleScheduleDone(id)}
            onDeleteSchedule={store.deleteScheduleItem}
            onOpenCheckInModal={() => setCheckInModalOpen(true)}
          />
        )}

        {view === 'chat' && (
          <CoupleChat
            messages={store.data.chatMessages}
            role={store.role}
            onChangeRole={store.setRole}
            onSendMessage={store.sendChatMessage}
            onToggleLike={store.toggleLikeMessage}
            isSyncConfigured={store.isSyncConfigured}
            syncStatus={store.syncStatus}
            onPullSync={store.pullNow}
            onOpenSyncModal={() => setSyncModalOpen(true)}
          />
        )}

        {view === 'memories' && <MemoriesGallery />}
      </main>

      <footer className="text-center py-6 pb-24 lg:pb-6 text-xs text-rose-500/80 flex items-center justify-center gap-1.5">
        <span>Made with</span>
        <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
        <span>by A.Phúc dành riêng cho Vũ Hà Yến Nhi</span>
      </footer>

      {/* Mandatory daily photo check-in gate for B.Nhi */}
      {isGateLocked && (
        <StudyCheckInGate
          onSubmit={store.submitCheckIn}
          onSwitchToPhuc={() => store.setRole('phuc')}
        />
      )}

      {/* Optional extra check-in photo modal */}
      {!isGateLocked && checkInModalOpen && (
        <StudyCheckInGate
          isModal
          onSubmit={store.submitCheckIn}
          onSwitchToPhuc={() => store.setRole('phuc')}
          onCloseOptional={() => setCheckInModalOpen(false)}
        />
      )}

      {/* Mandatory 5-minute break overlay after 25-min Pomodoro */}
      <MandatoryBreakModal
        open={!isGateLocked && timers.isBreakLocked}
        secondsLeft={timers.secondsLeft}
        onUnlockEarly={timers.unlockBreakEarly}
        onDrinkWater={store.addWaterCup}
      />

      {/* Water reminder toast */}
      <WaterReminderToast
        open={!isGateLocked && !timers.isBreakLocked && timers.showWaterReminder}
        onDrink={timers.drinkWaterNow}
        onSnooze={timers.snoozeWaterReminder}
      />

      {/* Floating Pomodoro bar when navigating away from dashboard */}
      <FloatingPomodoroBar
        visible={!isGateLocked && !timers.isBreakLocked && timers.isRunning && view !== 'dashboard'}
        mode={timers.pomoMode}
        secondsLeft={timers.secondsLeft}
        isRunning={timers.isRunning}
        onToggle={timers.togglePomodoro}
      />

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
