import React from 'react';
import { EligibilityTone } from '../types/attendance';

interface AttendanceProgressBarProps {
  percentage: number | null;
  requiredPercentage: number;
  tone: EligibilityTone;
}

export const AttendanceProgressBar: React.FC<AttendanceProgressBarProps> = ({
  percentage,
  requiredPercentage,
  tone,
}) => {
  const fillColors: Record<EligibilityTone, string> = {
    green: 'bg-[#059669] dark:bg-[#34D399]',
    yellow: 'bg-[#D97706] dark:bg-[#FBBF24]',
    red: 'bg-[#DC2626] dark:bg-[#F87171]',
    grey: 'bg-[#E9D5D8] dark:bg-white/20',
  };

  const widthPct =
    percentage === null ? 0 : Math.min(100, Math.max(0, percentage));

  return (
    <div className="relative w-full h-2.5 rounded-full bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.08] overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-200 ${fillColors[tone]}`}
        style={{ width: `${widthPct}%` }}
      />
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-[#8E0012] dark:bg-[#F2F2F7]/80"
        style={{ left: `${requiredPercentage}%` }}
        title={`Required minimum: ${requiredPercentage}%`}
      />
    </div>
  );
};
