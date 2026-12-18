import React, { useState } from 'react';
import { AlertTriangle, CalendarPlus, Check, X } from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceStatusValue,
  CourseDefinition,
} from '../types/attendance';

interface AttendanceEntryFormProps {
  courses: CourseDefinition[];
  existingRecords: AttendanceRecord[];
  defaultCourseId?: string;
  onAddRecord: (
    courseId: string,
    date: string,
    status: AttendanceStatusValue,
    notes: string
  ) => void;
}

export const AttendanceEntryForm: React.FC<AttendanceEntryFormProps> = ({
  courses,
  existingRecords,
  defaultCourseId,
  onAddRecord,
}) => {
  const [courseId, setCourseId] = useState(
    defaultCourseId || courses[0]?.id || ''
  );
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<AttendanceStatusValue>('Present');
  const [notes, setNotes] = useState('');
  const [duplicateConfirmPending, setDuplicateConfirmPending] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  const activeCourseId =
    courses.some((c) => c.id === courseId) ? courseId : courses[0]?.id || '';

  const matchingSameDayCount = existingRecords.filter(
    (r) => r.courseId === activeCourseId && r.date === date
  ).length;

  const commitEntry = () => {
    onAddRecord(activeCourseId, date, status, notes.trim());
    setNotes('');
    setDuplicateConfirmPending(false);
    setError('');
    setSavedNotice('Attendance entry saved.');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!activeCourseId) {
      setError('Select a course first.');
      return;
    }
    if (!date) {
      setError('Select a valid class date.');
      return;
    }

    if (matchingSameDayCount > 0 && !duplicateConfirmPending) {
      setDuplicateConfirmPending(true);
      return;
    }

    commitEntry();
  };

  return (
    <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xs dark:shadow-none">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#F3E8EA] dark:border-white/[0.06]">
        <div className="flex items-center gap-2.5">
          <CalendarPlus className="w-5 h-5 text-[#8E0012] dark:text-[#B8A9F5]" />
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              Log Class Attendance
            </h2>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
              Record a conducted session — planned sessions are never counted
              until logged
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end"
      >
        <div className="md:col-span-4">
          <label
            htmlFor="entry-course"
            className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5"
          >
            Course
          </label>
          <select
            id="entry-course"
            value={activeCourseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setDuplicateConfirmPending(false);
            }}
            className="w-full h-11 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5]"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} ({c.category} · {c.requiredPercentage}%)
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="entry-date"
            className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5"
          >
            Class Date
          </label>
          <input
            id="entry-date"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setDuplicateConfirmPending(false);
            }}
            className="w-full h-11 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm font-mono text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5]"
          />
        </div>

        <div className="md:col-span-2">
          <span className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5">
            Status
          </span>
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] h-11">
            <button
              type="button"
              onClick={() => setStatus('Present')}
              className={`rounded-lg text-xs font-semibold transition-colors ${
                status === 'Present'
                  ? 'bg-[#059669] text-white dark:bg-[#34D399] dark:text-[#0D0D10] shadow-2xs'
                  : 'text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#1A0B0E] dark:hover:text-[#F2F2F7]'
              }`}
            >
              Present
            </button>
            <button
              type="button"
              onClick={() => setStatus('Absent')}
              className={`rounded-lg text-xs font-semibold transition-colors ${
                status === 'Absent'
                  ? 'bg-[#DC2626] text-white dark:bg-[#F87171] dark:text-[#0D0D10] shadow-2xs'
                  : 'text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#1A0B0E] dark:hover:text-[#F2F2F7]'
              }`}
            >
              Absent
            </button>
          </div>
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="entry-notes"
            className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5"
          >
            Lecture Topic / Notes (Optional)
          </label>
          <input
            id="entry-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Case study on BCG Matrix"
            className="w-full h-11 px-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm text-[#1A0B0E] dark:text-[#F2F2F7] placeholder:text-[#9C7A80] dark:placeholder:text-[#63636E] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5]"
          />
        </div>

        <div className="md:col-span-1 flex justify-end">
          <button
            type="submit"
            className="w-full h-11 px-4 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs font-semibold transition-all whitespace-nowrap shadow-sm"
          >
            Save
          </button>
        </div>
      </form>

      {/* Duplicate Course+Date Explicit Confirmation */}
      {duplicateConfirmPending && (
        <div className="mt-4 p-3.5 rounded-xl bg-[#FFFBEB] dark:bg-[#FBBF24]/10 border border-[#FDE68A] dark:border-[#FBBF24]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#92400E] dark:text-[#FDE68A]">
            <AlertTriangle className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] shrink-0 mt-0.5" />
            <span>
              You already have {matchingSameDayCount} attendance{' '}
              {matchingSameDayCount === 1 ? 'entry' : 'entries'} for this course
              on <span className="font-mono font-semibold">{date}</span>.
              Confirm if there were multiple sessions on this date.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDuplicateConfirmPending(false)}
              className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.12] text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              onClick={commitEntry}
              className="min-h-[36px] px-3 rounded-lg bg-[#D97706] dark:bg-[#FBBF24] hover:bg-[#B45309] dark:hover:bg-[#F59E0B] text-white dark:text-[#0D0D10] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Confirm Multiple Session</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-3 text-xs text-[#B91C1C] dark:text-[#F87171] font-medium">
          {error}
        </p>
      )}
      {savedNotice && (
        <p className="mt-3 text-xs text-[#047857] dark:text-[#34D399] font-medium">
          {savedNotice}
        </p>
      )}
    </section>
  );
};
