export type CourseCategory =
  | 'Generic Core'
  | 'GEC'
  | 'Specialisation Core'
  | 'OEC'
  | 'Additional'
  | 'VAC';

export type ThemeMode = 'dark' | 'light';
export type AppTheme = ThemeMode;

export type AttendanceStatusValue = 'Present' | 'Absent';

export type EligibilityTone = 'green' | 'yellow' | 'red' | 'grey';

export interface CourseDefinition {
  id: string;
  code: string;
  title: string;
  category: CourseCategory;
  subType?: 'Compulsory' | 'Optional' | 'Non-credit';
  specialization?: string;
  instructor: string;
  requiredPercentage: 75;
  plannedSessions: number;
  isAvailable?: boolean;
  isEditableTitle?: boolean;
}

export interface CourseCustomization {
  code?: string;
  title?: string;
  instructor?: string;
  plannedSessions?: number;
  isAvailable?: boolean;
}

export interface AttendanceRecord {
  id: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatusValue;
  notes: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CourseSelectionState {
  setupCompleted: boolean;
  genericCoreIds: string[];
  gecId: string | null;
  selectedSpecialisation: string | null;
  specialisationCoreIds: string[];
  oecIds: string[];
  additionalIds: string[];
  vacIds: string[];
}

export interface StudentProfile {
  userId: string;
  fullName: string;
  prn: string;
  programme: string;
  batch: string;
  dob: string;
  cgpa: string;
  bloodGroup: string;
  emergencyContact: string;
  favouriteColour: string;
  hobby: string;
  hostelTokenNo: string;
  hostelRoomNo: string;
  address: string;
  customAvatarDataUrl?: string;
}

export interface CloudStudentRecord {
  ownerUid: string;
  userId: string;
  authEmail: string;
  credentialStatus: string;
  fullName: string;
  prn: string;
  programme: string;
  batch: string;
  dob: string;
  cgpa: string;
  bloodGroup: string;
  emergencyContact: string;
  favouriteColour: string;
  hobby: string;
  hostelTokenNo: string;
  hostelRoomNo: string;
  address: string;
  selectedSpecialisation: string;
  selectedCourseCount: number;
  setupCompleted: boolean;
  overallPercentage: number | null;
  totalPresent: number;
  totalConducted: number;
  coursesAbove: number;
  coursesBelow: number;
  hasCustomPhoto: boolean;
  createdAtMs: number | null;
  updatedAtMs: number | null;
}

export interface IdCardDisplayOptions {
  showHostelBlock: boolean;
  showPersonalFields: boolean;
  useAlternateCampusAddress: boolean;
  showExtendedFooter: boolean;
}

export interface CourseSimulationInput {
  attendNext: number;
  missNext: number;
  customCapacity?: number;
}

export interface CourseMetrics {
  courseId: string;
  conducted: number;
  present: number;
  absent: number;
  plannedSessions: number;
  remainingPlanned: number;
  requiredPercentage: number;
  percentage: number | null;
  tone: EligibilityTone;
  statusLabel: string;
  isEligible: boolean | null;
  safeToMiss: number | null; // null when conducted === 0
  recoveryClassesNeeded: number;
  isRecoveryPossibleWithinPlanned: boolean;
  projectedAfter: {
    classes1: number | null;
    classes2: number | null;
    classes3: number | null;
    classes5: number | null;
    classes10: number | null;
  };
}

export interface SimulatedCourseResult {
  actualPercentage: number | null;
  simulatedPresent: number;
  simulatedAbsent: number;
  simulatedConducted: number;
  simulatedPercentage: number | null;
  percentageDifference: number | null;
  simulatedSafeToMiss: number | null;
  simulatedRecoveryNeeded: number;
  simulatedTone: EligibilityTone;
  remainsEligible: boolean | null;
  improvesAttendance: boolean;
  dropsBelowThreshold: boolean;
}

export interface AttendanceAlert {
  id: string;
  courseId: string;
  courseTitle: string;
  severity: 'info' | 'warning' | 'danger';
  message: string;
}

export type MessDayKey =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type MessMealSlot = 'breakfast' | 'lunch' | 'snacks' | 'dinner';

export interface MessDayMeals {
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
}

export interface WeeklyMessMenu {
  weekLabel: string;
  updatedAtIso: string | null;
  sourceImageName?: string;
  sourceImageDataUrl?: string;
  days: Record<MessDayKey, MessDayMeals>;
}

export interface BiometricReminderState {
  enabled: boolean;
  hour: number;
  minute: number;
  lastCheckedInDate: string | null;
  lastNotifiedDate: string | null;
  historyDates: string[];
}

export type AppView =
  | 'dashboard'
  | 'courses'
  | 'mess'
  | 'history'
  | 'simulator'
  | 'reports'
  | 'settings'
  | 'admin';

export interface PersistedAppData {
  version: number;
  theme: ThemeMode;
  studentName: string;
  studentProfile: StudentProfile;
  idCardOptions: IdCardDisplayOptions;
  cachedAtIso: string;
  offlineMode: boolean;
  selections: CourseSelectionState;
  customizations: Record<string, CourseCustomization>;
  records: AttendanceRecord[];
  messMenu: WeeklyMessMenu;
  biometricReminder: BiometricReminderState;
}

