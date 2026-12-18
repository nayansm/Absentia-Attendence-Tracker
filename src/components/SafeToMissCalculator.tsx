import React from 'react';
import { Info, ShieldCheck } from 'lucide-react';

interface SafeToMissCalculatorProps {
  present: number;
  conducted: number;
  requiredPercentage: number;
  safeToMiss: number | null;
  label?: string;
}

export const SafeToMissCalculator: React.FC<SafeToMissCalculatorProps> = ({
  present,
  conducted,
  requiredPercentage,
  safeToMiss,
  label = 'Safe-to-Miss Calculator',
}) => {
  return (
    <div className="p-4 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
          <ShieldCheck className="w-4 h-4 text-[#047857] dark:text-[#34D399]" />
          <span>{label}</span>
        </div>
        <span
          className="text-[11px] font-mono text-[#6B4C52] dark:text-[#9A9AA6] inline-flex items-center gap-1"
          title="Largest integer x ≥ 0 such that Present / (Conducted + x) ≥ Required Threshold"
        >
          <span>Formula</span>
          <Info className="w-3 h-3" />
        </span>
      </div>

      {safeToMiss === null ? (
        <p className="text-xs font-medium text-[#6B4C52] dark:text-[#9A9AA6]">
          Awaiting attendance records
        </p>
      ) : (
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs text-[#4A2E33] dark:text-[#C7C7D1]">
            Max additional skips while staying ≥{' '}
            <span className="font-mono font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
              {requiredPercentage}%
            </span>
          </p>
          <span
            className={`font-mono text-lg font-bold tabular-nums ${
              safeToMiss > 0
                ? 'text-[#047857] dark:text-[#34D399]'
                : 'text-[#B91C1C] dark:text-[#F87171]'
            }`}
          >
            {safeToMiss} {safeToMiss === 1 ? 'class' : 'classes'}
          </span>
        </div>
      )}

      <p className="text-[11px] font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
        {conducted > 0
          ? `${present} / (${conducted} + ${safeToMiss ?? 0}) = ${(
              (present / (conducted + (safeToMiss ?? 0))) *
              100
            ).toFixed(1)}%`
          : 'Present / (Conducted + x) ≥ Threshold'}
      </p>
    </div>
  );
};
