import type { CutPart, DisplayUnit } from "../types";
import { GRAIN_LABELS } from "../labels";
import { toDisplay, unitSuffix } from "../units";
import { downloadBlob } from "./download";

/** سرستون‌ها — برای پشت‌بند (فیبر) ستون نوار/شیار حذف می‌شود */
export function cutlistHeaders(
  unit: DisplayUnit,
  includeBandGroove: boolean
): string[] {
  const u = unitSuffix(unit);
  return [
    "ردیف",
    "یونیت",
    "نام قطعه",
    `طول (${u})`,
    `عرض (${u})`,
    "تعداد",
    ...(includeBandGroove ? ["نوار", "شیار"] : []),
    "جهت رگه",
    "جنس",
  ];
}

export function cutPartRow(
  p: CutPart,
  index: number,
  materialName: string,
  unit: DisplayUnit,
  includeBandGroove: boolean
): (string | number)[] {
  return [
    index + 1,
    p.unitLabel,
    p.partName,
    toDisplay(p.length, unit),
    toDisplay(p.width, unit),
    p.qty,
    ...(includeBandGroove ? [p.edgeBandingText, p.grooveText] : []),
    GRAIN_LABELS[p.grainDirection],
    materialName,
  ];
}

function escapeCell(v: string | number): string {
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** خروجی CSV با BOM تا اکسل فارسی را درست نمایش دهد — اعداد همیشه لاتین */
export function exportCsv(
  parts: CutPart[],
  materialName: string,
  filename: string,
  unit: DisplayUnit,
  includeBandGroove: boolean
): void {
  const rows = [
    cutlistHeaders(unit, includeBandGroove),
    ...parts.map((p, i) =>
      cutPartRow(p, i, materialName, unit, includeBandGroove)
    ),
  ];
  const BOM = String.fromCharCode(0xfeff);
  const csv =
    BOM + rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");
  downloadBlob(csv, filename, "text/csv;charset=utf-8");
}
