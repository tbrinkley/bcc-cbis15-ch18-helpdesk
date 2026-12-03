import { COMPTIA_SEVEN_STEPS, COURSE_META, TICKET_LEVELS } from '../data/curriculum';
import type { CertificateRecord } from '../types';
import { formatDateOnly, formatDateTimeReadable, formatDurationHMS } from './sessionTimer';

export interface RenderedCertificatePng {
  blob: Blob;
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
}

interface TextRun {
  text: string;
  bold?: boolean;
}

const LOGICAL_W = 1080;
const SCALE = 2; // 2160px wide retina-crisp PNG
const OUTER_PAD = 12;
const FRAME_W = LOGICAL_W - OUTER_PAD * 2; // 1056
const BEZEL_T = 5;
const NAVY_RIM_T = 3;
const SHEET_X = OUTER_PAD + BEZEL_T + NAVY_RIM_T; // 20
const SHEET_W = FRAME_W - (BEZEL_T + NAVY_RIM_T) * 2; // 1040

const FONT_DISPLAY = '"Cinzel", Georgia, "Times New Roman", serif';
const FONT_SERIF = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const FONT_SANS = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const FONT_SCRIPT = '"Great Vibes", "Pinyon Script", "Brush Script MT", cursive';

function sanitizeFileName(name: string): string {
  const cleaned = (name || 'Student')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || 'Student';
}

/**
 * Ensures all Google Fonts used on the ornate diploma are loaded (including glyph subsets
 * for the exact student name) before drawing to HTML5 Canvas.
 */
async function ensureCertificateFontsLoaded(studentName: string): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  const safeName = studentName || 'BCC Student';
  const requests = [
    document.fonts.load('700 28px "Cinzel"', 'BARSTOW COMMUNITY COLLEGE'),
    document.fonts.load('800 34px "Cinzel"', 'Certificate of Network Troubleshooting Mastery BCC'),
    document.fonts.load('italic 600 20px "Cormorant Garamond"', 'This Official Credential Is Proudly Conferred'),
    document.fonts.load('600 18px "Cormorant Garamond"', 'Information Networking'),
    document.fonts.load('700 18px "Cormorant Garamond"', 'Barstow Community College'),
    document.fonts.load('400 52px "Great Vibes"', 'Wesley Frogge Timothy Brinkley'),
    document.fonts.load('900 54px "Inter"', safeName),
    document.fonts.load('800 54px "Inter"', safeName),
    document.fonts.load('700 16px "Inter"', 'Step 1234567890'),
    document.fonts.load('500 14px "Inter"', 'Growth tips and descriptions'),
    document.fonts.load('700 24px "JetBrains Mono"', 'BCC-CBIS15-0123456789./'),
  ];

  await Promise.race([
    Promise.allSettled(requests).then(() => document.fonts.ready),
    new Promise<void>((resolve) => setTimeout(resolve, 4500)),
  ]);
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function measureTrackedText(ctx: CanvasRenderingContext2D, text: string, letterSpacing: number): number {
  if (!text) return 0;
  if (letterSpacing === 0) return ctx.measureText(text).width;
  let width = 0;
  for (let i = 0; i < text.length; i++) {
    width += ctx.measureText(text[i]).width;
    if (i < text.length - 1) width += letterSpacing;
  }
  return width;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number,
  align: 'left' | 'center' | 'right' = 'left'
): void {
  if (!text) return;
  if (letterSpacing === 0) {
    ctx.save();
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    ctx.restore();
    return;
  }

  const totalW = measureTrackedText(ctx, text, letterSpacing);
  let cursorX = x;
  if (align === 'center') cursorX = x - totalW / 2;
  else if (align === 'right') cursorX = x - totalW;

  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacing;
  }
  ctx.restore();
}

function wrapPlainText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

interface WrappedRunSegment {
  text: string;
  bold: boolean;
  width: number;
}

function wrapStyledRuns(
  ctx: CanvasRenderingContext2D,
  runs: TextRun[],
  maxWidth: number,
  regularFont: string,
  boldFont: string
): WrappedRunSegment[][] {
  const tokens: Array<{ text: string; bold: boolean }> = [];
  for (const run of runs) {
    const parts = run.text.split(/(\s+)/);
    for (const part of parts) {
      if (part.length > 0) tokens.push({ text: part, bold: Boolean(run.bold) });
    }
  }

  const lines: WrappedRunSegment[][] = [];
  let currentLine: WrappedRunSegment[] = [];
  let currentW = 0;

  for (const tok of tokens) {
    const isSpace = /^\s+$/.test(tok.text);
    if (isSpace && currentLine.length === 0) continue;

    ctx.font = tok.bold ? boldFont : regularFont;
    const w = ctx.measureText(tok.text).width;

    if (!isSpace && currentLine.length > 0 && currentW + w > maxWidth) {
      // Trim trailing whitespace from previous line
      while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].text)) {
        currentLine.pop();
      }
      lines.push(currentLine);
      currentLine = [{ text: tok.text, bold: tok.bold, width: w }];
      currentW = w;
    } else {
      currentLine.push({ text: tok.text, bold: tok.bold, width: w });
      currentW += w;
    }
  }

  if (currentLine.length > 0) {
    while (currentLine.length > 0 && /^\s+$/.test(currentLine[currentLine.length - 1].text)) {
      currentLine.pop();
    }
    if (currentLine.length > 0) lines.push(currentLine);
  }

  return lines;
}

/**
 * Draws one of the 4 Baroque gold-foil corner flourishes using the exact SVG vector geometry.
 */
function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  corner: 'tl' | 'tr' | 'bl' | 'br'
): void {
  const s = size / 84;
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.scale(corner === 'tr' || corner === 'br' ? -s : s, corner === 'bl' || corner === 'br' ? -s : s);
  ctx.translate(-42, -42);

  const grad = ctx.createLinearGradient(0, 0, 84, 84);
  grad.addColorStop(0, '#92400e');
  grad.addColorStop(0.35, '#d97706');
  grad.addColorStop(0.65, '#facc15');
  grad.addColorStop(1, '#854d0e');

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Double stepped frame corner
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.4;
  ctx.stroke(new Path2D('M 4,76 L 4,14 C 4,8 8,4 14,4 L 76,4'));

  ctx.strokeStyle = 'rgba(180, 83, 9, 0.72)';
  ctx.lineWidth = 1;
  ctx.stroke(new Path2D('M 10,64 L 10,16 C 10,12 12,10 16,10 L 64,10'));

  // Sweeping baroque scroll curls
  ctx.strokeStyle = grad;
  ctx.lineWidth = 1.9;
  ctx.stroke(new Path2D('M 14,14 C 24,14 34,20 34,30 C 34,36 28,39 24,35 C 21,32 23,27 27,27'));

  ctx.lineWidth = 1.4;
  ctx.stroke(new Path2D('M 14,14 C 14,24 20,34 30,34'));

  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 1.35;
  ctx.stroke(new Path2D('M 38,10 C 46,10 50,18 44,23 C 40,26 35,23 36,19'));
  ctx.stroke(new Path2D('M 10,38 C 10,46 18,50 23,44 C 26,40 23,35 19,36'));

  // Corner rosette jewel
  ctx.save();
  ctx.translate(15, 15);
  ctx.rotate((-45 * Math.PI) / 180);
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(4, 0);
  ctx.lineTo(0, 7);
  ctx.lineTo(-4, 0);
  ctx.closePath();
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(15, 15, 2.2, 0, Math.PI * 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();

  // Accent dots
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(56, 10, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, 56, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(180, 83, 9, 0.65)';
  ctx.beginPath();
  ctx.arc(38, 38, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the gold-leaf horizontal section divider with centered star rosette.
 */
function drawOrnamentalDivider(ctx: CanvasRenderingContext2D, x: number, y: number, width: number): void {
  const midX = x + width / 2;
  const lineY = y + 10;
  const rosetteW = 86;

  // Left tapered line
  const leftGrad = ctx.createLinearGradient(x, lineY, midX - rosetteW / 2 - 10, lineY);
  leftGrad.addColorStop(0, 'rgba(217, 119, 6, 0)');
  leftGrad.addColorStop(0.55, 'rgba(217, 119, 6, 0.55)');
  leftGrad.addColorStop(1, 'rgba(180, 83, 9, 0.82)');
  ctx.strokeStyle = leftGrad;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, lineY);
  ctx.lineTo(midX - rosetteW / 2 - 10, lineY);
  ctx.stroke();

  // Right tapered line
  const rightGrad = ctx.createLinearGradient(midX + rosetteW / 2 + 10, lineY, x + width, lineY);
  rightGrad.addColorStop(0, 'rgba(180, 83, 9, 0.82)');
  rightGrad.addColorStop(0.45, 'rgba(217, 119, 6, 0.55)');
  rightGrad.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.strokeStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(midX + rosetteW / 2 + 10, lineY);
  ctx.lineTo(x + width, lineY);
  ctx.stroke();

  // Center vector rosette
  ctx.save();
  ctx.translate(midX - 48 * 0.85, y + 1.5);
  ctx.scale(0.85, 0.85);

  const leftLeaf = new Path2D('M 4,10 C 18,10 24,4 34,10 C 24,16 18,10 4,10 Z');
  const rightLeaf = new Path2D('M 92,10 C 78,10 72,4 62,10 C 72,16 78,10 92,10 Z');
  ctx.fillStyle = 'rgba(217, 119, 6, 0.45)';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 0.9;
  ctx.fill(leftLeaf);
  ctx.stroke(leftLeaf);
  ctx.fill(rightLeaf);
  ctx.stroke(rightLeaf);

  const star = new Path2D('M 48,2 L 51,7.5 L 57,10 L 51,12.5 L 48,18 L 45,12.5 L 39,10 L 45,7.5 Z');
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 0.9;
  ctx.fill(star);
  ctx.stroke(star);

  ctx.beginPath();
  ctx.arc(48, 10, 1.8, 0, Math.PI * 2);
  ctx.fillStyle = '#fef9c3';
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the student's full name inside the recessed anti-fraud nameplate with vivid prismatic
 * gradient AND crisp horizontal + diagonal security scan lines strictly INSIDE the font face!
 */
function drawAntiFraudNameplate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  studentName: string,
  verificationId: string
): void {
  const displayName = (studentName || 'BCC Student').trim();

  ctx.save();
  roundedRectPath(ctx, x, y, width, height, 14);

  // Subtle gold outer glow
  ctx.save();
  ctx.shadowColor = 'rgba(180, 130, 40, 0.18)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 2;
  const bgGrad = ctx.createLinearGradient(x, y, x + width, y + height);
  bgGrad.addColorStop(0, '#fffdf7');
  bgGrad.addColorStop(0.33, '#eff6ff');
  bgGrad.addColorStop(0.66, '#fefce8');
  bgGrad.addColorStop(1, '#ecfdf5');
  ctx.fillStyle = bgGrad;
  ctx.fill();
  ctx.restore();

  // Clip interior for subtle inset shading & subtle background micro-lines
  ctx.save();
  roundedRectPath(ctx, x, y, width, height, 14);
  ctx.clip();

  // Top inset depth shadow
  const topShadow = ctx.createLinearGradient(x, y, x, y + 14);
  topShadow.addColorStop(0, 'rgba(15, 23, 42, 0.14)');
  topShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(x, y, width, 14);

  // Bottom inset bevel highlight
  const bottomGlow = ctx.createLinearGradient(x, y + height - 8, x, y + height);
  bottomGlow.addColorStop(0, 'rgba(255, 255, 255, 0)');
  bottomGlow.addColorStop(1, 'rgba(255, 255, 255, 0.85)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(x, y + height - 8, width, 8);

  // Delicate background security lines (subtle so the scan lines INSIDE the font face take center stage)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.045)';
  for (let sy = y + 2; sy < y + height; sy += 5) {
    ctx.fillRect(x, sy, width, 1);
  }
  ctx.strokeStyle = 'rgba(2, 132, 199, 0.045)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let sx = x - height; sx < x + width + height; sx += 14) {
    ctx.moveTo(sx, y + height);
    ctx.lineTo(sx + height * 1.35, y);
  }
  ctx.stroke();

  // Corner ornamental diamonds
  ctx.fillStyle = 'rgba(180, 83, 9, 0.48)';
  ctx.font = `600 10px ${FONT_SANS}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('❖', x + 10, y + 7);
  ctx.textAlign = 'right';
  ctx.fillText('❖', x + width - 10, y + 7);

  // ── Render the student's name onto a high-DPI offscreen canvas with scan lines STRICTLY INSIDE the font face ──
  const padX = 24;
  const maxTextW = width - padX * 2;
  let fontSize = 52;
  ctx.font = `900 ${fontSize}px ${FONT_SANS}`;
  while (fontSize > 24 && ctx.measureText(displayName).width > maxTextW) {
    fontSize -= 2;
    ctx.font = `900 ${fontSize}px ${FONT_SANS}`;
  }
  const measuredW = Math.max(120, Math.min(maxTextW, ctx.measureText(displayName).width));

  const nameBandH = 74;
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = Math.ceil(maxTextW * SCALE);
  nameCanvas.height = Math.ceil(nameBandH * SCALE);
  const nctx = nameCanvas.getContext('2d');

  if (nctx) {
    nctx.scale(SCALE, SCALE);
    nctx.font = `900 ${fontSize}px ${FONT_SANS}`;
    nctx.textBaseline = 'alphabetic';
    nctx.textAlign = 'left';

    const textBaselineY = Math.round(nameBandH * 0.72);

    // 1. Paint solid glyph alpha mask
    nctx.fillStyle = '#000000';
    nctx.fillText(displayName, 0, textBaselineY);

    // 2. Replace glyph interior with rich prismatic security gradient
    nctx.globalCompositeOperation = 'source-in';
    const prismGrad = nctx.createLinearGradient(0, 0, Math.max(measuredW, 240), 0);
    prismGrad.addColorStop(0.0, '#082f49');
    prismGrad.addColorStop(0.18, '#0284c7');
    prismGrad.addColorStop(0.36, '#0d9488');
    prismGrad.addColorStop(0.54, '#b45309');
    prismGrad.addColorStop(0.72, '#be123c');
    prismGrad.addColorStop(0.88, '#1d4ed8');
    prismGrad.addColorStop(1.0, '#0c4a6e');
    nctx.fillStyle = prismGrad;
    nctx.fillRect(0, 0, maxTextW, nameBandH);

    // 3. Carve crisp horizontal & diagonal anti-fraud scan lines STRICTLY INSIDE the letterforms!
    nctx.globalCompositeOperation = 'source-atop';
    const scanPeriod = Math.max(3.8, Math.min(4.6, fontSize / 11.4));
    for (let ly = 0.5; ly < nameBandH; ly += scanPeriod) {
      // Bright razor-sharp scan line stripe inside the font face
      nctx.fillStyle = 'rgba(255, 255, 255, 0.80)';
      nctx.fillRect(0, ly, maxTextW, 1.4);
      // Etched dark micro-bevel just beneath each scan line for tactile security-print contrast
      nctx.fillStyle = 'rgba(7, 18, 38, 0.38)';
      nctx.fillRect(0, ly + 1.4, maxTextW, 0.65);
    }

    // Subtle fine diagonal security hatch lines inside the font face
    nctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    nctx.lineWidth = 0.85;
    nctx.beginPath();
    for (let dx = -nameBandH; dx < maxTextW + nameBandH; dx += 9.5) {
      nctx.moveTo(dx, nameBandH);
      nctx.lineTo(dx + nameBandH * 1.55, 0);
    }
    nctx.stroke();

    // 4. Crisp subtle outer stroke so glyph contours remain razor-sharp where scan lines meet edges
    nctx.globalCompositeOperation = 'source-over';
    nctx.strokeStyle = 'rgba(12, 29, 61, 0.36)';
    nctx.lineWidth = 0.7;
    nctx.strokeText(displayName, 0, textBaselineY);

    // Draw crisp white micro-highlight drop-shadow behind composite name canvas
    ctx.save();
    ctx.shadowColor = 'rgba(255, 255, 255, 0.92)';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 1;
    ctx.drawImage(nameCanvas, x + padX, y + 10, maxTextW, nameBandH);
    ctx.restore();
  } else {
    // Fallback direct draw if offscreen context unavailable
    ctx.fillStyle = '#0c4a6e';
    ctx.font = `900 ${fontSize}px ${FONT_SANS}`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillText(displayName, x + padX, y + 62);
  }

  // Anti-fraud verification sub-line
  ctx.fillStyle = 'rgba(71, 85, 105, 0.92)';
  ctx.font = `700 10px ${FONT_MONO}`;
  ctx.textBaseline = 'alphabetic';
  drawTrackedText(
    ctx,
    `BCC ANTI-FRAUD VERIFIED NAMEPLATE · ${verificationId}`,
    x + padX,
    y + height - 15,
    0.8,
    'left'
  );

  ctx.restore(); // end clip

  // Gold nameplate rim border
  roundedRectPath(ctx, x, y, width, height, 14);
  ctx.strokeStyle = '#c9a24b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Inner hairline amber border
  roundedRectPath(ctx, x + 2, y + 2, width - 4, height - 4, 12);
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a genuinely flowing, smoothly wavy connected cursive fountain-pen signature
 * (`Great Vibes`) with calligraphic ink under-flourishes.
 */
function drawWavyCursiveSignature(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  name: string,
  variant: 'wesley' | 'timothy'
): void {
  const sigW = 310;
  const sigH = 92;

  // Render full connected cursive name on offscreen canvas first so ligatures stay unbroken
  const off = document.createElement('canvas');
  off.width = sigW * SCALE;
  off.height = sigH * SCALE;
  const sctx = off.getContext('2d');

  if (sctx) {
    sctx.scale(SCALE, SCALE);
    const inkGrad = sctx.createLinearGradient(20, 15, sigW - 20, 70);
    inkGrad.addColorStop(0, '#0b1a3c');
    inkGrad.addColorStop(0.45, '#1d3b72');
    inkGrad.addColorStop(0.8, '#152550');
    inkGrad.addColorStop(1, '#0c1733');

    sctx.font = `400 48px ${FONT_SCRIPT}`;
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    sctx.shadowBlur = 1;
    sctx.shadowOffsetY = 1;
    sctx.fillStyle = inkGrad;
    sctx.fillText(name, sigW / 2, sigH / 2 - 2);
    sctx.shadowColor = 'transparent';
    sctx.strokeStyle = '#152550';
    sctx.lineWidth = 0.4;
    sctx.strokeText(name, sigW / 2, sigH / 2 - 2);

    // Blit 1px vertical strips along a smooth organic double-wave baseline so the signature
    // is unmistakably wavy while keeping cursive letterforms smoothly joined
    const startX = centerX - sigW / 2;
    for (let sx = 0; sx < sigW; sx += 1) {
      const t = sx / sigW;
      const waveOffset =
        variant === 'wesley'
          ? -8.5 * Math.sin(t * Math.PI * 2.15) - 3.5 * Math.cos(t * Math.PI * 1.15) - 4.0 * (t - 0.5)
          : 8.5 * Math.sin(t * Math.PI * 2.15) - 4.0 * Math.sin(t * Math.PI * 0.95) + 2.5 * (t - 0.5);

      ctx.drawImage(
        off,
        sx * SCALE,
        0,
        SCALE,
        sigH * SCALE,
        startX + sx,
        topY + waveOffset,
        1.15,
        sigH
      );
    }
  }

  // Sweeping hand-signed calligraphic under-flourish with ink loop
  ctx.save();
  const scaleX = sigW / 348;
  const scaleY = sigH / 100;
  ctx.translate(centerX - sigW / 2, topY + 2);
  ctx.scale(scaleX, scaleY);

  const inkGrad = ctx.createLinearGradient(0, 0, 348, 80);
  inkGrad.addColorStop(0, '#0b1a3c');
  inkGrad.addColorStop(0.45, '#1d3b72');
  inkGrad.addColorStop(0.8, '#152550');
  inkGrad.addColorStop(1, '#0c1733');

  const flourishPrimary =
    variant === 'wesley'
      ? 'M 32,77 C 98,58 176,90 256,65 C 282,57 306,52 320,58 C 327,61 322,68 313,66'
      : 'M 26,74 C 94,91 174,56 258,74 C 286,80 308,68 322,58 C 328,53 320,48 312,53';

  const flourishAccent =
    variant === 'wesley'
      ? 'M 72,83 C 134,72 198,89 250,75'
      : 'M 60,84 C 130,89 198,69 256,80';

  ctx.lineCap = 'round';
  ctx.strokeStyle = inkGrad;
  ctx.globalAlpha = 0.86;
  ctx.lineWidth = 1.85;
  ctx.stroke(new Path2D(flourishPrimary));

  ctx.strokeStyle = '#1d3b72';
  ctx.globalAlpha = 0.58;
  ctx.lineWidth = 0.95;
  ctx.stroke(new Path2D(flourishAccent));

  ctx.restore();
}

/**
 * Draws upright curved circular text centered at top (-PI/2) or bottom (+PI/2) of a circle.
 */
function drawCircularArcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  position: 'top' | 'bottom',
  tracking: number
): void {
  const widths = Array.from(text).map((ch) => ctx.measureText(ch).width);
  const totalArcLen =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, text.length - 1) * tracking;
  const totalAngle = totalArcLen / radius;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (position === 'top') {
    let angle = -Math.PI / 2 - totalAngle / 2;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const cw = widths[i];
      const mid = angle + cw / (2 * radius);
      ctx.save();
      ctx.translate(cx + radius * Math.cos(mid), cy + radius * Math.sin(mid));
      ctx.rotate(mid + Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      angle += (cw + tracking) / radius;
    }
  } else {
    let angle = Math.PI / 2 + totalAngle / 2;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const cw = widths[i];
      const mid = angle - cw / (2 * radius);
      ctx.save();
      ctx.translate(cx + radius * Math.cos(mid), cy + radius * Math.sin(mid));
      ctx.rotate(mid - Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      angle -= (cw + tracking) / radius;
    }
  }

  ctx.restore();
}

/**
 * Draws the ceremonial ribboned Golden Barstow Community College Seal with swallowtail silk ribbons,
 * 36-tooth gold foil sunburst medallion, circular curved college lettering, stars, embossed BCC
 * monogram, and CBIS 15 banner pill.
 */
function drawGoldenBccSeal(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  targetWidth: number
): void {
  const s = targetWidth / 240;
  ctx.save();
  ctx.translate(centerX - targetWidth / 2, topY);
  ctx.scale(s, s);

  const cx = 120;
  const cy = 104;

  // Soft ceremonial drop shadow behind ribbons & medallion
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;

  // Left Royal Navy Swallowtail Ribbon
  const leftRibGrad = ctx.createLinearGradient(52, 162, 114, 242);
  leftRibGrad.addColorStop(0, '#1e3a8a');
  leftRibGrad.addColorStop(0.55, '#0f1f48');
  leftRibGrad.addColorStop(1, '#071226');

  ctx.beginPath();
  ctx.moveTo(84, 162);
  ctx.lineTo(114, 174);
  ctx.lineTo(88, 242);
  ctx.lineTo(74, 226);
  ctx.lineTo(52, 235);
  ctx.closePath();
  ctx.fillStyle = leftRibGrad;
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Right Royal Navy Swallowtail Ribbon
  const rightRibGrad = ctx.createLinearGradient(188, 162, 126, 242);
  rightRibGrad.addColorStop(0, '#1e3a8a');
  rightRibGrad.addColorStop(0.55, '#0f1f48');
  rightRibGrad.addColorStop(1, '#071226');

  ctx.beginPath();
  ctx.moveTo(156, 162);
  ctx.lineTo(126, 174);
  ctx.lineTo(152, 242);
  ctx.lineTo(166, 226);
  ctx.lineTo(188, 235);
  ctx.closePath();
  ctx.fillStyle = rightRibGrad;
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Gold pinstripe trims on both silk ribbons
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(87, 170);
  ctx.lineTo(62, 230);
  ctx.moveTo(106, 176);
  ctx.lineTo(82, 233);
  ctx.moveTo(153, 170);
  ctx.lineTo(178, 230);
  ctx.moveTo(134, 176);
  ctx.lineTo(158, 233);
  ctx.stroke();

  // 36-tooth scalloped gold-foil outer medallion
  const teeth = 36;
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 4;
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) {
    const angle = (i * Math.PI) / teeth - Math.PI / 2;
    const radius = i % 2 === 0 ? 94 : 86;
    const px = cx + radius * Math.cos(angle);
    const py = cy + radius * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const outerGold = ctx.createLinearGradient(26, 10, 214, 198);
  outerGold.addColorStop(0, '#fef08a');
  outerGold.addColorStop(0.26, '#f59e0b');
  outerGold.addColorStop(0.54, '#fde047');
  outerGold.addColorStop(0.8, '#b45309');
  outerGold.addColorStop(1, '#eab308');
  ctx.fillStyle = outerGold;
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  ctx.restore();

  // Inner raised radial gold coin
  const faceGold = ctx.createRadialGradient(cx - 20, cy - 30, 8, cx, cy, 86);
  faceGold.addColorStop(0, '#fefce8');
  faceGold.addColorStop(0.42, '#facc15');
  faceGold.addColorStop(0.82, '#ca8a04');
  faceGold.addColorStop(1, '#78350f');
  ctx.beginPath();
  ctx.arc(cx, cy, 80, 0, Math.PI * 2);
  ctx.fillStyle = faceGold;
  ctx.fill();
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 2.3;
  ctx.stroke();

  // Dashed pale-gold pearl ring
  ctx.save();
  ctx.setLineDash([3, 2.5]);
  ctx.beginPath();
  ctx.arc(cx, cy, 75, 0, Math.PI * 2);
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();

  // Inner crest ring
  const innerRingGrad = ctx.createLinearGradient(67, 157, 173, 51);
  innerRingGrad.addColorStop(0, '#92400e');
  innerRingGrad.addColorStop(0.5, '#fef08a');
  innerRingGrad.addColorStop(1, '#78350f');

  ctx.beginPath();
  ctx.arc(cx, cy, 53, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(254, 243, 199, 0.30)';
  ctx.fill();
  ctx.strokeStyle = innerRingGrad;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 48.5, 0, Math.PI * 2);
  ctx.strokeStyle = '#854d0e';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // Subtle golden laurel accents framing inner crest
  ctx.save();
  ctx.setLineDash([2.5, 2.5]);
  ctx.strokeStyle = 'rgba(146, 64, 14, 0.65)';
  ctx.lineWidth = 1.15;
  ctx.stroke(new Path2D('M 80,122 C 74,106 76,90 86,78 M 160,122 C 166,106 164,90 154,78'));
  ctx.restore();

  // Circular curved college text (with clean breathing room from side stars)
  ctx.fillStyle = '#451a03';
  ctx.font = `800 8.7px ${FONT_DISPLAY}`;
  drawCircularArcText(ctx, 'BARSTOW COMMUNITY COLLEGE', cx, cy, 64, 'top', 0.8);

  ctx.font = `800 8.2px ${FONT_DISPLAY}`;
  drawCircularArcText(ctx, '• CALIFORNIA • EXCELLENCE •', cx, cy, 64, 'bottom', 1.1);

  // Side stars
  ctx.fillStyle = '#78350f';
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 56, 105);
  ctx.fillText('★', 184, 105);

  // Top crown stars
  ctx.font = `700 9.5px ${FONT_SANS}`;
  drawTrackedText(ctx, '★ ★ ★', cx, 73, 2.5, 'center');

  // Embossed BCC center monogram
  ctx.fillStyle = '#451a03';
  ctx.font = `800 32px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'middle';
  drawTrackedText(ctx, 'BCC', cx, 102, 2.2, 'center');

  // Official CBIS 15 dark-navy gold-bordered pill banner
  roundedRectPath(ctx, 83, 120, 74, 19, 9.5);
  ctx.fillStyle = '#0a162c';
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = `800 9.5px ${FONT_MONO}`;
  ctx.textBaseline = 'middle';
  drawTrackedText(ctx, 'CBIS 15', cx, 129.8, 1.4, 'center');

  ctx.restore();
}

/**
 * Draws Lucide-inspired Award emblem inside the top-left gold masthead badge.
 */
function drawAwardIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.save();
  ctx.translate(cx - 16, cy - 16);
  ctx.scale(32 / 24, 32 / 24);
  ctx.strokeStyle = '#fcd34d';
  ctx.lineWidth = 1.85;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(12, 8.5, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.stroke(new Path2D('M 15.477,12.89 L 17,22 L 12,19 L 7,22 L 8.523,12.89'));
  ctx.restore();
}

/**
 * Draws a crisp emerald checkmark circle icon for the 7-Step CompTIA mastery tiles.
 */
function drawCheckCircleIcon(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(15 / 24, 15 / 24);
  ctx.strokeStyle = '#047857';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(12, 12, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.stroke(new Path2D('M 9,12 L 11,14 L 15,10'));
  ctx.restore();
}

/**
 * Draws a gold Sparkles icon beside the Qualitative Performance Review header.
 */
function drawSparklesIcon(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(16 / 24, 16 / 24);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(
    new Path2D(
      'M 12,3 L 13.9,8.4 L 19.5,10.3 L 13.9,12.2 L 12,17.6 L 10.1,12.2 L 4.5,10.3 L 10.1,8.4 Z'
    )
  );
  ctx.stroke(new Path2D('M 19,3 L 19,7 M 17,5 L 21,5'));
  ctx.restore();
}

/**
 * Renders the complete Barstow Community College CBIS 15 Completion Certificate directly onto a
 * crisp 2x HTML5 Canvas and returns a high-resolution PNG Blob + Data URL.
 */
export async function renderCertificateToPng(cert: CertificateRecord): Promise<RenderedCertificatePng> {
  await ensureCertificateFontsLoaded(cert.studentName);

  // Offscreen measurement canvas to compute exact dynamic section heights
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = 10;
  measureCanvas.height = 10;
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) {
    throw new Error('Browser Canvas 2D context is unavailable for PNG export.');
  }

  // ── Layout Constants ──────────────────────────────────────────────────────────────────────
  const mastheadH = 132;
  const parchmentPad = 24;
  const frameInsetX = 48;
  const framePadTop = 42;
  const framePadBottom = 44;

  const contentX = SHEET_X + parchmentPad + frameInsetX; // 92
  const contentW = SHEET_W - (parchmentPad + frameInsetX) * 2; // 896

  // 1. Measure Proclamation + Nameplate + Recognition vs Right Metadata Plaques
  const metaColW = 248;
  const heroGap = 24;
  const leftColW = contentW - metaColW - heroGap; // 624
  const nameplateH = 114;

  const recogRegular = `500 17.5px ${FONT_SERIF}`;
  const recogBold = `700 17.5px ${FONT_SERIF}`;
  const recogRuns: TextRun[] = [
    { text: 'In recognition of distinguished hands-on diagnostic mastery in ' },
    { text: cert.courseName, bold: true },
    { text: ' at ' },
    { text: COURSE_META.institution, bold: true },
    { text: '.' },
  ];
  const recogLines = wrapStyledRuns(mctx, recogRuns, leftColW, recogRegular, recogBold);
  const leftHeroH = 24 + 10 + nameplateH + 14 + recogLines.length * 23;
  const rightMetaH = 58 * 3 + 10 * 2; // 194
  const heroSectionH = Math.max(leftHeroH, rightMetaH);

  // 2. Audit strip
  const auditH = 44;

  // 3. 7-Step CompTIA Grid + 100-Point Ledger (4x2)
  const gridGap = 11;
  const cardW = (contentW - gridGap * 3) / 4; // 215.75
  const stepTextMaxW = cardW - 42;

  const stepWrapped = COMPTIA_SEVEN_STEPS.map((step) => {
    mctx.font = `700 11.5px ${FONT_SANS}`;
    const titleLines = wrapPlainText(mctx, `Step ${step.step}: ${step.shortTitle}`, stepTextMaxW);
    mctx.font = `500 10.5px ${FONT_SANS}`;
    const descLines = wrapPlainText(mctx, step.masteredIn, stepTextMaxW);
    const neededH = 14 + titleLines.length * 15 + 4 + descLines.length * 14 + 14;
    return { step, titleLines, descLines, neededH };
  });

  const row1H = Math.max(88, ...stepWrapped.slice(0, 4).map((s) => s.neededH));
  const ledgerNeededH = 160; // Header + L0 + L1..L5 + divider + Total
  const row2H = Math.max(ledgerNeededH, ...stepWrapped.slice(4, 7).map((s) => s.neededH));
  const masterySectionH = 26 + row1H + gridGap + row2H;

  // 4. Personalized Qualitative Performance Review Card
  const reviewPadX = 22;
  const reviewInnerW = contentW - reviewPadX * 2;
  mctx.font = `500 16.5px ${FONT_SERIF}`;
  const summaryLines = wrapPlainText(mctx, cert.qualitativeFeedback.strengthsSummary, reviewInnerW);

  mctx.font = `500 12px ${FONT_SANS}`;
  const tipLinesList = cert.qualitativeFeedback.growthTips.map((tip) =>
    wrapPlainText(mctx, tip, reviewInnerW - 28)
  );
  const tipsTotalH = tipLinesList.reduce(
    (sum, lines, i) => sum + Math.max(18, lines.length * 17.5) + (i < tipLinesList.length - 1 ? 8 : 0),
    0
  );
  const reviewCardH =
    18 + // top pad
    28 + // header row
    12 + // hr gap
    summaryLines.length * 23 +
    16 + // mid divider gap
    22 + // growth subhead
    tipsTotalH +
    18; // bottom pad

  // 5. Signatures & Ribboned Golden BCC Seal
  const sigSealSectionH = 222;

  // 6. Footer verification line
  const footerH = 30;

  // Total inner stack height
  const gapY = 22;
  const innerStackH =
    heroSectionH +
    gapY +
    auditH +
    18 +
    22 + // divider 1
    16 +
    masterySectionH +
    gapY +
    reviewCardH +
    18 +
    22 + // divider 2
    12 +
    sigSealSectionH +
    18 +
    footerH;

  const innerFrameH = framePadTop + innerStackH + framePadBottom;
  const parchmentH = parchmentPad * 2 + innerFrameH;
  const sheetH = mastheadH + 3 + parchmentH;
  const frameH = sheetH + (BEZEL_T + NAVY_RIM_T) * 2;
  const totalH = frameH + OUTER_PAD * 2;

  // ── Create Final High-DPI Canvas ──────────────────────────────────────────────────────────
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(LOGICAL_W * SCALE);
  canvas.height = Math.round(totalH * SCALE);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize Canvas 2D context for PNG certificate export.');
  }

  ctx.scale(SCALE, SCALE);
  ctx.clearRect(0, 0, LOGICAL_W, totalH);

  // ── 1. Outer Metallic Gold-Foil Bezel & Royal Navy Frame ──────────────────────────────────
  ctx.save();
  ctx.shadowColor = 'rgba(2, 6, 23, 0.28)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  roundedRectPath(ctx, OUTER_PAD, OUTER_PAD, FRAME_W, frameH, 22);
  const bezelGrad = ctx.createLinearGradient(OUTER_PAD, OUTER_PAD, OUTER_PAD + FRAME_W, OUTER_PAD + frameH);
  bezelGrad.addColorStop(0.0, '#78350f');
  bezelGrad.addColorStop(0.16, '#f59e0b');
  bezelGrad.addColorStop(0.31, '#fef08a');
  bezelGrad.addColorStop(0.48, '#b45309');
  bezelGrad.addColorStop(0.68, '#fde047');
  bezelGrad.addColorStop(0.86, '#92400e');
  bezelGrad.addColorStop(1.0, '#eab308');
  ctx.fillStyle = bezelGrad;
  ctx.fill();
  ctx.restore();

  // Inner subtle bright gold bezel highlight
  roundedRectPath(ctx, OUTER_PAD + 0.5, OUTER_PAD + 0.5, FRAME_W - 1, frameH - 1, 21.5);
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Deep Royal Navy Rim
  roundedRectPath(
    ctx,
    OUTER_PAD + BEZEL_T,
    OUTER_PAD + BEZEL_T,
    FRAME_W - BEZEL_T * 2,
    frameH - BEZEL_T * 2,
    18
  );
  ctx.fillStyle = '#0a162c';
  ctx.fill();

  // Clip inner sheet
  const sheetY = OUTER_PAD + BEZEL_T + NAVY_RIM_T;
  ctx.save();
  roundedRectPath(ctx, SHEET_X, sheetY, SHEET_W, sheetH, 15);
  ctx.clip();

  // ── 2. Top Regal Royal Navy Institutional Masthead ────────────────────────────────────────
  const mastGrad = ctx.createLinearGradient(SHEET_X, sheetY, SHEET_X, sheetY + mastheadH);
  mastGrad.addColorStop(0, '#071226');
  mastGrad.addColorStop(0.55, '#0e1e3d');
  mastGrad.addColorStop(1, '#09152b');
  ctx.fillStyle = mastGrad;
  ctx.fillRect(SHEET_X, sheetY, SHEET_W, mastheadH);

  // Subtle top golden spotlight glow
  const topGlow = ctx.createRadialGradient(
    SHEET_X + SHEET_W / 2,
    sheetY,
    10,
    SHEET_X + SHEET_W / 2,
    sheetY,
    SHEET_W * 0.55
  );
  topGlow.addColorStop(0, 'rgba(250, 204, 21, 0.16)');
  topGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(SHEET_X, sheetY, SHEET_W, mastheadH);

  // Subtle diagonal gold pinstripe overlay on masthead
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_X, sheetY, SHEET_W, mastheadH);
  ctx.clip();
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.045)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let mx = SHEET_X - mastheadH; mx < SHEET_X + SHEET_W + mastheadH; mx += 18) {
    ctx.moveTo(mx, sheetY);
    ctx.lineTo(mx + mastheadH, sheetY + mastheadH);
  }
  ctx.stroke();
  ctx.restore();

  // Hairline top gold trim rule
  const trimGrad = ctx.createLinearGradient(SHEET_X + 30, sheetY + 11, SHEET_X + SHEET_W - 30, sheetY + 11);
  trimGrad.addColorStop(0, 'rgba(252, 211, 77, 0)');
  trimGrad.addColorStop(0.5, 'rgba(252, 211, 77, 0.62)');
  trimGrad.addColorStop(1, 'rgba(252, 211, 77, 0)');
  ctx.strokeStyle = trimGrad;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(SHEET_X + 30, sheetY + 11);
  ctx.lineTo(SHEET_X + SHEET_W - 30, sheetY + 11);
  ctx.stroke();

  // Left Award Medallion Box
  const badgeX = SHEET_X + 40;
  const badgeY = sheetY + 36;
  roundedRectPath(ctx, badgeX, badgeY, 58, 58, 15);
  const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + 58, badgeY + 58);
  badgeGrad.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
  badgeGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.10)');
  badgeGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
  ctx.fillStyle = badgeGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  drawAwardIcon(ctx, badgeX + 29, badgeY + 29);

  // Right Score Crest Plaque coordinates (computed first so left title never overlaps)
  const plaqueW = 194;
  const plaqueH = 74;
  const plaqueX = SHEET_X + SHEET_W - 38 - plaqueW;
  const plaqueY = sheetY + 29;

  // Masthead Typography (strictly constrained left of the Score Plaque)
  const titleX = badgeX + 74;
  const maxMastTextW = plaqueX - titleX - 28;

  ctx.fillStyle = '#fcd34d';
  let instSize = 11.2;
  const instLabel = `${COURSE_META.institution.toUpperCase()} · CALIFORNIA · OFFICIAL ACADEMIC CREDENTIAL`;
  ctx.font = `700 ${instSize}px ${FONT_DISPLAY}`;
  while (instSize > 9 && measureTrackedText(ctx, instLabel, 1.8) > maxMastTextW) {
    instSize -= 0.4;
    ctx.font = `700 ${instSize}px ${FONT_DISPLAY}`;
  }
  ctx.textBaseline = 'alphabetic';
  drawTrackedText(ctx, instLabel, titleX, sheetY + 49, 1.8, 'left');

  ctx.fillStyle = '#fffbeb';
  const mainTitle = 'Certificate of Network Troubleshooting Mastery';
  let titleSize = 23.5;
  ctx.font = `800 ${titleSize}px ${FONT_DISPLAY}`;
  while (titleSize > 16 && measureTrackedText(ctx, mainTitle, 0.35) > maxMastTextW) {
    titleSize -= 0.5;
    ctx.font = `800 ${titleSize}px ${FONT_DISPLAY}`;
  }
  drawTrackedText(ctx, mainTitle, titleX, sheetY + 80, 0.35, 'left');

  ctx.fillStyle = 'rgba(253, 230, 138, 0.88)';
  ctx.font = `italic 600 16px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillText(
    'CompTIA Network+ Chapter 18 Methodology & Cisco Packet Tracer Practicum',
    titleX,
    sheetY + 104
  );

  // Draw Right Score Crest Plaque
  roundedRectPath(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 12);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.68)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = 'rgba(252, 211, 77, 0.92)';
  ctx.font = `700 10px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'alphabetic';
  drawTrackedText(ctx, 'FINAL VERIFIED SCORE', plaqueX + plaqueW - 16, plaqueY + 24, 1.35, 'right');

  // Right-aligned score + "/ 100"
  const scoreMain = cert.finalScore.toFixed(1);
  const scoreDenom = ' / 100';
  ctx.font = `600 14.5px ${FONT_MONO}`;
  const denomW = ctx.measureText(scoreDenom).width;
  ctx.fillStyle = 'rgba(254, 243, 199, 0.72)';
  ctx.textAlign = 'right';
  ctx.fillText(scoreDenom, plaqueX + plaqueW - 16, plaqueY + 58);

  ctx.font = `800 31px ${FONT_MONO}`;
  ctx.fillStyle = '#fcd34d';
  ctx.fillText(scoreMain, plaqueX + plaqueW - 16 - denomW, plaqueY + 58);

  // Gold Masthead Bottom Separator (3px)
  const goldBarY = sheetY + mastheadH;
  ctx.fillStyle = 'rgba(251, 191, 36, 0.92)';
  ctx.fillRect(SHEET_X, goldBarY, SHEET_W, 3);

  // ── 3. Warm Ivory Guilloché Parchment Surface ─────────────────────────────────────────────
  const parchY = goldBarY + 3;
  ctx.fillStyle = '#fcf9f0';
  ctx.fillRect(SHEET_X, parchY, SHEET_W, parchmentH);

  // Top & Bottom warm archival parchment radial glows
  const pTopGlow = ctx.createRadialGradient(
    SHEET_X + SHEET_W / 2,
    parchY,
    20,
    SHEET_X + SHEET_W / 2,
    parchY,
    SHEET_W * 0.6
  );
  pTopGlow.addColorStop(0, 'rgba(254, 243, 199, 0.56)');
  pTopGlow.addColorStop(1, 'rgba(252, 249, 240, 0)');
  ctx.fillStyle = pTopGlow;
  ctx.fillRect(SHEET_X, parchY, SHEET_W, parchmentH * 0.55);

  const pBotGlow = ctx.createRadialGradient(
    SHEET_X + SHEET_W / 2,
    parchY + parchmentH,
    20,
    SHEET_X + SHEET_W / 2,
    parchY + parchmentH,
    SHEET_W * 0.58
  );
  pBotGlow.addColorStop(0, 'rgba(253, 230, 138, 0.28)');
  pBotGlow.addColorStop(1, 'rgba(252, 249, 240, 0)');
  ctx.fillStyle = pBotGlow;
  ctx.fillRect(SHEET_X, parchY + parchmentH * 0.45, SHEET_W, parchmentH * 0.55);

  // Delicate 45° / -45° archival guilloché crosshatch lines
  ctx.save();
  ctx.beginPath();
  ctx.rect(SHEET_X, parchY, SHEET_W, parchmentH);
  ctx.clip();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(180, 135, 55, 0.048)';
  ctx.beginPath();
  for (let gx = SHEET_X - parchmentH; gx < SHEET_X + SHEET_W + parchmentH; gx += 18) {
    ctx.moveTo(gx, parchY);
    ctx.lineTo(gx + parchmentH, parchY + parchmentH);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.032)';
  ctx.beginPath();
  for (let gx = SHEET_X - parchmentH; gx < SHEET_X + SHEET_W + parchmentH; gx += 18) {
    ctx.moveTo(gx, parchY + parchmentH);
    ctx.lineTo(gx + parchmentH, parchY);
  }
  ctx.stroke();
  ctx.restore();

  // Inner Double Gold-and-Navy Ornamental Border Frame
  const innerX = SHEET_X + parchmentPad;
  const innerY = parchY + parchmentPad;
  const innerW = SHEET_W - parchmentPad * 2;
  roundedRectPath(ctx, innerX, innerY, innerW, innerFrameH, 12);
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.46)';
  ctx.lineWidth = 2;
  ctx.stroke();

  roundedRectPath(ctx, innerX + 5.5, innerY + 5.5, innerW - 11, innerFrameH - 11, 9);
  ctx.strokeStyle = 'rgba(15, 36, 71, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 4 Baroque Gold Corner Flourishes
  const fSize = 64;
  drawCornerFlourish(ctx, innerX + 10, innerY + 10, fSize, 'tl');
  drawCornerFlourish(ctx, innerX + innerW - 10 - fSize, innerY + 10, fSize, 'tr');
  drawCornerFlourish(ctx, innerX + 10, innerY + innerFrameH - 10 - fSize, fSize, 'bl');
  drawCornerFlourish(ctx, innerX + innerW - 10 - fSize, innerY + innerFrameH - 10 - fSize, fSize, 'br');

  // Faint Centered Collegiate BCC Watermark Crest
  ctx.save();
  const wmX = innerX + innerW / 2;
  const wmY = innerY + innerFrameH * 0.48;
  ctx.globalAlpha = 0.048;
  ctx.save();
  ctx.setLineDash([9, 5]);
  ctx.beginPath();
  ctx.arc(wmX, wmY, 146, 0, Math.PI * 2);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(wmX, wmY, 118, 0, Math.PI * 2);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#78350f';
  ctx.font = `800 84px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BCC', wmX, wmY + 4);
  ctx.restore();

  // ── 4. Ceremonial Proclamation, Anti-Fraud Nameplate & Right Metadata Plaques ─────────────
  let curY = innerY + framePadTop;

  // Proclamation line
  ctx.fillStyle = 'rgba(120, 53, 15, 0.92)';
  ctx.font = `italic 600 18.5px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('This Official Credential Is Proudly Conferred Upon', contentX, curY + 17);

  // Recessed Anti-Fraud Nameplate with Scan Lines INSIDE the Font Face!
  drawAntiFraudNameplate(
    ctx,
    contentX,
    curY + 30,
    leftColW,
    nameplateH,
    cert.studentName,
    cert.verificationId
  );

  // Recognition paragraph with inline bold runs
  let recY = curY + 30 + nameplateH + 26;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (const line of recogLines) {
    let rx = contentX;
    for (const seg of line) {
      ctx.font = seg.bold ? recogBold : recogRegular;
      ctx.fillStyle = seg.bold ? '#0c1d3d' : '#334155';
      ctx.fillText(seg.text, rx, recY);
      rx += seg.width;
    }
    recY += 23;
  }

  // Right Metadata Plaques (vertically centered alongside hero block)
  const metaX = contentX + leftColW + heroGap;
  const metaStartY = curY + Math.max(0, (heroSectionH - rightMetaH) / 2);
  const metaCards = [
    {
      label: 'DATE CONFERRED',
      value: formatDateOnly(cert.completedAt),
      valueFont: `700 17.5px ${FONT_SERIF}`,
      valueColor: '#0f172a',
      accent: 'calendar' as const,
    },
    {
      label: 'TOTAL ACTIVE TIME',
      value: formatDurationHMS(cert.totalElapsedSeconds),
      valueFont: `700 14.5px ${FONT_MONO}`,
      valueColor: '#0c356a',
      accent: 'clock' as const,
    },
    {
      label: 'VERIFICATION ID',
      value: cert.verificationId,
      valueFont: `700 11.5px ${FONT_MONO}`,
      valueColor: '#0f172a',
      accent: 'none' as const,
    },
  ];

  metaCards.forEach((mc, idx) => {
    const cyCard = metaStartY + idx * 68;
    roundedRectPath(ctx, metaX, cyCard, metaColW, 58, 9);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.30)';
    ctx.lineWidth = 1;
    ctx.stroke();

    let labelX = metaX + 14;
    if (mc.accent === 'calendar') {
      // Mini calendar glyph
      ctx.save();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.25;
      roundedRectPath(ctx, metaX + 14, cyCard + 12, 10, 9.5, 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(metaX + 16.5, cyCard + 10.5);
      ctx.lineTo(metaX + 16.5, cyCard + 13);
      ctx.moveTo(metaX + 21.5, cyCard + 10.5);
      ctx.lineTo(metaX + 21.5, cyCard + 13);
      ctx.moveTo(metaX + 14, cyCard + 15.5);
      ctx.lineTo(metaX + 24, cyCard + 15.5);
      ctx.stroke();
      ctx.restore();
      labelX = metaX + 29;
    } else if (mc.accent === 'clock') {
      // Mini clock glyph
      ctx.save();
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(metaX + 19, cyCard + 16.5, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(metaX + 19, cyCard + 13.5);
      ctx.lineTo(metaX + 19, cyCard + 16.8);
      ctx.lineTo(metaX + 21.5, cyCard + 18);
      ctx.stroke();
      ctx.restore();
      labelX = metaX + 29;
    }

    ctx.fillStyle = '#78350f';
    ctx.font = `700 9.5px ${FONT_DISPLAY}`;
    ctx.textBaseline = 'alphabetic';
    drawTrackedText(ctx, mc.label, labelX, cyCard + 20, 1.0, 'left');

    ctx.fillStyle = mc.valueColor;
    ctx.font = mc.valueFont;
    ctx.textAlign = 'left';
    ctx.fillText(mc.value, metaX + 14, cyCard + 44);
  });

  curY += heroSectionH + gapY;

  // ── 5. Start / End / Multi-Session Audit Strip ────────────────────────────────────────────
  roundedRectPath(ctx, contentX, curY, contentW, auditH, 11);
  ctx.fillStyle = 'rgba(255, 251, 235, 0.68)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(146, 64, 14, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const auditItems = [
    { label: 'Lab Start Time: ', value: formatDateTimeReadable(cert.firstStartedAt), color: '#0f172a' },
    { label: 'Lab End Time: ', value: formatDateTimeReadable(cert.completedAt), color: '#0f172a' },
    {
      label: 'Elapsed Across Sessions: ',
      value: `${formatDurationHMS(cert.totalElapsedSeconds)} (hh:mm:ss)`,
      color: '#0c356a',
    },
  ];
  const auditColW = (contentW - 32) / 3;
  auditItems.forEach((item, idx) => {
    const ax = contentX + 16 + idx * auditColW;
    const ay = curY + 26;
    let fSize = 11.2;
    ctx.font = `600 ${fSize}px ${FONT_SANS}`;
    let lw = ctx.measureText(item.label).width;
    ctx.font = `700 ${fSize}px ${FONT_MONO}`;
    let vw = ctx.measureText(item.value).width;
    while (fSize > 9 && lw + vw > auditColW - 8) {
      fSize -= 0.5;
      ctx.font = `600 ${fSize}px ${FONT_SANS}`;
      lw = ctx.measureText(item.label).width;
      ctx.font = `700 ${fSize}px ${FONT_MONO}`;
      vw = ctx.measureText(item.value).width;
    }
    ctx.font = `600 ${fSize}px ${FONT_SANS}`;
    ctx.fillStyle = 'rgba(69, 26, 3, 0.78)';
    ctx.textAlign = 'left';
    ctx.fillText(item.label, ax, ay);

    ctx.font = `700 ${fSize}px ${FONT_MONO}`;
    ctx.fillStyle = item.color;
    ctx.fillText(item.value, ax + lw, ay);
  });

  curY += auditH + 18;

  // ── Ornamental Divider 1 ──────────────────────────────────────────────────────────────────
  drawOrnamentalDivider(ctx, contentX, curY, contentW);
  curY += 22 + 16;

  // ── 6. Verified Mastery — 7-Step CompTIA Checklist + 100-Point Ledger ─────────────────────
  ctx.fillStyle = '#0c1d3d';
  ctx.font = `700 11.8px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'alphabetic';
  drawTrackedText(
    ctx,
    'VERIFIED MASTERY — COMPTIA NETWORK+ 7-STEP TROUBLESHOOTING METHODOLOGY (LAMMLE CH. 18)',
    contentX,
    curY + 12,
    1.25,
    'left'
  );

  const gridTopY = curY + 26;

  // Draw Steps 1–7 cards
  stepWrapped.forEach((item, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const cxCard = contentX + col * (cardW + gridGap);
    const cyCard = row === 0 ? gridTopY : gridTopY + row1H + gridGap;
    const chCard = row === 0 ? row1H : row2H;

    roundedRectPath(ctx, cxCard, cyCard, cardW, chCard, 11);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.26)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawCheckCircleIcon(ctx, cxCard + 12, cyCard + 13);

    const tx = cxCard + 33;
    let ty = cyCard + 23;
    ctx.fillStyle = '#0c1d3d';
    ctx.font = `700 11.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    for (const line of item.titleLines) {
      ctx.fillText(line, tx, ty);
      ty += 15;
    }

    ty += 2;
    ctx.fillStyle = '#475569';
    ctx.font = `500 10.5px ${FONT_SANS}`;
    for (const line of item.descLines) {
      ctx.fillText(line, tx, ty);
      ty += 14;
    }
  });

  // Draw 8th Tile: 100-Point Ledger
  const ledgerX = contentX + 3 * (cardW + gridGap);
  const ledgerY = gridTopY + row1H + gridGap;
  roundedRectPath(ctx, ledgerX, ledgerY, cardW, row2H, 11);
  const ledgerGrad = ctx.createLinearGradient(ledgerX, ledgerY, ledgerX + cardW, ledgerY + row2H);
  ledgerGrad.addColorStop(0, 'rgba(255, 251, 235, 0.94)');
  ledgerGrad.addColorStop(0.55, '#ffffff');
  ledgerGrad.addColorStop(1, 'rgba(240, 249, 255, 0.78)');
  ctx.fillStyle = ledgerGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.50)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = '#0c1d3d';
  ctx.font = `700 10.5px ${FONT_DISPLAY}`;
  drawTrackedText(ctx, '100-POINT LEDGER', ledgerX + 13, ledgerY + 22, 1.0, 'left');

  const ledgerRows: Array<{ label: string; score: string }> = [
    { label: 'L0 Boot Camp:', score: `${cert.level0Score.toFixed(1)}/10` },
    ...TICKET_LEVELS.map((t) => ({
      label: `L${t.levelId} Ticket:`,
      score: `${(cert.levelScores[t.levelId] ?? 0).toFixed(1)}/18`,
    })),
  ];

  let ly = ledgerY + 40;
  for (const r of ledgerRows) {
    ctx.font = `500 10.8px ${FONT_MONO}`;
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'left';
    ctx.fillText(r.label, ledgerX + 13, ly);

    ctx.font = `700 10.8px ${FONT_MONO}`;
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'right';
    ctx.fillText(r.score, ledgerX + cardW - 13, ly);
    ly += 16.2;
  }

  // Total divider + bold score
  const totalRuleY = ly - 8;
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.40)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ledgerX + 13, totalRuleY);
  ctx.lineTo(ledgerX + cardW - 13, totalRuleY);
  ctx.stroke();

  const totalTextY = totalRuleY + 15;
  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.fillStyle = '#0c1d3d';
  ctx.textAlign = 'left';
  ctx.fillText('Total:', ledgerX + 13, totalTextY);

  ctx.font = `800 11.5px ${FONT_MONO}`;
  ctx.fillStyle = '#92400e';
  ctx.textAlign = 'right';
  ctx.fillText(`${cert.finalScore.toFixed(1)}/100`, ledgerX + cardW - 13, totalTextY);

  curY += masterySectionH + gapY;

  // ── 7. Personalized Qualitative Performance Review Card ───────────────────────────────────
  roundedRectPath(ctx, contentX, curY, contentW, reviewCardH, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 36, 71, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Review Header Row
  const revHeaderY = curY + 18;
  drawSparklesIcon(ctx, contentX + reviewPadX, revHeaderY + 1);
  ctx.fillStyle = '#0c1d3d';
  ctx.font = `700 11.8px ${FONT_DISPLAY}`;
  ctx.textBaseline = 'alphabetic';
  drawTrackedText(
    ctx,
    'PERSONALIZED QUALITATIVE PERFORMANCE REVIEW',
    contentX + reviewPadX + 23,
    revHeaderY + 13,
    1.15,
    'left'
  );

  // Headline Pill Badge on right
  const headlineText = cert.qualitativeFeedback.headline || 'Distinguished Mastery';
  ctx.font = `700 11px ${FONT_SANS}`;
  const pillTextW = ctx.measureText(headlineText).width;
  const pillW = pillTextW + 24;
  const pillH = 22;
  const pillX = contentX + contentW - reviewPadX - pillW;
  const pillY = revHeaderY - 2;
  roundedRectPath(ctx, pillX, pillY, pillW, pillH, 11);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.40)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#78350f';
  ctx.textAlign = 'center';
  ctx.fillText(headlineText, pillX + pillW / 2, pillY + 14.5);

  // Header bottom rule
  const hr1Y = revHeaderY + 27;
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX + reviewPadX, hr1Y);
  ctx.lineTo(contentX + contentW - reviewPadX, hr1Y);
  ctx.stroke();

  // Strengths summary paragraph
  let sumY = hr1Y + 23;
  ctx.fillStyle = '#1e293b';
  ctx.font = `500 16.5px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  for (const line of summaryLines) {
    ctx.fillText(line, contentX + reviewPadX, sumY);
    sumY += 23;
  }

  // Mid divider
  const hr2Y = sumY - 7;
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
  ctx.beginPath();
  ctx.moveTo(contentX + reviewPadX, hr2Y);
  ctx.lineTo(contentX + contentW - reviewPadX, hr2Y);
  ctx.stroke();

  // Growth Tips Subhead
  const tipsHeadY = hr2Y + 20;
  ctx.fillStyle = '#0c1d3d';
  ctx.font = `700 10.8px ${FONT_DISPLAY}`;
  drawTrackedText(
    ctx,
    'CONCRETE NEXT-LEVEL GROWTH RECOMMENDATIONS',
    contentX + reviewPadX,
    tipsHeadY,
    1.1,
    'left'
  );

  // Numbered Growth Tips
  let tipY = tipsHeadY + 14;
  tipLinesList.forEach((lines, idx) => {
    const circleCx = contentX + reviewPadX + 8.5;
    const circleCy = tipY + 6.5;
    ctx.beginPath();
    ctx.arc(circleCx, circleCy, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0f2447';
    ctx.fill();

    ctx.fillStyle = '#fcd34d';
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), circleCx, circleCy + 0.5);

    ctx.fillStyle = '#334155';
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let lineY = tipY + 11;
    for (const line of lines) {
      ctx.fillText(line, contentX + reviewPadX + 26, lineY);
      lineY += 17.5;
    }
    tipY += Math.max(18, lines.length * 17.5) + 8;
  });

  curY += reviewCardH + 18;

  // ── Ornamental Divider 2 ──────────────────────────────────────────────────────────────────
  drawOrnamentalDivider(ctx, contentX, curY, contentW);
  curY += 22 + 12;

  // ── 8. Official Faculty Wavy Cursive Signatures & Ribboned Golden BCC Seal ────────────────
  const colW3 = contentW / 3;
  const leftSigCx = contentX + colW3 * 0.5;
  const sealCx = contentX + colW3 * 1.5;
  const rightSigCx = contentX + colW3 * 2.5;

  const facultyBlocks: Array<{ name: string; cx: number; variant: 'wesley' | 'timothy' }> = [
    { name: 'Wesley Frogge', cx: leftSigCx, variant: 'wesley' },
    { name: 'Timothy Brinkley', cx: rightSigCx, variant: 'timothy' },
  ];

  facultyBlocks.forEach((fac) => {
    drawWavyCursiveSignature(ctx, fac.cx, curY + 26, fac.name, fac.variant);

    // Tapered gold signature line
    const lineW = 228;
    const lineY = curY + 118;
    const lineGrad = ctx.createLinearGradient(fac.cx - lineW / 2, lineY, fac.cx + lineW / 2, lineY);
    lineGrad.addColorStop(0, 'rgba(146, 64, 14, 0)');
    lineGrad.addColorStop(0.5, 'rgba(146, 64, 14, 0.78)');
    lineGrad.addColorStop(1, 'rgba(146, 64, 14, 0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fac.cx - lineW / 2, lineY);
    ctx.lineTo(fac.cx + lineW / 2, lineY);
    ctx.stroke();

    // Faculty Name
    ctx.fillStyle = '#0c1d3d';
    ctx.font = `800 14.5px ${FONT_DISPLAY}`;
    ctx.textBaseline = 'alphabetic';
    drawTrackedText(ctx, fac.name, fac.cx, lineY + 24, 0.7, 'center');

    // Course Title
    ctx.fillStyle = '#475569';
    ctx.font = `italic 600 14.5px ${FONT_SERIF}`;
    ctx.textAlign = 'center';
    ctx.fillText('Instructor · CBIS 15 Information Networking', fac.cx, lineY + 44);

    // Institution
    ctx.fillStyle = 'rgba(120, 53, 15, 0.78)';
    ctx.font = `700 10px ${FONT_DISPLAY}`;
    drawTrackedText(ctx, 'BARSTOW COMMUNITY COLLEGE', fac.cx, lineY + 62, 1.4, 'center');
  });

  // Center Ribboned Golden BCC Seal
  drawGoldenBccSeal(ctx, sealCx, curY + 2, 206);

  curY += sigSealSectionH + 18;

  // ── 9. Footer Verification Seal Line ──────────────────────────────────────────────────────
  ctx.strokeStyle = 'rgba(146, 64, 14, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(contentX, curY);
  ctx.lineTo(contentX + contentW, curY);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = `italic 600 13px ${FONT_SERIF}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    'Barstow Community College · CBIS 15 (Information Networking) · Cisco Packet Tracer & CompTIA Network+ Chapter 18',
    contentX,
    curY + 21
  );

  ctx.fillStyle = '#0c1d3d';
  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(`Verified Record: ${cert.verificationId}`, contentX + contentW, curY + 21);

  ctx.restore(); // end inner sheet clip

  // ── Export PNG Blob & Data URL ────────────────────────────────────────────────────────────
  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to encode certificate PNG image.'));
    }, 'image/png');
  });

  const fileName = `BCC_CBIS15_Certificate_${sanitizeFileName(cert.studentName)}.png`;

  return {
    blob,
    dataUrl,
    fileName,
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Generates the high-resolution PNG certificate and triggers an immediate browser file download.
 */
export async function downloadCertificatePng(cert: CertificateRecord): Promise<RenderedCertificatePng> {
  const rendered = await renderCertificateToPng(cert);
  const objectUrl = URL.createObjectURL(rendered.blob);

  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = rendered.fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
  }

  return rendered;
}
