import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Heart, Loader2, X } from 'lucide-react';
import { AppBackdrop } from './components/AppBackdrop';
import { Dashboard } from './components/Dashboard';
import { Navbar } from './components/Navbar';
import {
  FloatingPomodoroBar,
  HealthReminderToast,
  MandatoryBreakModal,
  MoodEntryModal,
  PhotoReminderModal,
  StudyCheckInGate,
  WaterReminderToast,
} from './components/Overlays';
import type { HealthSubTab } from './components/CycleHealthTracker';
import { useAppDisplayPrefs } from './hooks/useAppDisplayPrefs';
import { todayKey, useStudyStore } from './hooks/useStudyStore';
import { useWellnessTimers } from './hooks/useWellnessTimers';
import { createDefaultSharedPet, type CrossAppQuestContext } from './utils/petEngine';
import type { AppView, HealthReminder, StudyPack, WorkspaceTab } from './types/study';

// Route-level code splitting: only Dashboard loads on startup!
const SharedPetHub = lazy(() =>
  import('./components/SharedPetHub').then((m) => ({ default: m.SharedPetHub }))
);
const SleepWidgetHub = lazy(() =>
  import('./components/SleepWidgetHub').then((m) => ({ default: m.SleepWidgetHub }))
);
const CoupleActivities = lazy(() =>
  import('./components/CoupleActivities').then((m) => ({ default: m.CoupleActivities }))
);
const CoupleChat = lazy(() =>
  import('./components/CoupleChat').then((m) => ({ default: m.CoupleChat }))
);
const CycleHealthTracker = lazy(() =>
  import('./components/CycleHealthTracker').then((m) => ({ default: m.CycleHealthTracker }))
);
const GeminiImporter = lazy(() =>
  import('./components/GeminiImporter').then((m) => ({ default: m.GeminiImporter }))
);
const LocationTracker = lazy(() =>
  import('./components/LocationTracker').then((m) => ({ default: m.LocationTracker }))
);
const MemoriesGallery = lazy(() =>
  import('./components/MemoriesGallery').then((m) => ({ default: m.MemoriesGallery }))
);
const StudyStatsSchedule = lazy(() =>
  import('./components/StudyStatsSchedule').then((m) => ({ default: m.StudyStatsSchedule }))
);
const StudyWorkspace = lazy(() =>
  import('./components/StudyWorkspace').then((m) => ({ default: m.StudyWorkspace }))
);
const SyncModal = lazy(() =>
  import('./components/SyncModal').then((m) => ({ default: m.SyncModal }))
);
const TogetherHub = lazy(() =>
  import('./components/TogetherHub').then((m) => ({ default: m.TogetherHub }))
);

const SESSION_MOOD_KEY = 'phuc_nhi_session_mood_v2';

function ViewLoader() {
  return (
    <div className="cute-card p-10 flex flex-col items-center justify-center gap-3 text-rose-600 my-6">
      <Loader2 className="w-7 h-7 animate-spin text-pink-500" />
      <span className="text-xs font-bold">Đang mở gọn nhẹ...</span>
    </div>
  );
}

export function App() {
  const [view, setView] = useState<AppView>('dashboard');
  const [healthInitialTab, setHealthInitialTab] = useState<HealthSubTab>('overview');
  const [selectedPackId, setSelectedPackId] = useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('lessons');
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [sessionMoodDone, setSessionMoodDone] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_MOOD_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [dueReminder, setDueReminder] = useState<HealthReminder | null>(null);
  const [dismissedRemKeys, setDismissedRemKeys] = useState<Record<string, number>>({});

  const display = useAppDisplayPrefs();
  const store = useStudyStore(view, display.liteMode);

  const isGateLocked = store.role === 'nhi' && !store.hasCheckedInToday;
  const showSessionMoodModal = !isGateLocked && store.role === 'nhi' && !sessionMoodDone;
  const photoReminderHours = store.data.coupleMeta.photoReminderHours || 6;

  const markSessionMoodDone = useCallback(() => {
    setSessionMoodDone(true);
    try {
      sessionStorage.setItem(SESSION_MOOD_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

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

  const handleNavigate = useCallback((nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: display.liteMode ? 'auto' : 'smooth' });
  }, [display.liteMode]);

  const handleOpenPack = useCallback((packId: string, tab: WorkspaceTab = 'lessons') => {
    setSelectedPackId(packId);
    setWorkspaceTab(tab);
    setView('workspace');
    window.scrollTo({ top: 0, behavior: display.liteMode ? 'auto' : 'smooth' });
  }, [display.liteMode]);

  const handleCreatePack = useCallback((pack: StudyPack) => {
    store.addPack(pack);
    handleOpenPack(pack.id, 'lessons');
  }, [handleOpenPack, store.addPack]);

  const handleDeletePack = useCallback((packId: string) => {
    store.deletePack(packId);
    if (selectedPackId === packId) {
      setSelectedPackId(null);
      setView('dashboard');
    }
  }, [selectedPackId, store.deletePack]);

  const handleOpenHealth = useCallback((tab: HealthSubTab = 'overview') => {
    setHealthInitialTab(tab);
    setView('health');
    window.scrollTo({ top: 0, behavior: display.liteMode ? 'auto' : 'smooth' });
  }, [display.liteMode]);

  const handleOpenPet = useCallback(() => handleNavigate('pet'), [handleNavigate]);
  const handleOpenSleep = useCallback(() => handleNavigate('sleep'), [handleNavigate]);
  const handleOpenImporter = useCallback(() => handleNavigate('importer'), [handleNavigate]);
  const handleOpenMemories = useCallback(() => handleNavigate('memories'), [handleNavigate]);
  const handleOpenStats = useCallback(() => handleNavigate('stats'), [handleNavigate]);
  const handleOpenTogether = useCallback(() => handleNavigate('together'), [handleNavigate]);
  const handleOpenLocation = useCallback(() => handleNavigate('location'), [handleNavigate]);
  const handleOpenLove = useCallback(() => handleNavigate('love'), [handleNavigate]);
  const handleOpenSync = useCallback(() => setSyncModalOpen(true), []);
  const handleOpenCheckIn = useCallback(() => setCheckInModalOpen(true), []);
  const handleToggleRole = useCallback(
    () => store.setRole(store.role === 'nhi' ? 'phuc' : 'nhi'),
    [store.role, store.setRole]
  );
  const handleToggleSchedule = useCallback((id: string) => store.toggleScheduleDone(id), [store.toggleScheduleDone]);
  const handleQuickAddSchedule = useCallback(
    (title: string) =>
      store.addScheduleItem({
        dayOfWeek: 0,
        time: '20:00',
        title,
        subject: 'Hôm nay',
        color: 'lavender',
      }),
    [store.addScheduleItem]
  );
  const handleQuickAddTodo = useCallback(
    (title: string) => store.addTodo({ title, priority: 'normal' }),
    [store.addTodo]
  );

  const today = todayKey();
  const moodJournal = store.data.moodJournal || store.data.coupleMeta.moodJournal || [];
  const sleepLogs = store.data.sleepLogs || store.data.coupleMeta.sleepLogs || [];
  const activePet = store.data.sharedPet || store.data.coupleMeta.sharedPet || createDefaultSharedPet();

  const waterMlToday =
    store.data.cycleHealth.dailyLogs[today]?.waterMl ??
    (store.data.wellness[today]?.waterCups || 0) * (store.data.cycleHealth.settings.waterCupMl || 250);
  const waterGoalMl = store.data.cycleHealth.settings.waterGoalMl || 2250;

  const questContext = useMemo<CrossAppQuestContext>(() => {
    const todayLog = store.data.studyLogs[today] || { minutes: 0, pomodoroCount: 0 };
    let quizAttemptsToday = 0;
    let completedLessonsCount = 0;
    for (const p of Object.values(store.data.progress)) {
      completedLessonsCount += (p.completedLessonIds || []).length;
      quizAttemptsToday += (p.attempts || []).filter((a) => (a.date || '').startsWith(today)).length;
    }
    const hasMoodToday =
      moodJournal.some((m) => m.date === today) ||
      store.data.checkIns.some((c) => c.date === today);
    const hasSleepToday = sleepLogs.some((s) => s.date === today);
    const chatSendersToday = new Set(
      store.data.chatMessages
        .filter((m) => (m.timestamp || '').startsWith(today))
        .map((m) => m.sender)
    );
    const petActorsToday = new Set(
      activePet.daily?.date === today ? activePet.daily.actors || [] : []
    );
    const bothActiveToday =
      (chatSendersToday.has('nhi') && chatSendersToday.has('phuc')) ||
      (petActorsToday.has('nhi') && petActorsToday.has('phuc'));

    return {
      hasMoodToday,
      studyMinutesToday: todayLog.minutes || 0,
      quizAttemptsToday,
      completedLessonsCount,
      waterMlToday,
      hasSleepToday,
      bothActiveToday,
    };
  }, [
    today,
    store.data.studyLogs,
    store.data.progress,
    store.data.checkIns,
    store.data.chatMessages,
    moodJournal,
    sleepLogs,
    activePet.daily,
    waterMlToday,
  ]);

  const handleClaimUnlock = useCallback(
    (questId: string) => store.claimPetUnlockQuest(questId, questContext),
    [store.claimPetUnlockQuest, questContext]
  );

  const renderDashboard = () => (
    <Dashboard
      data={store.data}
      role={store.role}
      todayCheckIn={store.todayCheckIn}
      onOpenPack={handleOpenPack}
      onDeletePack={handleDeletePack}
      onOpenImporter={handleOpenImporter}
      onOpenMemories={handleOpenMemories}
      onOpenStats={handleOpenStats}
      onOpenTogether={handleOpenTogether}
      onOpenLocation={handleOpenLocation}
      onOpenLove={handleOpenLove}
      onOpenHealth={handleOpenHealth}
      onOpenPet={handleOpenPet}
      onOpenSleep={handleOpenSleep}
      onOpenCheckInModal={handleOpenCheckIn}
      liteMode={display.liteMode}
      pomoMode={timers.pomoMode}
      secondsLeft={timers.secondsLeft}
      isRunning={timers.isRunning}
      onTogglePomo={timers.togglePomodoro}
      onResetPomo={timers.resetPomodoro}
      waterDeadlineMs={timers.waterDeadlineMs}
      onAddWater={store.addWaterCup}
      onTestWaterReminder={timers.triggerWaterReminderNow}
      onRequestNotifPerm={timers.requestNotificationPermission}
      onSetMood={store.setTodayMood}
      onUpdatePartnerStatus={store.updatePartnerStatus}
      onUpdateCoupleMeta={store.updateCoupleMeta}
      onToggleSchedule={handleToggleSchedule}
      onQuickAddSchedule={handleQuickAddSchedule}
      onToggleTodo={store.toggleTodo}
      onQuickAddTodo={handleQuickAddTodo}
    />
  );

  return (
    <div className="min-h-screen flex flex-col relative">
      <AppBackdrop theme={display.bgTheme} liteMode={display.liteMode} />

      <Navbar
        currentView={view}
        onNavigate={handleNavigate}
        syncStatus={store.syncStatus}
        onOpenSync={handleOpenSync}
        packCount={store.data.packs.length}
        role={store.role}
        onToggleRole={handleToggleRole}
        unreadChatCount={store.unreadChatCount}
        pendingOpsCount={store.pendingOpsCount}
        bgTheme={display.bgTheme}
        liteMode={display.liteMode}
        onCycleBgTheme={display.cycleBgTheme}
        onToggleLiteMode={display.toggleLiteMode}
      />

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

        <Suspense fallback={<ViewLoader />}>
          {view === 'pet' && (
            <SharedPetHub
              pet={activePet}
              role={store.role}
              liteMode={display.liteMode}
              questContext={questContext}
              onPerformActivity={store.performPetActivity}
              onTapPet={store.tapPet}
              onClaimQuest={store.claimPetQuestReward}
              onClaimUnlockQuest={handleClaimUnlock}
              onBuyPantryFood={store.buyPetPantryFood}
              onUpdateProfile={store.updatePetProfile}
              onEquipOrBuyAccessory={store.equipOrBuyPetAccessory}
              onEquipOrBuyScene={store.equipOrBuyPetScene}
              onNavigateView={(v) => handleNavigate(v)}
            />
          )}

          {view === 'sleep' && (
            <SleepWidgetHub
              role={store.role}
              pet={activePet}
              moodJournal={moodJournal}
              sleepLogs={sleepLogs}
              partnerStatuses={store.data.partnerStatuses}
              anniversaryDate={store.data.coupleMeta.anniversaryDate}
              waterMlToday={waterMlToday}
              waterGoalMl={waterGoalMl}
              onRecordSleep={store.recordSleepSession}
              onImportNativeSleep={store.importNativeSleepLogs}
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
              onToggleSchedule={handleToggleSchedule}
              onDeleteSchedule={store.deleteScheduleItem}
              onAddTodo={store.addTodo}
              onToggleTodo={store.toggleTodo}
              onUpdateTodo={store.updateTodo}
              onDeleteTodo={store.deleteTodo}
              onOpenCheckInModal={handleOpenCheckIn}
            />
          )}

          {view === 'love' && (
            <CoupleActivities
              data={store.data}
              role={store.role}
              photoDeadlineMs={timers.photoDeadlineMs}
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
              onOpenSyncModal={handleOpenSync}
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
              onOpenSyncModal={handleOpenSync}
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
        </Suspense>
      </main>

      <footer className="text-center py-6 pb-28 lg:pb-6 text-xs text-rose-500/80 flex items-center justify-center gap-1.5">
        <span>Made with</span>
        <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
        <span>by Phúc dành riêng cho Vũ Hà Yến Nhi • 16/11/2026</span>
      </footer>

      {isGateLocked && (
        <StudyCheckInGate
          onSubmit={(payload) => {
            store.submitCheckIn(payload);
            markSessionMoodDone();
          }}
          onSwitchToPhuc={() => store.setRole('phuc')}
        />
      )}

      {showSessionMoodModal && (
        <MoodEntryModal
          open
          onSubmit={(payload) => {
            store.recordMoodCheckIn(payload);
            markSessionMoodDone();
          }}
          onDismiss={markSessionMoodDone}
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

      {syncModalOpen && (
        <Suspense fallback={null}>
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
        </Suspense>
      )}
    </div>
  );
}

export default App;
