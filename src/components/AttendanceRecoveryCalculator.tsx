import React from 'react';
import { AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';

interface AttendanceRecoveryCalculatorProps {
  present: number;
  conducted: number;
  requiredPercentage: number;
  remainingPlanned: number;
}

export const AttendanceRecoveryCalculator: React.FC<
  AttendanceRecoveryCalculatorProps
> = ({ present, conducted, requiredPercentage, remainingPlanned }) => {
  const currentPct = conducted > 0 ? (present / conducted) * 100 : null;
  const threshold = requiredPercentage / 100;
  const isBelow = currentPct !== null && currentPct < requiredPercentage;

  const recoveryNeeded =
    conducted > 0 && isBelow
      ? Math.max(
          1,
          Math.ceil((threshold * conducted - present) / (1 - threshold) - 1e-9)
        )
      : 0;

  const possibleWithinPlanned = recoveryNeeded <= remainingPlanned;

  const checkpoints = [1, 2, 3, 5, 10].map((k) => ({
    k,
    pct: ((present + k) / (conducted + k)) * 100,
  }));

  return (
    <div className="p-4 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
          <TrendingUp className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
          <span>Attendance Recovery &amp; Streak Projection</span>
        </div>
        <span className="text-[11px] font-mono text-[#6B4C52] dark:text-[#9A9AA6] tabular-nums">
          {remainingPlanned} planned left
        </span>
      </div>

      {conducted === 0 ? (
        <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
          Log at least one conducted session to calculate recovery targets.
        </p>
      ) : !isBelow ? (
        <div className="flex items-center gap-2 text-xs font-medium text-[#047857] dark:text-[#34D399]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Currently meeting the {requiredPercentage}% requirement (0 recovery
            classes needed).
          </span>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#4A2E33] dark:text-[#C7C7D1]">
              Consecutive classes to reach {requiredPercentage}%:
            </span>
            <span className="font-mono text-base font-bold text-[#B91C1C] dark:text-[#F87171] tabular-nums">
              {recoveryNeeded} {recoveryNeeded === 1 ? 'class' : 'classes'}
            </span>
          </div>

          {!possibleWithinPlanned ? (
            <div className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#F87171]/10 border border-[#FECACA] dark:border-[#F87171]/30 text-xs text-[#991B1B] dark:text-[#FECACA] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] dark:text-[#F87171] shrink-0 mt-0.5" />
              <span>
                Warning: Reaching {requiredPercentage}% requires{' '}
                {recoveryNeeded} consecutive classes, but only{' '}
                {remainingPlanned} planned sessions remain.
              </span>
            </div>
          ) : (
            <p className="text-xs text-[#047857] dark:text-[#34D399] font-medium">
              Achievable within the {remainingPlanned} remaining planned
              sessions.
            </p>
          )}
        </div>
      )}

      {/* Projected attendance after attending 1, 2, 3, 5, and 10 consecutive classes */}
      <div className="pt-2 border-t border-[#E9D5D8] dark:border-white/[0.08]">
        <p className="text-[11px] font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-2">
          Projected % after attending next consecutive classes:
        </p>
        <div className="grid grid-cols-5 gap-1.5 text-center">
          {checkpoints.map((cp) => {
            const meets = cp.pct >= requiredPercentage;
            return (
              <div
                key={cp.k}
                className={`p-2 rounded-lg border ${
                  meets
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] dark:bg-[#34D399]/10 dark:border-[#34D399]/30'
                    : 'bg-white border-[#E9D5D8] dark:bg-[#0D0D10] dark:border-white/[0.08]'
                }`}
              >
                <span className="text-[10px] font-mono text-[#6B4C52] dark:text-[#9A9AA6] block">
                  +{cp.k} cls
                </span>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    meets
                      ? 'text-[#047857] dark:text-[#34D399]'
                      : 'text-[#1A0B0E] dark:text-[#F2F2F7]'
                  }`}
                >
                  {cp.pct.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
