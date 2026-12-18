import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Edit2,
  FlaskConical,
  History,
  Info,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceStatusValue,
  CourseCustomization,
  CourseDefinition,
  CourseMetrics,
} from '../types/attendance';
import { AttendanceProgressBar } from './AttendanceProgressBar';

interface CourseCardProps {
  course: CourseDefinition;
  metrics: CourseMetrics;
  courseRecords: AttendanceRecord[];
  onOpenSimulator: (courseId: string) => void;
  onUpdateCustomization: (
    courseId: string,
    patch: CourseCustomization
  ) => void;
  onEditRecord: (
    recordId: string,
    patch: { date: string; status: AttendanceStatusValue; notes: string }
  ) => void;
  onDeleteRecord: (recordId: string) => void;
}

export const CourseCard: React.FC<CourseCardProps> = ({
  course,
  metrics,
  courseRecords,
  onOpenSimulator,
  onUpdateCustomization,
  onEditRecord,
  onDeleteRecord,
}) => {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [editingMeta, setEditingMeta] = useState(false);
  const [draftCode, setDraftCode] = useState(course.code);
  const [draftInstructor, setDraftInstructor] = useState(course.instructor);
  const [draftPlanned, setDraftPlanned] = useState(
    String(course.plannedSessions)
  );

  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStatus, setEditStatus] = useState<AttendanceStatusValue>('Present');
  const [editNotes, setEditNotes] = useState('');

  const toneBadgeClasses =
    metrics.tone === 'green'
      ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-[#34D399]/12 dark:text-[#34D399] dark:border-[#34D399]/30'
      : metrics.tone === 'yellow'
      ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#FBBF24]/12 dark:text-[#FBBF24] dark:border-[#FBBF24]/30'
      : metrics.tone === 'red'
      ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#F87171]/12 dark:text-[#F87171] dark:border-[#F87171]/30'
      : 'bg-[#FAF2F3] text-[#6B4C52] border-[#E9D5D8] dark:bg-[#1E1E26] dark:text-[#9A9AA6] dark:border-white/[0.1]';

  const statusDotColor =
    metrics.tone === 'green'
      ? 'bg-[#059669] dark:bg-[#34D399]'
      : metrics.tone === 'yellow'
      ? 'bg-[#D97706] dark:bg-[#FBBF24]'
      : metrics.tone === 'red'
      ? 'bg-[#DC2626] dark:bg-[#F87171]'
      : 'bg-[#9C7A80] dark:bg-[#63636E]';

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPlanned = Math.max(
      1,
      parseInt(draftPlanned, 10) || course.plannedSessions
    );
    onUpdateCustomization(course.id, {
      code: draftCode.trim() || 'TBD',
      instructor: draftInstructor.trim() || course.instructor,
      plannedSessions: parsedPlanned,
    });
    setEditingMeta(false);
  };

  const sortedRecords = [...courseRecords].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  return (
    <article className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xs dark:shadow-lg">
      {/* Header */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B4C52] dark:text-[#9A9AA6] font-mono">
              <span className="font-semibold text-[#8E0012] dark:text-[#B8A9F5]">
                {course.code}
              </span>
              <span aria-hidden="true">·</span>
              <span>{course.category}</span>
              <span aria-hidden="true">·</span>
              <span>Req {course.requiredPercentage}%</span>
            </div>

            <h3 className="font-display text-base sm:text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7] mt-1 leading-snug">
              {course.title}
            </h3>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
              Instructor: {course.instructor}
            </p>
          </div>

          {/* Live Percentage Badge */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span
              className={`px-2.5 py-1 rounded-lg border font-mono text-xs sm:text-sm font-bold tabular-nums ${toneBadgeClasses}`}
            >
              {metrics.percentage === null
                ? '—'
                : `${metrics.percentage.toFixed(1)}%`}
            </span>
            <button
              type="button"
              onClick={() => {
                setDraftCode(course.code);
                setDraftInstructor(course.instructor);
                setDraftPlanned(String(course.plannedSessions));
                setEditingMeta((p) => !p);
              }}
              aria-label={`Edit details for ${course.title}`}
              className="text-[11px] font-medium text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#8E0012] dark:hover:text-[#B8A9F5] inline-flex items-center gap-1"
            >
              <Pencil className="w-3 h-3" />
              <span>Edit Info</span>
            </button>
          </div>
        </div>

        {/* Inline Course Meta Editor */}
        {editingMeta && (
          <form
            onSubmit={handleSaveMeta}
            className="mt-3 p-3 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-2.5"
          >
            <div>
              <label className="block text-[11px] font-medium text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                Course Code
              </label>
              <input
                type="text"
                value={draftCode}
                onChange={(e) => setDraftCode(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                Instructor
              </label>
              <input
                type="text"
                value={draftInstructor}
                onChange={(e) => setDraftInstructor(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                Planned Sessions
              </label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={draftPlanned}
                  onChange={(e) => setDraftPlanned(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
                <button
                  type="submit"
                  className="h-9 px-3 rounded-lg bg-[#8E0012] dark:bg-[#B8A9F5] text-white dark:text-[#0D0D10] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Progress Bar */}
        <div className="mt-4">
          <AttendanceProgressBar
            percentage={metrics.percentage}
            requiredPercentage={course.requiredPercentage}
            tone={metrics.tone}
          />
        </div>

        {/* Core Stats Row */}
        <div className="mt-3.5 grid grid-cols-4 gap-2 text-center bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.06] rounded-xl p-2.5">
          <div>
            <span className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6] block">
              Planned
            </span>
            <span className="font-mono text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7] tabular-nums">
              {metrics.plannedSessions}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6] block">
              Conducted
            </span>
            <span className="font-mono text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7] tabular-nums">
              {metrics.conducted}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6] block">
              Present
            </span>
            <span className="font-mono text-sm font-bold text-[#047857] dark:text-[#34D399] tabular-nums">
              {metrics.present}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6] block">
              Absent
            </span>
            <span className="font-mono text-sm font-bold text-[#B91C1C] dark:text-[#F87171] tabular-nums">
              {metrics.absent}
            </span>
          </div>
        </div>

        {/* Status & Safe-to-Miss Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-2 font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
            <span className={`w-2 h-2 rounded-full ${statusDotColor}`} />
            <span>Status: {metrics.statusLabel}</span>
          </div>

          <div
            className="text-[#6B4C52] dark:text-[#9A9AA6] font-mono tabular-nums inline-flex items-center gap-1"
            title="Maximum classes you can miss while staying at or above the required attendance percentage"
          >
            {metrics.safeToMiss === null ? (
              <span className="text-[#6B4C52] dark:text-[#9A9AA6] font-sans">
                Awaiting attendance records
              </span>
            ) : metrics.isEligible ? (
              <span className="text-[#047857] dark:text-[#34D399] font-semibold">
                Safe to miss: {metrics.safeToMiss}
              </span>
            ) : (
              <span className="text-[#B91C1C] dark:text-[#F87171] font-semibold">
                Need {metrics.recoveryClassesNeeded} consecutive
              </span>
            )}
            <Info className="w-3.5 h-3.5 text-[#9C7A80] dark:text-[#63636E]" />
          </div>
        </div>
      </div>

      {/* Actions: What If? + Collapsible History */}
      <div className="pt-3 border-t border-[#F3E8EA] dark:border-white/[0.06] space-y-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenSimulator(course.id)}
            className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-[#8E0012]/10 hover:bg-[#8E0012]/16 dark:bg-[#B8A9F5]/14 dark:hover:bg-[#B8A9F5]/22 border border-[#8E0012]/25 dark:border-[#B8A9F5]/30 text-[#8E0012] dark:text-[#B8A9F5] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <FlaskConical className="w-4 h-4" />
            <span>What If?</span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] inline-flex items-center gap-1.5 transition-colors"
          >
            <History className="w-3.5 h-3.5 text-[#8E0012] dark:text-[#9A9AA6]" />
            <span>Logs ({sortedRecords.length})</span>
            {historyOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Collapsible Class History */}
        {historyOpen && (
          <div className="rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.08] overflow-hidden">
            {sortedRecords.length === 0 ? (
              <p className="p-3.5 text-xs text-[#6B4C52] dark:text-[#9A9AA6] text-center">
                No records yet for this course.
              </p>
            ) : (
              <div className="divide-y divide-[#E9D5D8] dark:divide-white/[0.06] max-h-60 overflow-y-auto">
                {sortedRecords.map((rec) => {
                  const isEditing = editingRecordId === rec.id;

                  if (isEditing) {
                    return (
                      <div
                        key={rec.id}
                        className="p-3 bg-white dark:bg-[#1E1E26] space-y-2"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="h-8 px-2 rounded-lg bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                          />
                          <select
                            value={editStatus}
                            onChange={(e) =>
                              setEditStatus(
                                e.target.value as AttendanceStatusValue
                              )
                            }
                            className="h-8 px-2 rounded-lg bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                          >
                            <option value="Present">Present</option>
                            <option value="Absent">Absent</option>
                          </select>
                        </div>
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Lecture topic / notes"
                          className="w-full h-8 px-2.5 rounded-lg bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingRecordId(null)}
                            className="px-2.5 py-1 rounded-lg border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#6B4C52] dark:text-[#9A9AA6]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onEditRecord(rec.id, {
                                date: editDate,
                                status: editStatus,
                                notes: editNotes,
                              });
                              setEditingRecordId(null);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#8E0012] dark:bg-[#B8A9F5] text-white dark:text-[#0D0D10] text-xs font-semibold"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={rec.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                            {rec.date}
                          </span>
                          <span
                            className={`font-semibold ${
                              rec.status === 'Present'
                                ? 'text-[#047857] dark:text-[#34D399]'
                                : 'text-[#B91C1C] dark:text-[#F87171]'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </div>
                        {rec.notes && (
                          <p className="text-[#6B4C52] dark:text-[#9A9AA6] truncate mt-0.5">
                            {rec.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRecordId(rec.id);
                            setEditDate(rec.date);
                            setEditStatus(rec.status);
                            setEditNotes(rec.notes);
                          }}
                          aria-label="Edit entry"
                          className="p-1.5 rounded-lg text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#8E0012] dark:hover:text-[#B8A9F5] hover:bg-white dark:hover:bg-[#1E1E26]"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          aria-label="Delete entry"
                          className="p-1.5 rounded-lg text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-white dark:hover:bg-[#1E1E26]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
};
