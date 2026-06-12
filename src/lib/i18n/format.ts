const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** تبدیل ارقام لاتین به فارسی برای نمایش در UI (خروجی فایل‌ها همیشه لاتین می‌ماند) */
export function faNum(value: number | string): string {
  return String(value).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** نرمال‌سازی ورودی کاربر: ارقام فارسی/عربی → لاتین، ممیز فارسی → نقطه */
export function normalizeDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/٫/g, ".");
}

export function parseNum(s: string): number {
  const n = parseFloat(normalizeDigits(String(s)).trim());
  return Number.isFinite(n) ? n : NaN;
}

/** تاریخ شمسی — تقویم پیش‌فرض fa-IR در Intl جلالی است */
export function faDate(ts: number | string | Date): string {
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
    new Date(ts)
  );
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
