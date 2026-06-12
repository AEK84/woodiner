// خروجی G-code (آزمایشی) از چیدمان یک ورق — ریاضی خالص، تست‌دار، بدون وابستگی UI
//
// قراردادها:
//   - واحد میلی‌متر؛ مبدأ کار (X0 Y0) گوشه پایین-چپ ورق، Z0 روی سطح ورق.
//   - محور y مثل DXF قرینه می‌شود تا چیدمان دستگاه با نقشه چاپی یکی باشد.
//   - مسیر برش هر قطعه به اندازه شعاع تیغ بیرون از خط قطعه می‌رود تا ابعاد
//     نهایی دقیق بماند؛ لازمه‌اش این است که فاصله قطعات (kerf در تنظیمات)
//     کمتر از قطر تیغ نباشد — این هشدار در UI داده می‌شود.
//   - برش چندپاسه تا عمق «ضخامت ورق + عبور از زیر» با گام passDepth.
//   - کامنت‌ها فقط ASCII — برخی کنترلرها با یونیکد در فایل NC مشکل دارند.
import type { CncConfig, CncPreset, SheetSize } from "../types";
import type { SheetLayout } from "../nesting/nesting";

export interface GcodeJob {
  /** ضخامت متریال این گروه (mm) — از تنظیمات سراسری T یا BT */
  thickness: number;
  /** برچسب ASCII داخل کامنت سربرگ، مثلاً "body sheet 1/3" */
  label: string;
}

export const CNC_PRESET_LABELS: Record<CncPreset, string> = {
  ncstudio: "NC Studio",
  mach3: "Mach3",
  grbl: "GRBL",
  custom: "سفارشی",
};

function num(v: number): string {
  return String(Math.round(v * 1000) / 1000);
}

/** جایگزینی توکن‌های header/footer سفارشی */
function expand(lines: string, cnc: CncConfig): string[] {
  return lines
    .replace(/\{S\}/g, num(cnc.spindleSpeed))
    .replace(/\{SAFEZ\}/g, num(cnc.safeZ))
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

function headerLines(cnc: CncConfig): string[] {
  const S = num(cnc.spindleSpeed);
  const Z = num(cnc.safeZ);
  switch (cnc.preset) {
    case "ncstudio":
      return ["G90 G54", "G21", `G0 Z${Z}`, `M03 S${S}`];
    case "mach3":
      return ["G21 G90 G94 G17", `G0 Z${Z}`, `M3 S${S}`];
    case "grbl":
      return ["G21", "G90", "G94", "G17", `G0 Z${Z}`, `M3 S${S}`];
    case "custom":
      return expand(cnc.customHeader, cnc);
  }
}

function footerLines(cnc: CncConfig): string[] {
  const Z = num(cnc.safeZ);
  switch (cnc.preset) {
    case "ncstudio":
      return [`G0 Z${Z}`, "M05", "M30"];
    case "mach3":
    case "grbl":
      return [`G0 Z${Z}`, "M5", "M30"];
    case "custom":
      return expand(cnc.customFooter, cnc);
  }
}

/** عمق‌های پاس‌های متوالی تا برش کامل، مثلاً ضخامت ۱۶+۰.۵ با پاس ۶ → [6, 12, 16.5] */
export function passDepths(thickness: number, cnc: CncConfig): number[] {
  const total = thickness + cnc.cutThrough;
  const step = cnc.passDepth > 0 ? cnc.passDepth : total;
  const out: number[] = [];
  for (let d = step; d < total; d += step) out.push(Math.round(d * 1000) / 1000);
  out.push(Math.round(total * 1000) / 1000);
  return out;
}

/**
 * G-code کامل یک ورق: کانتور مستطیلی دور هر قطعه (پادساعت‌گرد)، چندپاسه.
 * ترتیب برش همان ترتیب چیدمان است.
 */
export function sheetLayoutToGcode(
  layout: SheetLayout,
  sheet: SheetSize,
  trim: number,
  cnc: CncConfig,
  job: GcodeJob
): string {
  const r = cnc.toolDiameter / 2;
  const W = sheet.width;
  const depths = passDepths(job.thickness, cnc);
  const lines: string[] = [
    `(Woodiner - ${job.label})`,
    `(sheet ${num(sheet.length)}x${num(sheet.width)} mm, material ${num(job.thickness)} mm)`,
    "(origin: bottom-left corner of sheet, Z0 = top of material)",
    `(tool dia ${num(cnc.toolDiameter)} mm, ${depths.length} pass(es), feed ${num(cnc.feedRate)} mm/min)`,
    ...headerLines(cnc),
  ];

  for (const p of layout.placements) {
    const x = trim + p.x;
    const y = W - (trim + p.y) - p.width; // قرینه‌سازی y تا چیدمان با نقشه چاپی یکی شود
    // گوشه‌های مسیر برشِ بیرون‌رفته به اندازه شعاع تیغ
    const x0 = x - r;
    const y0 = y - r;
    const x1 = x + p.length + r;
    const y1 = y + p.width + r;
    lines.push(
      `(piece ${p.piece.num}: ${num(p.length)}x${num(p.width)})`,
      `G0 Z${num(cnc.safeZ)}`,
      `G0 X${num(x0)} Y${num(y0)}`
    );
    for (const d of depths) {
      lines.push(
        `G1 Z${num(-d)} F${num(cnc.plungeRate)}`,
        `G1 X${num(x1)} Y${num(y0)} F${num(cnc.feedRate)}`,
        `G1 X${num(x1)} Y${num(y1)}`,
        `G1 X${num(x0)} Y${num(y1)}`,
        `G1 X${num(x0)} Y${num(y0)}`
      );
    }
    lines.push(`G0 Z${num(cnc.safeZ)}`);
  }

  lines.push(...footerLines(cnc));
  return lines.join("\r\n") + "\r\n";
}
