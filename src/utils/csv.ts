import {
  AttendanceRecord,
  AttendanceStatusValue,
  CourseDefinition,
} from '../types/attendance';

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportAttendanceHistoryCsv(
  records: AttendanceRecord[],
  coursesById: Record<string, CourseDefinition>
): void {
  const headers = [
    'Record ID',
    'Date',
    'Course ID',
    'Course Code',
    'Course Title',
    'Category',
    'Instructor',
    'Status',
    'Lecture Topic / Notes',
  ];

  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));

  const rows = sorted.map((r) => {
    const course = coursesById[r.courseId];
    return [
      escapeCsvCell(r.id),
      escapeCsvCell(r.date),
      escapeCsvCell(r.courseId),
      escapeCsvCell(course?.code || 'TBD'),
      escapeCsvCell(course?.title || r.courseId),
      escapeCsvCell(course?.category || 'Regular'),
      escapeCsvCell(course?.instructor || ''),
      escapeCsvCell(r.status),
      escapeCsvCell(r.notes || ''),
    ].join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SIBM_Nagpur_Attendance_History_${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseAttendanceCsvImport(
  csvText: string,
  catalogCourses: CourseDefinition[]
): { imported: AttendanceRecord[]; skipped: number } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { imported: [], skipped: 0 };
  }

  const headerCells = parseCsvRow(lines[0]).map((h) => h.toLowerCase());
  const idxDate = headerCells.findIndex((h) => h.includes('date'));
  const idxCourseId = headerCells.findIndex((h) => h === 'course id');
  const idxCourseTitle = headerCells.findIndex(
    (h) => h.includes('course title') || h === 'course'
  );
  const idxStatus = headerCells.findIndex((h) => h.includes('status'));
  const idxNotes = headerCells.findIndex(
    (h) => h.includes('note') || h.includes('topic')
  );
  const idxId = headerCells.findIndex((h) => h.includes('record id'));

  const imported: AttendanceRecord[] = [];
  let skipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvRow(lines[i]);
    const dateVal = idxDate >= 0 ? cells[idxDate] : '';
    const statusRaw = idxStatus >= 0 ? cells[idxStatus] : '';
    const statusNorm: AttendanceStatusValue | null =
      statusRaw.toLowerCase() === 'present'
        ? 'Present'
        : statusRaw.toLowerCase() === 'absent'
        ? 'Absent'
        : null;

    let courseId = idxCourseId >= 0 ? cells[idxCourseId] : '';
    if (!courseId && idxCourseTitle >= 0) {
      const titleLower = (cells[idxCourseTitle] || '').toLowerCase();
      const matched = catalogCourses.find(
        (c) => c.title.toLowerCase() === titleLower
      );
      if (matched) courseId = matched.id;
    }

    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(dateVal);
    const validCourse = catalogCourses.some((c) => c.id === courseId);

    if (!validDate || !statusNorm || !validCourse) {
      skipped++;
      continue;
    }

    imported.push({
      id:
        (idxId >= 0 && cells[idxId]) ||
        `imp-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      courseId,
      date: dateVal,
      status: statusNorm,
      notes: idxNotes >= 0 ? cells[idxNotes] || '' : '',
      createdAt: new Date().toISOString(),
    });
  }

  return { imported, skipped };
}
