import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  FlaskConical,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CourseDefinition,
  CourseMetrics,
  CourseSimulationInput,
} from '../types/attendance';
import { calculateSimulatedAttendance } from '../utils/calculations';
import { AttendanceProgressBar } from './AttendanceProgressBar';
import { SafeToMissCalculator } from './SafeToMissCalculator';
import { AttendanceRecoveryCalculator } from './AttendanceRecoveryCalculator';

interface WhatIfSimulatorProps {
  course: CourseDefinition;
  metrics: CourseMetrics;
  simulation: CourseSimulationInput;
  onChangeSimulation: (next: CourseSimulationInput) => void;
  onReset: () => void;
  onClose: () => void;
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({
  course,
  metrics,
  simulation,
  onChangeSimulation,
  onReset,
  onClose,
}) => {
  const [customCapacity, setCustomCapacity] = useState<string>(
    simulation.customCapacity ? String(simulation.customCapacity) : ''
  );

  const effectiveRemainingPlanned =
    customCapacity.trim() !== '' && !Number.isNaN(Number(customCapacity))
      ? Math.max(0, parseInt(customCapacity, 10))
      : metrics.remainingPlanned;

  const simResult = calculateSimulatedAttendance(metrics, simulation);

  const presets: {
    label: string;
    attendNext: number;
    missNext: number;
  }[] = [
    { label: 'Miss next 1 class', attendNext: 0, missNext: 1 },
    { label: 'Miss next 2 classes', attendNext: 0, missNext: 2 },
    { label: 'Miss next 3 classes', attendNext: 0, missNext: 3 },
    { label: 'Miss next 5 classes', attendNext: 0, missNext: 5 },
    { label: 'Attend next 3 classes', attendNext: 3, missNext: 0 },
    { label: 'Attend next 5 classes', attendNext: 5, missNext: 0 },
    { label: 'Attend 3 & miss 2', attendNext: 3, missNext: 2 },
    { label: 'Miss 3 & attend 5', attendNext: 5, missNext: 3 },
    {
      label: `Attend all remaining (${effectiveRemainingPlanned})`,
      attendNext: effectiveRemainingPlanned,
      missNext: 0,
    },
    {
      label: `Miss all remaining (${effectiveRemainingPlanned})`,
      attendNext: 0,
      missNext: effectiveRemainingPlanned,
    },
  ];

  const applyPreset = (attendNext: number, missNext: number) => {
    onChangeSimulation({
      ...simulation,
      attendNext,
      missNext,
    });
  };

  const diffFormatted =
    simResult.percentageDifference === null
      ? '—'
      : `${simResult.percentageDifference >= 0 ? '+' : ''}${simResult.percentageDifference.toFixed(
          2
        )}%`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`What-If Simulator for ${course.title}`}
    >
      <div className="w-full max-w-4xl bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.1] rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Distinctive Symbiosis Crimson + Lavender Simulator Header */}
        <div className="bg-gradient-to-r from-[#58000B] via-[#8E0012] to-[#3B2667] text-white px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FDA4AF]">
              <FlaskConical className="w-4 h-4" />
              <span>Crazy What-If Simulator · Sandbox Mode</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold mt-0.5">
              {course.title}
            </h2>
            <p className="text-xs text-white/80 mt-0.5">
              {course.category} · Required {course.requiredPercentage}% · Actual
              records remain untouched
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close simulator"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* Actual vs Simulated Live Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08]">
              <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
                Actual Attendance
              </span>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] font-mono tabular-nums mt-1">
                {simResult.actualPercentage === null
                  ? 'No records'
                  : `${simResult.actualPercentage.toFixed(1)}%`}
              </p>
              <p className="text-xs font-mono text-[#6B4C52] dark:text-[#9A9AA6] mt-1 tabular-nums">
                {metrics.present} / {metrics.conducted} conducted
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#8E0012]/6 dark:bg-[#B8A9F5]/10 border border-[#8E0012]/30 dark:border-[#B8A9F5]/30">
              <span className="text-xs font-semibold text-[#8E0012] dark:text-[#B8A9F5]">
                Simulated Attendance
              </span>
              <div className="flex items-baseline gap-2.5 mt-1">
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] font-mono tabular-nums">
                  {simResult.simulatedPercentage === null
                    ? '—'
                    : `${simResult.simulatedPercentage.toFixed(1)}%`}
                </p>
                {simResult.percentageDifference !== null && (
                  <span
                    className={`font-mono text-xs font-bold inline-flex items-center gap-0.5 tabular-nums ${
                      simResult.percentageDifference >= 0
                        ? 'text-[#047857] dark:text-[#34D399]'
                        : 'text-[#B91C1C] dark:text-[#F87171]'
                    }`}
                  >
                    {simResult.percentageDifference >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5" />
                    )}
                    {diffFormatted}
                  </span>
                )}
              </div>
              <p className="text-xs font-mono text-[#4A2E33] dark:text-[#C7C7D1] mt-1 tabular-nums">
                {simResult.simulatedPresent} / {simResult.simulatedConducted}{' '}
                simulated
              </p>
            </div>

            <div
              className={`p-4 rounded-2xl border ${
                simResult.remainsEligible === true
                  ? 'bg-[#ECFDF5] dark:bg-[#34D399]/10 border-[#A7F3D0] dark:border-[#34D399]/30'
                  : simResult.remainsEligible === false
                  ? 'bg-[#FEF2F2] dark:bg-[#F87171]/10 border-[#FECACA] dark:border-[#F87171]/30'
                  : 'bg-[#FAF2F3] dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08]'
              }`}
            >
              <span className="text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1]">
                Simulated Eligibility
              </span>
              <div className="mt-1.5 flex items-center gap-2">
                {simResult.remainsEligible === true ? (
                  <CheckCircle2 className="w-5 h-5 text-[#059669] dark:text-[#34D399] shrink-0" />
                ) : simResult.remainsEligible === false ? (
                  <AlertTriangle className="w-5 h-5 text-[#DC2626] dark:text-[#F87171] shrink-0" />
                ) : null}
                <p className="font-display text-lg font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  {simResult.remainsEligible === true
                    ? 'Remains Eligible'
                    : simResult.remainsEligible === false
                    ? 'Falls Below Required'
                    : 'Awaiting Input'}
                </p>
              </div>
              <p className="text-xs text-[#4A2E33] dark:text-[#C7C7D1] mt-1">
                {simResult.dropsBelowThreshold
                  ? `Missing ${simulation.missNext} causes drop below ${course.requiredPercentage}%.`
                  : simResult.improvesAttendance
                  ? 'Attending future classes improves your percentage.'
                  : 'Adjust steppers or presets to test impact.'}
              </p>
            </div>
          </div>

          {/* Simulated Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-[#6B4C52] dark:text-[#9A9AA6] font-mono">
              <span>Simulated Progress</span>
              <span>Required: {course.requiredPercentage}%</span>
            </div>
            <AttendanceProgressBar
              percentage={simResult.simulatedPercentage}
              requiredPercentage={course.requiredPercentage}
              tone={simResult.simulatedTone}
            />
          </div>

          {/* Steppers + Custom Calculator */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  Interactive Steppers
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setCustomCapacity('');
                    onReset();
                  }}
                  className="min-h-[32px] px-3 rounded-lg bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] hover:border-[#8E0012]/45 dark:hover:border-white/25 text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Simulation</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Attend Next Stepper */}
                <div className="p-3 rounded-xl bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.08]">
                  <span className="text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] block mb-2">
                    Attend Next Classes
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-label="Decrease attend next classes"
                      onClick={() =>
                        onChangeSimulation({
                          ...simulation,
                          attendNext: Math.max(0, simulation.attendNext - 1),
                        })
                      }
                      className="w-9 h-9 rounded-lg bg-[#FAF2F3] dark:bg-[#1E1E26] hover:bg-[#F3E4E7] dark:hover:bg-white/[0.1] border border-[#E9D5D8] dark:border-transparent flex items-center justify-center text-[#1A0B0E] dark:text-[#F2F2F7]"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-lg font-bold text-[#047857] dark:text-[#34D399] tabular-nums">
                      {simulation.attendNext}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase attend next classes"
                      onClick={() =>
                        onChangeSimulation({
                          ...simulation,
                          attendNext: simulation.attendNext + 1,
                        })
                      }
                      className="w-9 h-9 rounded-lg bg-[#059669] dark:bg-[#34D399] hover:bg-[#047857] dark:hover:bg-[#10B981] flex items-center justify-center text-white dark:text-[#0D0D10]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Miss Next Stepper */}
                <div className="p-3 rounded-xl bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.08]">
                  <span className="text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] block mb-2">
                    Miss Next Classes
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-label="Decrease miss next classes"
                      onClick={() =>
                        onChangeSimulation({
                          ...simulation,
                          missNext: Math.max(0, simulation.missNext - 1),
                        })
                      }
                      className="w-9 h-9 rounded-lg bg-[#FAF2F3] dark:bg-[#1E1E26] hover:bg-[#F3E4E7] dark:hover:bg-white/[0.1] border border-[#E9D5D8] dark:border-transparent flex items-center justify-center text-[#1A0B0E] dark:text-[#F2F2F7]"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-lg font-bold text-[#B91C1C] dark:text-[#F87171] tabular-nums">
                      {simulation.missNext}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase miss next classes"
                      onClick={() =>
                        onChangeSimulation({
                          ...simulation,
                          missNext: simulation.missNext + 1,
                        })
                      }
                      className="w-9 h-9 rounded-lg bg-[#DC2626] dark:bg-[#F87171] hover:bg-[#B91C1C] dark:hover:bg-[#EF4444] flex items-center justify-center text-white dark:text-[#0D0D10]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Custom What-If Calculator */}
            <div className="p-4 rounded-2xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] space-y-3">
              <h3 className="text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                Custom What-If Calculator
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                    Future Attend
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={simulation.attendNext}
                    onChange={(e) =>
                      onChangeSimulation({
                        ...simulation,
                        attendNext: Math.max(
                          0,
                          parseInt(e.target.value, 10) || 0
                        ),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                    Future Miss
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={simulation.missNext}
                    onChange={(e) =>
                      onChangeSimulation({
                        ...simulation,
                        missNext: Math.max(
                          0,
                          parseInt(e.target.value, 10) || 0
                        ),
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#4A2E33] dark:text-[#C7C7D1] mb-1">
                    Future Capacity
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={customCapacity}
                    placeholder={String(metrics.remainingPlanned)}
                    onChange={(e) => {
                      setCustomCapacity(e.target.value);
                      const parsed = parseInt(e.target.value, 10);
                      onChangeSimulation({
                        ...simulation,
                        customCapacity: Number.isNaN(parsed)
                          ? undefined
                          : Math.max(0, parsed),
                      });
                    }}
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm font-mono text-[#1A0B0E] dark:text-[#F2F2F7]"
                  />
                </div>
              </div>
              <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6] font-mono">
                Formula: ({metrics.present} + {simulation.attendNext}) / (
                {metrics.conducted} + {simulation.attendNext} +{' '}
                {simulation.missNext}) × 100
              </p>
            </div>
          </div>

          {/* 10 Crazy What-If Preset Scenarios */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              <Sparkles className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
              <span>Crazy What-If Preset Scenarios</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
              {presets.map((preset) => {
                const isActive =
                  simulation.attendNext === preset.attendNext &&
                  simulation.missNext === preset.missNext;

                const preview = calculateSimulatedAttendance(metrics, {
                  attendNext: preset.attendNext,
                  missNext: preset.missNext,
                });

                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      applyPreset(preset.attendNext, preset.missNext)
                    }
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      isActive
                        ? 'bg-[#8E0012] dark:bg-[#B8A9F5] border-[#8E0012] dark:border-[#B8A9F5] text-white dark:text-[#0D0D10]'
                        : 'bg-[#FAF2F3] dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08] hover:border-[#8E0012]/50 dark:hover:border-[#B8A9F5]/50 text-[#1A0B0E] dark:text-[#F2F2F7]'
                    }`}
                  >
                    <span className="text-xs font-semibold block leading-snug">
                      {preset.label}
                    </span>
                    <span
                      className={`font-mono text-[11px] mt-1 block tabular-nums ${
                        isActive
                          ? 'text-white/85 dark:text-[#0D0D10]/80'
                          : preview.remainsEligible === false
                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                          : 'text-[#047857] dark:text-[#34D399]'
                      }`}
                    >
                      {preview.simulatedPercentage === null
                        ? '—'
                        : `${preview.simulatedPercentage.toFixed(1)}%`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Safe-to-Miss & Attendance Recovery Calculators */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SafeToMissCalculator
              present={simResult.simulatedPresent}
              conducted={simResult.simulatedConducted}
              requiredPercentage={course.requiredPercentage}
              safeToMiss={simResult.simulatedSafeToMiss}
              label="Simulated Safe-to-Miss"
            />
            <AttendanceRecoveryCalculator
              present={simResult.simulatedPresent}
              conducted={simResult.simulatedConducted}
              requiredPercentage={course.requiredPercentage}
              remainingPlanned={effectiveRemainingPlanned}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
