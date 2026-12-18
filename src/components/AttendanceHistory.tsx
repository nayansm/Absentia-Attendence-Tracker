import React, { useState } from 'react';
import {
  Check,
  Download,
  Edit2,
  Filter,
  History,
  Trash2,
  X,
} from 'lucide-react';
import {
  AttendanceRecord,
  AttendanceStatusValue,
  CourseDefinition,
} from '../types/attendance';
import { exportAttendanceHistoryCsv } from '../utils/csv';

interface AttendanceHistoryProps {
  records: AttendanceRecord[];
  courses: CourseDefinition[];
  onEditRecord: (
    recordId: string,
    patch: { date: string; status: AttendanceStatusValue; notes: string }
  ) => void;
  onDeleteRecord: (recordId: string) => void;
}

export const AttendanceHistory: React.FC<AttendanceHistoryProps> = ({
  records,
  courses,
  onEditRecord,
  onDeleteRecord,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | AttendanceStatusValue>(
    'All'
  );
  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editStatus, setEditStatus] = useState<AttendanceStatusValue>('Present');
  const [editNotes, setEditNotes] = useState('');

  const coursesById = Object.fromEntries(courses.map((c) => [c.id, c]));

  const filteredRecords = [...records]
    .filter((rec) => {
      if (statusFilter !== 'All' && rec.status !== statusFilter) return false;
      if (courseFilter !== 'ALL' && rec.courseId !== courseFilter) return false;
      if (startDate && rec.date < startDate) return false;
      if (endDate && rec.date > endDate) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const clearFilters = () => {
    setStatusFilter('All');
    setCourseFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            Attendance History &amp; Class Logs
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
            Sorted newest first · Edit or delete any recorded session
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportAttendanceHistoryCsv(filteredRecords, coursesById)}
          disabled={filteredRecords.length === 0}
          className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.1] hover:border-[#8E0012]/45 dark:hover:border-white/25 text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center gap-2 disabled:opacity-45"
        >
          <Download className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
          <span>Export Filtered CSV</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end shadow-2xs dark:shadow-none">
        <div>
          <span className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5">
            Status
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] h-10">
            {(['All', 'Present', 'Absent'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-[#8E0012] dark:bg-[#B8A9F5] text-white dark:text-[#0D0D10] shadow-2xs'
                    : 'text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#1A0B0E] dark:hover:text-[#F2F2F7]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5">
            Course
          </label>
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
          >
            <option value="ALL">All Selected Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5">
            From Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5">
            To Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono text-[#6B4C52] dark:text-[#9A9AA6] tabular-nums">
            {filteredRecords.length} rows
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] hover:text-[#1A0B0E] dark:hover:text-[#F2F2F7] inline-flex items-center gap-1.5"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </section>

      {/* Records Table */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-2xs dark:shadow-none">
        {filteredRecords.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <History className="w-8 h-8 text-[#9C7A80] dark:text-[#63636E] mx-auto" />
            <p className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              No records yet
            </p>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] max-w-md mx-auto">
              {records.length === 0
                ? 'Log your first class attendance entry from the Dashboard or My Courses view.'
                : 'No attendance entries match the selected filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF2F3] dark:bg-[#1E1E26] border-b border-[#E9D5D8] dark:border-white/[0.08] text-[11px] font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Course Name</th>
                  <th className="py-3 px-4">Instructor</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Lecture Topic / Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E8EA] dark:divide-white/[0.06] text-xs sm:text-sm">
                {filteredRecords.map((rec) => {
                  const course = coursesById[rec.courseId];
                  const isEditing = editingId === rec.id;

                  if (isEditing) {
                    return (
                      <tr key={rec.id} className="bg-[#8E0012]/6 dark:bg-[#B8A9F5]/10">
                        <td className="py-2.5 px-4">
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.12] text-xs font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                          />
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                          {course?.title || rec.courseId}
                        </td>
                        <td className="py-2.5 px-4 text-[#6B4C52] dark:text-[#9A9AA6]">
                          {course?.instructor || '—'}
                        </td>
                        <td className="py-2.5 px-4">
                          <select
                            value={editStatus}
                            onChange={(e) =>
                              setEditStatus(
                                e.target.value as AttendanceStatusValue
                              )
                            }
                            className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.12] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                          >
                            <option value="Present">Present</option>
                            <option value="Absent">Absent</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="text"
                            value={editNotes}
                            onChange={(e) => setEditNotes(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.12] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onEditRecord(rec.id, {
                                date: editDate,
                                status: editStatus,
                                notes: editNotes,
                              });
                              setEditingId(null);
                            }}
                            aria-label="Save edit"
                            className="p-2 rounded-lg bg-[#059669] dark:bg-[#34D399] text-white dark:text-[#0D0D10] hover:bg-[#047857] dark:hover:bg-[#10B981]"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel edit"
                            className="p-2 rounded-lg bg-white dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.1] text-[#4A2E33] dark:text-[#C7C7D1] hover:text-[#1A0B0E] dark:hover:text-[#F2F2F7]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-[#FAF2F3]/70 dark:hover:bg-[#1E1E26]/60"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] whitespace-nowrap tabular-nums">
                        {rec.date}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                        {course?.title || rec.courseId}
                      </td>
                      <td className="py-3 px-4 text-[#6B4C52] dark:text-[#9A9AA6]">
                        {course?.instructor || '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            rec.status === 'Present'
                              ? 'text-[#047857] dark:text-[#34D399]'
                              : 'text-[#B91C1C] dark:text-[#F87171]'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#6B4C52] dark:text-[#9A9AA6] max-w-xs truncate">
                        {rec.notes || '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(rec.id);
                            setEditDate(rec.date);
                            setEditStatus(rec.status);
                            setEditNotes(rec.notes);
                          }}
                          aria-label="Edit record"
                          className="p-2 rounded-lg text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#8E0012] dark:hover:text-[#B8A9F5] hover:bg-[#FAF2F3] dark:hover:bg-[#1E1E26]"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          aria-label="Delete record"
                          className="p-2 rounded-lg text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-[#FAF2F3] dark:hover:bg-[#1E1E26]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
