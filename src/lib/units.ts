// تبدیل واحد نمایش — واحد انتخابی به صورت یونیورسال در همه ورودی/خروجی‌ها اعمال می‌شود.
// ذخیره داخلی و فرمول‌ها همیشه میلی‌متر هستند تا دقت برش و G-code آینده حفظ شود.
import type { DisplayUnit } from "./types";

/** میلی‌متر داخلی → عدد قابل نمایش در واحد انتخابی (cm با دقت ۰٫۰۱) */
export function toDisplay(mm: number, unit: DisplayUnit): number {
  if (unit === "cm") return Math.round(mm * 10) / 100;
  return mm;
}

/** عدد واردشده توسط کاربر در واحد انتخابی → میلی‌متر داخلی (دقت ۰٫۱) */
export function fromDisplay(value: number, unit: DisplayUnit): number {
  const mm = unit === "cm" ? value * 10 : value;
  return Math.round(mm * 10) / 10;
}

export function unitSuffix(unit: DisplayUnit): string {
  return unit === "cm" ? "cm" : "mm";
}

export function unitLabelFa(unit: DisplayUnit): string {
  return unit === "cm" ? "سانتی‌متر" : "میلی‌متر";
}
