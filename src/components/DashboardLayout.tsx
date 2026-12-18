import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Clock,
  Cloud,
  CreditCard,
  FlaskConical,
  History,
  LayoutDashboard,
  Lock,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  Utensils,
  WifiOff,
  X,
} from 'lucide-react';
import { INSTITUTE_META } from '../data/sibmCatalog';
import { AppView, ThemeMode } from '../types/attendance';
import { formatCachedTimestamp } from '../utils/storage';
import { SibmLogoBadge, ThemeToggleButton } from './SibmLogo';

interface DashboardLayoutProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  studentName: string;
  studentPrn: string;
  selectedCount: number;
  overallPercentage: number | null;
  cachedAtIso: string;
  offlineMode: boolean;
  theme: ThemeMode;
  isAdmin: boolean;
  cloudEmail: string | null;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  onConnectGoogle: () => void;
  onToggleTheme: () => void;
  onToggleOfflineMode: () => void;
  onRefreshCache: () => void;
  onOpenIdCard: () => void;
  onLockPortal: () => void;
  children: React.ReactNode;
}

const BASE_NAV_ITEMS: {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'courses', label: 'My Courses', icon: BookOpen },
  { id: 'mess', label: 'Mess Menu', icon: Utensils },
  { id: 'history', label: 'Attendance History', icon: History },
  { id: 'simulator', label: 'What-If Simulator', icon: FlaskConical },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeView,
  onNavigate,
  studentName,
  studentPrn,
  selectedCount,
  overallPercentage,
  cachedAtIso,
  offlineMode,
  theme,
  isAdmin,
  cloudEmail,
  cloudSyncStatus,
  onConnectGoogle,
  onToggleTheme,
  onToggleOfflineMode,
  onRefreshCache,
  onOpenIdCard,
  onLockPortal,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = isAdmin
    ? [
        ...BASE_NAV_ITEMS,
        { id: 'admin' as AppView, label: 'Admin Directory', icon: ShieldCheck },
      ]
    : BASE_NAV_ITEMS;

  const cachedLabel = formatCachedTimestamp(cachedAtIso);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FDFBFC] text-[#1A0B0E] dark:bg-[#0D0D10] dark:text-[#F2F2F7] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white dark:bg-[#16161C] border-r border-[#E9D5D8] dark:border-white/[0.08] sticky top-0 h-screen no-print">
        <div className="p-5 border-b border-[#F3E8EA] dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <SibmLogoBadge size="md" />
            <div className="min-w-0">
              <p className="font-display font-bold text-base text-[#8E0012] dark:text-[#F2F2F7] tracking-tight truncate">
                {INSTITUTE_META.appBrand}
              </p>
              <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6] truncate">
                {INSTITUTE_META.shortName} · MBA {INSTITUTE_META.semester}
              </p>
            </div>
          </div>
        </div>

        <nav
          aria-label="Sidebar Navigation"
          className="flex-1 p-3 space-y-1 overflow-y-auto"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#8E0012] text-white dark:bg-[#B8A9F5]/14 dark:text-[#B8A9F5] border border-[#8E0012] dark:border-[#B8A9F5]/25 shadow-xs'
                    : 'text-[#6B4C52] dark:text-[#9A9AA6] hover:bg-[#FAF2F3] dark:hover:bg-[#1E1E26] hover:text-[#8E0012] dark:hover:text-[#F2F2F7] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-[#F3E8EA] dark:border-white/[0.06] space-y-1.5">
            <button
              type="button"
              onClick={onOpenIdCard}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs sm:text-sm font-semibold flex items-center gap-3 transition-all shadow-sm"
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>Digital ID Card</span>
            </button>

            <button
              type="button"
              onClick={onLockPortal}
              className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-transparent text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] flex items-center gap-3 transition-colors"
            >
              <Lock className="w-4 h-4 shrink-0 text-[#8E0012] dark:text-[#B8A9F5]" />
              <span>Lock Portal</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-[#F3E8EA] dark:border-white/[0.06] text-xs text-[#6B4C52] dark:text-[#9A9AA6] space-y-1">
          <p className="font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] truncate">
            {studentName}
          </p>
          <p className="font-mono text-[11px]">PRN {studentPrn}</p>
          <p className="text-[11px]">
            Batch {INSTITUTE_META.batch} · AY {INSTITUTE_META.academicYear}
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#16161C]/92 backdrop-blur-md border-b border-[#E9D5D8] dark:border-white/[0.08] no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-14 py-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden min-w-[40px] min-h-[40px] rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.1] flex items-center justify-center text-[#8E0012] dark:text-[#F2F2F7]"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2.5 min-w-0">
                <div className="lg:hidden">
                  <SibmLogoBadge size="sm" />
                </div>
                <span className="font-display font-bold text-sm sm:text-base text-[#8E0012] dark:text-[#F2F2F7] truncate block">
                  {INSTITUTE_META.appBrand} · {INSTITUTE_META.institute}
                </span>
              </div>
            </div>

            {/* Theme Switcher + Offline Timestamped Cache Indicator + Controls */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
              <ThemeToggleButton theme={theme} onToggle={onToggleTheme} />

              {cloudEmail ? (
                <span
                  title={`Synced as ${cloudEmail}`}
                  className="px-2.5 py-1 rounded-full bg-[#ECFDF5] dark:bg-[#34D399]/10 border border-[#A7F3D0] dark:border-[#34D399]/25 text-[11px] font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5"
                >
                  <Cloud className="w-3 h-3" />
                  <span className="hidden sm:inline">
                    {cloudSyncStatus === 'syncing'
                      ? 'Syncing…'
                      : cloudSyncStatus === 'error'
                      ? 'Sync Error'
                      : 'Cloud Synced'}
                  </span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onConnectGoogle}
                  className="min-h-[30px] px-2.5 py-1 rounded-full bg-[#8E0012]/10 dark:bg-[#B8A9F5]/15 hover:bg-[#8E0012]/16 border border-[#8E0012]/25 dark:border-[#B8A9F5]/30 text-[11px] font-semibold text-[#8E0012] dark:text-[#B8A9F5] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Cloud className="w-3 h-3" />
                  <span>Connect Google Sync</span>
                </button>
              )}

              <span
                title="All portal records are cached locally for 100% offline use"
                className="px-2.5 py-1 rounded-full bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] font-mono text-[11px] text-[#4A2E33] dark:text-[#C7C7D1] inline-flex items-center gap-1.5"
              >
                <Clock className="w-3 h-3 text-[#8E0012] dark:text-[#B8A9F5]" />
                <span className="hidden sm:inline">Cached from</span>
                <span>{cachedLabel}</span>
              </span>

              <button
                type="button"
                onClick={onToggleOfflineMode}
                title="Toggle offline simulation mode"
                className={`min-h-[30px] px-2.5 py-1 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  offlineMode
                    ? 'bg-[#FFFBEB] dark:bg-[#FBBF24]/15 border-[#FDE68A] dark:border-[#FBBF24]/35 text-[#B45309] dark:text-[#FBBF24]'
                    : 'bg-[#ECFDF5] dark:bg-[#34D399]/10 border-[#A7F3D0] dark:border-[#34D399]/25 text-[#047857] dark:text-[#34D399]'
                }`}
              >
                {offlineMode ? (
                  <>
                    <WifiOff className="w-3 h-3" />
                    <span>Offline</span>
                  </>
                ) : (
                  <span>Offline-Ready</span>
                )}
              </button>

              {!offlineMode && (
                <button
                  type="button"
                  onClick={onRefreshCache}
                  aria-label="Refresh cached portal timestamp"
                  className="min-h-[30px] px-2.5 py-1 rounded-full bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.08] text-[11px] font-semibold text-[#8E0012] dark:text-[#B8A9F5] inline-flex items-center gap-1 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span className="hidden sm:inline">Sync</span>
                </button>
              )}

              <span className="hidden xl:inline font-mono text-xs font-semibold text-[#8E0012] dark:text-[#B8A9F5] tabular-nums pl-1">
                {selectedCount} Courses ·{' '}
                {overallPercentage === null
                  ? '0 Records'
                  : `${overallPercentage.toFixed(1)}%`}
              </span>
            </div>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative w-72 max-w-[82vw] bg-white dark:bg-[#16161C] border-r border-[#E9D5D8] dark:border-white/[0.08] h-full p-4 flex flex-col justify-between shadow-2xl">
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#F3E8EA] dark:border-white/[0.08]">
                  <div className="flex items-center gap-2.5">
                    <SibmLogoBadge size="sm" />
                    <span className="font-display font-bold text-sm text-[#8E0012] dark:text-[#F2F2F7]">
                      {INSTITUTE_META.appBrand} · SIBM
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close navigation menu"
                    className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#6B4C52] dark:text-[#9A9AA6]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-4 space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNav(item.id)}
                        className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-semibold flex items-center gap-3 ${
                          active
                            ? 'bg-[#8E0012] text-white dark:bg-[#B8A9F5]/14 dark:text-[#B8A9F5]'
                            : 'text-[#6B4C52] dark:text-[#9A9AA6] hover:bg-[#FAF2F3] dark:hover:bg-[#1E1E26] hover:text-[#8E0012] dark:hover:text-[#F2F2F7]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenIdCard();
                    }}
                    className="w-full min-h-[44px] mt-2 px-3.5 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] text-white text-sm font-semibold flex items-center gap-3"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Digital ID Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLockPortal();
                    }}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] text-[#4A2E33] dark:text-[#C7C7D1] text-sm font-semibold flex items-center gap-3"
                  >
                    <Lock className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
                    <span>Lock Portal</span>
                  </button>
                </nav>
              </div>

              <div className="pt-4 border-t border-[#F3E8EA] dark:border-white/[0.08] text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
                <p className="font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                  {studentName}
                </p>
                <p className="font-mono text-[11px]">PRN {studentPrn}</p>
                <p>MBA Semester 2 · Batch {INSTITUTE_META.batch}</p>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  );
};
