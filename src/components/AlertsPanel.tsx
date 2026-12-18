import React from 'react';
import { AlertTriangle, Bell, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AttendanceAlert } from '../types/attendance';

interface AlertsPanelProps {
  alerts: AttendanceAlert[];
}

export const AlertsPanel: React.FC<AlertsPanelProps> = ({ alerts }) => {
  if (alerts.length === 0) {
    return (
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 shadow-xs dark:shadow-none">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
          <Bell className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
          <span>Attendance Alerts</span>
        </div>
        <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-2">
          No alerts yet. Log attendance entries to generate live eligibility and
          recovery notifications.
        </p>
      </section>
    );
  }

  return (
    <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 space-y-3 shadow-xs dark:shadow-none">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
          <Bell className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
          <span>Attendance Alerts</span>
        </div>
        <span className="text-xs font-mono text-[#6B4C52] dark:text-[#9A9AA6] tabular-nums">
          {alerts.length} active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {alerts.map((alert) => {
          const styles =
            alert.severity === 'danger'
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B] dark:bg-[#F87171]/10 dark:border-[#F87171]/30 dark:text-[#FECACA]'
              : alert.severity === 'warning'
              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E] dark:bg-[#FBBF24]/10 dark:border-[#FBBF24]/30 dark:text-[#FDE68A]'
              : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46] dark:bg-[#34D399]/10 dark:border-[#34D399]/30 dark:text-[#A7F3D0]';

          const Icon =
            alert.severity === 'danger'
              ? ShieldAlert
              : alert.severity === 'warning'
              ? AlertTriangle
              : CheckCircle2;

          const iconColor =
            alert.severity === 'danger'
              ? 'text-[#DC2626] dark:text-[#F87171]'
              : alert.severity === 'warning'
              ? 'text-[#D97706] dark:text-[#FBBF24]'
              : 'text-[#059669] dark:text-[#34D399]';

          return (
            <div
              key={alert.id}
              className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${styles}`}
            >
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
              <span>{alert.message}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
};
