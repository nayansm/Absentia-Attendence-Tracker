import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CreditCard,
  GraduationCap,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { INSTITUTE_META } from '../data/sibmCatalog';
import { StudentProfile } from '../types/attendance';
import { loadDefaultPortraitDataUrl } from '../utils/idCardExporter';
import { resizeSquareAvatarDataUrl } from '../utils/imageUtils';
import { SibmEmblemSvg } from './SibmLogo';

interface StudentProfileCardProps {
  profile: StudentProfile;
  selectedCourseCount: number;
  onOpenIdCard: () => void;
  onUpdateAvatar: (customAvatarDataUrl?: string) => void;
}

export const StudentProfileCard: React.FC<StudentProfileCardProps> = ({
  profile,
  selectedCourseCount,
  onOpenIdCard,
  onUpdateAvatar,
}) => {
  const [portraitUrl, setPortraitUrl] = useState<string>(
    profile.customAvatarDataUrl || ''
  );
  const [uploading, setUploading] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    if (profile.customAvatarDataUrl) {
      setPortraitUrl(profile.customAvatarDataUrl);
      return;
    }
    loadDefaultPortraitDataUrl().then((url) => {
      if (active) setPortraitUrl(url);
    });
    return () => {
      active = false;
    };
  }, [profile.customAvatarDataUrl]);

  const handlePhotoSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await resizeSquareAvatarDataUrl(file, 360);
      onUpdateAvatar(dataUrl);
    } catch {
      // Ignore unreadable image
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 3.5).toFixed(2)),
      ry: Number((px * 4).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <section
      aria-label="Student Profile Card"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 180ms ease-out',
      }}
      className="relative overflow-hidden bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-xs dark:shadow-xl will-change-transform"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          {/* Interactive Circular Student Portrait with Photo Change */}
          <div className="relative shrink-0 group">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-0.5 bg-gradient-to-br from-[#8E0012] to-[#B71C1C] dark:to-[#FDA4AF] shadow-md">
              <div className="w-full h-full rounded-full overflow-hidden bg-[#FAF2F3] dark:bg-[#1E1E26] flex items-center justify-center">
                {portraitUrl ? (
                  <img
                    src={portraitUrl}
                    alt={profile.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <GraduationCap className="w-8 h-8 text-[#8E0012] dark:text-[#B8A9F5]" />
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              title="Change profile photo"
              aria-label="Change profile photo"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#8E0012] hover:bg-[#A30016] text-white border-2 border-white dark:border-[#16161C] flex items-center justify-center shadow-md transition-transform hover:scale-105 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoSelected}
              className="hidden"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white dark:text-[#FDA4AF] bg-[#8E0012] dark:bg-[#8E0012]/35 border border-[#8E0012] dark:border-[#B71C1C]/45 px-2.5 py-0.5 rounded-md inline-flex items-center gap-1.5">
                <SibmEmblemSvg className="w-3.5 h-3.5" color="currentColor" />
                <span>{INSTITUTE_META.shortName}</span>
              </span>
              <span className="text-xs font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
                PRN {profile.prn}
              </span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7] tracking-tight truncate">
              {profile.fullName}
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A2E33] dark:text-[#C7C7D1]">
              <span className="font-semibold text-[#8E0012] dark:text-[#F2F2F7]">
                {profile.programme}
              </span>
              <span
                aria-hidden="true"
                className="text-[#C7AEB3] dark:text-[#63636E]"
              >
                ·
              </span>
              <span>Batch {profile.batch}</span>
              <span
                aria-hidden="true"
                className="text-[#C7AEB3] dark:text-[#63636E]"
              >
                ·
              </span>
              <span className="font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
                {selectedCourseCount} Enrolled Courses
              </span>
            </div>
          </div>
        </div>

        {/* CGPA Badge + Photo Change + ID Card Trigger */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="px-4 py-2 rounded-xl bg-[#ECFDF5] dark:bg-[#34D399]/12 border border-[#A7F3D0] dark:border-[#34D399]/30 flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#065F46] dark:text-[#C7C7D1]">
              CGPA
            </span>
            <span className="font-mono text-sm font-bold text-[#047857] dark:text-[#34D399] tabular-nums">
              {profile.cgpa}
            </span>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-semibold text-[#1A0B0E] dark:text-[#F2F2F7] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#8E0012] dark:text-[#B8A9F5]" />
            <span>{uploading ? 'Updating…' : 'Change Photo'}</span>
          </button>

          {profile.customAvatarDataUrl && (
            <button
              type="button"
              onClick={() => onUpdateAvatar(undefined)}
              title="Restore default portrait"
              className="min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] hover:border-[#8E0012]/40 text-xs font-semibold text-[#6B4C52] dark:text-[#9A9AA6] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Default</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenIdCard}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-[#8E0012]/25 transition-all cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>ID Card</span>
          </button>
        </div>
      </div>

      {/* Hosteler + Verification Line */}
      <div className="mt-4 pt-3 border-t border-[#F3E8EA] dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399]" />
          <span>
            Verified Student Profile · Hostel Token {profile.hostelTokenNo} ·
            Room {profile.hostelRoomNo}
          </span>
        </span>
        <span className="font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
          DOB {profile.dob} · Blood {profile.bloodGroup}
        </span>
      </div>
    </section>
  );
};
