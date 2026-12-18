import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  AlertTriangle,
  BellRing,
  BookCheck,
  CalendarCheck2,
  CheckCircle2,
  FlaskConical,
  Percent,
  SlidersHorizontal,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  ALL_CATALOG_COURSES,
  INSTITUTE_META,
  resolveCourseWithCustomizations,
} from './data/sibmCatalog';
import {
  AppView,
  AttendanceRecord,
  AttendanceStatusValue,
  CourseCategory,
  CourseCustomization,
  CourseDefinition,
  CourseSelectionState,
  CourseSimulationInput,
  IdCardDisplayOptions,
  PersistedAppData,
  StudentProfile,
  ThemeMode,
  WeeklyMessMenu,
} from './types/attendance';
import {
  calculateCourseMetrics,
  calculateOverallSummary,
  generateAttendanceAlerts,
} from './utils/calculations';
import {
  clearKeystoreCredentials,
  getKeystoreMetadata,
  saveCredentialsToKeystore,
  silentReconnectFromKeystore,
} from './utils/keystore';
import {
  getDefaultPersistedData,
  loadPersistedData,
  savePersistedData,
} from './utils/storage';
import {
  BiometricUnlockScreen,
  MoodleLoginScreen,
} from './components/AuthGates';
import { CourseSelectionWizard } from './components/CourseSelectionWizard';
import { DashboardLayout } from './components/DashboardLayout';
import { StudentProfileCard } from './components/StudentProfileCard';
import { IdCardModal } from './components/IdCardModal';
import { KPICard } from './components/KPICard';
import { AlertsPanel } from './components/AlertsPanel';
import { AttendanceEntryForm } from './components/AttendanceEntryForm';
import { CourseCard } from './components/CourseCard';
import { WhatIfSimulator } from './components/WhatIfSimulator';
import { GlobalWhatIfSimulator } from './components/GlobalWhatIfSimulator';
import { AttendanceHistory } from './components/AttendanceHistory';
import { ReportsDashboard } from './components/ReportsDashboard';
import { SettingsPage } from './components/SettingsPage';
import {
  BiometricReminderCard,
  getLocalIsoDate,
  playBiometricChime,
  sendNativeBiometricNotification,
} from './components/BiometricReminderCard';
import { MessMenuPage, TodayMessSummaryCard } from './components/MessMenuPage';
import { AdminDirectoryPage } from './components/AdminDirectoryPage';
import {
  auth,
  checkIsAdminUser,
  signInWithGooglePortal,
  signOutGooglePortal,
  syncStudentRecordToCloud,
} from './firebase';

type AuthStage = 'login' | 'biometric' | 'unlocked';

export default function App() {
  const [appData, setAppData] = useState<PersistedAppData>(() =>
    loadPersistedData()
  );
  const [authStage, setAuthStage] = useState<AuthStage>(() =>
    getKeystoreMetadata() ? 'biometric' : 'login'
  );
  const [keystoreUser, setKeystoreUser] = useState<string>(
    () => getKeystoreMetadata()?.username || ''
  );

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [editingCourseSetup, setEditingCourseSetup] = useState(false);
  const [idCardModalOpen, setIdCardModalOpen] = useState(false);
  const [biometricAlertBannerOpen, setBiometricAlertBannerOpen] =
    useState(false);
  const [courseCategoryTab, setCourseCategoryTab] = useState<
    'ALL' | CourseCategory
  >('ALL');

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'error'
  >('idle');
  const syncTimerRef = useRef<number | null>(null);

  // Simulation state is strictly isolated from actual attendance records
  const [simulations, setSimulations] = useState<
    Record<string, CourseSimulationInput>
  >({});
  const [activeSimulatorCourseId, setActiveSimulatorCourseId] = useState<
    string | null
  >(null);

  useEffect(() => {
    savePersistedData(appData);
  }, [appData]);

  useEffect(() => {
    const isDark = appData.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#0D0D10' : '#FDFBFC');
    }
  }, [appData.theme]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setIsAdmin(false);
        setCloudSyncStatus('idle');
        return;
      }
      void checkIsAdminUser(user).then((adminFlag) => {
        setIsAdmin(adminFlag);
      });
    });
    return unsubscribe;
  }, []);

  // Daily 9:00 PM (21:00) Hostel Biometric Notification Scheduler
  useEffect(() => {
    if (authStage !== 'unlocked' || !appData.biometricReminder.enabled) {
      return;
    }

    const checkSchedule = () => {
      const now = new Date();
      const todayIso = getLocalIsoDate(now);
      const bio = appData.biometricReminder;
      const targetMins = bio.hour * 60 + bio.minute;
      const nowMins = now.getHours() * 60 + now.getMinutes();

      if (
        nowMins >= targetMins &&
        bio.lastCheckedInDate !== todayIso &&
        bio.lastNotifiedDate !== todayIso
      ) {
        setBiometricAlertBannerOpen(true);
        playBiometricChime();
        sendNativeBiometricNotification(
          appData.studentProfile.hostelRoomNo,
          appData.studentProfile.hostelTokenNo
        );
        setAppData((prev) => ({
          ...prev,
          biometricReminder: {
            ...prev.biometricReminder,
            lastNotifiedDate: todayIso,
          },
        }));
      }
    };

    checkSchedule();
    const intervalId = window.setInterval(checkSchedule, 15000);
    return () => window.clearInterval(intervalId);
  }, [
    authStage,
    appData.biometricReminder,
    appData.studentProfile.hostelRoomNo,
    appData.studentProfile.hostelTokenNo,
  ]);

  const handleToggleTheme = () => {
    setAppData((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleSetTheme = (theme: ThemeMode) => {
    setAppData((prev) => ({
      ...prev,
      theme,
    }));
  };

  // Resolve all catalog courses with user customizations
  const resolvedCatalogCourses = useMemo(
    () =>
      ALL_CATALOG_COURSES.map((c) =>
        resolveCourseWithCustomizations(c, appData.customizations)
      ),
    [appData.customizations]
  );

  // Build ordered list of enrolled courses from selections (merged OEC)
  const selectedCourses = useMemo<CourseDefinition[]>(() => {
    const sel = appData.selections;
    const selectedIdSet = new Set<string>([
      ...sel.genericCoreIds,
      ...(sel.gecId ? [sel.gecId] : []),
      ...sel.specialisationCoreIds,
      ...sel.oecIds,
      ...sel.additionalIds,
      ...sel.vacIds,
    ]);
    return resolvedCatalogCourses.filter((c) => selectedIdSet.has(c.id));
  }, [appData.selections, resolvedCatalogCourses]);

  const summary = useMemo(
    () => calculateOverallSummary(selectedCourses, appData.records),
    [selectedCourses, appData.records]
  );

  const alerts = useMemo(
    () => generateAttendanceAlerts(selectedCourses, appData.records),
    [selectedCourses, appData.records]
  );

  const performCloudSync = useCallback(
    async (overrideUser?: User | null) => {
      const targetUser = overrideUser ?? authUser;
      if (!targetUser || !targetUser.emailVerified || appData.offlineMode) {
        return;
      }
      setCloudSyncStatus('syncing');
      try {
        await syncStudentRecordToCloud(targetUser, {
          profile: appData.studentProfile,
          selectedSpecialisation: appData.selections.selectedSpecialisation,
          selectedCourseCount: selectedCourses.length,
          setupCompleted: appData.selections.setupCompleted,
          overallPercentage: summary.overallPercentage,
          totalPresent: summary.totalPresent,
          totalConducted: summary.totalConducted,
          coursesAbove: summary.coursesAbove,
          coursesBelow: summary.coursesBelow,
          hasLocalKeystore: Boolean(getKeystoreMetadata()),
        });
        setCloudSyncStatus('synced');
      } catch {
        setCloudSyncStatus('error');
      }
    },
    [
      authUser,
      appData.offlineMode,
      appData.studentProfile,
      appData.selections.selectedSpecialisation,
      appData.selections.setupCompleted,
      selectedCourses.length,
      summary.overallPercentage,
      summary.totalPresent,
      summary.totalConducted,
      summary.coursesAbove,
      summary.coursesBelow,
    ]
  );

  // Debounced cloud sync whenever student profile, selections, or attendance change
  useEffect(() => {
    if (
      !authReady ||
      !authUser ||
      !authUser.emailVerified ||
      appData.offlineMode ||
      authStage !== 'unlocked'
    ) {
      return;
    }
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      void performCloudSync(authUser);
    }, 1200);
    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [authReady, authUser, appData.offlineMode, authStage, performCloudSync]);

  // Auth Handlers
  const handleGoogleLogin = async (portalUserId?: string) => {
    const user = await signInWithGooglePortal();
    const adminFlag = await checkIsAdminUser(user);
    setAuthUser(user);
    setIsAdmin(adminFlag);
    setAppData((prev) => {
      const nextUserId =
        portalUserId || prev.studentProfile.userId || user.email || prev.studentProfile.prn;
      const nextFullName =
        prev.studentProfile.fullName === 'AYUSH MALADHRI' &&
        user.displayName &&
        !adminFlag
          ? user.displayName.toUpperCase()
          : prev.studentProfile.fullName;
      return {
        ...prev,
        studentName: nextFullName,
        studentProfile: {
          ...prev.studentProfile,
          userId: nextUserId,
          fullName: nextFullName,
        },
        cachedAtIso: new Date().toISOString(),
      };
    });
    setKeystoreUser(portalUserId || user.email || '');
    setAuthStage('unlocked');
    if (adminFlag && !appData.selections.setupCompleted) {
      setActiveView('admin');
    }
  };

  const handleConnectGoogleInApp = async () => {
    try {
      const user = await signInWithGooglePortal();
      const adminFlag = await checkIsAdminUser(user);
      setAuthUser(user);
      setIsAdmin(adminFlag);
      await performCloudSync(user);
    } catch {
      setCloudSyncStatus('error');
    }
  };

  const handleMoodleLoginSuccess = async (
    username: string,
    password: string,
    rememberInKeystore: boolean
  ) => {
    if (rememberInKeystore) {
      await saveCredentialsToKeystore(username, password, true);
    } else {
      clearKeystoreCredentials();
    }
    setKeystoreUser(username);
    setAppData((prev) => ({
      ...prev,
      studentProfile: {
        ...prev.studentProfile,
        userId: username,
      },
      cachedAtIso: new Date().toISOString(),
    }));
    setAuthStage('unlocked');
  };

  const handleBiometricUnlockSuccess = async () => {
    const res = await silentReconnectFromKeystore();
    if (!res) {
      setAuthStage('login');
      return;
    }
    setKeystoreUser(res.username);
    setAppData((prev) => ({
      ...prev,
      cachedAtIso: prev.offlineMode
        ? prev.cachedAtIso
        : new Date().toISOString(),
    }));
    setAuthStage('unlocked');
  };

  const handleLockPortal = () => {
    if (getKeystoreMetadata()) {
      setAuthStage('biometric');
    } else {
      setAuthStage('login');
    }
  };

  const handleSignOutMoodle = () => {
    clearKeystoreCredentials();
    setKeystoreUser('');
    void signOutGooglePortal();
    setAuthStage('login');
  };

  // Course Setup & Profile Handlers
  const handleCompleteCourseSetup = (
    selections: CourseSelectionState,
    details: {
      studentName: string;
      userId: string;
      hostelTokenNo: string;
      hostelRoomNo: string;
    }
  ) => {
    setAppData((prev) => ({
      ...prev,
      studentName: details.studentName,
      studentProfile: {
        ...prev.studentProfile,
        fullName: details.studentName,
        userId: details.userId,
        hostelTokenNo: details.hostelTokenNo,
        hostelRoomNo: details.hostelRoomNo,
      },
      cachedAtIso: new Date().toISOString(),
      selections,
    }));
    setEditingCourseSetup(false);
    setActiveView('dashboard');
  };

  const handleUpdateCustomization = (
    courseId: string,
    patch: CourseCustomization
  ) => {
    setAppData((prev) => ({
      ...prev,
      cachedAtIso: new Date().toISOString(),
      customizations: {
        ...prev.customizations,
        [courseId]: {
          ...prev.customizations[courseId],
          ...patch,
        },
      },
    }));
  };

  const handleUpdateStudentProfile = (profile: StudentProfile) => {
    setAppData((prev) => ({
      ...prev,
      studentName: profile.fullName,
      studentProfile: profile,
      cachedAtIso: new Date().toISOString(),
    }));
  };

  const handleUpdateAvatar = (customAvatarDataUrl?: string) => {
    setAppData((prev) => ({
      ...prev,
      studentProfile: {
        ...prev.studentProfile,
        customAvatarDataUrl,
      },
      cachedAtIso: new Date().toISOString(),
    }));
  };

  const handleUpdateMessMenu = (messMenu: WeeklyMessMenu) => {
    setAppData((prev) => ({
      ...prev,
      messMenu,
      cachedAtIso: new Date().toISOString(),
    }));
  };

  const handleMarkBiometricDoneToday = () => {
    const todayIso = getLocalIsoDate();
    setBiometricAlertBannerOpen(false);
    setAppData((prev) => {
      const existing = prev.biometricReminder.historyDates;
      const nextHistory = existing.includes(todayIso)
        ? existing
        : [todayIso, ...existing];
      return {
        ...prev,
        cachedAtIso: new Date().toISOString(),
        biometricReminder: {
          ...prev.biometricReminder,
          lastCheckedInDate: todayIso,
          historyDates: nextHistory,
        },
      };
    });
  };

  const handleToggleBiometricReminder = () => {
    setAppData((prev) => ({
      ...prev,
      biometricReminder: {
        ...prev.biometricReminder,
        enabled: !prev.biometricReminder.enabled,
      },
    }));
  };

  const handleTestBiometricAlert = async () => {
    setBiometricAlertBannerOpen(true);
    playBiometricChime();
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore
      }
    }
    sendNativeBiometricNotification(
      appData.studentProfile.hostelRoomNo,
      appData.studentProfile.hostelTokenNo
    );
  };

  const handleUpdateIdCardOptions = (patch: Partial<IdCardDisplayOptions>) => {
    setAppData((prev) => ({
      ...prev,
      idCardOptions: {
        ...prev.idCardOptions,
        ...patch,
      },
    }));
  };

  // Real Attendance Record Handlers
  const handleAddRecord = (
    courseId: string,
    date: string,
    status: AttendanceStatusValue,
    notes: string
  ) => {
    const newRecord: AttendanceRecord = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      courseId,
      date,
      status,
      notes,
      createdAt: new Date().toISOString(),
    };
    setAppData((prev) => ({
      ...prev,
      cachedAtIso: new Date().toISOString(),
      records: [newRecord, ...prev.records],
    }));
  };

  const handleEditRecord = (
    recordId: string,
    patch: { date: string; status: AttendanceStatusValue; notes: string }
  ) => {
    setAppData((prev) => ({
      ...prev,
      cachedAtIso: new Date().toISOString(),
      records: prev.records.map((r) =>
        r.id === recordId
          ? { ...r, ...patch, updatedAt: new Date().toISOString() }
          : r
      ),
    }));
  };

  const handleDeleteRecord = (recordId: string) => {
    setAppData((prev) => ({
      ...prev,
      cachedAtIso: new Date().toISOString(),
      records: prev.records.filter((r) => r.id !== recordId),
    }));
  };

  const handleImportCsvRecords = (imported: AttendanceRecord[]) => {
    setAppData((prev) => {
      const existingIds = new Set(prev.records.map((r) => r.id));
      const deduped = imported.filter((r) => !existingIds.has(r.id));
      return {
        ...prev,
        cachedAtIso: new Date().toISOString(),
        records: [...deduped, ...prev.records],
      };
    });
  };

  // What-If Simulation Handlers (never alters appData.records)
  const handleUpdateCourseSimulation = (
    courseId: string,
    next: CourseSimulationInput
  ) => {
    setSimulations((prev) => ({
      ...prev,
      [courseId]: next,
    }));
  };

  const handleApplyAllSimulations = (
    attendDelta: number,
    missDelta: number
  ) => {
    setSimulations((prev) => {
      const next: Record<string, CourseSimulationInput> = { ...prev };
      for (const c of selectedCourses) {
        const cur = next[c.id] || { attendNext: 0, missNext: 0 };
        next[c.id] = {
          ...cur,
          attendNext: Math.max(0, cur.attendNext + attendDelta),
          missNext: Math.max(0, cur.missNext + missDelta),
        };
      }
      return next;
    });
  };

  const handleResetAllSimulations = () => {
    setSimulations({});
  };

  // Gate 1: Biometric Unlock
  if (authStage === 'biometric') {
    return (
      <BiometricUnlockScreen
        username={keystoreUser || appData.studentProfile.prn}
        studentFullName={appData.studentProfile.fullName}
        theme={appData.theme}
        onToggleTheme={handleToggleTheme}
        onUnlockSuccess={handleBiometricUnlockSuccess}
        onSwitchToMoodleLogin={() => setAuthStage('login')}
      />
    );
  }

  // Gate 2: Moodle + Google Login Screen
  if (authStage === 'login') {
    return (
      <MoodleLoginScreen
        initialUsername={keystoreUser || appData.studentProfile.userId || appData.studentProfile.prn}
        theme={appData.theme}
        onToggleTheme={handleToggleTheme}
        onGoogleLogin={handleGoogleLogin}
        onLoginSuccess={handleMoodleLoginSuccess}
      />
    );
  }

  // Initial Course Selection Wizard or Editing Courses
  if (
    (!appData.selections.setupCompleted || editingCourseSetup) &&
    !(isAdmin && activeView === 'admin')
  ) {
    return (
      <CourseSelectionWizard
        initialSelections={appData.selections}
        initialStudentName={appData.studentProfile.fullName}
        initialUserId={appData.studentProfile.userId}
        initialHostelTokenNo={appData.studentProfile.hostelTokenNo}
        initialHostelRoomNo={appData.studentProfile.hostelRoomNo}
        customizations={appData.customizations}
        theme={appData.theme}
        onToggleTheme={handleToggleTheme}
        isEditingExisting={appData.selections.setupCompleted}
        isAdmin={isAdmin}
        onOpenAdminDirectory={() => {
          setEditingCourseSetup(false);
          setActiveView('admin');
        }}
        onUpdateCustomization={handleUpdateCustomization}
        onComplete={handleCompleteCourseSetup}
        onCancelEdit={() => setEditingCourseSetup(false)}
      />
    );
  }

  const todayDisplay = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const filteredCards =
    courseCategoryTab === 'ALL'
      ? summary.perCourse
      : summary.perCourse.filter(
          (item) => item.course.category === courseCategoryTab
        );

  const activeSimCourse = activeSimulatorCourseId
    ? selectedCourses.find((c) => c.id === activeSimulatorCourseId) || null
    : null;
  const activeSimMetrics = activeSimCourse
    ? calculateCourseMetrics(activeSimCourse, appData.records)
    : null;

  const overallEligibilityLabel =
    summary.totalConducted === 0
      ? 'No records yet'
      : summary.coursesBelow === 0
      ? 'All Recorded Courses Eligible'
      : `${summary.coursesBelow} ${
          summary.coursesBelow === 1 ? 'Course' : 'Courses'
        } Below Required`;

  const todayIso = getLocalIsoDate();
  const biometricCheckedInToday =
    appData.biometricReminder.lastCheckedInDate === todayIso;

  return (
    <DashboardLayout
      activeView={activeView}
      onNavigate={setActiveView}
      studentName={appData.studentProfile.fullName}
      studentPrn={appData.studentProfile.prn}
      selectedCount={selectedCourses.length}
      overallPercentage={summary.overallPercentage}
      cachedAtIso={appData.cachedAtIso}
      offlineMode={appData.offlineMode}
      theme={appData.theme}
      isAdmin={isAdmin}
      cloudEmail={authUser?.email || null}
      cloudSyncStatus={cloudSyncStatus}
      onConnectGoogle={() => void handleConnectGoogleInApp()}
      onToggleTheme={handleToggleTheme}
      onToggleOfflineMode={() =>
        setAppData((prev) => ({
          ...prev,
          offlineMode: !prev.offlineMode,
        }))
      }
      onRefreshCache={() => {
        setAppData((prev) => ({
          ...prev,
          cachedAtIso: new Date().toISOString(),
        }));
        void performCloudSync();
      }}
      onOpenIdCard={() => setIdCardModalOpen(true)}
      onLockPortal={handleLockPortal}
    >
      {biometricAlertBannerOpen && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-2xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <BellRing className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-display text-sm font-bold">
                9:00 PM Hostel Biometric Check-In Alert
              </p>
              <p className="text-xs text-white/90">
                Room {appData.studentProfile.hostelRoomNo} · Token{' '}
                {appData.studentProfile.hostelTokenNo} — Complete your evening
                biometric scan at the hostel terminal.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!biometricCheckedInToday && (
              <button
                type="button"
                onClick={handleMarkBiometricDoneToday}
                className="min-h-[36px] px-3.5 rounded-xl bg-white text-[#8E0012] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Done</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setBiometricAlertBannerOpen(false)}
              aria-label="Dismiss 9 PM biometric alert"
              className="min-w-[36px] min-h-[36px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {activeView === 'dashboard' && (
        <div className="space-y-6">
          {/* Student Profile Card with CGPA, Photo Upload & CR-80 ID Card trigger */}
          <StudentProfileCard
            profile={appData.studentProfile}
            selectedCourseCount={selectedCourses.length}
            onOpenIdCard={() => setIdCardModalOpen(true)}
            onUpdateAvatar={handleUpdateAvatar}
          />

          {/* 9:00 PM Daily Hostel Biometric Reminder */}
          <BiometricReminderCard
            reminder={appData.biometricReminder}
            hostelRoomNo={appData.studentProfile.hostelRoomNo}
            hostelTokenNo={appData.studentProfile.hostelTokenNo}
            onToggleEnabled={handleToggleBiometricReminder}
            onMarkCheckedInToday={handleMarkBiometricDoneToday}
            onTestAlert={handleTestBiometricAlert}
          />

          {/* Dashboard Academic Header */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs dark:shadow-none">
            <div>
              <p className="text-xs font-semibold text-[#8E0012] dark:text-[#B8A9F5]">
                {INSTITUTE_META.programme} · {INSTITUTE_META.semester} · Batch{' '}
                {INSTITUTE_META.batch}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] mt-1">
                Attendance Overview
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
                <span>{todayDisplay}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  {selectedCourses.length} Selected Courses
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-semibold inline-flex items-center gap-1 ${
                    summary.totalConducted === 0
                      ? 'text-[#6B4C52] dark:text-[#9A9AA6]'
                      : summary.coursesBelow === 0
                      ? 'text-[#047857] dark:text-[#34D399]'
                      : 'text-[#B91C1C] dark:text-[#F87171]'
                  }`}
                >
                  {summary.totalConducted > 0 &&
                    (summary.coursesBelow === 0 ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ))}
                  <span>{overallEligibilityLabel}</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setEditingCourseSetup(true)}
                className="min-h-[42px] px-4 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center gap-2 transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
                <span>Edit Courses</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('simulator')}
                className="min-h-[42px] px-4 rounded-xl bg-[#8E0012] hover:bg-[#A30016] dark:bg-[#B8A9F5] dark:hover:bg-[#C9BDF8] text-white dark:text-[#0D0D10] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <FlaskConical className="w-4 h-4" />
                <span>Open What-If Simulator</span>
              </button>
            </div>
          </section>

          {/* 6 Live KPI Cards */}
          <section
            aria-label="Attendance Key Performance Indicators"
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5"
          >
            <KPICard
              label="Total Conducted"
              value={summary.totalConducted}
              subtext="Logged sessions only"
              icon={<CalendarCheck2 className="w-4 h-4" />}
            />
            <KPICard
              label="Classes Attended"
              value={summary.totalPresent}
              tone="green"
              subtext="Present records"
              icon={<UserCheck className="w-4 h-4" />}
            />
            <KPICard
              label="Classes Missed"
              value={summary.totalAbsent}
              tone={summary.totalAbsent > 0 ? 'red' : 'neutral'}
              subtext="Absent records"
              icon={<UserX className="w-4 h-4" />}
            />
            <KPICard
              label="Overall Attendance"
              value={
                summary.overallPercentage === null
                  ? '—'
                  : `${summary.overallPercentage.toFixed(1)}%`
              }
              tone="indigo"
              subtext={
                summary.overallPercentage === null
                  ? 'No records yet'
                  : 'Across all courses'
              }
              icon={<Percent className="w-4 h-4" />}
            />
            <KPICard
              label="Above Required"
              value={summary.coursesAbove}
              tone="green"
              subtext="Eligible courses"
              icon={<BookCheck className="w-4 h-4" />}
            />
            <KPICard
              label="Below Required"
              value={summary.coursesBelow}
              tone={summary.coursesBelow > 0 ? 'red' : 'neutral'}
              subtext={`${summary.coursesNoRecords} no records`}
              icon={<AlertTriangle className="w-4 h-4" />}
            />
          </section>

          {/* Dynamic Attendance Alerts */}
          <AlertsPanel alerts={alerts} />

          {/* Attendance Entry Interface */}
          <AttendanceEntryForm
            courses={selectedCourses}
            existingRecords={appData.records}
            onAddRecord={handleAddRecord}
          />

          {/* Course-Wise Attendance Cards */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  Course-Wise Attendance ({filteredCards.length})
                </h2>
                <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
                  All Regular, GEC, OEC &amp; VAC courses require 75% minimum
                  attendance
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] overflow-x-auto">
                {(
                  [
                    'ALL',
                    'Generic Core',
                    'Specialisation Core',
                    'GEC',
                    'OEC',
                    'Additional',
                    'VAC',
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCourseCategoryTab(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      courseCategoryTab === cat
                        ? 'bg-[#8E0012] dark:bg-[#B8A9F5] text-white dark:text-[#0D0D10]'
                        : 'text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#1A0B0E] dark:hover:text-[#F2F2F7]'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Courses' : cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCards.map(({ course, metrics }) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  metrics={metrics}
                  courseRecords={appData.records.filter(
                    (r) => r.courseId === course.id
                  )}
                  onOpenSimulator={(id) => setActiveSimulatorCourseId(id)}
                  onUpdateCustomization={handleUpdateCustomization}
                  onEditRecord={handleEditRecord}
                  onDeleteRecord={handleDeleteRecord}
                />
              ))}
            </div>
          </section>

          {/* Today's Mess Menu Summary */}
          <TodayMessSummaryCard
            messMenu={appData.messMenu}
            onOpenMessMenu={() => setActiveView('mess')}
          />
        </div>
      )}

      {activeView === 'courses' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                My Enrolled Courses ({selectedCourses.length})
              </h1>
              <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                Edit course codes, instructors, planned sessions, or launch the
                What-If Simulator
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingCourseSetup(true)}
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Modify Course Selections</span>
            </button>
          </div>

          <AttendanceEntryForm
            courses={selectedCourses}
            existingRecords={appData.records}
            onAddRecord={handleAddRecord}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {summary.perCourse.map(({ course, metrics }) => (
              <CourseCard
                key={course.id}
                course={course}
                metrics={metrics}
                courseRecords={appData.records.filter(
                  (r) => r.courseId === course.id
                )}
                onOpenSimulator={(id) => setActiveSimulatorCourseId(id)}
                onUpdateCustomization={handleUpdateCustomization}
                onEditRecord={handleEditRecord}
                onDeleteRecord={handleDeleteRecord}
              />
            ))}
          </div>
        </div>
      )}

      {activeView === 'mess' && (
        <MessMenuPage
          messMenu={appData.messMenu}
          offlineMode={appData.offlineMode}
          onUpdateMessMenu={handleUpdateMessMenu}
        />
      )}

      {activeView === 'history' && (
        <AttendanceHistory
          records={appData.records}
          courses={selectedCourses}
          onEditRecord={handleEditRecord}
          onDeleteRecord={handleDeleteRecord}
        />
      )}

      {activeView === 'simulator' && (
        <GlobalWhatIfSimulator
          courses={selectedCourses}
          records={appData.records}
          simulations={simulations}
          onUpdateCourseSimulation={handleUpdateCourseSimulation}
          onApplyAllCourses={handleApplyAllSimulations}
          onResetAllSimulations={handleResetAllSimulations}
          onOpenDetailedCourseSim={(id) => setActiveSimulatorCourseId(id)}
        />
      )}

      {activeView === 'reports' && (
        <ReportsDashboard
          courses={selectedCourses}
          records={appData.records}
          theme={appData.theme}
        />
      )}

      {activeView === 'settings' && (
        <SettingsPage
          appData={appData}
          selectedCourses={selectedCourses}
          allCatalogCourses={resolvedCatalogCourses}
          cloudEmail={authUser?.email || null}
          cloudSyncStatus={cloudSyncStatus}
          onConnectGoogle={() => void handleConnectGoogleInApp()}
          onSyncNowToCloud={() => void performCloudSync()}
          onChangeTheme={handleSetTheme}
          onUpdateStudentProfile={handleUpdateStudentProfile}
          onUpdateCustomization={handleUpdateCustomization}
          onEditCourseSelections={() => setEditingCourseSetup(true)}
          onImportCsvRecords={handleImportCsvRecords}
          onRestoreBackup={(restored) => {
            setAppData(restored);
            setSimulations({});
          }}
          onClearAttendanceRecords={() =>
            setAppData((prev) => ({
              ...prev,
              cachedAtIso: new Date().toISOString(),
              records: [],
            }))
          }
          onFullFactoryReset={() => {
            setAppData(getDefaultPersistedData());
            setSimulations({});
          }}
          onSignOutMoodle={handleSignOutMoodle}
        />
      )}

      {activeView === 'admin' && (
        <AdminDirectoryPage authUser={authUser} isAdmin={isAdmin} />
      )}

      {/* Course-Wise Crazy What-If Simulator Modal */}
      {activeSimCourse && activeSimMetrics && (
        <WhatIfSimulator
          course={activeSimCourse}
          metrics={activeSimMetrics}
          simulation={
            simulations[activeSimCourse.id] || { attendNext: 0, missNext: 0 }
          }
          onChangeSimulation={(next) =>
            handleUpdateCourseSimulation(activeSimCourse.id, next)
          }
          onReset={() =>
            handleUpdateCourseSimulation(activeSimCourse.id, {
              attendNext: 0,
              missNext: 0,
            })
          }
          onClose={() => setActiveSimulatorCourseId(null)}
        />
      )}

      {/* CR-80 Portrait 3D Digital Student ID Card Modal */}
      {idCardModalOpen && (
        <IdCardModal
          profile={appData.studentProfile}
          options={appData.idCardOptions}
          onUpdateOptions={handleUpdateIdCardOptions}
          onChangeAvatar={handleUpdateAvatar}
          onClose={() => setIdCardModalOpen(false)}
        />
      )}
    </DashboardLayout>
  );
}
