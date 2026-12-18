import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { AppTheme } from '../types/attendance';

interface ThemeToggleProps {
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onChangeTheme,
  compact = false,
}) => {
  return (
    <div
      role="group"
      aria-label="Theme switcher"
      className="inline-flex items-center p-0.5 rounded-full bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]"
    >
      <button
        type="button"
        onClick={() => onChangeTheme('dark')}
        aria-pressed={theme === 'dark'}
        title="Dark Theme"
        className={`min-h-[28px] px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
          theme === 'dark'
            ? 'bg-[#B8A9F5] text-[#0D0D10] shadow-2xs'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Moon className="w-3 h-3" />
        {!compact && <span>Dark</span>}
      </button>

      <button
        type="button"
        onClick={() => onChangeTheme('light')}
        aria-pressed={theme === 'light'}
        title="White & Maroon Theme"
        className={`min-h-[28px] px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
          theme === 'light'
            ? 'bg-[#8E0012] text-white shadow-2xs'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Sun className="w-3 h-3" />
        {!compact && <span>Maroon</span>}
      </button>
    </div>
  );
};
