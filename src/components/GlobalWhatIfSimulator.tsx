import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Minus,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AttendanceRecord,
  CourseDefinition,
  CourseSimulationInput,
} from '../types/attendance';
import {
  calculateCourseMetrics,
  calculateOverallSummary,
  calculateSimulatedAttendance,
} from '../utils/calculations';

interface GlobalWhatIfSimulatorProps {
  courses: CourseDefinition[];
  records: AttendanceRecord[];
  simulations: Record<string, CourseSimulationInput>;
  onUpdateCourseSimulation: (
    courseId: string,
    next: CourseSimulationInput
  ) => void;
  onApplyAllCourses: (attendDelta: number, missDelta: number) => void;
  onResetAllSimulations: () => void;
  onOpenDetailedCourseSim: (courseId: string) => void;
}

export const GlobalWhatIfSimulator: React.FC<GlobalWhatIfSimulatorProps> = ({
  courses,
  records,
  simulations,
  onUpdateCourseSimulation,
  onApplyAllCourses,
  onResetAllSimulations,
  onOpenDetailedCourseSim,
}) => {
  const actualSummary = calculateOverallSummary(courses, records);

  const simulatedRows = courses.map((course) => {
    const metrics = calculateCourseMetrics(course, records);
    const sim = simulations[course.id] || { attendNext: 0, missNext: 0 };
    const result = calculateSimulatedAttendance(metrics, sim);
    return { course, metrics, sim, result };
  });

  const simTotalPresent = simulatedRows.reduce(
    (s, r) => s + r.result.simulatedPresent,
    0
  );
  const simTotalConducted = simulatedRows.reduce(
    (s, r) => s + r.result.simulatedConducted,
    0
  );
  const simOverallPct =
    simTotalConducted > 0 ? (simTotalPresent / simTotalConducted) * 100 : null;

  const actualOverallPct = actualSummary.overallPercentage;
  const overallDiff =
    simOverallPct !== null && actualOverallPct !== null
      ? simOverallPct - actualOverallPct
      : null;

  const simEligibleCount = simulatedRows.filter(
    (r) => r.result.remainsEligible === true
  ).length;
  const simIneligibleRows = simulatedRows.filter(
    (r) => r.result.remainsEligible === false
  );
  const newlyIneligibleRows = simulatedRows.filter(
    (r) => r.result.dropsBelowThreshold
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-gradient-to-r from-[#58000B] via-[#8E0012] to-[#3B2667] text-white rounded-2xl p-6 shadow-xl border border-white/[0.08]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FDA4AF]">
              <FlaskConical className="w-4 h-4" />
              <span>Global Multi-Course What-If Simulator</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
              Semester-Wide Scenario Planner
            </h1>
            <p className="text-xs sm:text-sm text-white/80 mt-1 max-w-2xl">
              Simulate missing or attending classes across all enrolled MBA
              Semester 2 courses simultaneously. Actual attendance records are
              never modified.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onApplyAllCourses(1, 0)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#34D399] hover:bg-[#10B981] text-[#0D0D10] text-xs font-semibold transition-colors"
            >
              Attend +1 All
            </button>
            <button
              type="button"
              onClick={() => onApplyAllCourses(3, 0)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#34D399]/85 hover:bg-[#34D399] text-[#0D0D10] text-xs font-semibold transition-colors"
            >
              Attend +3 All
            </button>
            <button
              type="button"
              onClick={() => onApplyAllCourses(0, 1)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#F87171] hover:bg-[#EF4444] text-[#0D0D10] text-xs font-semibold transition-colors"
            >
              Miss +1 All
            </button>
            <button
              type="button"
              onClick={() => onApplyAllCourses(0, 2)}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#F87171]/85 hover:bg-[#F87171] text-[#0D0D10] text-xs font-semibold transition-colors"
            >
              Miss +2 All
            </button>
            <button
              type="button"
              onClick={onResetAllSimulations}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          </div>
        </div>
      </section>

      {/* Summary Comparison Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 shadow-2xs dark:shadow-none">
          <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
            Actual Overall Attendance
          </span>
          <p className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] font-mono tabular-nums mt-1.5">
            {actualOverallPct === null
              ? 'No records'
              : `${actualOverallPct.toFixed(1)}%`}
          </p>
          <p className="text-xs font-mono text-[#6B4C52] dark:text-[#9A9AA6] mt-1 tabular-nums">
            {actualSummary.totalPresent} / {actualSummary.totalConducted}{' '}
            classes
          </p>
        </div>

        <div className="bg-white dark:bg-[#16161C] border border-[#8E0012]/35 dark:border-[#B8A9F5]/30 rounded-2xl p-4 shadow-2xs dark:shadow-none">
          <span className="text-xs font-semibold text-[#8E0012] dark:text-[#B8A9F5]">
            Projected Overall Attendance
          </span>
          <div className="flex items-baseline gap-2 mt-1.5">
            <p className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] font-mono tabular-nums">
              {simOverallPct === null ? '—' : `${simOverallPct.toFixed(1)}%`}
            </p>
            {overallDiff !== null && (
              <span
                className={`font-mono text-xs font-bold tabular-nums ${
                  overallDiff >= 0
                    ? 'text-[#047857] dark:text-[#34D399]'
                    : 'text-[#B91C1C] dark:text-[#F87171]'
                }`}
              >
                {overallDiff >= 0 ? '+' : ''}
                {overallDiff.toFixed(2)}%
              </span>
            )}
          </div>
          <p className="text-xs font-mono text-[#6B4C52] dark:text-[#9A9AA6] mt-1 tabular-nums">
            {simTotalPresent} / {simTotalConducted} simulated
          </p>
        </div>

        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 shadow-2xs dark:shadow-none">
          <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
            Courses Remaining Eligible
          </span>
          <p className="font-display text-2xl font-bold text-[#047857] dark:text-[#34D399] font-mono tabular-nums mt-1.5">
            {simEligibleCount} / {courses.length}
          </p>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1">
            Actual eligible: {actualSummary.coursesAbove}
          </p>
        </div>

        <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 shadow-2xs dark:shadow-none">
          <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
            Courses Below Threshold
          </span>
          <p className="font-display text-2xl font-bold text-[#B91C1C] dark:text-[#F87171] font-mono tabular-nums mt-1.5">
            {simIneligibleRows.length}
          </p>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1">
            {newlyIneligibleRows.length} newly drop below threshold
          </p>
        </div>
      </div>

      {/* Newly Ineligible Warning Callout */}
      {simIneligibleRows.length > 0 && (
        <div className="p-4 rounded-2xl bg-[#FEF2F2] dark:bg-[#F87171]/10 border border-[#FECACA] dark:border-[#F87171]/30 space-y-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#991B1B] dark:text-[#FECACA]">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
            <span>
              Ineligible Under Simulated Scenario ({simIneligibleRows.length}{' '}
              {simIneligibleRows.length === 1 ? 'course' : 'courses'})
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {simIneligibleRows.map(({ course, result }) => (
              <span
                key={course.id}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#FECACA] dark:border-[#F87171]/30 text-xs font-medium text-[#7F1D1D] dark:text-[#FECACA]"
              >
                {course.title}:{' '}
                <span className="font-mono font-bold text-[#DC2626] dark:text-[#F87171]">
                  {result.simulatedPercentage?.toFixed(1)}%
                </span>{' '}
                (req {course.requiredPercentage}%)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Course-by-Course Multi-Simulation Table */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl overflow-hidden shadow-2xs dark:shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF2F3] dark:bg-[#1E1E26] border-b border-[#E9D5D8] dark:border-white/[0.08] text-[11px] font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
                <th className="py-3 px-4">Course &amp; Category</th>
                <th className="py-3 px-3 text-right">Actual %</th>
                <th className="py-3 px-3 text-center">Attend Next</th>
                <th className="py-3 px-3 text-center">Miss Next</th>
                <th className="py-3 px-3 text-right">Simulated %</th>
                <th className="py-3 px-3 text-right">Diff</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3E8EA] dark:divide-white/[0.06] text-xs sm:text-sm">
              {simulatedRows.map(({ course, metrics, sim, result }) => {
                const isDropping = result.dropsBelowThreshold;
                return (
                  <tr
                    key={course.id}
                    className={
                      isDropping
                        ? 'bg-[#FEF2F2] dark:bg-[#F87171]/8'
                        : 'hover:bg-[#FAF2F3]/70 dark:hover:bg-[#1E1E26]/60'
                    }
                  >
                    <td className="py-3 px-4 min-w-[210px]">
                      <p className="font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                        {course.title}
                      </p>
                      <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] font-mono">
                        {course.category} · Req {course.requiredPercentage}% ·{' '}
                        {metrics.present}/{metrics.conducted}
                      </p>
                    </td>

                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#4A2E33] dark:text-[#C7C7D1]">
                      {result.actualPercentage === null
                        ? '—'
                        : `${result.actualPercentage.toFixed(1)}%`}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Decrease attend next for ${course.title}`}
                          onClick={() =>
                            onUpdateCourseSimulation(course.id, {
                              ...sim,
                              attendNext: Math.max(0, sim.attendNext - 1),
                            })
                          }
                          className="w-7 h-7 rounded-lg bg-[#FAF2F3] dark:bg-[#1E1E26] hover:bg-[#F3E4E7] dark:hover:bg-white/[0.1] border border-[#E9D5D8] dark:border-transparent flex items-center justify-center text-[#1A0B0E] dark:text-[#F2F2F7]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono font-bold text-[#047857] dark:text-[#34D399] tabular-nums">
                          {sim.attendNext}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase attend next for ${course.title}`}
                          onClick={() =>
                            onUpdateCourseSimulation(course.id, {
                              ...sim,
                              attendNext: sim.attendNext + 1,
                            })
                          }
                          className="w-7 h-7 rounded-lg bg-[#ECFDF5] dark:bg-[#34D399]/18 hover:bg-[#D1FAE5] dark:hover:bg-[#34D399]/30 flex items-center justify-center text-[#047857] dark:text-[#34D399]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Decrease miss next for ${course.title}`}
                          onClick={() =>
                            onUpdateCourseSimulation(course.id, {
                              ...sim,
                              missNext: Math.max(0, sim.missNext - 1),
                            })
                          }
                          className="w-7 h-7 rounded-lg bg-[#FAF2F3] dark:bg-[#1E1E26] hover:bg-[#F3E4E7] dark:hover:bg-white/[0.1] border border-[#E9D5D8] dark:border-transparent flex items-center justify-center text-[#1A0B0E] dark:text-[#F2F2F7]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono font-bold text-[#B91C1C] dark:text-[#F87171] tabular-nums">
                          {sim.missNext}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase miss next for ${course.title}`}
                          onClick={() =>
                            onUpdateCourseSimulation(course.id, {
                              ...sim,
                              missNext: sim.missNext + 1,
                            })
                          }
                          className="w-7 h-7 rounded-lg bg-[#FEF2F2] dark:bg-[#F87171]/18 hover:bg-[#FEE2E2] dark:hover:bg-[#F87171]/30 flex items-center justify-center text-[#B91C1C] dark:text-[#F87171]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-[#1A0B0E] dark:text-[#F2F2F7]">
                      {result.simulatedPercentage === null
                        ? '—'
                        : `${result.simulatedPercentage.toFixed(1)}%`}
                    </td>

                    <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums">
                      {result.percentageDifference === null ? (
                        <span className="text-[#9C7A80] dark:text-[#63636E]">—</span>
                      ) : (
                        <span
                          className={
                            result.percentageDifference >= 0
                              ? 'text-[#047857] dark:text-[#34D399]'
                              : 'text-[#B91C1C] dark:text-[#F87171]'
                          }
                        >
                          {result.percentageDifference >= 0 ? '+' : ''}
                          {result.percentageDifference.toFixed(1)}%
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {result.remainsEligible === true ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Eligible</span>
                        </span>
                      ) : result.remainsEligible === false ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Below {course.requiredPercentage}%</span>
                        </span>
                      ) : (
                        <span className="text-xs text-[#9C7A80] dark:text-[#63636E]">
                          No records
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenDetailedCourseSim(course.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#8E0012]/10 dark:bg-[#B8A9F5]/14 hover:bg-[#8E0012]/18 dark:hover:bg-[#B8A9F5]/24 text-[#8E0012] dark:text-[#B8A9F5] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Presets</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
