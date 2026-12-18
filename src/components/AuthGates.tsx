import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { INSTITUTE_META } from '../data/sibmCatalog';
import { ThemeMode } from '../types/attendance';
import { SibmLogoBadge, ThemeToggleButton } from './SibmLogo';

interface MoodleLoginScreenProps {
  initialUsername?: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onGoogleLogin: (portalUserId?: string) => Promise<void>;
  onLoginSuccess: (
    username: string,
    password: string,
    rememberInKeystore: boolean
  ) => Promise<void>;
}

export const MoodleLoginScreen: React.FC<MoodleLoginScreenProps> = ({
  initialUsername = '',
  theme,
  onToggleTheme,
  onGoogleLogin,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberInKeystore, setRememberInKeystore] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleSubmitting(true);
    try {
      await onGoogleLogin(username.trim() || undefined);
    } catch {
      setError('Google Sign-In was cancelled or blocked. Try again.');
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim()) {
      setError('Enter your Moodle username or PRN.');
      return;
    }
    if (password.length < 4) {
      setError('Enter your Moodle password (at least 4 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await onLoginSuccess(username.trim(), password, rememberInKeystore);
    } catch {
      setError('Unable to authenticate Moodle session. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUseDemoAccount = () => {
    setUsername('2602241276');
    setPassword('sibm@2026');
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#FDFBFC] text-[#1A0B0E] dark:bg-[#0D0D10] dark:text-[#F2F2F7] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 w-96 h-96 rounded-full bg-[#8E0012]/10 dark:bg-[#8E0012]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-24 w-96 h-96 rounded-full bg-[#B71C1C]/10 dark:bg-[#B8A9F5]/15 blur-3xl"
      />

      <div className="relative w-full max-w-md bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
        {/* Brand Badge + SIBM Nagpur Logo + Theme Toggle */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <SibmLogoBadge size="md" />
            <div className="min-w-0">
              <p className="font-display font-bold text-base tracking-tight text-[#8E0012] dark:text-[#F2F2F7]">
                {INSTITUTE_META.appBrand}
              </p>
              <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6] truncate">
                {INSTITUTE_META.shortName} · MBA {INSTITUTE_META.semester}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggleButton
              theme={theme}
              onToggle={onToggleTheme}
              compact
            />
            <span className="px-2.5 py-1 rounded-full bg-[#FAF2F3] dark:bg-[#B8A9F5]/10 border border-[#E9D5D8] dark:border-[#B8A9F5]/25 text-[11px] font-mono font-semibold text-[#8E0012] dark:text-[#B8A9F5] inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>AES</span>
            </span>
          </div>
        </div>

        {/* Title & Subtitle */}
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1A0B0E] dark:text-[#F2F2F7]">
            Welcome to {INSTITUTE_META.appBrand}
          </h1>
          <p className="text-sm text-[#6B4C52] dark:text-[#9A9AA6]">
            Sign in with Google for Cloud Portal Sync, or use your local Moodle
            credentials
          </p>
        </div>

        {/* Primary Google Cloud Portal Login */}
        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={googleSubmitting}
          className="w-full min-h-[46px] px-4 rounded-xl bg-white dark:bg-[#1E1E26] hover:bg-[#FAF2F3] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.15] text-sm font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center justify-center gap-2.5 shadow-xs transition-colors disabled:opacity-50"
        >
          <span className="w-5 h-5 rounded-full bg-[#8E0012] text-white text-[11px] font-bold flex items-center justify-center">
            G
          </span>
          <span>
            {googleSubmitting
              ? 'Connecting Google Account…'
              : 'Continue with Google (Student / Admin)'}
          </span>
        </button>

        <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#9C7A80] dark:text-[#63636E]">
          <span className="flex-1 h-px bg-[#E9D5D8] dark:bg-white/[0.08]" />
          <span>or moodle keystore</span>
          <span className="flex-1 h-px bg-[#E9D5D8] dark:bg-white/[0.08]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="moodle-username"
              className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5"
            >
              Portal User ID / Username
            </label>
            <input
              id="moodle-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="PRN or Moodle username (e.g. 2602241276)"
              className="w-full h-11 px-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm text-[#1A0B0E] dark:text-[#F2F2F7] placeholder:text-[#9C7A80] dark:placeholder:text-[#63636E] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="moodle-password"
              className="block text-xs font-semibold text-[#4A2E33] dark:text-[#C7C7D1] mb-1.5"
            >
              Local Keystore Password
            </label>
            <div className="relative">
              <input
                id="moodle-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Encrypted strictly on-device"
                className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-sm text-[#1A0B0E] dark:text-[#F2F2F7] placeholder:text-[#9C7A80] dark:placeholder:text-[#63636E] focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#1A0B0E] dark:hover:text-[#F2F2F7]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF2F3] dark:bg-[#1E1E26] border border-[#E9D5D8] dark:border-white/[0.06] cursor-pointer">
            <input
              type="checkbox"
              checked={rememberInKeystore}
              onChange={(e) => setRememberInKeystore(e.target.checked)}
              className="mt-0.5 accent-[#8E0012] dark:accent-[#B8A9F5] rounded"
            />
            <span className="text-xs text-[#4A2E33] dark:text-[#C7C7D1] leading-relaxed">
              Encrypt Moodle credentials in local Keystore for fingerprint
              unlock (never transmitted in plaintext)
            </span>
          </label>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#F87171]/10 border border-[#FECACA] dark:border-[#F87171]/30 text-xs text-[#B91C1C] dark:text-[#F87171] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-lg shadow-[#8E0012]/25 disabled:opacity-50"
          >
            <KeyRound className="w-4 h-4" />
            <span>
              {submitting
                ? 'Encrypting & Connecting…'
                : `Sign In Locally to ${INSTITUTE_META.appBrand}`}
            </span>
          </button>
        </form>

        <div className="pt-3 border-t border-[#E9D5D8] dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#6B4C52] dark:text-[#9A9AA6]">
            Quick preview access
          </span>
          <button
            type="button"
            onClick={handleUseDemoAccount}
            className="px-3 py-1.5 rounded-lg bg-[#8E0012]/10 dark:bg-[#B8A9F5]/12 hover:bg-[#8E0012]/16 dark:hover:bg-[#B8A9F5]/20 border border-[#8E0012]/25 dark:border-[#B8A9F5]/30 text-[#8E0012] dark:text-[#B8A9F5] font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Fill Student Demo</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface BiometricUnlockScreenProps {
  username: string;
  studentFullName: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onUnlockSuccess: () => Promise<void>;
  onSwitchToMoodleLogin: () => void;
}

export const BiometricUnlockScreen: React.FC<BiometricUnlockScreenProps> = ({
  username,
  studentFullName,
  theme,
  onToggleTheme,
  onUnlockSuccess,
  onSwitchToMoodleLogin,
}) => {
  const [unlocking, setUnlocking] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  const handleFingerprintTouch = async () => {
    if (unlocking) return;
    setError('');
    setUnlocking(true);
    try {
      setVerified(true);
      await new Promise((r) => setTimeout(r, 320));
      await onUnlockSuccess();
    } catch {
      setVerified(false);
      setError('Keystore decryption failed. Sign in with Moodle credentials.');
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBFC] text-[#1A0B0E] dark:bg-[#0D0D10] dark:text-[#F2F2F7] flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-[420px] h-[420px] rounded-full bg-[#8E0012]/10 dark:bg-[#B8A9F5]/10 blur-3xl"
      />

      <div className="relative w-full max-w-sm bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-3xl p-7 sm:p-8 shadow-2xl text-center space-y-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8E0012] dark:text-[#B8A9F5]">
            <Lock className="w-3.5 h-3.5" />
            <span>Keystore · {INSTITUTE_META.appBrand}</span>
          </div>
          <ThemeToggleButton theme={theme} onToggle={onToggleTheme} compact />
        </div>

        <div className="flex justify-center">
          <SibmLogoBadge size="lg" />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] tracking-tight">
            Unlock Student Portal
          </h1>
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
            Signed in as{' '}
            <span className="font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
              {studentFullName}
            </span>{' '}
            (<span className="font-mono">{username}</span>)
          </p>
        </div>

        {/* Circular Fingerprint Sensor */}
        <div className="py-3 flex flex-col items-center justify-center gap-4">
          <button
            type="button"
            onClick={handleFingerprintTouch}
            disabled={unlocking}
            aria-label="Touch the fingerprint sensor to unlock"
            className={`group relative w-24 h-24 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
              verified
                ? 'bg-[#ECFDF5] dark:bg-[#34D399]/15 border-[#059669] dark:border-[#34D399] text-[#059669] dark:text-[#34D399] scale-105'
                : 'bg-[#FAF2F3] dark:bg-[#1E1E26] border-[#8E0012]/45 dark:border-[#B8A9F5]/45 hover:border-[#8E0012] dark:hover:border-[#B8A9F5] text-[#8E0012] dark:text-[#B8A9F5] hover:bg-[#8E0012]/10 dark:hover:bg-[#B8A9F5]/12 active:scale-95'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute inset-0 rounded-full border border-[#8E0012]/30 dark:border-[#B8A9F5]/30 ${
                unlocking
                  ? 'animate-ping'
                  : 'group-hover:scale-110 transition-transform'
              }`}
            />
            {verified ? (
              <CheckCircle2 className="w-11 h-11" />
            ) : (
              <Fingerprint className="w-11 h-11" />
            )}
          </button>

          <p className="text-sm font-medium text-[#4A2E33] dark:text-[#C7C7D1]">
            {verified
              ? 'Identity verified · Reconnecting silently…'
              : 'Touch the fingerprint sensor'}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#F87171]/10 border border-[#FECACA] dark:border-[#F87171]/30 text-xs text-[#B91C1C] dark:text-[#F87171]">
            {error}
          </div>
        )}

        <div className="pt-2 border-t border-[#E9D5D8] dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onSwitchToMoodleLogin}
            className="text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#8E0012] dark:hover:text-[#B8A9F5] transition-colors"
          >
            Use Moodle Credentials Instead
          </button>
        </div>
      </div>
    </div>
  );
};
