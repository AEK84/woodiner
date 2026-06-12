// چیدمان قطعات روی ورق (Nesting) — ریاضی خالص، تست‌دار، بدون وابستگی UI
//
// دو الگوریتم با سوییچ:
//   - guillotine: همه برش‌ها سرتاسری — قابل اجرا روی اره دورکن کارگاه
//   - maxrects:   چیدمان آزاد MaxRects (BSSF) — پرت کمتر، مناسب برش CNC
//
// قراردادها:
//   - محور x در راستای طول ورق، محور y در راستای عرض ورق؛ مبدأ گوشه ورق.
//   - رگه ورق در راستای طول ورق فرض می‌شود. قطعه «راه طول» نباید بچرخد،
//     «راه عرض» حتماً چرخیده چیده می‌شود، «آزاد» هر دو جهت مجاز است.
//   - kerf (ضخامت تیغه) به ابعاد هر قطعه و trim (پیرایش لبه) به حاشیه ورق
//     اعمال می‌شود؛ ناحیه مفید kerf اضافه می‌گیرد تا قطعه آخر به لبه برسد.
import type {
  CutPart,
  GrainDirection,
  NestingMode,
  SheetSize,
} from "../types";

export interface NestOptions {
  mode: NestingMode;
  kerf: number; // mm
  trim: number; // mm — از هر چهار طرف ورق
}

/** یک قطعه منفرد (پس از باز شدن تعداد) */
export interface NestPiece {
  key: string; // CutPart.key
  num: number; // شماره ردیف قطعه در گروه — برچسب SVG و جدول راهنما
  label: string;
  unitLabel: string;
  length: number; // mm
  width: number; // mm
  grain: GrainDirection;
}

export interface Placement {
  piece: NestPiece;
  x: number; // mm از ابتدای طول ورق (بعد از trim)
  y: number; // mm از ابتدای عرض ورق (بعد از trim)
  length: number; // بعد چیده‌شده در راستای x (پس از چرخش احتمالی)
  width: number; // بعد چیده‌شده در راستای y
  rotated: boolean;
}

export interface SheetLayout {
  placements: Placement[];
  /** مساحت خالص قطعات این ورق (mm²) */
  placedArea: number;
  /** درصد استفاده نسبت به کل ورق */
  usedPercent: number;
}

export interface NestResult {
  sheet: SheetSize;
  mode: NestingMode;
  sheets: SheetLayout[];
  /** قطعاتی که در هیچ جهتی داخل ورق جا نمی‌شوند */
  unplaced: NestPiece[];
  totalPieces: number;
  placedPieces: number;
  /** مساحت خالص قطعات چیده‌شده (m²) */
  placedAreaM2: number;
  /** مساحت کل ورق‌های مصرفی (m²) */
  sheetsAreaM2: number;
  /** درصد پرت = ۱ − قطعات/ورق‌ها */
  wastePercent: number;
}

interface FreeRect {
  x: number;
  y: number;
  l: number;
  w: number;
}

/** جهت‌های مجاز چیدن قطعه با توجه به قید رگه (ابعاد شامل kerf) */
function orientations(
  pl: number,
  pw: number,
  grain: GrainDirection
): { l: number; w: number; rotated: boolean }[] {
  if (grain === "length") return [{ l: pl, w: pw, rotated: false }];
  if (grain === "width") return [{ l: pw, w: pl, rotated: true }];
  if (pl === pw) return [{ l: pl, w: pw, rotated: false }];
  return [
    { l: pl, w: pw, rotated: false },
    { l: pw, w: pl, rotated: true },
  ];
}

/* ---------------- MaxRects (Best Short Side Fit) ---------------- */

function splitFreeRect(free: FreeRect, used: FreeRect): FreeRect[] | null {
  // بدون هم‌پوشانی → دست‌نخورده بماند
  if (
    used.x >= free.x + free.l ||
    used.x + used.l <= free.x ||
    used.y >= free.y + free.w ||
    used.y + used.w <= free.y
  ) {
    return null;
  }
  const out: FreeRect[] = [];
  // باقی‌مانده چپ/راست (راستای x)
  if (used.x > free.x) {
    out.push({ x: free.x, y: free.y, l: used.x - free.x, w: free.w });
  }
  if (used.x + used.l < free.x + free.l) {
    out.push({
      x: used.x + used.l,
      y: free.y,
      l: free.x + free.l - (used.x + used.l),
      w: free.w,
    });
  }
  // باقی‌مانده پایین/بالا (راستای y)
  if (used.y > free.y) {
    out.push({ x: free.x, y: free.y, l: free.l, w: used.y - free.y });
  }
  if (used.y + used.w < free.y + free.w) {
    out.push({
      x: free.x,
      y: used.y + used.w,
      l: free.l,
      w: free.y + free.w - (used.y + used.w),
    });
  }
  return out;
}

function pruneContained(rects: FreeRect[]): FreeRect[] {
  return rects.filter(
    (a, i) =>
      !rects.some(
        (b, j) =>
          j !== i &&
          b.x <= a.x &&
          b.y <= a.y &&
          b.x + b.l >= a.x + a.l &&
          b.y + b.w >= a.y + a.w &&
          // در تساوی کامل فقط یکی بماند
          (b.l * b.w > a.l * a.w || j < i)
      )
  );
}

function placeMaxRects(
  freeRects: FreeRect[],
  pl: number,
  pw: number,
  grain: GrainDirection
): { rect: FreeRect; l: number; w: number; rotated: boolean } | null {
  let best: {
    rect: FreeRect;
    l: number;
    w: number;
    rotated: boolean;
    shortFit: number;
    longFit: number;
  } | null = null;
  for (const rect of freeRects) {
    for (const o of orientations(pl, pw, grain)) {
      if (o.l > rect.l || o.w > rect.w) continue;
      const dl = rect.l - o.l;
      const dw = rect.w - o.w;
      const shortFit = Math.min(dl, dw);
      const longFit = Math.max(dl, dw);
      if (
        !best ||
        shortFit < best.shortFit ||
        (shortFit === best.shortFit && longFit < best.longFit)
      ) {
        best = { rect, l: o.l, w: o.w, rotated: o.rotated, shortFit, longFit };
      }
    }
  }
  return best;
}

/* ---------------- Guillotine (Best Area Fit + برش سرتاسری) ---------------- */

function placeGuillotine(
  freeRects: FreeRect[],
  pl: number,
  pw: number,
  grain: GrainDirection
): { index: number; l: number; w: number; rotated: boolean } | null {
  let best: {
    index: number;
    l: number;
    w: number;
    rotated: boolean;
    leftover: number;
  } | null = null;
  freeRects.forEach((rect, index) => {
    for (const o of orientations(pl, pw, grain)) {
      if (o.l > rect.l || o.w > rect.w) continue;
      const leftover = rect.l * rect.w - o.l * o.w;
      if (!best || leftover < best.leftover) {
        best = { index, l: o.l, w: o.w, rotated: o.rotated, leftover };
      }
    }
  });
  return best;
}

/** تقسیم گیوتینی فضای باقی‌مانده به دو مستطیل با یک برش سرتاسری */
function guillotineSplit(
  rect: FreeRect,
  pl: number,
  pw: number
): FreeRect[] {
  const leftoverL = rect.l - pl;
  const leftoverW = rect.w - pw;
  const out: FreeRect[] = [];
  if (leftoverL <= leftoverW) {
    // برش افقی سرتاسری: نوار بالایی تمام‌عرض، باقی‌مانده راست کوتاه
    if (leftoverL > 0) out.push({ x: rect.x + pl, y: rect.y, l: leftoverL, w: pw });
    if (leftoverW > 0) out.push({ x: rect.x, y: rect.y + pw, l: rect.l, w: leftoverW });
  } else {
    // برش عمودی سرتاسری: ستون راست تمام‌ارتفاع، باقی‌مانده بالای قطعه
    if (leftoverL > 0) out.push({ x: rect.x + pl, y: rect.y, l: leftoverL, w: rect.w });
    if (leftoverW > 0) out.push({ x: rect.x, y: rect.y + pw, l: pl, w: leftoverW });
  }
  return out;
}

/* ---------------- چیدمان یک ورق و چند ورق ---------------- */

/** چیدن حداکثر قطعات ممکن روی یک ورق؛ قطعات جانشده برمی‌گردند */
function packOneSheet(
  pieces: NestPiece[],
  usableL: number,
  usableW: number,
  kerf: number,
  mode: NestingMode
): { placements: Placement[]; remaining: NestPiece[] } {
  // ناحیه مفید kerf اضافه می‌گیرد چون footprint هر قطعه kerf دارد
  // ولی برش آخرِ چسبیده به لبه، تیغه‌خور لازم ندارد
  let freeRects: FreeRect[] = [
    { x: 0, y: 0, l: usableL + kerf, w: usableW + kerf },
  ];
  const placements: Placement[] = [];
  const remaining: NestPiece[] = [];

  for (const piece of pieces) {
    const pl = piece.length + kerf;
    const pw = piece.width + kerf;
    if (mode === "maxrects") {
      const fit = placeMaxRects(freeRects, pl, pw, piece.grain);
      if (!fit) {
        remaining.push(piece);
        continue;
      }
      const used: FreeRect = { x: fit.rect.x, y: fit.rect.y, l: fit.l, w: fit.w };
      placements.push({
        piece,
        x: used.x,
        y: used.y,
        length: fit.l - kerf,
        width: fit.w - kerf,
        rotated: fit.rotated,
      });
      const next: FreeRect[] = [];
      for (const free of freeRects) {
        const split = splitFreeRect(free, used);
        if (split === null) next.push(free);
        else next.push(...split);
      }
      freeRects = pruneContained(next);
    } else {
      const fit = placeGuillotine(freeRects, pl, pw, piece.grain);
      if (!fit) {
        remaining.push(piece);
        continue;
      }
      const rect = freeRects[fit.index];
      placements.push({
        piece,
        x: rect.x,
        y: rect.y,
        length: fit.l - kerf,
        width: fit.w - kerf,
        rotated: fit.rotated,
      });
      freeRects.splice(fit.index, 1, ...guillotineSplit(rect, fit.l, fit.w));
    }
  }
  return { placements, remaining };
}

/** باز کردن ردیف‌های لیست برش به قطعات منفرد با شماره ردیف */
export function expandParts(parts: CutPart[]): NestPiece[] {
  const pieces: NestPiece[] = [];
  parts.forEach((p, i) => {
    for (let k = 0; k < p.qty; k++) {
      pieces.push({
        key: p.key,
        num: i + 1,
        label: p.partName,
        unitLabel: p.unitLabel,
        length: p.length,
        width: p.width,
        grain: p.grainDirection,
      });
    }
  });
  return pieces;
}

/** چیدمان کامل یک گروه متریال روی ورق انتخابی */
export function nestParts(
  parts: CutPart[],
  sheet: SheetSize,
  opts: NestOptions
): NestResult {
  const usableL = sheet.length - 2 * opts.trim;
  const usableW = sheet.width - 2 * opts.trim;

  // مرتب‌سازی نزولی: اول بزرگ‌ترین بعد، بعد مساحت — چیدمان پایدار و بهتر
  const pieces = expandParts(parts).sort((a, b) => {
    const am = Math.max(a.length, a.width);
    const bm = Math.max(b.length, b.width);
    if (bm !== am) return bm - am;
    return b.length * b.width - a.length * a.width;
  });

  const sheets: SheetLayout[] = [];
  const unplaced: NestPiece[] = [];
  let remaining = pieces;
  const sheetArea = sheet.length * sheet.width;

  while (remaining.length > 0) {
    const { placements, remaining: rest } = packOneSheet(
      remaining,
      usableL,
      usableW,
      opts.kerf,
      opts.mode
    );
    if (placements.length === 0) {
      // هیچ قطعه‌ای روی ورق خالی جا نشد → خارج از ابعاد ورق
      unplaced.push(...rest);
      break;
    }
    const placedArea = placements.reduce(
      (s, p) => s + p.length * p.width,
      0
    );
    sheets.push({
      placements,
      placedArea,
      usedPercent: Math.round((placedArea / sheetArea) * 1000) / 10,
    });
    remaining = rest;
  }

  const placedArea = sheets.reduce((s, sh) => s + sh.placedArea, 0);
  const sheetsArea = sheets.length * sheetArea;
  const totalPieces = pieces.length;
  return {
    sheet,
    mode: opts.mode,
    sheets,
    unplaced,
    totalPieces,
    placedPieces: totalPieces - unplaced.length,
    placedAreaM2: Math.round((placedArea / 1e6) * 100) / 100,
    sheetsAreaM2: Math.round((sheetsArea / 1e6) * 100) / 100,
    wastePercent:
      sheetsArea > 0
        ? Math.round((1 - placedArea / sheetsArea) * 1000) / 10
        : 0,
  };
}

/**
 * پیشنهاد بهینه‌ترین سایز ورق برای یک گروه: همه سایزها امتحان می‌شود؛
 * اولویت با کمترین قطعه جانشده، سپس کمترین مساحت ورق مصرفی.
 */
export function suggestSheet(
  parts: CutPart[],
  sizes: SheetSize[],
  opts: NestOptions
): string | null {
  if (parts.length === 0 || sizes.length === 0) return null;
  let best: { id: string; unplaced: number; area: number } | null = null;
  for (const sheet of sizes) {
    const r = nestParts(parts, sheet, opts);
    const cand = {
      id: sheet.id,
      unplaced: r.unplaced.length,
      area: r.sheetsAreaM2,
    };
    if (
      !best ||
      cand.unplaced < best.unplaced ||
      (cand.unplaced === best.unplaced && cand.area < best.area)
    ) {
      best = cand;
    }
  }
  return best?.id ?? null;
}
