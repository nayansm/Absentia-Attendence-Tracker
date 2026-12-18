import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Fingerprint,
  ShieldAlert,
} from 'lucide-react';
import { BiometricReminderState } from '../types/attendance';

export function getLocalIsoDate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function playBiometricChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [587.33, 880];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.38);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore autoplay restriction
  }
}

export function sendNativeBiometricNotification(
  hostelRoomNo: string,
  hostelTokenNo: string
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }
  try {
    new Notification('ABSENTIA · 9:00 PM Hostel Biometric Reminder', {
      body: `Time for daily hostel biometric check-in (Room ${hostelRoomNo} · Token ${hostelTokenNo}). Tap to mark done.`,
      tag: 'absentia-9pm-biometric',
      requireInteraction: true,
    });
    return true;
  } catch {
    return false;
  }
}

function computeCountdownLabel(now: Date, targetHour: number, targetMin: number): {
  label: string;
  isPastWindow: boolean;
} {
  const target = new Date(now);
  target.setHours(targetHour, targetMin, 0, 0);
  const diffMs = target.getTime() - now.getTime();
  if (diffMs <= 0) {
    return { label: '9:00 PM Window Active', isPastWindow: true };
  }
  const totalMins = Math.ceil(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return {
    label: hrs > 0 ? `In ${hrs}h ${mins}m` : `In ${mins}m`,
    isPastWindow: false,
  };
}

function computeStreak(historyDates: string[], todayIso: string): number {
  const set = new Set(historyDates);
  let streak = 0;
  const cursor = new Date();
  if (!set.has(todayIso)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 90; i++) {
    const key = getLocalIsoDate(cursor);
    if (set.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

interface BiometricReminderCardProps {
  reminder: BiometricReminderState;
  hostelRoomNo: string;
  hostelTokenNo: string;
  onToggleEnabled: () => void;
  onMarkCheckedInToday: () => void;
  onTestAlert: () => void;
}

export const BiometricReminderCard: React.FC<BiometricReminderCardProps> = ({
  reminder,
  hostelRoomNo,
  hostelTokenNo,
  onToggleEnabled,
  onMarkCheckedInToday,
  onTestAlert,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [permState, setPermState] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 20000);
    return () => window.clearInterval(timer);
  }, []);

  const todayIso = getLocalIsoDate(now);
  const checkedInToday = reminder.lastCheckedInDate === todayIso;
  const { label: countdownLabel, isPastWindow } = useMemo(
    () => computeCountdownLabel(now, reminder.hour, reminder.minute),
    [now, reminder.hour, reminder.minute]
  );
  const streak = useMemo(
    () => computeStreak(reminder.historyDates, todayIso),
    [reminder.historyDates, todayIso]
  );

  const handleRequestPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermState('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPermState(result);
      if (result === 'granted') {
        sendNativeBiometricNotification(hostelRoomNo, hostelTokenNo);
      }
    } catch {
      // Ignore permission rejection
    }
  };

  return (
    <section
      aria-label="9 PM Hostel Biometric Reminder"
      className={`rounded-2xl border p-5 transition-colors shadow-2xs dark:shadow-none ${
        !checkedInToday && isPastWindow && reminder.enabled
          ? 'bg-[#FEF2F2] dark:bg-[#F87171]/10 border-[#FECACA] dark:border-[#F87171]/40'
          : 'bg-white dark:bg-[#16161C] border-[#E9D5D8] dark:border-white/[0.08]'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
              checkedInToday
                ? 'bg-[#ECFDF5] dark:bg-[#34D399]/15 border-[#A7F3D0] dark:border-[#34D399]/35 text-[#047857] dark:text-[#34D399]'
                : isPastWindow && reminder.enabled
                ? 'bg-[#FEE2E2] dark:bg-[#F87171]/20 border-[#FECACA] dark:border-[#F87171]/40 text-[#B91C1C] dark:text-[#F87171]'
                : 'bg-[#FAF2F3] dark:bg-[#1E1E26] border-[#E9D5D8] dark:border-white/[0.08] text-[#8E0012] dark:text-[#B8A9F5]'
            }`}
          >
            <Fingerprint className="w-5 h-5" />
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                9:00 PM Daily Hostel Biometric Reminder
              </h2>
              {checkedInToday ? (
                <span className="px-2.5 py-0.5 rounded-md bg-[#ECFDF5] dark:bg-[#34D399]/15 border border-[#A7F3D0] dark:border-[#34D399]/30 text-[11px] font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Done Today</span>
                </span>
              ) : isPastWindow && reminder.enabled ? (
                <span className="px-2.5 py-0.5 rounded-md bg-[#DC2626] text-white text-[11px] font-semibold inline-flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" />
                  <span>Pending Check-In</span>
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-md bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.08] font-mono text-[11px] font-semibold text-[#8E0012] dark:text-[#B8A9F5] inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>{countdownLabel}</span>
                </span>
              )}
            </div>

            <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
              Room <span className="font-mono font-semibold">{hostelRoomNo}</span>{' '}
              · Token{' '}
              <span className="font-mono font-semibold">{hostelTokenNo}</span> ·
              Fires every day at{' '}
              <span className="font-mono font-semibold">21:00</span> · Streak{' '}
              <span className="font-mono font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                {streak}d
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!checkedInToday && (
            <button
              type="button"
              onClick={onMarkCheckedInToday}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark Biometric Done</span>
            </button>
          )}

          {permState === 'default' && (
            <button
              type="button"
              onClick={handleRequestPermission}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#8E0012] hover:bg-[#A30016] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Allow Browser Alerts</span>
            </button>
          )}

          <button
            type="button"
            onClick={onTestAlert}
            className="min-h-[38px] px-3 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5 text-[#8E0012] dark:text-[#B8A9F5]" />
            <span>Test 9 PM Alert</span>
          </button>

          <button
            type="button"
            onClick={onToggleEnabled}
            className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              reminder.enabled
                ? 'bg-[#FAF2F3] dark:bg-[#B8A9F5]/14 border-[#8E0012]/35 dark:border-[#B8A9F5]/40 text-[#8E0012] dark:text-[#B8A9F5]'
                : 'bg-white dark:bg-[#0D0D10] border-[#E9D5D8] dark:border-white/[0.1] text-[#6B4C52] dark:text-[#9A9AA6]'
            }`}
          >
            {reminder.enabled ? (
              <>
                <Bell className="w-3.5 h-3.5" />
                <span>9 PM Active</span>
              </>
            ) : (
              <>
                <BellOff className="w-3.5 h-3.5" />
                <span>Paused</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
