import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../types/attendance';

interface SibmLogoProps {
  className?: string;
  color?: string;
  showMotto?: boolean;
}

/**
 * Symbiosis Institute of Business Management (SIBM), Nagpur emblem:
 * Globe with latitude/longitude meridians wrapped by the iconic "S" ribbon.
 */
export const SibmEmblemSvg: React.FC<SibmLogoProps> = ({
  className = 'w-6 h-6',
  color = 'currentColor',
}) => (
  <svg
    viewBox="-30 -30 60 60"
    className={className}
    aria-label="SIBM Nagpur Logo"
  >
    <circle
      cx="0"
      cy="0"
      r="22"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
    />
    <ellipse
      cx="0"
      cy="0"
      rx="11"
      ry="22"
      fill="none"
      stroke={color}
      strokeWidth="1.7"
    />
    <line
      x1="-22"
      y1="0"
      x2="22"
      y2="0"
      stroke={color}
      strokeWidth="1.6"
    />
    <line
      x1="-19"
      y1="-11"
      x2="19"
      y2="-11"
      stroke={color}
      strokeWidth="1.6"
    />
    <line
      x1="-19"
      y1="11"
      x2="19"
      y2="11"
      stroke={color}
      strokeWidth="1.6"
    />
    <path
      d="M-26,-24 L-26,-4 Q-4,-2 8,8 L26,8 L26,24 L12,24 Q-4,8 -26,6 Z"
      fill={color}
    />
  </svg>
);

export const SibmLogoBadge: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({
  size = 'md',
}) => {
  const boxClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : 'w-10 h-10 rounded-xl';
  const iconClass =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';

  return (
    <div
      className={`${boxClass} bg-gradient-to-br from-[#8E0012] to-[#B71C1C] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#8E0012]/25`}
    >
      <SibmEmblemSvg color="#FFFFFF" className={iconClass} />
    </div>
  );
};

interface ThemeToggleButtonProps {
  theme: ThemeMode;
  onToggle: () => void;
  compact?: boolean;
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  theme,
  onToggle,
  compact = false,
}) => {
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={
        isDark
          ? 'Switch to White & Maroon Light Theme'
          : 'Switch to Dark Theme'
      }
      title={
        isDark
          ? 'Switch to White & Maroon Light Theme'
          : 'Switch to Dark Theme'
      }
      className="min-h-[34px] px-3 py-1.5 rounded-full bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.1] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-semibold text-[#8E0012] dark:text-[#F2F2F7] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
    >
      {isDark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-[#FBBF24]" />
          {!compact && <span>Light · Maroon</span>}
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-[#8E0012]" />
          {!compact && <span>Dark Theme</span>}
        </>
      )}
    </button>
  );
};
