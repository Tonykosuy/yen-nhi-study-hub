import { useEffect, useState } from 'react';
import { Check, Heart, X } from 'lucide-react';
import { CoupleActivities } from './components/CoupleActivities';
import { CoupleChat } from './components/CoupleChat';
import { CycleHealthTracker, type HealthSubTab } from './components/CycleHealthTracker';
import { Dashboard } from './components/Dashboard';
import { GeminiImporter } from './components/GeminiImporter';
import { LocationTracker } from './components/LocationTracker';
import { MemoriesGallery } from './components/MemoriesGallery';
import { Navbar } from './components/Navbar';
import {
  FloatingPomodoroBar,
  HealthReminderToast,
  MandatoryBreakModal,
  PhotoReminderModal,
  StudyCheckInGate,
  WaterReminderToast,
} from './components/Overlays';
import { StudyStatsSchedule } from './components/StudyStatsSchedule';
import { StudyWorkspace } from './components/StudyWorkspace';
import { SyncModal } from './components/SyncModal';
import { TogetherHub } from './components/TogetherHub';
import { todayKey, useStudyStore } from './hooks/useStudyStore';
import { useWellnessTimers } from './hooks/useWellnessTimers';
import type { AppView, HealthReminder, StudyPack, WorkspaceTab } from './types/study';

export function App() {
  const [view, setView] = useState<AppView>('dashboard');
  const [healthInitialTab, setHealthInitialTab] = useState<HealthSubTab>('overview');
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('lessons');
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);

  const [dueReminder, setDueReminder] = useState<HealthReminder | null>(null);
  const [dismissedRemKeys, setDismissedRemKeys] = useState<Record<string, number>>({});

  const store = useStudyStore(view);

  const isGateLocked = store.role === 'nhi' && !store.hasCheckedInToday;
  const photoReminderHours = store.data.coupleMeta.photoReminderHours || 6;

  const timers = useWellnessTimers({
    waterReminderMinutes: store.data.coupleMeta.waterReminderMinutes || 30,
    photoReminderHours,
    lastPhotoTimestamp: store.lastMyPhotoTimestamp,
    enabled: !isGateLocked,
    onLogStudyMinute: (incrementPomodoro) => store.logStudyMinutes(1, incrementPomodoro),
    onAddWater: store.addWaterCup,
  });

  // Passive active study timer inside StudyWorkspace
  useEffect(() => {
    if (isGateLocked || view !== 'workspace' || timers.isRunning) return;
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        store.logStudyMinutes(1, false);
      }
    }, 60000);
    return () => window.clearInterval(t);
  }, [isGateLocked, view, timers.isRunning, store.logStudyMinutes]);

  // Scheduled Health & Medication Reminder checker (every 30s)
  useEffect(() => {
    if (isGateLocked || store.role !== 'nhi') return;
    const checkReminders = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const hhmm = `${hh}:${mm}`;
      const today = todayKey(now);
      const jsDay = now.getDay();
      const vnDay = jsDay === 0 ? 7 : jsDay;
      const todayLog = store.data.cycleHealth.dailyLogs[today];

      for (const rem of store.data.cycleHealth.reminders || []) {
        if (!rem.enabled) continue;
        if (rem.daysOfWeek.length > 0 && !rem.daysOfWeek.includes(vnDay)) continue;
        if (rem.time !== hhmm) continue;
        if (rem.type === 'oc' && todayLog?.ocStatus === 'on_time') continue;

        const key = `${today}:${rem.id}`;
        const snoozeUntil = dismissedRemKeys[key] || 0;
        if (Date.now() < snoozeUntil) continue;
        setDueReminder(rem);
        break;
      }
    };
    checkReminders();
    const t = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(t);
  }, [
    isGateLocked,
    store.role,
    store.data.cycleHealth.reminders,
    store.data.cycleHealth.dailyLogs,
    dismissedRemKeys,
  ]);

  const handleReminderDone = () => {
    if (!dueReminder) return;
    const today = todayKey();
    if (dueReminder.type === 'oc') {
      const nowTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      store.upsertDailyHealthLog(today, { ocStatus: 'on_time', ocTime: nowTime });
    } else if (dueReminder.type === 'water') {
      store.addWaterCup();
    }
    setDismissedRemKeys((prev) => ({ ...prev, [`${today}:${dueReminder.id}`]: Date.now() + 86400000 }));
    setDueReminder(null);
  };

  const handleReminderSnooze = () => {
    if (!dueReminder) return;
    const today = todayKey();
    setDismissedRemKeys((prev) => ({ ...prev, [`${today}:${dueReminder.id}`]: Date.now() + 15 * 60000 }));
    setDueReminder(null);
  };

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

  const handleOpenHealth = (tab: HealthSubTab = 'overview') => {
    setHealthInitialTab(tab);
    setView('health');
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
      onOpenTogether={() => handleNavigate('together')}
      onOpenLocation={() => handleNavigate('location')}
      onOpenLove={() => handleNavigate('love')}
      onOpenHealth={handleOpenHealth}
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
      onUpdatePartnerStatus={store.updatePartnerStatus}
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
      onToggleTodo={store.toggleTodo}
      onQuickAddTodo={(title) => store.addTodo({ title, priority: 'normal' })}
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
        unreadChatCount={store.unreadChatCount}
        pendingOpsCount={store.pendingOpsCount}
      />

      {/* Auto-connect banner when opened from Magic Invite Link */}
      {store.connectBanner && (
        <div className="max-w-4xl mx-auto px-4 pt-3 w-full">
          <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 px-4 py-2.5 text-xs font-bold text-emerald-800 flex items-center justify-between gap-2 shadow-sm animate-pop-in">
            <span className="inline-flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              {store.connectBanner}
            </span>
            <button
              onClick={store.dismissConnectBanner}
              className="text-emerald-600 hover:text-emerald-900 p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-7 overflow-x-hidden">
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
            onRecordSingleAnswer={store.recordSingleQuizAnswer}
            onRecordQuiz={store.recordQuizAttempt}
          />
        )}
        {view === 'workspace' && !selectedPack && renderDashboard()}

        {view === 'health' && (
          <CycleHealthTracker
            key={healthInitialTab}
            cycleHealth={store.data.cycleHealth}
            role={store.role}
            initialTab={healthInitialTab}
            onUpsertDailyLog={store.upsertDailyHealthLog}
            onDeleteDailyField={store.deleteDailyHealthField}
            onStartPeriod={store.startPeriod}
            onEndPeriod={store.endPeriod}
            onTogglePeriodDay={store.togglePeriodDay}
            onDeletePeriod={store.deleteCyclePeriod}
            onUpsertReminder={store.upsertHealthReminder}
            onDeleteReminder={store.deleteHealthReminder}
            onUpdateSettings={store.updateCycleSettings}
            onSendChat={store.sendChatMessage}
          />
        )}

        {view === 'stats' && (
          <StudyStatsSchedule
            data={store.data}
            onLogManualMinutes={(mins) => store.logStudyMinutes(mins, false)}
            onChangeDailyGoal={(mins) => store.updateCoupleMeta({ dailyGoalMinutes: mins })}
            onAddSchedule={store.addScheduleItem}
            onUpdateSchedule={store.updateScheduleItem}
            onToggleSchedule={(id) => store.toggleScheduleDone(id)}
            onDeleteSchedule={store.deleteScheduleItem}
            onAddTodo={store.addTodo}
            onToggleTodo={store.toggleTodo}
            onUpdateTodo={store.updateTodo}
            onDeleteTodo={store.deleteTodo}
            onOpenCheckInModal={() => setCheckInModalOpen(true)}
          />
        )}

        {view === 'love' && (
          <CoupleActivities
            data={store.data}
            role={store.role}
            secondsUntilPhoto={timers.secondsUntilPhoto}
            photoReminderHours={photoReminderHours}
            onTriggerPhotoReminder={timers.triggerPhotoReminderNow}
            onSendPoke={store.sendLovePoke}
            onSaveDailyAnswer={store.saveDailyAnswer}
            onAddCoupon={store.addCoupon}
            onRedeemCoupon={store.redeemCoupon}
            onDeleteCoupon={store.deleteCoupon}
            onAddBucket={store.addBucketItem}
            onToggleBucket={store.toggleBucketItem}
            onDeleteBucket={store.deleteBucketItem}
            onSendChat={store.sendChatMessage}
            onAddMemory={store.addSharedMemory}
          />
        )}

        {view === 'together' && (
          <TogetherHub
            room={store.data.togetherRoom}
            role={store.role}
            statuses={store.data.partnerStatuses}
            messages={store.data.chatMessages}
            pomoMode={timers.pomoMode}
            secondsLeft={timers.secondsLeft}
            isRunning={timers.isRunning}
            onTogglePomo={timers.togglePomodoro}
            onUpdateRoom={store.updateTogetherRoom}
            onAddPlaylistItem={store.addPlaylistItem}
            onDeletePlaylistItem={store.deletePlaylistItem}
            onUpdateStatus={store.updatePartnerStatus}
            onSendMessage={store.sendChatMessage}
          />
        )}

        {view === 'location' && (
          <LocationTracker
            locations={store.data.locations}
            role={store.role}
            onUpdateLocation={store.updatePartnerLocation}
            isSyncConfigured={store.isSyncConfigured}
            syncStatus={store.syncStatus}
            onPullSync={() => store.pullNow()}
            onOpenSyncModal={() => setSyncModalOpen(true)}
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
            partnerPresence={store.partnerPresence}
            pendingChatIds={store.pendingChatIds}
            onNotifyTyping={store.notifyTyping}
            onPullSync={() => store.pullNow()}
            onOpenSyncModal={() => setSyncModalOpen(true)}
          />
        )}

        {view === 'memories' && (
          <MemoriesGallery
            role={store.role}
            sharedMemories={store.data.sharedMemories}
            onAddMemory={store.addSharedMemory}
            onLikeMemory={store.likeSharedMemory}
            onCommentMemory={store.commentSharedMemory}
            onDeleteMemory={store.deleteSharedMemory}
          />
        )}
      </main>

      <footer className="text-center py-6 pb-28 lg:pb-6 text-xs text-rose-500/80 flex items-center justify-center gap-1.5">
        <span>Made with</span>
        <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
        <span>by Phúc dành riêng cho Vũ Hà Yến Nhi • 16/11/2026</span>
      </footer>

      {isGateLocked && (
        <StudyCheckInGate
          onSubmit={store.submitCheckIn}
          onSwitchToPhuc={() => store.setRole('phuc')}
        />
      )}

      {!isGateLocked && checkInModalOpen && (
        <StudyCheckInGate
          isModal
          onSubmit={store.submitCheckIn}
          onSwitchToPhuc={() => store.setRole('phuc')}
          onCloseOptional={() => setCheckInModalOpen(false)}
        />
      )}

      <MandatoryBreakModal
        open={!isGateLocked && timers.isBreakLocked}
        secondsLeft={timers.secondsLeft}
        onUnlockEarly={timers.unlockBreakEarly}
        onDrinkWater={store.addWaterCup}
      />

      <PhotoReminderModal
        open={!isGateLocked && !timers.isBreakLocked && timers.showPhotoReminder}
        role={store.role}
        hoursLimit={photoReminderHours}
        onSendPhoto={store.sendQuickPhoto}
        onSnooze={timers.snoozePhotoReminder}
        onClose={timers.dismissPhotoReminder}
      />

      <WaterReminderToast
        open={
          !isGateLocked &&
          !timers.isBreakLocked &&
          !timers.showPhotoReminder &&
          !dueReminder &&
          timers.showWaterReminder
        }
        onDrink={timers.drinkWaterNow}
        onSnooze={timers.snoozeWaterReminder}
      />

      <HealthReminderToast
        open={!isGateLocked && !timers.isBreakLocked && !timers.showPhotoReminder && Boolean(dueReminder)}
        label={dueReminder?.label || ''}
        time={dueReminder?.time || ''}
        type={dueReminder?.type || 'oc'}
        onDone={handleReminderDone}
        onSnooze={handleReminderSnooze}
        onOpenHealth={() => {
          setDueReminder(null);
          handleOpenHealth('log');
        }}
      />

      <FloatingPomodoroBar
        visible={
          !isGateLocked &&
          !timers.isBreakLocked &&
          timers.isRunning &&
          view !== 'dashboard' &&
          view !== 'together'
        }
        mode={timers.pomoMode}
        secondsLeft={timers.secondsLeft}
        isRunning={timers.isRunning}
        onToggle={timers.togglePomodoro}
      />

      <SyncModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        role={store.role}
        sheetsConfig={store.sheetsConfig}
        legacyGithubConfig={store.legacyGithubConfig}
        syncStatus={store.syncStatus}
        syncError={store.syncError}
        lastSyncedAt={store.lastSyncedAt}
        syncRev={store.syncRev}
        pendingOpsCount={store.pendingOpsCount}
        partnerPresence={store.partnerPresence}
        onSaveSheetsConfig={store.updateSheetsConfig}
        onPull={store.pullNow}
        onPushFull={store.pushFullNow}
        onFlushOps={store.flushOps}
        onPullLegacyGitHub={store.pullLegacyGitHub}
        onExportJson={store.exportJson}
        onImportJson={store.importJson}
      />
    </div>
  );
}

export default App;
