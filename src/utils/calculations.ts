import {
  AttendanceAlert,
  AttendanceRecord,
  CourseDefinition,
  CourseMetrics,
  CourseSimulationInput,
  EligibilityTone,
  SimulatedCourseResult,
} from '../types/attendance';

export function getToneAndStatus(
  percentage: number | null,
  requiredPercentage: number
): { tone: EligibilityTone; statusLabel: string; isEligible: boolean | null } {
  if (percentage === null) {
    return {
      tone: 'grey',
      statusLabel: 'No records yet',
      isEligible: null,
    };
  }
  if (percentage < requiredPercentage) {
    return {
      tone: 'red',
      statusLabel: 'Below Required',
      isEligible: false,
    };
  }
  if (percentage < requiredPercentage + 5) {
    return {
      tone: 'yellow',
      statusLabel: 'Close to Limit',
      isEligible: true,
    };
  }
  return {
    tone: 'green',
    statusLabel: 'Eligible',
    isEligible: true,
  };
}

/**
 * Attendance Percentage = (Present / Conducted) * 100
 * Conducted = Present + Absent (planned sessions excluded until conducted).
 */
export function calculateAttendancePercentage(
  present: number,
  conducted: number
): number | null {
  if (conducted <= 0) return null;
  return (present / conducted) * 100;
}

/**
 * Largest integer x >= 0 such that Present / (Conducted + x) >= Required / 100
 * Returns null if conducted === 0 (awaiting attendance records).
 */
export function calculateSafeToMiss(
  present: number,
  conducted: number,
  requiredPercentage: number
): number | null {
  if (conducted <= 0) return null;
  const threshold = requiredPercentage / 100;
  if (present / conducted < threshold) return 0;
  // present >= threshold * (conducted + x) => x <= (present / threshold) - conducted
  return Math.max(0, Math.floor(present / threshold - conducted + 1e-9));
}

/**
 * Smallest integer y >= 1 such that (Present + y) / (Conducted + y) >= Required / 100
 * Returns 0 if already eligible or conducted === 0.
 */
export function calculateRecoveryClasses(
  present: number,
  conducted: number,
  requiredPercentage: number
): number {
  if (conducted <= 0) return 0;
  const threshold = requiredPercentage / 100;
  if (present / conducted >= threshold) return 0;
  return Math.max(
    1,
    Math.ceil(
      (threshold * conducted - present) / (1 - threshold) - 1e-9
    )
  );
}

export function calculateCourseMetrics(
  course: CourseDefinition,
  allRecords: AttendanceRecord[]
): CourseMetrics {
  const courseRecords = allRecords.filter((r) => r.courseId === course.id);
  const present = courseRecords.filter((r) => r.status === 'Present').length;
  const absent = courseRecords.filter((r) => r.status === 'Absent').length;
  const conducted = present + absent;
  const remainingPlanned = Math.max(0, course.plannedSessions - conducted);

  const percentage = calculateAttendancePercentage(present, conducted);
  const { tone, statusLabel, isEligible } = getToneAndStatus(
    percentage,
    course.requiredPercentage
  );
  const safeToMiss = calculateSafeToMiss(
    present,
    conducted,
    course.requiredPercentage
  );
  const recoveryClassesNeeded = calculateRecoveryClasses(
    present,
    conducted,
    course.requiredPercentage
  );

  const isRecoveryPossibleWithinPlanned =
    recoveryClassesNeeded === 0 || recoveryClassesNeeded <= remainingPlanned;

  const projectAfter = (k: number): number | null => {
    const newTotal = conducted + k;
    if (newTotal <= 0) return null;
    return ((present + k) / newTotal) * 100;
  };

  return {
    courseId: course.id,
    conducted,
    present,
    absent,
    plannedSessions: course.plannedSessions,
    remainingPlanned,
    requiredPercentage: course.requiredPercentage,
    percentage,
    tone,
    statusLabel,
    isEligible,
    safeToMiss,
    recoveryClassesNeeded,
    isRecoveryPossibleWithinPlanned,
    projectedAfter: {
      classes1: projectAfter(1),
      classes2: projectAfter(2),
      classes3: projectAfter(3),
      classes5: projectAfter(5),
      classes10: projectAfter(10),
    },
  };
}

/**
 * Pure simulation calculator — never mutates actual attendance records.
 */
export function calculateSimulatedAttendance(
  metrics: CourseMetrics,
  sim: CourseSimulationInput
): SimulatedCourseResult {
  const attendNext = Math.max(0, Math.floor(sim.attendNext || 0));
  const missNext = Math.max(0, Math.floor(sim.missNext || 0));

  const simulatedPresent = metrics.present + attendNext;
  const simulatedAbsent = metrics.absent + missNext;
  const simulatedConducted = metrics.conducted + attendNext + missNext;

  const simulatedPercentage = calculateAttendancePercentage(
    simulatedPresent,
    simulatedConducted
  );

  const percentageDifference =
    simulatedPercentage !== null && metrics.percentage !== null
      ? simulatedPercentage - metrics.percentage
      : null;

  const simulatedSafeToMiss = calculateSafeToMiss(
    simulatedPresent,
    simulatedConducted,
    metrics.requiredPercentage
  );

  const simulatedRecoveryNeeded = calculateRecoveryClasses(
    simulatedPresent,
    simulatedConducted,
    metrics.requiredPercentage
  );

  const { tone: simulatedTone, isEligible: remainsEligible } = getToneAndStatus(
    simulatedPercentage,
    metrics.requiredPercentage
  );

  const improvesAttendance =
    simulatedPercentage !== null &&
    metrics.percentage !== null &&
    simulatedPercentage > metrics.percentage + 0.001;

  const dropsBelowThreshold =
    (metrics.isEligible === true || metrics.isEligible === null) &&
    remainsEligible === false;

  return {
    actualPercentage: metrics.percentage,
    simulatedPresent,
    simulatedAbsent,
    simulatedConducted,
    simulatedPercentage,
    percentageDifference,
    simulatedSafeToMiss,
    simulatedRecoveryNeeded,
    simulatedTone,
    remainsEligible,
    improvesAttendance,
    dropsBelowThreshold,
  };
}

export function calculateOverallSummary(
  selectedCourses: CourseDefinition[],
  records: AttendanceRecord[]
) {
  const perCourse = selectedCourses.map((c) => ({
    course: c,
    metrics: calculateCourseMetrics(c, records),
  }));

  const totalConducted = perCourse.reduce(
    (sum, item) => sum + item.metrics.conducted,
    0
  );
  const totalPresent = perCourse.reduce(
    (sum, item) => sum + item.metrics.present,
    0
  );
  const totalAbsent = perCourse.reduce(
    (sum, item) => sum + item.metrics.absent,
    0
  );

  const overallPercentage =
    totalConducted > 0 ? (totalPresent / totalConducted) * 100 : null;

  const coursesAbove = perCourse.filter(
    (item) => item.metrics.isEligible === true
  ).length;
  const coursesBelow = perCourse.filter(
    (item) => item.metrics.isEligible === false
  ).length;
  const coursesNoRecords = perCourse.filter(
    (item) => item.metrics.isEligible === null
  ).length;

  return {
    perCourse,
    totalConducted,
    totalPresent,
    totalAbsent,
    overallPercentage,
    coursesAbove,
    coursesBelow,
    coursesNoRecords,
  };
}

/**
 * Generates dynamic alerts ONLY from actual recorded attendance (skips courses with 0 records).
 */
export function generateAttendanceAlerts(
  selectedCourses: CourseDefinition[],
  records: AttendanceRecord[]
): AttendanceAlert[] {
  const alerts: AttendanceAlert[] = [];

  for (const course of selectedCourses) {
    const m = calculateCourseMetrics(course, records);
    if (m.conducted === 0 || m.percentage === null) {
      continue;
    }

    const pctStr = `${m.percentage.toFixed(1)}%`;

    if (m.tone === 'red') {
      const recoveryMsg = m.isRecoveryPossibleWithinPlanned
        ? `You need to attend ${m.recoveryClassesNeeded} consecutive ${
            m.recoveryClassesNeeded === 1 ? 'class' : 'classes'
          } to reach ${m.requiredPercentage}%.`
        : `Recovery requires ${m.recoveryClassesNeeded} consecutive classes, which exceeds the ${m.remainingPlanned} remaining planned sessions.`;

      alerts.push({
        id: `alert-${course.id}`,
        courseId: course.id,
        courseTitle: course.title,
        severity: 'danger',
        message: `Your attendance in ${course.title} (${course.category}) is ${pctStr}, below the required ${m.requiredPercentage}%. ${recoveryMsg}`,
      });
    } else if (m.tone === 'yellow') {
      alerts.push({
        id: `alert-${course.id}`,
        courseId: course.id,
        courseTitle: course.title,
        severity: 'warning',
        message: `Your attendance in ${course.title} is ${pctStr}, approaching the ${m.requiredPercentage}% minimum requirement (${
          m.safeToMiss ?? 0
        } safe skips left).`,
      });
    } else {
      alerts.push({
        id: `alert-${course.id}`,
        courseId: course.id,
        courseTitle: course.title,
        severity: 'info',
        message: `Your attendance in ${course.title} is ${pctStr}. You are currently eligible (${m.safeToMiss} safe classes to miss).`,
      });
    }
  }

  // Sort most urgent first
  const weight = { danger: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => weight[a.severity] - weight[b.severity]);
}
