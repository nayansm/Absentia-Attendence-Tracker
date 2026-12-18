import { INSTITUTE_META } from '../data/sibmCatalog';
import { IdCardDisplayOptions, StudentProfile } from '../types/attendance';

const REFERENCE_ID_IMAGE_URL =
  '/assets/aistudio/735b6858-6bf2-4185-bbec-c99c4920b2b6_1ec12b73.png';

let cachedPortraitUrl: string | null = null;

/**
 * Extracts Ayush Maladhri's circular portrait cleanly from the attached reference mockup
 * (1536x1024, portrait circle centered at ~432, 412 with inner radius ~136px).
 */
export async function loadDefaultPortraitDataUrl(): Promise<string> {
  if (cachedPortraitUrl) return cachedPortraitUrl;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 1536;
        const h = img.naturalHeight || 1024;
        const cx = (432 / 1536) * w;
        const cy = (412 / 1024) * h;
        const r = (135 / 1536) * w;

        const outSize = 360;
        const canvas = document.createElement('canvas');
        canvas.width = outSize;
        canvas.height = outSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(REFERENCE_ID_IMAGE_URL);
          return;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(outSize / 2, outSize / 2, outSize / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, outSize, outSize);
        ctx.drawImage(
          img,
          cx - r,
          cy - r,
          r * 2,
          r * 2,
          0,
          0,
          outSize,
          outSize
        );
        ctx.restore();

        cachedPortraitUrl = canvas.toDataURL('image/png');
        resolve(cachedPortraitUrl);
      } catch {
        resolve(REFERENCE_ID_IMAGE_URL);
      }
    };
    img.onerror = () => resolve(REFERENCE_ID_IMAGE_URL);
    img.src = REFERENCE_ID_IMAGE_URL;
  });
}

/**
 * Deterministic scannable Code-128B pattern generator (returns bar widths alternating black/white).
 * Uses standard Code-128B character encodings for ASCII digits/text + start/check/stop symbols.
 */
const CODE128_PATTERNS: number[][] = [
  [2, 1, 2, 2, 2, 2], [2, 2, 2, 1, 2, 2], [2, 2, 2, 2, 2, 1], [1, 2, 1, 2, 2, 3],
  [1, 2, 1, 3, 2, 2], [1, 3, 1, 2, 2, 2], [1, 2, 2, 2, 1, 3], [1, 2, 2, 3, 1, 2],
  [1, 3, 2, 2, 1, 2], [2, 2, 1, 2, 1, 3], [2, 2, 1, 3, 1, 2], [2, 3, 1, 2, 1, 2],
  [1, 1, 2, 2, 3, 2], [1, 2, 2, 1, 3, 2], [1, 2, 2, 2, 3, 1], [1, 1, 3, 2, 2, 2],
  [1, 2, 3, 1, 2, 2], [1, 2, 3, 2, 2, 1], [2, 2, 3, 2, 1, 1], [2, 2, 1, 1, 3, 2],
  [2, 2, 1, 2, 3, 1], [2, 1, 3, 2, 1, 2], [2, 2, 3, 1, 1, 2], [3, 1, 2, 1, 3, 1],
  [3, 1, 1, 2, 2, 2], [3, 2, 1, 1, 2, 2], [3, 2, 1, 2, 2, 1], [3, 1, 2, 2, 1, 2],
  [3, 2, 2, 1, 1, 2], [3, 2, 2, 2, 1, 1], [2, 1, 2, 1, 2, 3], [2, 1, 2, 3, 2, 1],
  [2, 3, 2, 1, 2, 1], [1, 1, 1, 3, 2, 3], [1, 3, 1, 1, 2, 3], [1, 3, 1, 3, 2, 1],
  [1, 1, 2, 3, 1, 3], [1, 3, 2, 1, 1, 3], [1, 3, 2, 3, 1, 1], [2, 1, 1, 3, 1, 3],
  [2, 3, 1, 1, 1, 3], [2, 3, 1, 3, 1, 1], [1, 1, 2, 1, 3, 3], [1, 1, 2, 3, 3, 1],
  [1, 3, 2, 1, 3, 1], [1, 1, 3, 1, 2, 3], [1, 1, 3, 3, 2, 1], [1, 3, 3, 1, 2, 1],
  [3, 1, 3, 1, 2, 1], [2, 1, 1, 3, 3, 1], [2, 3, 1, 1, 3, 1], [2, 1, 3, 1, 1, 3],
  [2, 1, 3, 3, 1, 1], [2, 1, 3, 1, 3, 1], [3, 1, 1, 1, 2, 3], [3, 1, 1, 3, 2, 1],
  [3, 3, 1, 1, 2, 1], [3, 1, 2, 1, 1, 3], [3, 1, 2, 3, 1, 1], [3, 3, 2, 1, 1, 1],
  [3, 1, 4, 1, 1, 1], [2, 2, 1, 4, 1, 1], [4, 3, 1, 1, 1, 1], [1, 1, 1, 2, 2, 4],
  [1, 1, 1, 4, 2, 2], [1, 2, 1, 1, 2, 4], [1, 2, 1, 4, 2, 1], [1, 4, 1, 1, 2, 2],
  [1, 4, 1, 2, 2, 1], [1, 1, 2, 2, 1, 4], [1, 1, 2, 4, 1, 2], [1, 2, 2, 1, 1, 4],
  [1, 2, 2, 4, 1, 1], [1, 4, 2, 1, 1, 2], [1, 4, 2, 2, 1, 1], [2, 4, 1, 2, 1, 1],
  [2, 2, 1, 1, 1, 4], [4, 1, 3, 1, 1, 1], [2, 4, 1, 1, 1, 2], [1, 3, 4, 1, 1, 1],
  [1, 1, 1, 2, 4, 2], [1, 2, 1, 1, 4, 2], [1, 2, 1, 2, 4, 1], [1, 1, 4, 2, 1, 2],
  [1, 2, 4, 1, 1, 2], [1, 2, 4, 2, 1, 1], [4, 1, 1, 2, 1, 2], [4, 2, 1, 1, 1, 2],
  [4, 2, 1, 2, 1, 1], [2, 1, 2, 1, 4, 1], [2, 1, 4, 1, 2, 1], [4, 1, 2, 1, 2, 1],
  [1, 1, 1, 1, 4, 3], [1, 1, 1, 3, 4, 1], [1, 3, 1, 1, 4, 1], [1, 1, 4, 1, 1, 3],
  [1, 1, 4, 3, 1, 1], [4, 1, 1, 1, 1, 3], [4, 1, 1, 3, 1, 1], [1, 1, 3, 1, 4, 1],
  [1, 1, 4, 1, 3, 1], [3, 1, 1, 1, 4, 1], [4, 1, 1, 1, 3, 1], [2, 1, 1, 4, 1, 2],
  [2, 1, 1, 2, 1, 4], [2, 1, 1, 2, 3, 2], [2, 3, 3, 1, 1, 1, 2],
];

export function encodeCode128Bars(value: string): {
  bars: { x: number; w: number }[];
  totalWidth: number;
} {
  const sanitized = (value || '2602241276').replace(/[^\x20-\x7E]/g, '');
  const codes: number[] = [104]; // Start Code B
  let checksum = 104;

  for (let i = 0; i < sanitized.length; i++) {
    const code = Math.max(0, Math.min(95, sanitized.charCodeAt(i) - 32));
    codes.push(code);
    checksum += code * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop symbol

  const bars: { x: number; w: number }[] = [];
  let cursor = 0;

  for (const symbol of codes) {
    const pattern = CODE128_PATTERNS[symbol] || CODE128_PATTERNS[0];
    for (let idx = 0; idx < pattern.length; idx++) {
      const width = pattern[idx];
      if (idx % 2 === 0) {
        bars.push({ x: cursor, w: width });
      }
      cursor += width;
    }
  }

  return { bars, totalWidth: cursor };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSymbiosisEmblemOnCanvas(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer globe outline
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();

  // Meridians & latitudes
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 22, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(22, 0);
  ctx.moveTo(-19, -11);
  ctx.lineTo(19, -11);
  ctx.moveTo(-19, 11);
  ctx.lineTo(19, 11);
  ctx.stroke();

  // S-ribbon swoosh across globe
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-26, -24);
  ctx.lineTo(-26, -4);
  ctx.quadraticCurveTo(-4, -2, 8, 8);
  ctx.lineTo(26, 8);
  ctx.lineTo(26, 24);
  ctx.lineTo(12, 24);
  ctx.quadraticCurveTo(-4, 8, -26, 6);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function renderFrontCardToCanvas(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number,
  profile: StudentProfile,
  options: IdCardDisplayOptions,
  portraitImg: HTMLImageElement | null
) {
  ctx.save();
  drawRoundedRectPath(ctx, ox, oy, w, h, 36);
  ctx.clip();

  // White card surface
  ctx.fillStyle = '#F8F8FA';
  ctx.fillRect(ox, oy, w, h);

  // Soft rose secondary curve edge behind crimson header
  ctx.fillStyle = '#E58A94';
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(ox + w, oy);
  ctx.lineTo(ox + w, oy + h * 0.425);
  ctx.quadraticCurveTo(ox + w * 0.5, oy + h * 0.21, ox, oy + h * 0.425);
  ctx.closePath();
  ctx.fill();

  // Deep crimson main curved wave header
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h * 0.4);
  grad.addColorStop(0, '#8E0012');
  grad.addColorStop(1, '#B71C1C');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(ox + w, oy);
  ctx.lineTo(ox + w, oy + h * 0.4);
  ctx.quadraticCurveTo(ox + w * 0.5, oy + h * 0.175, ox, oy + h * 0.4);
  ctx.closePath();
  ctx.fill();

  // Symbiosis emblem + Devanagari motto
  drawSymbiosisEmblemOnCanvas(ctx, ox + 104, oy + 96, 1.85, '#FFFFFF');
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('वसुधैव कुटुम्बकम्', ox + 104, oy + 162);

  // Vertical divider
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(ox + 194, oy + 46, 2.5, 118);

  // Title text
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.font = '700 31px "Outfit", sans-serif';
  ctx.fillText('SYMBOSIS', ox + 218, oy + 76);
  ctx.fillText('INSTITUTE OF', ox + 218, oy + 112);
  ctx.fillText('BUSINESS MANAGEMENT', ox + 218, oy + 148);

  // Campus address line
  ctx.textAlign = 'center';
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  const addrLines = options.useAlternateCampusAddress
    ? [
        'Gat No. 167, 168, 169, Village Mauje Wathoda/Bhandewadi,',
        'Nagpur 440008, Maharashtra, India. Phone(s): 0712-61924001/03/05',
      ]
    : [
        'Gate No,3,4,5 Wathoda, Nagpur 440008,',
        'Maharashtra, India. | Phone: 0712-61924001/03/05',
      ];
  ctx.fillText(addrLines[0], ox + w / 2, oy + 206);
  ctx.fillText(addrLines[1], ox + w / 2, oy + 230);

  // Circular portrait frame overlapping wave
  const pcx = ox + w / 2;
  const pcy = oy + h * 0.405;
  const outerR = 148;

  ctx.beginPath();
  ctx.arc(pcx, pcy, outerR + 10, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(pcx, pcy, outerR + 4, 0, Math.PI * 2);
  ctx.strokeStyle = '#9A0316';
  ctx.lineWidth = 6;
  ctx.stroke();

  if (portraitImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pcx, pcy, outerR - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(
      portraitImg,
      pcx - (outerR - 2),
      pcy - (outerR - 2),
      (outerR - 2) * 2,
      (outerR - 2) * 2
    );
    ctx.restore();
  }

  // Name & Programme
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9A0316';
  ctx.font = '700 40px "Outfit", sans-serif';
  ctx.fillText(profile.fullName.toUpperCase(), ox + w / 2, oy + 695);

  ctx.fillStyle = '#111827';
  ctx.font = '700 32px "Outfit", sans-serif';
  ctx.fillText(profile.programme.toUpperCase(), ox + w / 2, oy + 738);

  // Thin crimson divider
  ctx.fillStyle = '#9A0316';
  ctx.fillRect(ox + 68, oy + 762, w - 136, 2.5);

  // Batch / DOB / PRN
  ctx.textAlign = 'left';
  ctx.fillStyle = '#111827';
  const rows: [string, string][] = [
    ['Batch', profile.batch],
    ['Date of Birth', profile.dob],
    ['PRN', profile.prn],
  ];
  let rowY = oy + 812;
  for (const [label, val] of rows) {
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(label, ox + 78, rowY);
    ctx.fillText(':', ox + 306, rowY);
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(val, ox + 340, rowY);
    rowY += 50;
  }

  // Bottom-left curved corner wave
  ctx.fillStyle = '#E58A94';
  ctx.beginPath();
  ctx.moveTo(ox, oy + h - 225);
  ctx.quadraticCurveTo(ox + 45, oy + h - 75, ox + 285, oy + h);
  ctx.lineTo(ox, oy + h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#9A0316';
  ctx.beginPath();
  ctx.moveTo(ox, oy + h - 180);
  ctx.quadraticCurveTo(ox + 35, oy + h - 55, ox + 235, oy + h);
  ctx.lineTo(ox, oy + h);
  ctx.closePath();
  ctx.fill();

  // Blue ink handwritten signatures
  ctx.strokeStyle = '#1D3C8E';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Left signature
  ctx.beginPath();
  ctx.moveTo(ox + 150, oy + 990);
  ctx.bezierCurveTo(ox + 135, oy + 935, ox + 178, oy + 930, ox + 168, oy + 986);
  ctx.bezierCurveTo(ox + 195, oy + 968, ox + 215, oy + 995, ox + 245, oy + 962);
  ctx.stroke();

  // Right signature
  ctx.beginPath();
  ctx.moveTo(ox + 495, oy + 992);
  ctx.bezierCurveTo(ox + 475, oy + 932, ox + 530, oy + 926, ox + 515, oy + 988);
  ctx.bezierCurveTo(ox + 545, oy + 964, ox + 565, oy + 994, ox + 595, oy + 964);
  ctx.stroke();

  // Signature lines & labels
  ctx.fillStyle = '#9A0316';
  ctx.fillRect(ox + 84, oy + 1004, 210, 2);
  ctx.fillRect(ox + 440, oy + 1004, 210, 2);

  ctx.textAlign = 'center';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Director', ox + 189, oy + 1042);
  ctx.fillText('Sign. of Student', ox + 545, oy + 1042);

  ctx.restore();

  // Outer subtle border
  ctx.save();
  drawRoundedRectPath(ctx, ox, oy, w, h, 36);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function renderBackCardToCanvas(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number,
  profile: StudentProfile,
  options: IdCardDisplayOptions
) {
  ctx.save();
  drawRoundedRectPath(ctx, ox, oy, w, h, 36);
  ctx.clip();

  ctx.fillStyle = '#F8F8FA';
  ctx.fillRect(ox, oy, w, h);

  // Top-right curved crimson + rose wave
  ctx.fillStyle = '#E58A94';
  ctx.beginPath();
  ctx.moveTo(ox + w - 275, oy);
  ctx.quadraticCurveTo(ox + w - 75, oy + 55, ox + w, oy + 230);
  ctx.lineTo(ox + w, oy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#9A0316';
  ctx.beginPath();
  ctx.moveTo(ox + w - 210, oy);
  ctx.quadraticCurveTo(ox + w - 55, oy + 40, ox + w, oy + 185);
  ctx.lineTo(ox + w, oy);
  ctx.closePath();
  ctx.fill();

  // Header emblem & institute title
  drawSymbiosisEmblemOnCanvas(ctx, ox + 104, oy + 100, 1.8, '#9A0316');
  ctx.fillStyle = '#9A0316';
  ctx.textAlign = 'center';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('वसुधैव कुटुम्बकम्', ox + 104, oy + 166);

  ctx.fillRect(ox + 194, oy + 52, 2.5, 118);

  ctx.textAlign = 'left';
  ctx.font = '700 28px "Outfit", sans-serif';
  ctx.fillText('SYMBOSIS INSTITUTE', ox + 216, oy + 106);
  ctx.fillText('OF BUSINESS MANAGEMENT', ox + 216, oy + 142);

  // Details list
  let cursorY = oy + 258;
  const drawDetailRow = (labelLines: string[], value: string) => {
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'left';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    labelLines.forEach((line, i) => {
      ctx.fillText(line, ox + 58, cursorY + i * 34);
    });
    const midOffset = labelLines.length > 1 ? 16 : 0;
    ctx.fillText(':', ox + 332, cursorY + midOffset);
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(value, ox + 368, cursorY + midOffset);
    cursorY += labelLines.length > 1 ? 94 : 62;
  };

  drawDetailRow(['Blood Group'], profile.bloodGroup);
  drawDetailRow(['Emergency', 'Contact No.'], profile.emergencyContact);
  if (options.showPersonalFields) {
    drawDetailRow(['Favourite Colour'], profile.favouriteColour);
    drawDetailRow(['Hobby'], profile.hobby);
  }

  // Optional Hostel Card
  if (options.showHostelBlock) {
    const hx = ox + 46;
    const hy = cursorY + 8;
    const hw = w - 92;
    const hh = 216;

    ctx.save();
    drawRoundedRectPath(ctx, hx, hy, hw, hh, 24);
    ctx.clip();

    ctx.fillStyle = '#FADBD8';
    ctx.fillRect(hx, hy, hw, hh);

    ctx.fillStyle = '#9A0316';
    ctx.fillRect(hx, hy, hw, 68);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '700 32px "Outfit", sans-serif';
    ctx.fillText('HOSTEL', hx + hw / 2, hy + 46);

    // Center crimson divider
    ctx.fillStyle = '#9A0316';
    ctx.fillRect(hx + hw / 2 - 1.5, hy + 86, 3, 110);

    ctx.fillStyle = '#111827';
    ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Token No.', hx + hw * 0.25, hy + 124);
    ctx.fillText('Room No.', hx + hw * 0.75, hy + 124);

    ctx.font = '700 42px "Outfit", sans-serif';
    ctx.fillText(profile.hostelTokenNo, hx + hw * 0.25, hy + 178);
    ctx.fillText(profile.hostelRoomNo, hx + hw * 0.75, hy + 178);
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, hx, hy, hw, hh, 24);
    ctx.strokeStyle = '#F2B8B5';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    cursorY = hy + hh + 38;
  } else {
    cursorY += 36;
  }

  // Full-width scannable 1D Code-128B barcode from PRN
  const { bars, totalWidth } = encodeCode128Bars(profile.prn);
  const bx = ox + 58;
  const bw = w - 116;
  const bh = options.showExtendedFooter ? 86 : 114;
  const by = Math.min(cursorY, oy + h - (options.showExtendedFooter ? 275 : 195));
  const unitW = bw / totalWidth;

  ctx.fillStyle = '#0B0B0E';
  for (const bar of bars) {
    ctx.fillRect(bx + bar.x * unitW, by, Math.max(1, bar.w * unitW), bh);
  }

  // Optional extended footer
  if (options.showExtendedFooter) {
    const fy = by + bh + 28;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#374151';
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Address: ${profile.address.slice(0, 56)}`, ox + 58, fy);
    ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `Return to: Wathoda, Nagpur – 440008 · ${INSTITUTE_META.website}`,
      ox + 58,
      fy + 26
    );
    ctx.fillStyle = '#9A0316';
    ctx.font = '700 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Rs. 500/- will be Charged for New Card.', ox + 58, fy + 54);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111827';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Sign. of Campus Administration', ox + w - 58, fy + 54);
  }

  // Bottom-left ribbon wave
  ctx.fillStyle = '#E58A94';
  ctx.beginPath();
  ctx.moveTo(ox, oy + h - 220);
  ctx.quadraticCurveTo(ox + 60, oy + h - 65, ox + 350, oy + h);
  ctx.lineTo(ox, oy + h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#9A0316';
  ctx.beginPath();
  ctx.moveTo(ox, oy + h - 175);
  ctx.quadraticCurveTo(ox + 45, oy + h - 50, ox + 275, oy + h);
  ctx.lineTo(ox, oy + h);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, ox, oy, w, h, 36);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

export async function exportIdCardPng(
  mode: 'front' | 'back' | 'both',
  profile: StudentProfile,
  options: IdCardDisplayOptions
): Promise<Blob | null> {
  const cardW = 750;
  const cardH = 1190; // Exact CR-80 portrait 53.98 : 85.6 ratio
  const pad = 44;
  const gap = 48;

  const totalW = mode === 'both' ? pad * 2 + cardW * 2 + gap : pad * 2 + cardW;
  const totalH = pad * 2 + cardH;

  const canvas = document.createElement('canvas');
  canvas.width = totalW;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0D0D10';
  ctx.fillRect(0, 0, totalW, totalH);

  let portraitImg: HTMLImageElement | null = null;
  if (mode === 'front' || mode === 'both') {
    const portraitSrc =
      profile.customAvatarDataUrl || (await loadDefaultPortraitDataUrl());
    portraitImg = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = portraitSrc;
    });
  }

  if (mode === 'front') {
    renderFrontCardToCanvas(ctx, pad, pad, cardW, cardH, profile, options, portraitImg);
  } else if (mode === 'back') {
    renderBackCardToCanvas(ctx, pad, pad, cardW, cardH, profile, options);
  } else {
    renderFrontCardToCanvas(ctx, pad, pad, cardW, cardH, profile, options, portraitImg);
    renderBackCardToCanvas(
      ctx,
      pad + cardW + gap,
      pad,
      cardW,
      cardH,
      profile,
      options
    );
  }

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}
