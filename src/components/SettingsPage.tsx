import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Cloud,
  Download,
  Edit3,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Save,
  Sun,
  Upload,
} from 'lucide-react';
import { VAC_COURSES, resolveCourseWithCustomizations } from '../data/sibmCatalog';
import {
  AttendanceRecord,
  CourseCustomization,
  CourseDefinition,
  PersistedAppData,
  StudentProfile,
  ThemeMode,
} from '../types/attendance';
import { exportAttendanceHistoryCsv, parseAttendanceCsvImport } from '../utils/csv';
import { loadDefaultPortraitDataUrl } from '../utils/idCardExporter';
import { resizeSquareAvatarDataUrl } from '../utils/imageUtils';
import { exportFullBackupJson, validateBackupJson } from '../utils/storage';

interface SettingsPageProps {
  appData: PersistedAppData;
  selectedCourses: CourseDefinition[];
  allCatalogCourses: CourseDefinition[];
  cloudEmail: string | null;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  onConnectGoogle: () => void;
  onSyncNowToCloud: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onUpdateStudentProfile: (profile: StudentProfile) => void;
  onUpdateCustomization: (
    courseId: string,
    patch: CourseCustomization
  ) => void;
  onEditCourseSelections: () => void;
  onImportCsvRecords: (newRecords: AttendanceRecord[]) => void;
  onRestoreBackup: (restored: PersistedAppData) => void;
  onClearAttendanceRecords: () => void;
  onFullFactoryReset: () => void;
  onSignOutMoodle: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  appData,
  selectedCourses,
  allCatalogCourses,
  cloudEmail,
  cloudSyncStatus,
  onConnectGoogle,
  onSyncNowToCloud,
  onChangeTheme,
  onUpdateStudentProfile,
  onUpdateCustomization,
  onEditCourseSelections,
  onImportCsvRecords,
  onRestoreBackup,
  onClearAttendanceRecords,
  onFullFactoryReset,
  onSignOutMoodle,
}) => {
  const [profileDraft, setProfileDraft] = useState<StudentProfile>(
    appData.studentProfile
  );
  const [avatarPreview, setAvatarPreview] = useState<string>(
    appData.studentProfile.customAvatarDataUrl || ''
  );
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmClearRecords, setConfirmClearRecords] = useState(false);
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);

  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setProfileDraft(appData.studentProfile);
  }, [appData.studentProfile]);

  useEffect(() => {
    let active = true;
    if (profileDraft.customAvatarDataUrl) {
      setAvatarPreview(profileDraft.customAvatarDataUrl);
      return;
    }
    loadDefaultPortraitDataUrl().then((url) => {
      if (active) setAvatarPreview(url);
    });
    return () => {
      active = false;
    };
  }, [profileDraft.customAvatarDataUrl]);

  const coursesById = Object.fromEntries(
    selectedCourses.map((c) => [c.id, c])
  );

  const showNotice = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3500);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateStudentProfile({
      ...profileDraft,
      userId: profileDraft.userId.trim() || profileDraft.prn.trim() || '2602241276',
      fullName: profileDraft.fullName.trim() || 'AYUSH MALADHRI',
      hostelTokenNo: profileDraft.hostelTokenNo.trim() || '7008',
      hostelRoomNo: profileDraft.hostelRoomNo.trim() || '309',
    });
    showNotice('Student profile, photo & digital ID details saved.');
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeSquareAvatarDataUrl(file, 360);
      const updated = { ...profileDraft, customAvatarDataUrl: dataUrl };
      setProfileDraft(updated);
      onUpdateStudentProfile(updated);
      showNotice('Profile photo updated across Dashboard & Digital ID Card.');
    } catch {
      showNotice('Could not read the selected photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { imported, skipped } = parseAttendanceCsvImport(
      text,
      allCatalogCourses
    );
    if (imported.length === 0) {
      showNotice(
        'No valid attendance rows found in CSV. Check Date (YYYY-MM-DD), Course ID/Title, and Status columns.'
      );
    } else {
      onImportCsvRecords(imported);
      showNotice(
        `Imported ${imported.length} attendance ${
          imported.length === 1 ? 'record' : 'records'
        }${skipped > 0 ? ` (${skipped} invalid rows skipped)` : ''}.`
      );
    }
    e.target.value = '';
  };

  const handleBackupUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const validated = validateBackupJson(text);
    if (!validated) {
      showNotice('Invalid JSON backup file. No existing data was overwritten.');
    } else {
      onRestoreBackup(validated);
      setProfileDraft(validated.studentProfile);
      showNotice('Backup restored successfully.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            Settings &amp; Data Management
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
            Manage appearance theme, student profile, ID card fields, course
            metadata, VAC availability, and local backups
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOutMoodle}
          className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.1] hover:border-[#DC2626]/45 dark:hover:border-[#F87171]/40 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] inline-flex items-center gap-2 shrink-0"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out &amp; Clear Keystore</span>
        </button>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#B8A9F5]/12 border border-[#8E0012]/25 dark:border-[#B8A9F5]/30 text-xs sm:text-sm font-medium text-[#8E0012] dark:text-[#E5E0FC]">
          {statusMsg}
        </div>
      )}

      {/* Cloud Portal Sync Card */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs dark:shadow-none">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.1] flex items-center justify-center text-[#8E0012] dark:text-[#B8A9F5] shrink-0">
            <Cloud className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              Cloud Student Portal Sync
            </h2>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
              {cloudEmail
                ? `Connected as ${cloudEmail} · Profile, ID card, CGPA & attendance summary sync automatically.`
                : 'Connect your Google account to sync your student profile, ID card details, CGPA, and overall attendance to the live portal.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {cloudEmail ? (
            <button
              type="button"
              onClick={onSyncNowToCloud}
              disabled={cloudSyncStatus === 'syncing'}
              className="h-9 px-3.5 rounded-xl bg-[#8E0012] hover:bg-[#A30016] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  cloudSyncStatus === 'syncing' ? 'animate-spin' : ''
                }`}
              />
              <span>
                {cloudSyncStatus === 'syncing' ? 'Syncing…' : 'Sync Now'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onConnectGoogle}
              className="h-9 px-4 rounded-xl bg-[#8E0012] hover:bg-[#A30016] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Connect Google Account</span>
            </button>
          )}
        </div>
      </section>

      {/* Theme Appearance Selector */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-2xs dark:shadow-none">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
          <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            Appearance Theme
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChangeTheme('dark')}
            className={`p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
              appData.theme === 'dark'
                ? 'bg-[#8E0012]/8 dark:bg-[#B8A9F5]/14 border-[#8E0012] dark:border-[#B8A9F5]'
                : 'bg-[#FAF2F3] dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08] hover:border-[#8E0012]/40 dark:hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0D0D10] border border-white/15 flex items-center justify-center text-[#B8A9F5] shrink-0">
                <Moon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  Dark Theme (Material)
                </p>
                <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
                  Obsidian surfaces with lavender &amp; crimson accents
                </p>
              </div>
            </div>
            <span
              className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                appData.theme === 'dark'
                  ? 'border-[#8E0012] dark:border-[#B8A9F5] bg-[#8E0012] dark:bg-[#B8A9F5]'
                  : 'border-[#C7AEB3] dark:border-white/25'
              }`}
            />
          </button>

          <button
            type="button"
            onClick={() => onChangeTheme('light')}
            className={`p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
              appData.theme === 'light'
                ? 'bg-[#8E0012]/8 dark:bg-[#B8A9F5]/14 border-[#8E0012] dark:border-[#B8A9F5]'
                : 'bg-[#FAF2F3] dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08] hover:border-[#8E0012]/40 dark:hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#E9D5D8] flex items-center justify-center text-[#8E0012] shrink-0">
                <Sun className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  Light Theme (White &amp; Maroon)
                </p>
                <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
                  Crisp white cards with SIBM Symbiosis maroon accents
                </p>
              </div>
            </div>
            <span
              className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                appData.theme === 'light'
                  ? 'border-[#8E0012] dark:border-[#B8A9F5] bg-[#8E0012] dark:bg-[#B8A9F5]'
                  : 'border-[#C7AEB3] dark:border-white/25'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Profile & Digital ID Details + Course Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-2xs dark:shadow-none">
          <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            Student Profile &amp; Digital ID Card Details
          </h2>

          <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08]">
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#8E0012] dark:border-[#FDA4AF] bg-white shrink-0">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={profileDraft.fullName}
                  className="w-full h-full object-cover"
                />
              ) : null}
            </div>
            <div className="flex-1 min-w-[160px]">
              <p className="text-xs font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                Student Portrait Photo
              </p>
              <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
                Syncs immediately to Profile Card &amp; CR-80 ID Card export
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="h-9 px-3 rounded-xl bg-[#8E0012] hover:bg-[#A30016] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Upload Photo</span>
              </button>
              {profileDraft.customAvatarDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    const updated = {
                      ...profileDraft,
                      customAvatarDataUrl: undefined,
                    };
                    setProfileDraft(updated);
                    onUpdateStudentProfile(updated);
                    showNotice('Restored default student photo.');
                  }}
                  className="h-9 px-3 rounded-xl bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]"
                >
                  Reset
                </button>
              )}
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Portal User ID
                </label>
                <input
                  type="text"
                  value={profileDraft.userId}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, userId: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileDraft.fullName}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, fullName: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  PRN / Roll Number
                </label>
                <input
                  type="text"
                  value={profileDraft.prn}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, prn: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  CGPA
                </label>
                <input
                  type="text"
                  value={profileDraft.cgpa}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, cgpa: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Programme
                </label>
                <input
                  type="text"
                  value={profileDraft.programme}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, programme: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Batch
                </label>
                <input
                  type="text"
                  value={profileDraft.batch}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, batch: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Date of Birth
                </label>
                <input
                  type="text"
                  value={profileDraft.dob}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, dob: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Blood Group
                </label>
                <input
                  type="text"
                  value={profileDraft.bloodGroup}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, bloodGroup: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Emergency Contact No.
                </label>
                <input
                  type="text"
                  value={profileDraft.emergencyContact}
                  onChange={(e) =>
                    setProfileDraft((p) => ({
                      ...p,
                      emergencyContact: e.target.value,
                    }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Favourite Colour
                </label>
                <input
                  type="text"
                  value={profileDraft.favouriteColour}
                  onChange={(e) =>
                    setProfileDraft((p) => ({
                      ...p,
                      favouriteColour: e.target.value,
                    }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Hobby
                </label>
                <input
                  type="text"
                  value={profileDraft.hobby}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, hobby: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Hostel Token No.
                </label>
                <input
                  type="text"
                  value={profileDraft.hostelTokenNo}
                  onChange={(e) =>
                    setProfileDraft((p) => ({
                      ...p,
                      hostelTokenNo: e.target.value,
                    }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Hostel Room No.
                </label>
                <input
                  type="text"
                  value={profileDraft.hostelRoomNo}
                  onChange={(e) =>
                    setProfileDraft((p) => ({
                      ...p,
                      hostelRoomNo: e.target.value,
                    }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                  Residential / Hostel Address
                </label>
                <input
                  type="text"
                  value={profileDraft.address}
                  onChange={(e) =>
                    setProfileDraft((p) => ({ ...p, address: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save &amp; Sync Profile</span>
              </button>
            </div>
          </form>

          <div className="pt-3 border-t border-[#F3E8EA] dark:border-white/[0.06] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                Edit Course Selections
              </p>
              <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                Change optional Regular, GEC, OEC, or VAC subjects without
                losing existing attendance records.
              </p>
            </div>
            <button
              type="button"
              onClick={onEditCourseSelections}
              className="min-h-[40px] px-4 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center gap-1.5 shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#8E0012] dark:text-[#B8A9F5]" />
              <span>Edit Courses</span>
            </button>
          </div>
        </section>

        {/* Backup, Restore & CSV Import/Export */}
        <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-2xs dark:shadow-none">
          <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            Backup, Restore &amp; CSV Sync
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => exportFullBackupJson(appData)}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
              <span>Download JSON Backup</span>
            </button>

            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
              <span>Restore JSON Backup</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportAttendanceHistoryCsv(appData.records, coursesById)
              }
              className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 text-[#047857] dark:text-[#34D399]" />
              <span>Export Attendance CSV</span>
            </button>

            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="min-h-[42px] px-3.5 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4 text-[#047857] dark:text-[#34D399]" />
              <span>Import Attendance CSV</span>
            </button>
          </div>

          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvUpload}
            className="hidden"
          />
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleBackupUpload}
            className="hidden"
          />

          <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
            CSV import appends new valid rows and never silently overwrites
            existing records.
          </p>
        </section>
      </div>

      {/* Enrolled Courses Metadata Editor */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-2xs dark:shadow-none">
        <div>
          <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            Enrolled Course Codes, Instructors &amp; Planned Sessions
          </h2>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
            Changes save automatically to local offline storage
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF2F3] dark:bg-[#1E1E26] border-b border-[#E9D5D8] dark:border-white/[0.08] text-[11px] font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
                <th className="py-2.5 px-3">Course Title</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Course Code</th>
                <th className="py-2.5 px-3">Instructor</th>
                <th className="py-2.5 px-3">Planned Sessions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E8EA] dark:divide-white/[0.06] text-xs">
              {selectedCourses.map((course) => (
                <tr key={course.id}>
                  <td className="py-2.5 px-3 font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] min-w-[200px]">
                    {course.title}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
                    {course.category} ({course.requiredPercentage}%)
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="text"
                      value={course.code}
                      onChange={(e) =>
                        onUpdateCustomization(course.id, {
                          ...appData.customizations[course.id],
                          code: e.target.value,
                        })
                      }
                      className="w-24 h-8 px-2.5 rounded-lg bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] font-mono text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="text"
                      value={course.instructor}
                      onChange={(e) =>
                        onUpdateCustomization(course.id, {
                          ...appData.customizations[course.id],
                          instructor: e.target.value,
                        })
                      }
                      className="w-48 h-8 px-2.5 rounded-lg bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={course.plannedSessions}
                      onChange={(e) =>
                        onUpdateCustomization(course.id, {
                          ...appData.customizations[course.id],
                          plannedSessions: Math.max(
                            1,
                            parseInt(e.target.value, 10) || 1
                          ),
                        })
                      }
                      className="w-20 h-8 px-2.5 rounded-lg bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] font-mono text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* VAC Availability & Titles */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-2xs dark:shadow-none">
        <div>
          <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            VAC Course Availability &amp; Titles (75% Threshold)
          </h2>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
            Toggle availability or rename any of the 6 Value Added Course
            categories
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {VAC_COURSES.map((raw) => {
            const vac = resolveCourseWithCustomizations(
              raw,
              appData.customizations
            );
            const available = vac.isAvailable !== false;
            return (
              <div
                key={vac.id}
                className="p-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] flex items-center justify-between gap-3"
              >
                <div className="flex-1 space-y-1.5">
                  <input
                    type="text"
                    value={vac.title}
                    onChange={(e) =>
                      onUpdateCustomization(vac.id, {
                        ...appData.customizations[vac.id],
                        title: e.target.value,
                      })
                    }
                    className="w-full h-8 px-2.5 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]"
                  />
                  <p className="text-[11px] font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
                    Default planned: {vac.plannedSessions} sessions · Req: 75%
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateCustomization(vac.id, {
                      ...appData.customizations[vac.id],
                      isAvailable: !available,
                    })
                  }
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold shrink-0 ${
                    available
                      ? 'bg-[#ECFDF5] dark:bg-[#34D399]/18 border border-[#A7F3D0] dark:border-transparent text-[#047857] dark:text-[#34D399]'
                      : 'bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-transparent text-[#6B4C52] dark:text-[#9A9AA6]'
                  }`}
                >
                  {available ? 'Available' : 'Hidden'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Danger Zone */}
      <section className="bg-white dark:bg-[#16161C] border border-[#FECACA] dark:border-[#F87171]/30 rounded-2xl p-5 space-y-4 shadow-2xs dark:shadow-none">
        <div className="flex items-center gap-2 text-sm font-bold text-[#B91C1C] dark:text-[#F87171]">
          <AlertTriangle className="w-4 h-4" />
          <span>Reset Controls</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!confirmClearRecords ? (
            <button
              type="button"
              onClick={() => setConfirmClearRecords(true)}
              className="min-h-[40px] px-4 rounded-xl bg-[#FEF2F2] dark:bg-[#F87171]/12 hover:bg-[#FEE2E2] dark:hover:bg-[#F87171]/20 border border-[#FECACA] dark:border-[#F87171]/30 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]"
            >
              Clear All Attendance Records
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-[#FEF2F2] dark:bg-[#F87171]/10 border border-[#FECACA] dark:border-[#F87171]/30 px-3 py-2 rounded-xl">
              <span className="text-xs text-[#991B1B] dark:text-[#FECACA] font-medium">
                Delete {appData.records.length} attendance records?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAttendanceRecords();
                  setConfirmClearRecords(false);
                  showNotice('All attendance records cleared.');
                }}
                className="px-3 py-1 rounded-lg bg-[#DC2626] dark:bg-[#F87171] text-white dark:text-[#0D0D10] text-xs font-semibold"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearRecords(false)}
                className="px-3 py-1 rounded-lg bg-white dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#4A2E33] dark:text-[#C7C7D1]"
              >
                Cancel
              </button>
            </div>
          )}

          {!confirmFactoryReset ? (
            <button
              type="button"
              onClick={() => setConfirmFactoryReset(true)}
              className="min-h-[40px] px-4 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Course Setup &amp; Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-[#FEF2F2] dark:bg-[#F87171]/10 border border-[#FECACA] dark:border-[#F87171]/30 px-3 py-2 rounded-xl">
              <span className="text-xs text-[#991B1B] dark:text-[#FECACA] font-medium">
                Reset selections &amp; all data?
              </span>
              <button
                type="button"
                onClick={() => {
                  onFullFactoryReset();
                  setConfirmFactoryReset(false);
                }}
                className="px-3 py-1 rounded-lg bg-[#DC2626] dark:bg-[#F87171] text-white dark:text-[#0D0D10] text-xs font-semibold"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmFactoryReset(false)}
                className="px-3 py-1 rounded-lg bg-white dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#4A2E33] dark:text-[#C7C7D1]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
