import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Coffee,
  Cookie,
  FlipHorizontal2,
  ImagePlus,
  Loader2,
  Moon,
  Pencil,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Utensils,
} from 'lucide-react';
import {
  MessDayKey,
  MessDayMeals,
  MessMealSlot,
  WeeklyMessMenu,
} from '../types/attendance';
import { prepareMenuImageForUpload } from '../utils/imageUtils';
import {
  createDefaultMessMenu,
  formatCachedTimestamp,
  MESS_DAYS,
} from '../utils/storage';

interface MessMenuPageProps {
  messMenu: WeeklyMessMenu;
  offlineMode: boolean;
  onUpdateMessMenu: (next: WeeklyMessMenu) => void;
}

interface MealThemeConfig {
  slot: MessMealSlot;
  label: string;
  timing: string;
  icon: React.ComponentType<{ className?: string }>;
  headerGrad: string;
  surfaceGrad: string;
  borderClass: string;
  bottomBevel: string;
  accentText: string;
  dotColor: string;
  backAccentBtn: string;
}

const PRIMARY_3D_MEALS: MealThemeConfig[] = [
  {
    slot: 'breakfast',
    label: 'Breakfast',
    timing: '07:30 – 09:30',
    icon: Coffee,
    headerGrad: 'from-[#F59E0B] via-[#F97316] to-[#EA580C]',
    surfaceGrad:
      'bg-gradient-to-br from-[#FFFDF7] via-[#FFF6E0] to-[#FFECC2] dark:from-[#261B0B] dark:via-[#1F1609] dark:to-[#171107]',
    borderClass: 'border-[#FCD34D] dark:border-[#F59E0B]/35',
    bottomBevel: 'border-b-[5px] border-b-[#D97706] dark:border-b-[#B45309]',
    accentText: 'text-[#B45309] dark:text-[#FBBF24]',
    dotColor: 'bg-[#F59E0B]',
    backAccentBtn: 'bg-[#D97706] hover:bg-[#B45309] text-white',
  },
  {
    slot: 'lunch',
    label: 'Lunch',
    timing: '12:30 – 14:30',
    icon: Sun,
    headerGrad: 'from-[#10B981] via-[#059669] to-[#0D9488]',
    surfaceGrad:
      'bg-gradient-to-br from-[#F4FEFA] via-[#E6FBF2] to-[#D1F7E7] dark:from-[#0A2219] dark:via-[#081C14] dark:to-[#071510]',
    borderClass: 'border-[#6EE7B7] dark:border-[#10B981]/35',
    bottomBevel: 'border-b-[5px] border-b-[#059669] dark:border-b-[#047857]',
    accentText: 'text-[#047857] dark:text-[#34D399]',
    dotColor: 'bg-[#10B981]',
    backAccentBtn: 'bg-[#059669] hover:bg-[#047857] text-white',
  },
  {
    slot: 'dinner',
    label: 'Dinner',
    timing: '20:00 – 22:00',
    icon: Moon,
    headerGrad: 'from-[#E11D48] via-[#B71C1C] to-[#8E0012]',
    surfaceGrad:
      'bg-gradient-to-br from-[#FFF8F9] via-[#FFEBF0] to-[#FCDCE3] dark:from-[#260D14] dark:via-[#1E0A10] dark:to-[#16080C]',
    borderClass: 'border-[#FDA4AF] dark:border-[#F43F5E]/35',
    bottomBevel: 'border-b-[5px] border-b-[#9F1239] dark:border-b-[#8E0012]',
    accentText: 'text-[#9F1239] dark:text-[#FDA4AF]',
    dotColor: 'bg-[#E11D48]',
    backAccentBtn: 'bg-[#8E0012] hover:bg-[#A30016] text-white',
  },
];

export function getTodayMessDay(): MessDayKey {
  const jsDay = new Date().getDay();
  const map: Record<number, MessDayKey> = {
    1: 'Monday',
    2: 'Tuesday',
    3: 'Wednesday',
    4: 'Thursday',
    5: 'Friday',
    6: 'Saturday',
    0: 'Sunday',
  };
  return map[jsDay] || 'Monday';
}

export function hasAnyMessMeals(menu: WeeklyMessMenu): boolean {
  return MESS_DAYS.some((day) => {
    const d = menu.days[day];
    return Boolean(
      d.breakfast.trim() || d.lunch.trim() || d.snacks.trim() || d.dinner.trim()
    );
  });
}

function splitMenuDishes(raw: string): string[] {
  return raw
    .split(/,|\n|•|\|/)
    .map((item) => item.trim())
    .filter(Boolean);
}

interface Meal3DCardProps {
  day: MessDayKey;
  meal: MealThemeConfig;
  value: string;
  editable?: boolean;
  onChange?: (nextValue: string) => void;
  onQuickOpen?: () => void;
}

const Meal3DCard: React.FC<Meal3DCardProps> = ({
  day,
  meal,
  value,
  editable = true,
  onChange,
  onQuickOpen,
}) => {
  const Icon = meal.icon;
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const dishes = useMemo(() => splitMenuDishes(value), [value]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || flipped) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 10).toFixed(2)),
      ry: Number((px * 12).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const toggleFlip = () => {
    if (!editable) {
      onQuickOpen?.();
      return;
    }
    setTilt({ rx: 0, ry: 0 });
    setFlipped((prev) => !prev);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="perspective-1400 h-[236px]"
    >
      <div
        style={
          !flipped
            ? {
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }
            : undefined
        }
        className={`relative w-full h-full preserve-3d transition-transform duration-500 ease-out ${
          flipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* Front Face: Crisp Colourful 3D Meal Card */}
        <div
          className={`absolute inset-0 backface-hidden rounded-2xl border ${meal.borderClass} ${meal.bottomBevel} ${meal.surfaceGrad} shadow-[0_12px_24px_-10px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_26px_-10px_rgba(0,0,0,0.55)] overflow-hidden flex flex-col`}
        >
          {/* Colourful Gradient Header Strip */}
          <div
            className={`bg-gradient-to-r ${meal.headerGrad} px-4 py-3 text-white flex items-center justify-between gap-2 shrink-0`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 shadow-xs">
                <Icon className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold leading-tight truncate">
                  {meal.label}
                </p>
                <p className="font-mono text-[10px] text-white/90 tabular-nums">
                  {meal.timing}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={toggleFlip}
              title={editable ? `Edit ${day} ${meal.label}` : 'Open Mess Menu'}
              className="min-h-[30px] px-2.5 rounded-lg bg-white/20 hover:bg-white/30 border border-white/25 text-[11px] font-semibold text-white inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
            >
              {editable ? (
                <>
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </>
              ) : (
                <>
                  <FlipHorizontal2 className="w-3 h-3" />
                  <span>Menu</span>
                </>
              )}
            </button>
          </div>

          {/* Crisp Dish List Body */}
          <div className="flex-1 p-4 overflow-y-auto flex flex-col justify-between gap-2">
            {dishes.length > 0 ? (
              <ul className="space-y-1.5">
                {dishes.map((dish, idx) => (
                  <li
                    key={`${dish}-${idx}`}
                    className="flex items-start gap-2 text-xs font-medium text-[#1A0B0E] dark:text-[#F2F2F7] leading-snug"
                  >
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full ${meal.dotColor} mt-1.5 shrink-0`}
                    />
                    <span>{dish}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center gap-2">
                <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
                  No {meal.label.toLowerCase()} items added for {day}
                </p>
                {editable && (
                  <button
                    type="button"
                    onClick={toggleFlip}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold ${meal.backAccentBtn} cursor-pointer`}
                  >
                    Add Dishes
                  </button>
                )}
              </div>
            )}

            <div className="pt-1 flex items-center justify-between text-[10px] font-mono text-[#6B4C52] dark:text-[#9A9AA6]">
              <span>{day}</span>
              <span className={meal.accentText}>
                {dishes.length > 0
                  ? `${dishes.length} ${dishes.length === 1 ? 'item' : 'items'}`
                  : 'Empty'}
              </span>
            </div>
          </div>
        </div>

        {/* Back Face: Interactive Quick-Edit Surface */}
        {editable && (
          <div
            className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border ${meal.borderClass} ${meal.bottomBevel} bg-white dark:bg-[#16161C] shadow-xl overflow-hidden flex flex-col`}
          >
            <div
              className={`bg-gradient-to-r ${meal.headerGrad} px-4 py-2.5 text-white flex items-center justify-between gap-2 shrink-0`}
            >
              <span className="font-display text-xs font-bold truncate">
                Edit {day} · {meal.label}
              </span>
              <button
                type="button"
                onClick={toggleFlip}
                className="min-h-[28px] px-2.5 rounded-lg bg-white text-[#1A0B0E] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3" />
                <span>Done</span>
              </button>
            </div>

            <div className="flex-1 p-3.5 flex flex-col gap-2">
              <label className="text-[11px] font-semibold text-[#4A2E33] dark:text-[#C7C7D1]">
                Comma-separated dishes ({meal.timing})
              </label>
              <textarea
                value={value}
                onChange={(e) => onChange?.(e.target.value)}
                placeholder={`Enter ${day} ${meal.label.toLowerCase()} dishes…`}
                className="flex-1 w-full p-2.5 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7] resize-none focus:outline-none focus:border-[#8E0012] dark:focus:border-[#B8A9F5]"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const TodayMessSummaryCard: React.FC<{
  messMenu: WeeklyMessMenu;
  onOpenMessMenu: () => void;
}> = ({ messMenu, onOpenMessMenu }) => {
  const today = getTodayMessDay();
  const todayMeals = messMenu.days[today];
  const hasMenu = hasAnyMessMeals(messMenu);

  return (
    <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-2xs dark:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8E0012] to-[#B71C1C] text-white flex items-center justify-center shadow-sm">
            <Utensils className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
              Today&apos;s Mess Menu · {today}
            </h2>
            <p className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
              {hasMenu
                ? `${messMenu.weekLabel}${
                    messMenu.updatedAtIso
                      ? ` · Saved ${formatCachedTimestamp(messMenu.updatedAtIso)}`
                      : ''
                  }`
                : 'Upload your weekly mess image menu to view colourful 3D daily cards'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenMessMenu}
          className="min-h-[36px] px-3.5 rounded-xl bg-[#FAF2F3] hover:bg-[#F3E4E7] dark:bg-[#1E1E26] dark:hover:bg-white/[0.08] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-semibold text-[#8E0012] dark:text-[#B8A9F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ImagePlus className="w-3.5 h-3.5" />
          <span>{hasMenu ? 'Open Full Week' : 'Upload Menu Image'}</span>
        </button>
      </div>

      {hasMenu ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PRIMARY_3D_MEALS.map((meal) => (
              <Meal3DCard
                key={meal.slot}
                day={today}
                meal={meal}
                value={todayMeals[meal.slot]}
                editable={false}
                onQuickOpen={onOpenMessMenu}
              />
            ))}
          </div>

          {todayMeals.snacks.trim() && (
            <div className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#F5F3FF] to-[#EDE9FE] dark:from-[#1B132B] dark:to-[#150F22] border border-[#DDD6FE] dark:border-[#8B5CF6]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#6D28D9] dark:text-[#C4B5FD]">
                <Cookie className="w-3.5 h-3.5" />
                <span>Evening Snacks (17:00 – 18:00):</span>
              </span>
              <span className="text-[#1A0B0E] dark:text-[#F2F2F7] font-medium">
                {todayMeals.snacks}
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-[#FAF2F3]/70 dark:bg-[#0D0D10] border border-dashed border-[#E9D5D8] dark:border-white/[0.12] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
            No weekly mess menu uploaded yet. Snap or upload a photo of the SIBM
            Nagpur hostel mess timetable to view colourful day-wise 3D cards for
            Breakfast, Lunch, and Dinner.
          </p>
          <button
            type="button"
            onClick={onOpenMessMenu}
            className="min-h-[36px] px-4 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            Set Up Mess Menu
          </button>
        </div>
      )}
    </section>
  );
};

export const MessMenuPage: React.FC<MessMenuPageProps> = ({
  messMenu,
  offlineMode,
  onUpdateMessMenu,
}) => {
  const todayDay = getTodayMessDay();
  const [selectedDay, setSelectedDay] = useState<'ALL' | MessDayKey>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [pendingPreview, setPendingPreview] = useState<string>(
    messMenu.sourceImageDataUrl || ''
  );
  const [pendingBase64, setPendingBase64] = useState<string>('');
  const [pendingMime, setPendingMime] = useState<string>('image/jpeg');
  const [pendingFilename, setPendingFilename] = useState<string>(
    messMenu.sourceImageName || ''
  );
  const [extracting, setExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectImageFile = async (file: File) => {
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const prepared = await prepareMenuImageForUpload(file, 1600);
      setPendingBase64(prepared.base64);
      setPendingMime(prepared.mimeType);
      setPendingPreview(prepared.previewDataUrl);
      setPendingFilename(file.name);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to read selected image.'
      );
    }
  };

  const handleExtractFromImage = async () => {
    if (offlineMode) {
      setErrorMsg(
        'Offline simulation mode is active. Switch to Offline-Ready in the top bar to parse a new image.'
      );
      return;
    }

    const base64ToSend =
      pendingBase64 ||
      (pendingPreview.startsWith('data:')
        ? pendingPreview.replace(/^data:[^;]+;base64,/, '')
        : '');

    if (!base64ToSend) {
      setErrorMsg('Upload a weekly mess menu image first.');
      return;
    }

    setExtracting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/parse-mess-menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64ToSend,
          mimeType: pendingMime,
        }),
      });

      const payload = (await res.json()) as {
        error?: string;
        weekLabel?: string;
        days?: Record<MessDayKey, MessDayMeals>;
      };

      if (!res.ok) {
        throw new Error(
          payload.error || `Failed to extract menu (HTTP ${res.status}).`
        );
      }

      if (!payload.days) {
        throw new Error('Menu extraction returned no day schedule.');
      }

      const nextMenu: WeeklyMessMenu = {
        weekLabel: payload.weekLabel?.trim() || 'Weekly Mess Menu',
        updatedAtIso: new Date().toISOString(),
        sourceImageName: pendingFilename || 'uploaded-menu.jpg',
        sourceImageDataUrl: pendingPreview,
        days: { ...createDefaultMessMenu().days, ...payload.days },
      };

      onUpdateMessMenu(nextMenu);
      setSuccessMsg(
        'Weekly mess menu extracted and saved locally for offline viewing.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to extract mess menu.'
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleCellChange = (
    day: MessDayKey,
    slot: MessMealSlot,
    value: string
  ) => {
    onUpdateMessMenu({
      ...messMenu,
      updatedAtIso: new Date().toISOString(),
      days: {
        ...messMenu.days,
        [day]: {
          ...messMenu.days[day],
          [slot]: value,
        },
      },
    });
  };

  const handleClearMenu = () => {
    onUpdateMessMenu(createDefaultMessMenu());
    setPendingBase64('');
    setPendingPreview('');
    setPendingFilename('');
    setSuccessMsg('Weekly mess menu cleared.');
    setErrorMsg('');
  };

  const visibleDays = useMemo(() => {
    const base = selectedDay === 'ALL' ? MESS_DAYS : [selectedDay];
    const query = searchTerm.trim().toLowerCase();
    if (!query) return base;
    return base.filter((day) => {
      const meals = messMenu.days[day];
      return (
        day.toLowerCase().includes(query) ||
        meals.breakfast.toLowerCase().includes(query) ||
        meals.lunch.toLowerCase().includes(query) ||
        meals.snacks.toLowerCase().includes(query) ||
        meals.dinner.toLowerCase().includes(query)
      );
    });
  }, [selectedDay, searchTerm, messMenu.days]);

  const hasMeals = hasAnyMessMeals(messMenu);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
            Weekly Hostel Mess Menu
          </h1>
          <p className="text-xs sm:text-sm text-[#6B4C52] dark:text-[#9A9AA6] mt-0.5">
            Upload your weekly mess timetable image and browse day-wise 3D
            Breakfast, Lunch &amp; Dinner cards offline
          </p>
        </div>

        {hasMeals && (
          <button
            type="button"
            onClick={handleClearMenu}
            className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#16161C] border border-[#FECACA] dark:border-[#F87171]/30 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Menu</span>
          </button>
        )}
      </div>

      {/* Image Upload & AI Extraction Panel */}
      <section className="bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-2xs dark:shadow-none">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-5 items-start">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8E0012] dark:text-[#B8A9F5]" />
              <h2 className="font-display text-base font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                Scan Weekly Menu from Image
              </h2>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleSelectImageFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className="p-6 rounded-2xl bg-[#FAF2F3]/75 dark:bg-[#0D0D10] border-2 border-dashed border-[#E9D5D8] dark:border-white/[0.14] hover:border-[#8E0012] dark:hover:border-[#B8A9F5] transition-colors text-center cursor-pointer space-y-2"
            >
              <ImagePlus className="w-8 h-8 text-[#8E0012] dark:text-[#B8A9F5] mx-auto" />
              <p className="text-sm font-semibold text-[#1A0B0E] dark:text-[#F2F2F7]">
                {pendingFilename
                  ? `Selected: ${pendingFilename}`
                  : 'Drop weekly mess timetable image here, or click to browse'}
              </p>
              <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
                Supports PNG, JPG, and WEBP photos or WhatsApp menu screenshots
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleSelectImageFile(file);
                e.target.value = '';
              }}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExtractFromImage}
                disabled={extracting || !pendingPreview}
                className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-[#8E0012] to-[#B71C1C] hover:from-[#A30016] hover:to-[#C62828] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-45 shadow-md shadow-[#8E0012]/20 cursor-pointer"
              >
                {extracting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Reading Weekly Schedule…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Extract Weekly Menu</span>
                  </>
                )}
              </button>

              <div className="flex-1 min-w-[180px]">
                <input
                  type="text"
                  value={messMenu.weekLabel}
                  onChange={(e) =>
                    onUpdateMessMenu({
                      ...messMenu,
                      weekLabel: e.target.value,
                    })
                  }
                  placeholder="Week label (e.g. Week of Dec 14)"
                  aria-label="Mess menu week label"
                  className="w-full h-[42px] px-3.5 rounded-xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.1] text-xs font-medium text-[#1A0B0E] dark:text-[#F2F2F7]"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-[#FEF2F2] dark:bg-[#F87171]/12 border border-[#FECACA] dark:border-[#F87171]/35 text-xs text-[#B91C1C] dark:text-[#FCA5A5] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3.5 rounded-xl bg-[#ECFDF5] dark:bg-[#34D399]/12 border border-[#A7F3D0] dark:border-[#34D399]/35 text-xs text-[#047857] dark:text-[#34D399] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#FAF2F3] dark:bg-[#0D0D10] border border-[#E9D5D8] dark:border-white/[0.08] p-3 min-h-[190px] flex items-center justify-center overflow-hidden">
            {pendingPreview ? (
              <img
                src={pendingPreview}
                alt="Uploaded weekly mess menu preview"
                className="max-h-56 w-full object-contain rounded-xl"
              />
            ) : (
              <div className="text-center space-y-1.5 py-6">
                <CalendarDays className="w-7 h-7 text-[#9C7A80] dark:text-[#63636E] mx-auto" />
                <p className="text-xs text-[#6B4C52] dark:text-[#9A9AA6]">
                  Menu image preview will appear here
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Filter + Day Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] overflow-x-auto">
          {(['ALL', ...MESS_DAYS] as const).map((day) => {
            const active = selectedDay === day;
            const isToday = day === todayDay;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#8E0012] dark:bg-[#B8A9F5] text-white dark:text-[#0D0D10]'
                    : 'text-[#6B4C52] dark:text-[#9A9AA6] hover:text-[#1A0B0E] dark:hover:text-[#F2F2F7]'
                }`}
              >
                {day === 'ALL' ? 'Full Week' : day.slice(0, 3)}
                {isToday ? ' · Today' : ''}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-[#9C7A80] dark:text-[#63636E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search dish (e.g. Paneer, Poha)…"
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#16161C] border border-[#E9D5D8] dark:border-white/[0.08] text-xs text-[#1A0B0E] dark:text-[#F2F2F7]"
          />
        </div>
      </div>

      {/* Day-Wise Crisp & Colourful 3D Breakfast · Lunch · Dinner Cards */}
      <div className="space-y-6">
        {visibleDays.map((day) => {
          const isToday = day === todayDay;
          const meals = messMenu.days[day];
          return (
            <section
              key={day}
              className={`rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors ${
                isToday
                  ? 'bg-white dark:bg-[#16161C] border-[#8E0012] dark:border-[#B8A9F5] shadow-md'
                  : 'bg-white dark:bg-[#16161C] border-[#E9D5D8] dark:border-white/[0.08] shadow-2xs dark:shadow-none'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F3E8EA] dark:border-white/[0.06]">
                <div className="flex items-center gap-2.5">
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[#1A0B0E] dark:text-[#F2F2F7]">
                    {day}
                  </h3>
                  {isToday && (
                    <span className="px-2.5 py-0.5 rounded-md bg-[#8E0012] dark:bg-[#B8A9F5] text-white dark:text-[#0D0D10] text-[10px] font-bold uppercase tracking-wider">
                      Today
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-[#6B4C52] dark:text-[#9A9AA6]">
                  Hover for 3D tilt · Tap Edit on any card to flip &amp; update
                </span>
              </div>

              {/* 3 Crisp Colourful 3D Cards: Breakfast, Lunch, Dinner */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PRIMARY_3D_MEALS.map((meal) => (
                  <Meal3DCard
                    key={meal.slot}
                    day={day}
                    meal={meal}
                    value={meals[meal.slot]}
                    editable
                    onChange={(nextVal) =>
                      handleCellChange(day, meal.slot, nextVal)
                    }
                  />
                ))}
              </div>

              {/* Optional Editable Evening Snacks Bar */}
              <div className="rounded-xl bg-gradient-to-r from-[#F5F3FF] to-[#EDE9FE] dark:from-[#1B132B] dark:to-[#150F22] border border-[#DDD6FE] dark:border-[#8B5CF6]/30 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D28D9] dark:text-[#C4B5FD] shrink-0">
                  <Cookie className="w-3.5 h-3.5" />
                  <span>Evening Snacks (17:00 – 18:00)</span>
                </span>
                <input
                  type="text"
                  value={meals.snacks}
                  onChange={(e) =>
                    handleCellChange(day, 'snacks', e.target.value)
                  }
                  placeholder={`Add ${day} evening snacks / tea items…`}
                  aria-label={`${day} evening snacks`}
                  className="flex-1 h-8 px-3 rounded-lg bg-white/85 dark:bg-[#0D0D10]/85 border border-[#DDD6FE] dark:border-white/[0.1] text-xs text-[#1A0B0E] dark:text-[#F2F2F7] focus:outline-none focus:border-[#7C3AED] dark:focus:border-[#C4B5FD]"
                />
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
