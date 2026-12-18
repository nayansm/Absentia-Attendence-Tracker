import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  GraduationCap,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  deleteAdminStudentEntry,
  fetchAdminStudentDirectory,
} from '../firebase';
import { CloudStudentRecord } from '../types/attendance';

interface AdminDirectoryPageProps {
  authUser: User | null;
  isAdmin: boolean;
}

function escapeCsvCell(val: string | number | boolean | null): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function formatSyncTime(ms: number | null): string {
  if (!ms) return 'Just now';
  try {
    return new Date(ms).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export const AdminDirectoryPage: React.FC<AdminDirectoryPageProps> = ({
  authUser,
  isAdmin,
}) => {
  const [students, setStudents] = useState<CloudStudentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] =
    useState<CloudStudentRecord | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    if (!authUser || !isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminStudentDirectory(authUser);
      setStudents(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load student directory. Check admin permissions.'
      );
    } finally {
      setLoading(false);
    }
  }, [authUser, isAdmin]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) =>
      [
        s.fullName,
        s.userId,
        s.prn,
        s.authEmail,
        s.hostelRoomNo,
        s.hostelTokenNo,
        s.selectedSpecialisation,
        s.bloodGroup,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [students, searchQuery]);

  const stats = useMemo(() => {
    const count = students.length;
    const withAttendance = students.filter(
      (s) => s.overallPercentage !== null
    );
    const avgAttendance =
      withAttendance.length > 0
        ? withAttendance.reduce(
            (sum, s) => sum + (s.overallPercentage ?? 0),
            0
          ) / withAttendance.length
        : null;
    const below75 = withAttendance.filter(
      (s) => (s.overallPercentage ?? 100) < 75
    ).length;
    const validCgpas = students
      .map((s) => Number(s.cgpa))
      .filter((n) => !Number.isNaN(n) && n > 0 && n <= 10);
    const avgCgpa =
      validCgpas.length > 0
        ? validCgpas.reduce((a, b) => a + b, 0) / validCgpas.length
        : null;
    return { count, avgAttendance, below75, avgCgpa };
  }, [students]);

  const handleExportAllCsv = () => {
    const headers = [
      'Full Name',
      'Portal User ID',
      'Firebase UID',
      'Verified Email',
      'Credential Security',
      'PRN',
      'Programme',
      'Batch',
      'DOB',
      'CGPA',
      'Overall Attendance %',
      'Total Present',
      'Total Conducted',
      'Courses >= 75%',
      'Courses < 75%',
      'Enrolled Courses',
      'Specialisation',
      'Blood Group',
      'Emergency Contact',
      'Favourite Colour',
      'Hobby',
      'Hostel Token No.',
      'Hostel Room No.',
      'Address',
      'Last Synced',
    ];
    const rows = filtered.map((s) => [
      s.fullName,
      s.userId,
      s.ownerUid,
      s.authEmail,
      s.credentialStatus,
      s.prn,
      s.programme,
      s.batch,
      s.dob,
      s.cgpa,
      s.overallPercentage === null ? 'No records' : `${s.overallPercentage}%`,
      s.totalPresent,
      s.totalConducted,
      s.coursesAbove,
      s.coursesBelow,
      s.selectedCourseCount,
      s.selectedSpecialisation,
      s.bloodGroup,
      s.emergencyContact,
      s.favouriteColour,
      s.hobby,
      s.hostelTokenNo,
      s.hostelRoomNo,
      s.address,
      formatSyncTime(s.updatedAtMs),
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ABSENTIA_Student_Directory_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const handleDeleteEntry = async (uid: string) => {
    try {
      await deleteAdminStudentEntry(uid);
      setStudents((prev) => prev.filter((s) => s.ownerUid !== uid));
      if (selectedStudent?.ownerUid === uid) setSelectedStudent(null);
      setConfirmDeleteUid(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete student entry.'
      );
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-8 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-[#B91C1C] dark:text-[#F87171] mx-auto" />
        <h2 className="font-display text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
          Administrator Access Required
        </h2>
        <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] max-w-md mx-auto">
          Sign in with your verified administrator Google account to view the
          central SIBM Nagpur student directory.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8E0012] dark:text-[#B8A9F5]">
            Admin Portal · Verified Access Only
          </p>
          <h1 className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] mt-0.5">
            Student Records Directory
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
            Central registry of synced student names, User IDs, CR-80 ID card
            details, CGPA, and overall attendance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadDirectory()}
            disabled={loading}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportAllCsv}
            disabled={filtered.length === 0}
            className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs font-semibold inline-flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Directory CSV</span>
          </button>
        </div>
      </div>

      {/* Privacy & Security Notice */}
      <div className="p-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] flex items-start gap-2.5 text-xs text-[#4A2E33] dark:text-[#C7C7D1]">
        <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0 mt-0.5" />
        <span>
          <strong>Zero-Plaintext Password Policy:</strong> Students authenticate
          with verified Google accounts and optional device-local AES-GCM
          Keystore encryption. Plaintext passwords are never uploaded or stored
          in the database; each entry records their Portal User ID, verified
          account email, and security status instead.
        </span>
      </div>

      {/* Summary KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B4C52] dark:text-[#9A9AA6]">
            Synced Students
          </p>
          <p className="font-mono text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] tabular-nums mt-1">
            {stats.count}
          </p>
        </div>
        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B4C52] dark:text-[#9A9AA6]">
            Avg Overall Attendance
          </p>
          <p className="font-mono text-2xl font-bold text-[#8E0012] dark:text-[#B8A9F5] tabular-nums mt-1">
            {stats.avgAttendance === null
              ? '—'
              : `${stats.avgAttendance.toFixed(1)}%`}
          </p>
        </div>
        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B4C52] dark:text-[#9A9AA6]">
            Below 75% Threshold
          </p>
          <p
            className={`font-mono text-2xl font-bold tabular-nums mt-1 ${
              stats.below75 > 0
                ? 'text-[#B91C1C] dark:text-[#F87171]'
                : 'text-[#047857] dark:text-[#34D399]'
            }`}
          >
            {stats.below75}
          </p>
        </div>
        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B4C52] dark:text-[#9A9AA6]">
            Average CGPA
          </p>
          <p className="font-mono text-2xl font-bold text-[#047857] dark:text-[#34D399] tabular-nums mt-1">
            {stats.avgCgpa === null ? '—' : stats.avgCgpa.toFixed(2)}
          </p>
        </div>
      </section>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] dark:bg-[#F87171]/10 border border-[#FECACA] dark:border-[#F87171]/30 text-xs text-[#B91C1C] dark:text-[#F87171] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="break-all">{error}</span>
        </div>
      )}

      {/* Search + Directory Table */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-2xs dark:shadow-none">
        <div className="p-4 border-b border-[#F3E8EA] dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#6B4C52] dark:text-[#9A9AA6] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Name, User ID, PRN, Email, Room, or Token…"
              className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs sm:text-sm text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5]"
            />
          </div>
          <span className="text-xs font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
            Showing {filtered.length} of {students.length} students
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-[#8E0012] dark:text-[#B8A9F5] mx-auto opacity-80" />
            <p className="text-sm font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
              {loading
                ? 'Loading student records…'
                : 'No synced student records yet'}
            </p>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] max-w-md mx-auto">
              As students sign in with Google and save their profile, ID card,
              CGPA, or attendance, their verified records appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF2F3] dark:bg-[#1E1E26] border-b border-[#E9D5D8] dark:border-white/[0.08] text-[11px] font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">User ID / PRN</th>
                  <th className="py-3 px-4">Account &amp; Security</th>
                  <th className="py-3 px-4">CGPA</th>
                  <th className="py-3 px-4">Overall Attendance</th>
                  <th className="py-3 px-4">Hostel</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3E8EA] dark:divide-white/[0.06] text-xs">
                {filtered.map((student) => {
                  const pct = student.overallPercentage;
                  const pctTone =
                    pct === null
                      ? 'text-[#6B4C52] dark:text-[#9A9AA6]'
                      : pct >= 75
                      ? 'text-[#047857] dark:text-[#34D399]'
                      : 'text-[#B91C1C] dark:text-[#F87171]';
                  return (
                    <tr
                      key={student.ownerUid}
                      className="hover:bg-[#FAF2F3]/60 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                          {student.fullName}
                        </p>
                        <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
                          {student.programme} ·{' '}
                          {student.selectedSpecialisation || 'MBA'}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <p className="font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                          {student.userId}
                        </p>
                        <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
                          PRN {student.prn}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-[#1A0B0E] dark:text-[#F2F2F7]">
                          {student.authEmail}
                        </p>
                        <p className="text-[11px] text-[#059669] dark:text-[#34D399] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{student.credentialStatus}</span>
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-[#047857] dark:text-[#34D399] tabular-nums">
                        {student.cgpa}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <p className={`font-bold ${pctTone}`}>
                          {pct === null ? 'No records' : `${pct.toFixed(1)}%`}
                        </p>
                        <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
                          {student.totalPresent}/{student.totalConducted} classes
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <p className="text-[#1A0B0E] dark:text-[#F2F2F7]">
                          Rm {student.hostelRoomNo}
                        </p>
                        <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
                          Tok {student.hostelTokenNo}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedStudent(student)}
                            className="h-8 px-2.5 rounded-lg bg-[#8E0012]/10 dark:bg-[#B8A9F5]/14 hover:bg-[#8E0012]/18 dark:hover:bg-[#B8A9F5]/22 text-[#8E0012] dark:text-[#B8A9F5] font-semibold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>ID Card &amp; Info</span>
                          </button>

                          {confirmDeleteUid === student.ownerUid ? (
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteEntry(student.ownerUid)
                              }
                              className="h-8 px-2.5 rounded-lg bg-[#B91C1C] text-white font-semibold"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDeleteUid(student.ownerUid)
                              }
                              aria-label={`Remove ${student.fullName}`}
                              className="h-8 w-8 rounded-lg bg-[#FAF2F3] dark:bg-[#1E1E26] hover:text-[#B91C1C] dark:hover:text-[#F87171] text-[#6B4C52] dark:text-[#9A9AA6] inline-flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Full Student Dossier & ID Card Details Modal */}
      {selectedStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Student Dossier and ID Card Details"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.1] rounded-3xl overflow-hidden shadow-2xl my-auto">
            <div className="px-6 py-4 bg-gradient-to-r from-[#8E0012] to-[#B71C1C] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold truncate">
                    {selectedStudent.fullName}
                  </h2>
                  <p className="text-xs text-white/85 font-mono truncate">
                    User ID: {selectedStudent.userId} · PRN {selectedStudent.prn}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close student dossier"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.06] space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B4C52] dark:text-[#9A9AA6]">
                    Account &amp; Identity
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Portal User ID:{' '}
                    </span>
                    <span className="font-mono font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                      {selectedStudent.userId}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Firebase UID:{' '}
                    </span>
                    <span className="font-mono text-[#1A0B0E] dark:text-[#F2F2F7] break-all">
                      {selectedStudent.ownerUid}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Verified Email:{' '}
                    </span>
                    <span className="font-medium text-[#1A0B0E] dark:text-[#F2F2F7]">
                      {selectedStudent.authEmail}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Credential Status:{' '}
                    </span>
                    <span className="font-semibold text-[#047857] dark:text-[#34D399]">
                      {selectedStudent.credentialStatus}
                    </span>
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.06] space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B4C52] dark:text-[#9A9AA6]">
                    Academic &amp; Attendance Summary
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      CGPA:{' '}
                    </span>
                    <span className="font-mono font-bold text-[#047857] dark:text-[#34D399]">
                      {selectedStudent.cgpa}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Overall Attendance:{' '}
                    </span>
                    <span className="font-mono font-bold text-[#8E0012] dark:text-[#B8A9F5]">
                      {selectedStudent.overallPercentage === null
                        ? 'No records yet'
                        : `${selectedStudent.overallPercentage.toFixed(1)}%`}
                    </span>{' '}
                    ({selectedStudent.totalPresent}/
                    {selectedStudent.totalConducted})
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Course Standing:{' '}
                    </span>
                    <span className="font-mono">
                      {selectedStudent.coursesAbove} above 75% ·{' '}
                      {selectedStudent.coursesBelow} below 75% (
                      {selectedStudent.selectedCourseCount} enrolled)
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Specialisation:{' '}
                    </span>
                    <span>
                      {selectedStudent.selectedSpecialisation || 'Not set'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.06] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B4C52] dark:text-[#9A9AA6]">
                  Complete CR-80 Digital ID Card Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      PRN:{' '}
                    </span>
                    <span className="font-mono font-semibold">
                      {selectedStudent.prn}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Programme / Batch:{' '}
                    </span>
                    <span>
                      {selectedStudent.programme} · {selectedStudent.batch}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Date of Birth:{' '}
                    </span>
                    <span className="font-mono">{selectedStudent.dob}</span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Blood Group:{' '}
                    </span>
                    <span className="font-semibold">
                      {selectedStudent.bloodGroup}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Emergency Contact:{' '}
                    </span>
                    <span className="font-mono">
                      {selectedStudent.emergencyContact}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Hostel Token / Room:{' '}
                    </span>
                    <span className="font-mono font-semibold">
                      Token {selectedStudent.hostelTokenNo} · Room{' '}
                      {selectedStudent.hostelRoomNo}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Favourite Colour:{' '}
                    </span>
                    <span>{selectedStudent.favouriteColour || '—'}</span>
                  </p>
                  <p>
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Hobby:{' '}
                    </span>
                    <span>{selectedStudent.hobby || '—'}</span>
                  </p>
                  <p className="sm:col-span-2">
                    <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
                      Address:{' '}
                    </span>
                    <span>{selectedStudent.address || '—'}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
                <span>
                  Custom Portrait Uploaded:{' '}
                  {selectedStudent.hasCustomPhoto ? 'Yes (stored on device)' : 'Default'}
                </span>
                <span className="font-mono">
                  Last Synced: {formatSyncTime(selectedStudent.updatedAtMs)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
