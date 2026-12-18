import React from 'react';

interface KPICardProps {
  label: string;
  value: string | number;
  subtext?: string;
  tone?: 'neutral' | 'indigo' | 'green' | 'amber' | 'red';
  icon?: React.ReactNode;
}

export const KPICard: React.FC<KPICardProps> = ({
  label,
  value,
  subtext,
  tone = 'neutral',
  icon,
}) => {
  const toneValueClasses: Record<NonNullable<KPICardProps['tone']>, string> = {
    neutral: 'text-[#1A0B0E] dark:text-[#F2F2F7]',
    indigo: 'text-[#8E0012] dark:text-[#B8A9F5]',
    green: 'text-[#047857] dark:text-[#34D399]',
    amber: 'text-[#B45309] dark:text-[#FBBF24]',
    red: 'text-[#B91C1C] dark:text-[#F87171]',
  };

  return (
    <div className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 flex flex-col justify-between shadow-xs dark:shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6]">
          {label}
        </span>
        {icon && (
          <span className="text-[#9C7A80] dark:text-[#63636E] shrink-0">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-3">
        <p
          className={`font-display text-2xl sm:text-3xl font-bold tabular-nums tracking-tight ${toneValueClasses[tone]}`}
        >
          {value}
        </p>
        {subtext && (
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6] mt-1 truncate">
            {subtext}
          </p>
        )}
      </div>
    </div>
  );
};
