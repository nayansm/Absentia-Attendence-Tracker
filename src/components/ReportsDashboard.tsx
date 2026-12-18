import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download, Printer } from 'lucide-react';
import {
  AttendanceRecord,
  CourseCategory,
  CourseDefinition,
  ThemeMode,
} from '../types/attendance';
import { calculateOverallSummary } from '../utils/calculations';
import { exportAttendanceHistoryCsv } from '../utils/csv';

interface ReportsDashboardProps {
  courses: CourseDefinition[];
  records: AttendanceRecord[];
  theme: ThemeMode;
}

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#1E1E26',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '12px',
  color: '#F2F2F7',
  fontSize: '12px',
};

const LIGHT_TOOLTIP_STYLE = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E9D5D8',
  borderRadius: '12px',
  color: '#1A0B0E',
  fontSize: '12px',
  boxShadow: '0 8px 20px -4px rgba(142, 0, 18, 0.12)',
};

export const ReportsDashboard: React.FC<ReportsDashboardProps> = ({
  courses,
  records,
  theme,
}) => {
  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#262630' : '#E9D5D8';
  const tickColor = isDark ? '#9A9AA6' : '#6B4C52';
  const tooltipStyle = isDark ? DARK_TOOLTIP_STYLE : LIGHT_TOOLTIP_STYLE;
  const accentColor = isDark ? '#B8A9F5' : '#8E0012';
  const refLineSecondary = isDark ? '#63636E' : '#9C7A80';

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | CourseCategory>(
    'ALL'
  );
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filteredCourses = useMemo(
    () =>
      categoryFilter === 'ALL'
        ? courses
        : courses.filter((c) => c.category === categoryFilter),
    [courses, categoryFilter]
  );

  const filteredRecords = useMemo(
    () =>
      records.filter((r) => {
        if (!filteredCourses.some((c) => c.id === r.courseId)) return false;
        if (startDate && r.date < startDate) return false;
        if (endDate && r.date > endDate) return false;
        return true;
      }),
    [records, filteredCourses, startDate, endDate]
  );

  const summary = useMemo(
    () => calculateOverallSummary(filteredCourses, filteredRecords),
    [filteredCourses, filteredRecords]
  );

  const coursesById = useMemo(
    () => Object.fromEntries(courses.map((c) => [c.id, c])),
    [courses]
  );

  const courseBarData = summary.perCourse.map(({ course, metrics }) => ({
    name:
      course.title.length > 20
        ? course.title.slice(0, 19) + '…'
        : course.title,
    fullName: course.title,
    attendance:
      metrics.percentage === null ? 0 : Number(metrics.percentage.toFixed(1)),
    required: course.requiredPercentage,
    present: metrics.present,
    absent: metrics.absent,
    hasRecords: metrics.conducted > 0,
    tone: metrics.tone,
  }));

  const presentAbsentPie = [
    {
      name: 'Present',
      value: summary.totalPresent,
      color: isDark ? '#34D399' : '#059669',
    },
    {
      name: 'Absent',
      value: summary.totalAbsent,
      color: isDark ? '#F87171' : '#DC2626',
    },
  ];

  const trendData = useMemo(() => {
    const sorted = [...filteredRecords].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const byDate = new Map<string, { present: number; absent: number }>();
    for (const r of sorted) {
      const prev = byDate.get(r.date) || { present: 0, absent: 0 };
      if (r.status === 'Present') prev.present += 1;
      else prev.absent += 1;
      byDate.set(r.date, prev);
    }

    let cumPresent = 0;
    let cumTotal = 0;
    return Array.from(byDate.entries()).map(([date, counts]) => {
      cumPresent += counts.present;
      cumTotal += counts.present + counts.absent;
      return {
        date,
        cumulativePct: Number(((cumPresent / cumTotal) * 100).toFixed(1)),
        dayPresent: counts.present,
        dayAbsent: counts.absent,
      };
    });
  }, [filteredRecords]);

  const categoryComparisonData = useMemo(() => {
    const groups: {
      label: string;
      match: (c: CourseDefinition) => boolean;
      threshold: number;
    }[] = [
      {
        label: 'Generic Core',
        match: (c) => c.category === 'Generic Core',
        threshold: 75,
      },
      {
        label: 'Specialisation',
        match: (c) => c.category === 'Specialisation Core',
        threshold: 75,
      },
      {
        label: 'GEC + OEC',
        match: (c) => c.category === 'GEC' || c.category === 'OEC',
        threshold: 75,
      },
      {
        label: 'VAC Courses',
        match: (c) => c.category === 'VAC',
        threshold: 75,
      },
    ];

    return groups.map((g) => {
      const groupCourses = courses.filter(g.match);
      const groupSummary = calculateOverallSummary(groupCourses, filteredRecords);
      return {
        name: g.label,
        attendance:
          groupSummary.overallPercentage === null
            ? 0
            : Number(groupSummary.overallPercentage.toFixed(1)),
        present: groupSummary.totalPresent,
        absent: groupSummary.totalAbsent,
        conducted: groupSummary.totalConducted,
        threshold: g.threshold,
      };
    });
  }, [courses, filteredRecords]);

  const vacSummary = useMemo(() => {
    const vacCourses = courses.filter((c) => c.category === 'VAC');
    return calculateOverallSummary(vacCourses, filteredRecords);
  }, [courses, filteredRecords]);

  return (
    <div className="space-y-6">
      {/* Header + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            Reports &amp; Analytics
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
            Real-time analytics generated strictly from logged attendance
            records
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => exportAttendanceHistoryCsv(filteredRecords, coursesById)}
            disabled={filteredRecords.length === 0}
            className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.1] hover:border-[#8E0012]/45 dark:hover:border-white/25 text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center gap-2 disabled:opacity-45"
          >
            <Download className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 no-print shadow-2xs dark:shadow-none">
        <div>
          <label className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5">
            Course Category
          </label>
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'ALL' | CourseCategory)
            }
            className="w-full h-10 px-3 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
          >
            <option value="ALL">All Categories</option>
            <option value="Generic Core">Generic Core (75%)</option>
            <option value="Specialisation Core">Specialisation Core (75%)</option>
            <option value="GEC">Generic Elective – GEC (75%)</option>
            <option value="OEC">Open Electives – OEC (75%)</option>
            <option value="Additional">Additional Module (Non-credit)</option>
            <option value="VAC">VAC – Value Added Courses (75%)</option>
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
      </section>

      {/* Overall & Eligibility Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 shadow-2xs dark:shadow-none">
          <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
            Overall Attendance
          </span>
          <p className="font-display text-2xl font-bold text-[#8E0012] dark:text-[#B8A9F5] font-mono tabular-nums mt-1">
            {summary.overallPercentage === null
              ? 'No records'
              : `${summary.overallPercentage.toFixed(1)}%`}
          </p>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1 font-mono tabular-nums">
            {summary.totalPresent} / {summary.totalConducted} conducted
          </p>
        </div>

        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 shadow-2xs dark:shadow-none">
          <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
            Eligible Courses
          </span>
          <p className="font-display text-2xl font-bold text-[#047857] dark:text-[#34D399] font-mono tabular-nums mt-1">
            {summary.coursesAbove}
          </p>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1">
            Meeting 75% attendance threshold
          </p>
        </div>

        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 shadow-2xs dark:shadow-none">
          <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
            Below Required
          </span>
          <p className="font-display text-2xl font-bold text-[#B91C1C] dark:text-[#F87171] font-mono tabular-nums mt-1">
            {summary.coursesBelow}
          </p>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1">
            {summary.coursesNoRecords} awaiting records
          </p>
        </div>

        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 shadow-2xs dark:shadow-none">
          <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
            VAC Overview (75% Req)
          </span>
          <p className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] font-mono tabular-nums mt-1">
            {vacSummary.overallPercentage === null
              ? 'No records'
              : `${vacSummary.overallPercentage.toFixed(1)}%`}
          </p>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1">
            {vacSummary.perCourse.length} VAC enrolled ·{' '}
            {vacSummary.coursesAbove} eligible
          </p>
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-10 text-center space-y-2 shadow-2xs dark:shadow-none">
          <BarChart3 className="w-9 h-9 text-[#9C7A80] dark:text-[#63636E] mx-auto" />
          <p className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            No attendance data available for charts yet
          </p>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] max-w-md mx-auto">
            Charts render exclusively from real recorded attendance entries. Log
            at least one class session on the Dashboard to unlock analytics.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Course-wise Attendance Comparison */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 shadow-2xs dark:shadow-none">
            <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              Course-Wise Attendance Comparison (%)
            </h2>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mb-4">
              Dashed reference line marks 75% regular threshold
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={courseBarData.filter((d) => d.hasRecords)}
                  margin={{ top: 10, right: 16, left: -12, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: tickColor }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={55}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => [`${val ?? 0}%`, 'Attendance']}
                  />
                  <ReferenceLine
                    y={75}
                    stroke={accentColor}
                    strokeDasharray="4 4"
                  />
                  <Bar dataKey="attendance" radius={[6, 6, 0, 0]}>
                    {courseBarData
                      .filter((d) => d.hasRecords)
                      .map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={
                            entry.tone === 'green'
                              ? isDark
                                ? '#34D399'
                                : '#059669'
                              : entry.tone === 'yellow'
                              ? isDark
                                ? '#FBBF24'
                                : '#D97706'
                              : isDark
                              ? '#F87171'
                              : '#DC2626'
                          }
                        />
                      ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Present vs Absent Distribution */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 shadow-2xs dark:shadow-none">
            <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              Present vs Absent Distribution
            </h2>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mb-4">
              Aggregate breakdown across {summary.totalConducted} conducted
              classes
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={presentAbsentPie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={95}
                    paddingAngle={4}
                  >
                    {presentAbsentPie.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend
                    wrapperStyle={{
                      color: isDark ? '#C7C7D1' : '#4A2E33',
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Attendance Trend Over Time */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 shadow-2xs dark:shadow-none">
            <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              Cumulative Attendance Trend Over Time
            </h2>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mb-4">
              Chronological progression across logged class dates
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={trendData}
                  margin={{ top: 10, right: 16, left: -12, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: tickColor }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val) => [`${val ?? 0}%`, 'Cumulative %']}
                  />
                  <ReferenceLine
                    y={75}
                    stroke={refLineSecondary}
                    strokeDasharray="4 4"
                  />
                  <Line
                    type="monotone"
                    dataKey="cumulativePct"
                    stroke={accentColor}
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: accentColor }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Regular vs Electives vs VAC Comparison */}
          <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 shadow-2xs dark:shadow-none">
            <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              Regular vs Electives vs VAC Comparison
            </h2>
            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mb-4">
              Category-level attendance averages &amp; session counts
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryComparisonData}
                  margin={{ top: 10, right: 16, left: -12, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: tickColor }}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar
                    dataKey="attendance"
                    name="Attendance %"
                    fill={accentColor}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
