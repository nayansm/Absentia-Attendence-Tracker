import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Lock,
  Pencil,
} from 'lucide-react';
import {
  ADDITIONAL_MODULE_COURSES,
  GEC_COURSES,
  GENERIC_CORE_COURSES,
  INSTITUTE_META,
  OEC_COURSES,
  resolveCourseWithCustomizations,
  SPECIALISATION_CORE_COURSES,
  SPECIALISATION_GROUPS,
  VAC_COURSES,
} from '../data/sibmCatalog';
import {
  CourseCustomization,
  CourseSelectionState,
  ThemeMode,
} from '../types/attendance';
import { SibmLogoBadge, ThemeToggleButton } from './SibmLogo';

interface CourseSelectionWizardProps {
  initialSelections: CourseSelectionState;
  initialStudentName: string;
  initialUserId: string;
  initialHostelTokenNo: string;
  initialHostelRoomNo: string;
  customizations: Record<string, CourseCustomization>;
  theme: ThemeMode;
  onToggleTheme: () => void;
  isEditingExisting?: boolean;
  isAdmin?: boolean;
  onOpenAdminDirectory?: () => void;
  onUpdateCustomization: (
    courseId: string,
    patch: CourseCustomization
  ) => void;
  onComplete: (
    selections: CourseSelectionState,
    details: {
      studentName: string;
      userId: string;
      hostelTokenNo: string;
      hostelRoomNo: string;
    }
  ) => void;
  onCancelEdit?: () => void;
}

export const CourseSelectionWizard: React.FC<CourseSelectionWizardProps> = ({
  initialSelections,
  initialStudentName,
  initialUserId,
  initialHostelTokenNo,
  initialHostelRoomNo,
  customizations,
  theme,
  onToggleTheme,
  isEditingExisting = false,
  isAdmin = false,
  onOpenAdminDirectory,
  onUpdateCustomization,
  onComplete,
  onCancelEdit,
}) => {
  const [studentName, setStudentName] = useState(initialStudentName);
  const [userId, setUserId] = useState(initialUserId);
  const [hostelTokenNo, setHostelTokenNo] = useState(initialHostelTokenNo);
  const [hostelRoomNo, setHostelRoomNo] = useState(initialHostelRoomNo);
  const [gecId, setGecId] = useState<string | null>(initialSelections.gecId);
  const [selectedSpecialisation, setSelectedSpecialisation] = useState<
    string | null
  >(initialSelections.selectedSpecialisation);
  const [specialisationCoreIds, setSpecialisationCoreIds] = useState<string[]>(
    initialSelections.specialisationCoreIds
  );
  const [oecIds, setOecIds] = useState<string[]>(initialSelections.oecIds);
  const [additionalIds, setAdditionalIds] = useState<string[]>(
    initialSelections.additionalIds
  );
  const [vacIds, setVacIds] = useState<string[]>(initialSelections.vacIds);

  const handleSelectSpecialisationPreset = (spec: string) => {
    setSelectedSpecialisation(spec);
    const matchingIds = SPECIALISATION_CORE_COURSES.filter(
      (c) => c.specialization === spec
    ).map((c) => c.id);
    setSpecialisationCoreIds(matchingIds);
  };

  const toggleSpecialisationSubject = (id: string) => {
    setSpecialisationCoreIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const toggleOec = (id: string) => {
    setOecIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return prev;
      return [...prev, id];
    });
  };

  const toggleAdditional = (id: string) => {
    setAdditionalIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleVac = (id: string) => {
    setVacIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isGecValid = gecId !== null;
  const isSpecValid = specialisationCoreIds.length === 4;
  const isOecValid = oecIds.length === 2;
  const canContinue = isGecValid && isSpecValid && isOecValid;

  const totalSelectedCount =
    GENERIC_CORE_COURSES.length +
    (gecId ? 1 : 0) +
    specialisationCoreIds.length +
    oecIds.length +
    additionalIds.length +
    vacIds.length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canContinue) return;
    onComplete(
      {
        setupCompleted: true,
        genericCoreIds: GENERIC_CORE_COURSES.map((c) => c.id),
        gecId,
        selectedSpecialisation,
        specialisationCoreIds,
        oecIds,
        additionalIds,
        vacIds,
      },
      {
        studentName: studentName.trim() || 'AYUSH MALADHRI',
        userId: userId.trim() || '2602241276',
        hostelTokenNo: hostelTokenNo.trim() || '7008',
        hostelRoomNo: hostelRoomNo.trim() || '309',
      }
    );
  };

  const resolvedVacCourses = VAC_COURSES.map((c) =>
    resolveCourseWithCustomizations(c, customizations)
  ).filter((c) => c.isAvailable !== false);

  return (
    <div className="min-h-screen bg-[#FDFBFC] text-[#1A0B0E] dark:bg-[#0D0D10] dark:text-[#F2F2F7] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Banner */}
        <header className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-6 sm:p-8 shadow-xs dark:shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <SibmLogoBadge size="lg" />
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#8E0012] dark:text-[#FDA4AF]">
                  <span>
                    {INSTITUTE_META.appBrand} · {INSTITUTE_META.institute}
                  </span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] tracking-tight text-balance">
                  MBA Semester 2 Course Selection
                </h1>
                <p className="text-sm text-[#6B4C52] dark:text-[#9A9AA6]">
                  {INSTITUTE_META.programme} · Batch {INSTITUTE_META.batch} ·
                  Academic Year {INSTITUTE_META.academicYear}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-stretch sm:items-end gap-3 md:w-96">
              <div className="flex flex-wrap items-center justify-end gap-2">
                {isAdmin && onOpenAdminDirectory && (
                  <button
                    type="button"
                    onClick={onOpenAdminDirectory}
                    className="h-9 px-3 rounded-xl bg-[#8E0012] hover:bg-[#A30016] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <span>Admin Student Directory</span>
                  </button>
                )}
                <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />
              </div>
              <div className="w-full space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="wizard-student-name"
                      className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1"
                    >
                      Student Name
                    </label>
                    <input
                      id="wizard-student-name"
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Enter student name"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5] transition-colors"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wizard-user-id"
                      className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1"
                    >
                      Portal User ID
                    </label>
                    <input
                      id="wizard-user-id"
                      type="text"
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      placeholder="Moodle / PRN ID"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm font-mono text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5] transition-colors"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="wizard-hostel-room"
                      className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1"
                    >
                      Hostel Room No.
                    </label>
                    <input
                      id="wizard-hostel-room"
                      type="text"
                      value={hostelRoomNo}
                      onChange={(e) => setHostelRoomNo(e.target.value)}
                      placeholder="e.g. 309"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm font-mono text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5] transition-colors"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="wizard-hostel-token"
                      className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1"
                    >
                      Hostel Token No.
                    </label>
                    <input
                      id="wizard-hostel-token"
                      type="text"
                      value={hostelTokenNo}
                      onChange={(e) => setHostelTokenNo(e.target.value)}
                      placeholder="e.g. 7008"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm font-mono text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5] transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {isEditingExisting && (
            <div className="mt-4 p-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#B8A9F5]/10 border border-[#E9D5D8] dark:border-[#B8A9F5]/30 text-xs sm:text-sm text-[#8E0012] dark:text-[#E5E0FC] flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5] shrink-0" />
              <span>
                You are updating your course enrollments. All existing
                attendance records and custom course edits are preserved.
              </span>
            </div>
          )}
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 1. Generic Core Subjects (Compulsory - 6) */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F3E8EA] dark:border-white/[0.06]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  1. Generic Core Subjects (Compulsory)
                </h2>
                <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                  All 6 compulsory subjects are always selected and locked ·
                  Minimum 75% attendance
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#047857] dark:text-[#34D399] tabular-nums">
                6 of 6 locked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {GENERIC_CORE_COURSES.map((raw) => {
                const course = resolveCourseWithCustomizations(
                  raw,
                  customizations
                );
                return (
                  <div
                    key={course.id}
                    className="p-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] leading-snug">
                        {course.title}
                      </p>
                      <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1">
                        {course.instructor} · 75% req
                      </p>
                    </div>
                    <div className="w-6 h-6 rounded-lg bg-[#8E0012] text-white flex items-center justify-center shrink-0">
                      <Lock className="w-3.5 h-3.5" />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. Generic Electives (Choose any ONE) */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#F3E8EA] dark:border-white/[0.06]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  2. Generic Electives (Choose any ONE)
                </h2>
                <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                  Select exactly 1 Generic Elective · 75% minimum attendance
                </p>
              </div>
              <span
                className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                  isGecValid
                    ? 'text-[#047857] dark:text-[#34D399]'
                    : 'text-[#B45309] dark:text-[#FBBF24]'
                }`}
              >
                {gecId ? 1 : 0} of 1 selected
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {GEC_COURSES.map((raw) => {
                const course = resolveCourseWithCustomizations(
                  raw,
                  customizations
                );
                const selected = gecId === course.id;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setGecId(course.id)}
                    className={`p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                      selected
                        ? 'bg-[#8E0012]/8 dark:bg-[#B8A9F5]/12 border-[#8E0012] dark:border-[#B8A9F5]'
                        : 'bg-[#FAF2F3]/60 dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08] hover:border-[#8E0012]/45 dark:hover:border-white/20'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                        {course.title}
                      </p>
                      <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                        {course.instructor}
                      </p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected
                          ? 'border-[#8E0012] dark:border-[#B8A9F5]'
                          : 'border-[#C7AEB3] dark:border-white/25'
                      }`}
                    >
                      {selected && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#8E0012] dark:bg-[#B8A9F5]" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Specialisation Core Subjects */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F3E8EA] dark:border-white/[0.06]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  3. Specialisation Core Subjects
                </h2>
                <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                  Choose a specialisation to auto-select its 4 core subjects, or
                  pick any 4 subjects · 75% min attendance
                </p>
              </div>
              <span
                className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                  isSpecValid
                    ? 'text-[#047857] dark:text-[#34D399]'
                    : 'text-[#B45309] dark:text-[#FBBF24]'
                }`}
              >
                {specialisationCoreIds.length} of 4 selected
              </span>
            </div>

            {/* Quick-Select Specialisation Pills */}
            <div className="flex flex-wrap gap-2">
              {SPECIALISATION_GROUPS.map((spec) => {
                const active = selectedSpecialisation === spec;
                return (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => handleSelectSpecialisationPreset(spec)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#8E0012] dark:bg-[#B8A9F5] border-[#8E0012] dark:border-[#B8A9F5] text-white dark:text-[#0D0D10]'
                        : 'bg-[#FAF2F3] dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08] text-[#4A2E33] dark:text-[#C7C7D1] hover:border-[#8E0012]/45 dark:hover:border-white/25'
                    }`}
                  >
                    Select {spec} (4)
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {SPECIALISATION_GROUPS.map((spec) => {
                const coursesInSpec = SPECIALISATION_CORE_COURSES.filter(
                  (c) => c.specialization === spec
                );
                return (
                  <div
                    key={spec}
                    className="p-4 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] space-y-2.5"
                  >
                    <h3 className="text-xs font-bold text-[#8E0012] dark:text-[#B8A9F5] pb-1.5 border-b border-[#E9D5D8] dark:border-white/[0.08]">
                      {spec}
                    </h3>
                    <div className="space-y-2">
                      {coursesInSpec.map((raw) => {
                        const course = resolveCourseWithCustomizations(
                          raw,
                          customizations
                        );
                        const selected = specialisationCoreIds.includes(
                          course.id
                        );
                        const disabled =
                          !selected && specialisationCoreIds.length >= 4;

                        return (
                          <button
                            key={course.id}
                            type="button"
                            disabled={disabled}
                            onClick={() =>
                              toggleSpecialisationSubject(course.id)
                            }
                            className={`w-full p-2.5 rounded-lg border text-left flex items-start justify-between gap-2.5 transition-colors ${
                              selected
                                ? 'bg-white dark:bg-[#B8A9F5]/14 border-[#8E0012] dark:border-[#B8A9F5]'
                                : disabled
                                ? 'bg-white/40 dark:bg-[#0D0D10]/50 border-[#E9D5D8] dark:border-white/[0.05] opacity-45 cursor-not-allowed'
                                : 'bg-white dark:bg-[#16161C] border-[#E9D5D8] dark:border-white/[0.08] hover:border-[#8E0012]/45 dark:hover:border-white/20'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] leading-snug">
                                {course.title}
                              </p>
                              <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                                {course.instructor}
                              </p>
                            </div>
                            <div
                              className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 mt-0.5 ${
                                selected
                                  ? 'bg-[#8E0012] dark:bg-[#B8A9F5] border-[#8E0012] dark:border-[#B8A9F5] text-white dark:text-[#0D0D10]'
                                  : 'bg-white dark:bg-[#0D0D10] border-[#C7AEB3] dark:border-white/25'
                              }`}
                            >
                              {selected && <Check className="w-3 h-3" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Merged Open Electives */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F3E8EA] dark:border-white/[0.06]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  4. Open Electives (Choose any TWO)
                </h2>
                <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                  All 20 Open Electives combined — select exactly 2 subjects ·
                  75% min attendance
                </p>
              </div>
              <span
                className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                  isOecValid
                    ? 'text-[#047857] dark:text-[#34D399]'
                    : 'text-[#B45309] dark:text-[#FBBF24]'
                }`}
              >
                {oecIds.length} of 2 selected
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {OEC_COURSES.map((raw) => {
                const course = resolveCourseWithCustomizations(
                  raw,
                  customizations
                );
                const selected = oecIds.includes(course.id);
                const disabled = !selected && oecIds.length >= 2;

                return (
                  <button
                    key={course.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleOec(course.id)}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                      selected
                        ? 'bg-[#8E0012]/8 dark:bg-[#B8A9F5]/14 border-[#8E0012] dark:border-[#B8A9F5]'
                        : disabled
                        ? 'bg-[#FAF2F3]/50 dark:bg-[#1E1E26]/40 border-[#E9D5D8] dark:border-white/[0.05] opacity-45 cursor-not-allowed'
                        : 'bg-[#FAF2F3]/70 dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08] hover:border-[#8E0012]/45 dark:hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] leading-snug">
                        {course.title}
                      </p>
                      <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                        {course.specialization} · {course.instructor}
                      </p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-[#8E0012] dark:bg-[#B8A9F5] border-[#8E0012] dark:border-[#B8A9F5] text-white dark:text-[#0D0D10]'
                          : 'bg-white dark:bg-[#0D0D10] border-[#C7AEB3] dark:border-white/25'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Additional Module */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F3E8EA] dark:border-white/[0.06]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  5. Additional Module
                </h2>
                <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                  Non-credit mandatory/supplemental module
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#8E0012] dark:text-[#B8A9F5]">
                {additionalIds.length} selected
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ADDITIONAL_MODULE_COURSES.map((raw) => {
                const course = resolveCourseWithCustomizations(
                  raw,
                  customizations
                );
                const selected = additionalIds.includes(course.id);
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => toggleAdditional(course.id)}
                    className={`p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                      selected
                        ? 'bg-[#8E0012]/8 dark:bg-[#B8A9F5]/14 border-[#8E0012] dark:border-[#B8A9F5]'
                        : 'bg-[#FAF2F3]/70 dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08] hover:border-[#8E0012]/45 dark:hover:border-white/20'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                        {course.title}
                      </p>
                      <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                        {course.instructor} · {course.plannedSessions} planned
                        sessions · {course.requiredPercentage}% req
                      </p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-[#8E0012] dark:bg-[#B8A9F5] border-[#8E0012] dark:border-[#B8A9F5] text-white dark:text-[#0D0D10]'
                          : 'bg-white dark:bg-[#0D0D10] border-[#C7AEB3] dark:border-white/25'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 6. VAC – Value Added Courses */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#F3E8EA] dark:border-white/[0.06]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  6. VAC – Value Added Courses (Optional · 75% Threshold)
                </h2>
                <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
                  Select applicable VAC course(s) if enrolled — multiple
                  permitted · 75% attendance required · 8 default planned
                  sessions
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#8E0012] dark:text-[#B8A9F5] tabular-nums whitespace-nowrap">
                {vacIds.length} VAC selected
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {resolvedVacCourses.map((course) => {
                const selected = vacIds.includes(course.id);
                return (
                  <div
                    key={course.id}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-[#8E0012]/8 dark:bg-[#B8A9F5]/14 border-[#8E0012] dark:border-[#B8A9F5]'
                        : 'bg-[#FAF2F3]/70 dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleVac(course.id)}
                      className="w-full text-left flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] leading-snug">
                          {course.title}
                        </p>
                        <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1 font-mono tabular-nums">
                          75% req · {course.plannedSessions} planned sessions
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-[#8E0012] dark:bg-[#B8A9F5] border-[#8E0012] dark:border-[#B8A9F5] text-white dark:text-[#0D0D10]'
                            : 'bg-white dark:bg-[#0D0D10] border-[#C7AEB3] dark:border-white/25'
                        }`}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>

                    {course.id === 'vac-gen' && (
                      <div className="mt-2.5 pt-2.5 border-t border-[#E9D5D8] dark:border-white/[0.08]">
                        <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                          <Pencil className="w-3 h-3" />
                          <span>Editable Course Title</span>
                        </label>
                        <input
                          type="text"
                          value={course.title}
                          onChange={(e) =>
                            onUpdateCustomization(course.id, {
                              ...customizations[course.id],
                              title: e.target.value,
                            })
                          }
                          className="w-full h-8 px-2.5 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5]"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Footer Action Bar */}
          <div className="sticky bottom-4 bg-white/95 dark:bg-[#16161C]/95 backdrop-blur-md border border-[#E9D5D8] dark:border-white/[0.12] rounded-2xl p-4 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm">
              {canContinue ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#047857] dark:text-[#34D399] shrink-0 mt-0.5 sm:mt-0" />
                  <span className="text-[#4A2E33] dark:text-[#C7C7D1] font-medium">
                    Ready to launch ·{' '}
                    <span className="font-mono font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                      {totalSelectedCount} total courses
                    </span>{' '}
                    configured.
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5 sm:mt-0" />
                  <span className="text-[#4A2E33] dark:text-[#C7C7D1]">
                    Select 1 Generic Elective ({gecId ? 1 : 0}/1), 4
                    Specialisation Core ({specialisationCoreIds.length}/4), and
                    2 Open Electives ({oecIds.length}/2) to continue.
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0 justify-end">
              {isEditingExisting && onCancelEdit && (
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E9D5D8] dark:border-white/[0.12] text-xs sm:text-sm font-semibold text-[#4A2E33] dark:text-[#C7C7D1] hover:bg-[#FAF2F3] dark:hover:bg-[#1E1E26] transition-colors"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={!canContinue}
                className="min-h-[42px] px-6 py-2 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs sm:text-sm font-semibold transition-all disabled:opacity-45 disabled:cursor-not-allowed shadow-lg shadow-[#8E0012]/25"
              >
                {isEditingExisting
                  ? 'Save Course Selections'
                  : 'Continue to Dashboard'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
