import {
  ADDITIONAL_MODULE_COURSES,
  GENERIC_CORE_COURSES,
} from '../data/sibmCatalog';
import {
  BiometricReminderState,
  CourseSelectionState,
  IdCardDisplayOptions,
  MessDayKey,
  MessDayMeals,
  PersistedAppData,
  StudentProfile,
  ThemeMode,
  WeeklyMessMenu,
} from '../types/attendance';

export const MESS_DAYS: MessDayKey[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function createDefaultMessMenu(): WeeklyMessMenu {
  const days = {} as Record<MessDayKey, MessDayMeals>;
  for (const day of MESS_DAYS) {
    days[day] = {
      breakfast: '',
      lunch: '',
      snacks: '',
      dinner: '',
    };
  }
  return {
    weekLabel: 'Weekly Mess Menu',
    updatedAtIso: null,
    days,
  };
}

export function createDefaultBiometricReminder(): BiometricReminderState {
  return {
    enabled: true,
    hour: 21,
    minute: 0,
    lastCheckedInDate: null,
    lastNotifiedDate: null,
    historyDates: [],
  };
}

const STORAGE_KEY = 'absentia_sibm_nagpur_mba_sem2_v4';

export function getDefaultStudentProfile(): StudentProfile {
  return {
    userId: '2602241276',
    fullName: 'AYUSH MALADHRI',
    prn: '2602241276',
    programme: 'MBA',
    batch: '2026 – 2028',
    dob: '04-10-2002',
    cgpa: '8.72',
    bloodGroup: 'B+',
    emergencyContact: '8080523654',
    favouriteColour: 'Maroon',
    hobby: 'Cricket',
    hostelTokenNo: '7008',
    hostelRoomNo: '309',
    address: 'Wathoda Campus Hostel, Gate No. 3,4,5, Nagpur 440008, Maharashtra',
  };
}

export function getDefaultIdCardOptions(): IdCardDisplayOptions {
  return {
    showHostelBlock: true,
    showPersonalFields: true,
    useAlternateCampusAddress: false,
    showExtendedFooter: false,
  };
}

export function getDefaultSelections(): CourseSelectionState {
  return {
    setupCompleted: false,
    genericCoreIds: GENERIC_CORE_COURSES.map((c) => c.id),
    gecId: null,
    selectedSpecialisation: null,
    specialisationCoreIds: [],
    oecIds: [],
    additionalIds: ADDITIONAL_MODULE_COURSES.map((c) => c.id),
    vacIds: [],
  };
}

export function getDefaultPersistedData(): PersistedAppData {
  const defaultProfile = getDefaultStudentProfile();
  return {
    version: 4,
    theme: 'dark',
    studentName: defaultProfile.fullName,
    studentProfile: defaultProfile,
    idCardOptions: getDefaultIdCardOptions(),
    cachedAtIso: new Date().toISOString(),
    offlineMode: false,
    selections: getDefaultSelections(),
    customizations: {},
    records: [],
    messMenu: createDefaultMessMenu(),
    biometricReminder: createDefaultBiometricReminder(),
  };
}

export function formatCachedTimestamp(isoString: string): string {
  try {
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return 'Just now';
    const timeStr = dt.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const month = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    const year = dt.getFullYear();
    return `${timeStr} ${month}/${day}/${year}`;
  } catch {
    return 'Just now';
  }
}

interface LegacySelectionShape extends Partial<CourseSelectionState> {
  oecGroup1Ids?: string[];
  oecGroup2Ids?: string[];
}

function normalizeSelections(
  rawSel: LegacySelectionShape | undefined
): CourseSelectionState {
  const genericCoreIds = GENERIC_CORE_COURSES.map((c) => c.id);
  let oecIds: string[] = [];

  if (Array.isArray(rawSel?.oecIds)) {
    oecIds = rawSel.oecIds.slice(0, 2);
  } else {
    const legacyMerged = [
      ...(Array.isArray(rawSel?.oecGroup1Ids) ? rawSel.oecGroup1Ids : []),
      ...(Array.isArray(rawSel?.oecGroup2Ids) ? rawSel.oecGroup2Ids : []),
    ];
    oecIds = legacyMerged.slice(0, 2);
  }

  const hasValidOec = oecIds.length === 2;
  const hasSpec =
    Array.isArray(rawSel?.specialisationCoreIds) &&
    rawSel.specialisationCoreIds.length === 4;

  return {
    setupCompleted:
      !!rawSel?.setupCompleted && !!rawSel?.gecId && hasSpec && hasValidOec,
    genericCoreIds,
    gecId: rawSel?.gecId ?? null,
    selectedSpecialisation: rawSel?.selectedSpecialisation ?? null,
    specialisationCoreIds: Array.isArray(rawSel?.specialisationCoreIds)
      ? rawSel!.specialisationCoreIds
      : [],
    oecIds,
    additionalIds: Array.isArray(rawSel?.additionalIds)
      ? rawSel!.additionalIds
      : ADDITIONAL_MODULE_COURSES.map((c) => c.id),
    vacIds: Array.isArray(rawSel?.vacIds) ? rawSel!.vacIds : [],
  };
}

function sanitizeProfile(
  rawProfile: Partial<StudentProfile> | undefined,
  legacyName?: string
): StudentProfile {
  const def = getDefaultStudentProfile();
  return {
    userId: rawProfile?.userId || rawProfile?.prn || def.userId,
    fullName:
      rawProfile?.fullName ||
      (legacyName && legacyName !== 'MBA Student' ? legacyName : def.fullName),
    prn: rawProfile?.prn || def.prn,
    programme: rawProfile?.programme || def.programme,
    batch: rawProfile?.batch || def.batch,
    dob: rawProfile?.dob || def.dob,
    cgpa: rawProfile?.cgpa || def.cgpa,
    bloodGroup: rawProfile?.bloodGroup || def.bloodGroup,
    emergencyContact: rawProfile?.emergencyContact || def.emergencyContact,
    favouriteColour: rawProfile?.favouriteColour || def.favouriteColour,
    hobby: rawProfile?.hobby || def.hobby,
    hostelTokenNo: rawProfile?.hostelTokenNo || def.hostelTokenNo,
    hostelRoomNo: rawProfile?.hostelRoomNo || def.hostelRoomNo,
    address: rawProfile?.address || def.address,
    customAvatarDataUrl: rawProfile?.customAvatarDataUrl,
  };
}

function sanitizeMessMenu(rawMenu: Partial<WeeklyMessMenu> | undefined): WeeklyMessMenu {
  const def = createDefaultMessMenu();
  if (!rawMenu || !rawMenu.days) return def;
  const days = { ...def.days };
  for (const day of MESS_DAYS) {
    const rawDay = rawMenu.days[day];
    if (rawDay && typeof rawDay === 'object') {
      days[day] = {
        breakfast: typeof rawDay.breakfast === 'string' ? rawDay.breakfast : '',
        lunch: typeof rawDay.lunch === 'string' ? rawDay.lunch : '',
        snacks: typeof rawDay.snacks === 'string' ? rawDay.snacks : '',
        dinner: typeof rawDay.dinner === 'string' ? rawDay.dinner : '',
      };
    }
  }
  return {
    weekLabel:
      typeof rawMenu.weekLabel === 'string' && rawMenu.weekLabel.trim()
        ? rawMenu.weekLabel
        : def.weekLabel,
    updatedAtIso:
      typeof rawMenu.updatedAtIso === 'string' ? rawMenu.updatedAtIso : null,
    sourceImageName:
      typeof rawMenu.sourceImageName === 'string'
        ? rawMenu.sourceImageName
        : undefined,
    sourceImageDataUrl:
      typeof rawMenu.sourceImageDataUrl === 'string'
        ? rawMenu.sourceImageDataUrl
        : undefined,
    days,
  };
}

function sanitizeBiometricReminder(
  rawBio: Partial<BiometricReminderState> | undefined
): BiometricReminderState {
  const def = createDefaultBiometricReminder();
  if (!rawBio || typeof rawBio !== 'object') return def;
  return {
    enabled: typeof rawBio.enabled === 'boolean' ? rawBio.enabled : true,
    hour: typeof rawBio.hour === 'number' ? rawBio.hour : 21,
    minute: typeof rawBio.minute === 'number' ? rawBio.minute : 0,
    lastCheckedInDate:
      typeof rawBio.lastCheckedInDate === 'string'
        ? rawBio.lastCheckedInDate
        : null,
    lastNotifiedDate:
      typeof rawBio.lastNotifiedDate === 'string'
        ? rawBio.lastNotifiedDate
        : null,
    historyDates: Array.isArray(rawBio.historyDates)
      ? rawBio.historyDates.filter((d): d is string => typeof d === 'string')
      : [],
  };
}

export function loadPersistedData(): PersistedAppData {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('ymb_sibm_nagpur_mba_sem2_v3') ||
      localStorage.getItem('sibm_nagpur_mba_sem2_attendance_v2') ||
      localStorage.getItem('sibm_nagpur_mba_sem2_attendance_v1');
    if (!raw) return getDefaultPersistedData();
    const parsed = JSON.parse(raw) as Partial<PersistedAppData>;

    const mergedProfile = sanitizeProfile(
      parsed.studentProfile,
      parsed.studentName
    );
    const mergedIdOptions: IdCardDisplayOptions = {
      ...getDefaultIdCardOptions(),
      ...(parsed.idCardOptions || {}),
    };
    const theme: ThemeMode = parsed.theme === 'light' ? 'light' : 'dark';

    return {
      version: 4,
      theme,
      studentName: mergedProfile.fullName,
      studentProfile: mergedProfile,
      idCardOptions: mergedIdOptions,
      cachedAtIso: parsed.cachedAtIso || new Date().toISOString(),
      offlineMode: !!parsed.offlineMode,
      selections: normalizeSelections(
        parsed.selections as LegacySelectionShape | undefined
      ),
      customizations: parsed.customizations || {},
      records: Array.isArray(parsed.records) ? parsed.records : [],
      messMenu: sanitizeMessMenu(parsed.messMenu),
      biometricReminder: sanitizeBiometricReminder(parsed.biometricReminder),
    };
  } catch {
    return getDefaultPersistedData();
  }
}

export function savePersistedData(data: PersistedAppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Handle storage quota safely
  }
}

export function exportFullBackupJson(data: PersistedAppData): void {
  const payload = JSON.stringify(
    {
      ...data,
      exportedAt: new Date().toISOString(),
      institute: 'ABSENTIA · SIBM Nagpur — MBA Semester 2 (2026–2028)',
    },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ABSENTIA_SIBM_Nagpur_Backup_${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function validateBackupJson(rawText: string): PersistedAppData | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<PersistedAppData>;
    if (!parsed || !parsed.selections || !Array.isArray(parsed.records)) {
      return null;
    }

    const mergedProfile = sanitizeProfile(
      parsed.studentProfile,
      parsed.studentName
    );
    const theme: ThemeMode = parsed.theme === 'light' ? 'light' : 'dark';

    return {
      version: 4,
      theme,
      studentName: mergedProfile.fullName,
      studentProfile: mergedProfile,
      idCardOptions: {
        ...getDefaultIdCardOptions(),
        ...(parsed.idCardOptions || {}),
      },
      cachedAtIso: parsed.cachedAtIso || new Date().toISOString(),
      offlineMode: !!parsed.offlineMode,
      selections: normalizeSelections(
        parsed.selections as LegacySelectionShape | undefined
      ),
      customizations: parsed.customizations || {},
      records: parsed.records.filter(
        (r) =>
          r &&
          typeof r.id === 'string' &&
          typeof r.courseId === 'string' &&
          typeof r.date === 'string' &&
          (r.status === 'Present' || r.status === 'Absent')
      ),
      messMenu: sanitizeMessMenu(parsed.messMenu),
      biometricReminder: sanitizeBiometricReminder(parsed.biometricReminder),
    };
  } catch {
    return null;
  }
}
