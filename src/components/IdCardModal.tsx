import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  FlipHorizontal2,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { INSTITUTE_META } from '../data/sibmCatalog';
import { IdCardDisplayOptions, StudentProfile } from '../types/attendance';
import {
  encodeCode128Bars,
  exportIdCardPng,
  loadDefaultPortraitDataUrl,
} from '../utils/idCardExporter';
import { resizeSquareAvatarDataUrl } from '../utils/imageUtils';

interface IdCardModalProps {
  profile: StudentProfile;
  options: IdCardDisplayOptions;
  onUpdateOptions: (patch: Partial<IdCardDisplayOptions>) => void;
  onChangeAvatar?: (customAvatarDataUrl?: string) => void;
  onClose: () => void;
}

type CardViewMode = 'front' | 'back' | 'both';

const SymbiosisCrestSvg: React.FC<{ color: string; className?: string }> = ({
  color,
  className = 'w-11 h-11',
}) => (
  <svg
    viewBox="-30 -30 60 60"
    className={className}
    aria-label="Symbiosis Emblem"
  >
    <circle
      cx="0"
      cy="0"
      r="22"
      fill="none"
      stroke={color}
      strokeWidth="2.4"
    />
    <ellipse
      cx="0"
      cy="0"
      rx="11"
      ry="22"
      fill="none"
      stroke={color}
      strokeWidth="1.6"
    />
    <line
      x1="-22"
      y1="0"
      x2="22"
      y2="0"
      stroke={color}
      strokeWidth="1.5"
    />
    <line
      x1="-19"
      y1="-11"
      x2="19"
      y2="-11"
      stroke={color}
      strokeWidth="1.5"
    />
    <line
      x1="-19"
      y1="11"
      x2="19"
      y2="11"
      stroke={color}
      strokeWidth="1.5"
    />
    <path
      d="M-26,-24 L-26,-4 Q-4,-2 8,8 L26,8 L26,24 L12,24 Q-4,8 -26,6 Z"
      fill={color}
    />
  </svg>
);

const BarcodeSvg: React.FC<{ value: string; height?: number }> = ({
  value,
  height = 54,
}) => {
  const { bars, totalWidth } = useMemo(
    () => encodeCode128Bars(value),
    [value]
  );
  return (
    <svg
      viewBox={`0 0 ${totalWidth} ${height}`}
      preserveAspectRatio="none"
      className="w-full"
      style={{ height }}
      aria-label={`PRN Barcode ${value}`}
    >
      {bars.map((bar, idx) => (
        <rect
          key={idx}
          x={bar.x}
          y={0}
          width={bar.w}
          height={height}
          fill="#0B0B0E"
        />
      ))}
    </svg>
  );
};

interface CardFaceProps {
  profile: StudentProfile;
  options: IdCardDisplayOptions;
  portraitUrl: string;
}

const IdCardFrontFace: React.FC<CardFaceProps> = ({
  profile,
  options,
  portraitUrl,
}) => {
  const campusAddressLine1 = options.useAlternateCampusAddress
    ? 'Gat No. 167, 168, 169, Village Mauje Wathoda/Bhandewadi,'
    : 'Gate No,3,4,5 Wathoda, Nagpur 440008,';
  const campusAddressLine2 = options.useAlternateCampusAddress
    ? 'Nagpur 440008, Maharashtra, India. Phone(s): 0712-61924001/03/05'
    : 'Maharashtra, India. | Phone: 0712-61924001/03/05';

  return (
    <div className="relative w-full h-full rounded-[20px] bg-[#F8F8FA] text-[#111827] overflow-hidden shadow-2xl border border-black/15 flex flex-col justify-between select-none">
      {/* Top Curved Wave SVG */}
      <svg
        viewBox="0 0 360 235"
        preserveAspectRatio="none"
        className="absolute top-0 left-0 w-full h-[43%] pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sibmWaveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8E0012" />
            <stop offset="100%" stopColor="#B71C1C" />
          </linearGradient>
        </defs>
        <path
          d="M0,0 L360,0 L360,224 Q180,104 0,224 Z"
          fill="#E58A94"
        />
        <path
          d="M0,0 L360,0 L360,210 Q180,86 0,210 Z"
          fill="url(#sibmWaveGrad)"
        />
      </svg>

      {/* Top Institute Branding */}
      <div className="relative z-10 px-4 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="flex flex-col items-center shrink-0">
            <SymbiosisCrestSvg color="#FFFFFF" className="w-10 h-10" />
            <span className="text-[8.5px] font-semibold text-white tracking-tight mt-0.5">
              वसुधैव कुटुम्बकम्
            </span>
          </div>

          <div className="w-[1.5px] h-12 bg-white/85 shrink-0" />

          <div className="font-display text-white font-bold leading-[1.12] tracking-tight text-[13.5px] sm:text-[14.5px] uppercase">
            <p>SYMBOSIS</p>
            <p>INSTITUTE OF</p>
            <p>BUSINESS MANAGEMENT</p>
          </div>
        </div>

        <div className="mt-2 text-center text-white/95 text-[8.2px] sm:text-[8.6px] leading-[1.3] font-medium">
          <p>{campusAddressLine1}</p>
          <p>{campusAddressLine2}</p>
        </div>
      </div>

      {/* Circular Student Portrait Overlapping Wave */}
      <div className="relative z-10 flex justify-center -mt-1">
        <div className="w-[126px] h-[126px] sm:w-[136px] sm:h-[136px] rounded-full p-[3px] bg-white shadow-md">
          <div className="w-full h-full rounded-full p-[2.5px] bg-[#9A0316]">
            <div className="w-full h-full rounded-full overflow-hidden bg-white">
              {portraitUrl ? (
                <img
                  src={portraitUrl}
                  alt={profile.fullName}
                  className="w-full h-full object-cover"
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Name, Programme & Key Details */}
      <div className="relative z-10 px-6 text-center -mt-1">
        <h3 className="font-display text-[18px] sm:text-[19px] font-bold text-[#9A0316] tracking-wide uppercase leading-tight">
          {profile.fullName}
        </h3>
        <p className="font-display text-[14px] font-bold text-[#111827] mt-0.5 uppercase">
          {profile.programme}
        </p>

        <div className="h-[1.5px] bg-[#9A0316]/85 my-2.5" />

        <div className="text-left text-[12px] sm:text-[12.5px] space-y-1.5 px-1">
          <div className="grid grid-cols-[96px_10px_1fr] items-center">
            <span className="font-medium text-[#1F2937]">Batch</span>
            <span className="text-[#1F2937]">:</span>
            <span className="font-semibold text-[#111827] font-mono tabular-nums">
              {profile.batch}
            </span>
          </div>
          <div className="grid grid-cols-[96px_10px_1fr] items-center">
            <span className="font-medium text-[#1F2937]">Date of Birth</span>
            <span className="text-[#1F2937]">:</span>
            <span className="font-semibold text-[#111827] font-mono tabular-nums">
              {profile.dob}
            </span>
          </div>
          <div className="grid grid-cols-[96px_10px_1fr] items-center">
            <span className="font-medium text-[#1F2937]">PRN</span>
            <span className="text-[#1F2937]">:</span>
            <span className="font-semibold text-[#111827] font-mono tabular-nums">
              {profile.prn}
            </span>
          </div>
        </div>
      </div>

      {/* Signatures & Bottom-Left Wave */}
      <div className="relative z-10 px-6 pb-5 pt-2 flex items-end justify-between gap-4">
        <div className="w-[42%] flex flex-col items-center">
          <svg
            viewBox="0 0 110 38"
            className="w-20 h-7 -mb-1"
            aria-hidden="true"
          >
            <path
              d="M28,32 C22,12 42,10 36,30 C46,24 56,33 74,18"
              fill="none"
              stroke="#1D3C8E"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="w-full h-[1.2px] bg-[#9A0316]" />
          <span className="text-[11px] font-semibold text-[#9A0316] mt-1">
            Director
          </span>
        </div>

        <div className="w-[46%] flex flex-col items-center">
          <svg
            viewBox="0 0 110 38"
            className="w-20 h-7 -mb-1"
            aria-hidden="true"
          >
            <path
              d="M26,33 C18,12 44,10 36,31 C48,22 58,32 76,18"
              fill="none"
              stroke="#1D3C8E"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="w-full h-[1.2px] bg-[#9A0316]" />
          <span className="text-[11px] font-semibold text-[#9A0316] mt-1">
            Sign. of Student
          </span>
        </div>
      </div>

      {/* Bottom-left curved ribbon accent */}
      <svg
        viewBox="0 0 160 110"
        className="absolute bottom-0 left-0 w-[38%] h-[19%] pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0,0 Q26,72 156,110 L0,110 Z" fill="#E58A94" />
        <path d="M0,22 Q20,80 128,110 L0,110 Z" fill="#9A0316" />
      </svg>
    </div>
  );
};

const IdCardBackFace: React.FC<{
  profile: StudentProfile;
  options: IdCardDisplayOptions;
}> = ({ profile, options }) => {
  return (
    <div className="relative w-full h-full rounded-[20px] bg-[#F8F8FA] text-[#111827] overflow-hidden shadow-2xl border border-black/15 flex flex-col justify-between px-5 py-5 select-none">
      {/* Top-Right Ribbon Wave */}
      <svg
        viewBox="0 0 160 120"
        className="absolute top-0 right-0 w-[40%] h-[20%] pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M22,0 Q118,26 160,118 L160,0 Z" fill="#E58A94" />
        <path d="M52,0 Q128,20 160,94 L160,0 Z" fill="#9A0316" />
      </svg>

      {/* Top Crimson Institute Header */}
      <div className="relative z-10 flex items-center gap-2.5 pt-1 pr-6">
        <div className="flex flex-col items-center shrink-0">
          <SymbiosisCrestSvg color="#9A0316" className="w-10 h-10" />
          <span className="text-[8.5px] font-semibold text-[#9A0316] tracking-tight mt-0.5">
            वसुधैव कुटुम्बकम्
          </span>
        </div>

        <div className="w-[1.5px] h-12 bg-[#9A0316] shrink-0" />

        <div className="font-display text-[#9A0316] font-bold leading-[1.16] tracking-tight text-[11.5px] sm:text-[12.5px] uppercase">
          <p>SYMBOSIS INSTITUTE</p>
          <p>OF BUSINESS MANAGEMENT</p>
        </div>
      </div>

      {/* Key Info Rows */}
      <div className="relative z-10 space-y-2.5 text-[12.5px] sm:text-[13px] pt-2">
        <div className="grid grid-cols-[120px_10px_1fr] items-center">
          <span className="font-medium text-[#1F2937]">Blood Group</span>
          <span>:</span>
          <span className="font-semibold text-[#111827]">
            {profile.bloodGroup}
          </span>
        </div>

        <div className="grid grid-cols-[120px_10px_1fr] items-center">
          <span className="font-medium text-[#1F2937] leading-tight">
            Emergency
            <br />
            Contact No.
          </span>
          <span>:</span>
          <span className="font-semibold text-[#111827] font-mono tabular-nums">
            {profile.emergencyContact}
          </span>
        </div>

        {options.showPersonalFields && (
          <>
            <div className="grid grid-cols-[120px_10px_1fr] items-center">
              <span className="font-medium text-[#1F2937]">
                Favourite Colour
              </span>
              <span>:</span>
              <span className="font-semibold text-[#111827]">
                {profile.favouriteColour}
              </span>
            </div>

            <div className="grid grid-cols-[120px_10px_1fr] items-center">
              <span className="font-medium text-[#1F2937]">Hobby</span>
              <span>:</span>
              <span className="font-semibold text-[#111827]">
                {profile.hobby}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Optional HOSTEL Box */}
      {options.showHostelBlock && (
        <div className="relative z-10 rounded-xl overflow-hidden border border-[#F2B8B5] bg-[#FADBD8] shadow-2xs">
          <div className="bg-[#9A0316] text-white text-center py-1.5 font-display font-bold text-[14px] tracking-widest uppercase">
            HOSTEL
          </div>
          <div className="grid grid-cols-2 py-2.5 relative">
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#9A0316]"
            />
            <div className="text-center">
              <p className="text-[11px] font-medium text-[#1F2937]">
                Token No.
              </p>
              <p className="font-display text-[19px] font-bold text-[#111827] font-mono tabular-nums leading-tight mt-0.5">
                {profile.hostelTokenNo}
              </p>
            </div>
            <div className="text-center">
              <p className="text-[11px] font-medium text-[#1F2937]">
                Room No.
              </p>
              <p className="font-display text-[19px] font-bold text-[#111827] font-mono tabular-nums leading-tight mt-0.5">
                {profile.hostelRoomNo}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Full-Width Scannable Barcode */}
      <div className="relative z-10 pt-1">
        <BarcodeSvg
          value={profile.prn}
          height={options.showExtendedFooter ? 42 : 52}
        />
      </div>

      {/* Optional Extended Footer */}
      {options.showExtendedFooter && (
        <div className="relative z-10 text-[8.2px] leading-snug text-[#374151] space-y-0.5 pt-1 border-t border-black/10">
          <p className="truncate">
            <span className="font-semibold text-[#111827]">Address:</span>{' '}
            {profile.address}
          </p>
          <p>
            Return: Wathoda, Nagpur – 440008 · {INSTITUTE_META.website}
          </p>
          <div className="flex items-center justify-between pt-0.5">
            <span className="font-bold text-[#9A0316]">
              Rs. 500/- will be Charged for New Card.
            </span>
            <span className="font-semibold text-[#111827]">
              Sign. of Campus Admin
            </span>
          </div>
        </div>
      )}

      {/* Bottom-Left Ribbon Wave */}
      <svg
        viewBox="0 0 180 110"
        className="absolute bottom-0 left-0 w-[46%] h-[19%] pointer-events-none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0,0 Q32,74 176,110 L0,110 Z" fill="#E58A94" />
        <path d="M0,24 Q24,82 140,110 L0,110 Z" fill="#9A0316" />
      </svg>
    </div>
  );
};

export const IdCardModal: React.FC<IdCardModalProps> = ({
  profile,
  options,
  onUpdateOptions,
  onChangeAvatar,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<CardViewMode>('front');
  const [flipped, setFlipped] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [portraitUrl, setPortraitUrl] = useState<string>(
    profile.customAvatarDataUrl || ''
  );
  const [notice, setNotice] = useState('');
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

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

  const activeExportSide: CardViewMode =
    viewMode === 'both' ? 'both' : flipped ? 'back' : 'front';

  const handleSelectMode = (nextMode: CardViewMode) => {
    setViewMode(nextMode);
    if (nextMode === 'front') setFlipped(false);
    if (nextMode === 'back') setFlipped(true);
  };

  const handleTapFlip = () => {
    if (viewMode === 'both') return;
    const nextFlipped = !flipped;
    setFlipped(nextFlipped);
    setViewMode(nextFlipped ? 'back' : 'front');
  };

  const handleDownloadPng = async () => {
    const blob = await exportIdCardPng(activeExportSide, profile, options);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SIBM_ID_${profile.prn}_${activeExportSide}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    setNotice(
      `Saved ${
        activeExportSide === 'both'
          ? 'Front + Back'
          : activeExportSide.toUpperCase()
      } CR-80 PNG.`
    );
    setTimeout(() => setNotice(''), 2500);
  };

  const handleShare = async () => {
    const blob = await exportIdCardPng(activeExportSide, profile, options);
    const summaryText = `${profile.fullName} · ${profile.programme} (${profile.batch}) · PRN ${profile.prn} · ${INSTITUTE_META.institute}`;
    if (blob && navigator.share) {
      try {
        const file = new File(
          [blob],
          `SIBM_ID_${profile.prn}_${activeExportSide}.png`,
          { type: 'image/png' }
        );
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${profile.fullName} — SIBM Digital ID Card`,
            text: summaryText,
            files: [file],
          });
          return;
        }
        await navigator.share({
          title: `${profile.fullName} — SIBM Digital ID Card`,
          text: summaryText,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(summaryText);
      setNotice('Student ID details copied to clipboard.');
      setTimeout(() => setNotice(''), 2500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07070A]/92 backdrop-blur-md flex flex-col justify-between p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Digital Student ID Card"
    >
      {/* Top Toolbar */}
      <div className="max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#B8A9F5]">
            CR-80 Portrait · 53.98 mm × 85.6 mm
          </p>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#F2F2F7]">
            Digital Student ID Card
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onChangeAvatar && (
            <>
              <button
                type="button"
                onClick={() => avatarFileInputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#16161C] border border-white/[0.1] hover:border-white/25 text-xs font-semibold text-[#F2F2F7] inline-flex items-center gap-1.5 transition-colors"
              >
                <Camera className="w-4 h-4 text-[#FDA4AF]" />
                <span>Photo</span>
              </button>
              <input
                ref={avatarFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const dataUrl = await resizeSquareAvatarDataUrl(file, 360);
                    onChangeAvatar(dataUrl);
                    setNotice('ID photo updated.');
                    setTimeout(() => setNotice(''), 2500);
                  } catch {
                    // Ignore unreadable file
                  } finally {
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
            </>
          )}

          <button
            type="button"
            onClick={() => setOptionsOpen((prev) => !prev)}
            className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              optionsOpen
                ? 'bg-[#B8A9F5]/20 border-[#B8A9F5] text-[#B8A9F5]'
                : 'bg-[#16161C] border-white/[0.1] text-[#F2F2F7] hover:border-white/25'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Options</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#16161C] border border-white/[0.1] hover:border-white/25 text-xs font-semibold text-[#F2F2F7] inline-flex items-center gap-1.5 transition-colors"
          >
            <Share2 className="w-4 h-4 text-[#B8A9F5]" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="min-h-[40px] px-3.5 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close ID Card"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[#16161C] border border-white/[0.1] hover:border-white/25 text-[#F2F2F7] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {notice && (
        <div className="max-w-md mx-auto mt-2 px-4 py-2 rounded-full bg-[#34D399]/15 border border-[#34D399]/35 text-xs font-semibold text-[#34D399] inline-flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* Optional Display / Export Toggles Panel */}
      {optionsOpen && (
        <div className="max-w-3xl w-full mx-auto mt-3 bg-[#16161C] border border-white/[0.1] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {(
            [
              {
                key: 'showHostelBlock',
                label: 'Show Hostel Block (Token & Room)',
              },
              {
                key: 'showPersonalFields',
                label: 'Show Favourite Colour & Hobby',
              },
              {
                key: 'useAlternateCampusAddress',
                label: 'Use Gat No. 167/168/169 Campus Address',
              },
              {
                key: 'showExtendedFooter',
                label: 'Show Extended Back Footer & Fee Note',
              },
            ] as const
          ).map((item) => {
            const active = options[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onUpdateOptions({ [item.key]: !active })}
                className={`p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                  active
                    ? 'bg-[#B8A9F5]/12 border-[#B8A9F5]/40 text-[#F2F2F7]'
                    : 'bg-[#0D0D10] border-white/[0.08] text-[#9A9AA6]'
                }`}
              >
                <span className="font-medium">{item.label}</span>
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                    active
                      ? 'bg-[#B8A9F5] border-[#B8A9F5] text-[#0D0D10]'
                      : 'border-white/20'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Card Stage */}
      <div className="flex-1 flex flex-col items-center justify-center py-5">
        {viewMode === 'both' ? (
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <div className="w-[300px] sm:w-[325px] aspect-[5398/8560]">
              <IdCardFrontFace
                profile={profile}
                options={options}
                portraitUrl={portraitUrl}
              />
            </div>
            <div className="w-[300px] sm:w-[325px] aspect-[5398/8560]">
              <IdCardBackFace profile={profile} options={options} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div
              onClick={handleTapFlip}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTapFlip();
                }
              }}
              aria-label="Tap card to flip between front and back"
              className="perspective-1400 w-[310px] sm:w-[348px] aspect-[5398/8560] cursor-pointer focus:outline-none"
            >
              <div
                className={`relative w-full h-full preserve-3d transition-transform duration-700 ease-out ${
                  flipped ? 'rotate-y-180' : ''
                }`}
              >
                <div className="absolute inset-0 backface-hidden">
                  <IdCardFrontFace
                    profile={profile}
                    options={options}
                    portraitUrl={portraitUrl}
                  />
                </div>
                <div className="absolute inset-0 backface-hidden rotate-y-180">
                  <IdCardBackFace profile={profile} options={options} />
                </div>
              </div>
            </div>

            <p className="text-xs text-[#9A9AA6] inline-flex items-center gap-1.5">
              <FlipHorizontal2 className="w-3.5 h-3.5 text-[#B8A9F5]" />
              <span>Tap ID card to flip 3D view</span>
            </p>
          </div>
        )}
      </div>

      {/* Bottom Segmented Pill Switcher */}
      <div className="flex justify-center pb-2">
        <div
          role="tablist"
          aria-label="ID card view switcher"
          className="inline-flex items-center gap-1 p-1.5 rounded-full bg-[#16161C] border border-white/[0.1] shadow-xl"
        >
          {(
            [
              { id: 'front', label: 'Front' },
              { id: 'back', label: 'Back' },
              { id: 'both', label: 'Front + Back' },
            ] as const
          ).map((tab) => {
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectMode(tab.id)}
                className={`min-h-[38px] px-4 sm:px-5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#8E0012] to-[#B71C1C] text-white shadow-md'
                    : 'text-[#9A9AA6] hover:text-[#F2F2F7]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
