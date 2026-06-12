// موتور فرمول — محاسبه ریاضی خالص با mathjs محدود؛ هیچ منطق AI در runtime وجود ندارد.
import { create, all } from "mathjs";

const math = create(all, {});

// فقط این توابع در فرمول‌ها مجازند
const ALLOWED_FUNCTIONS = new Set([
  "round",
  "floor",
  "ceil",
  "min",
  "max",
  "abs",
  "sqrt",
  "mod",
]);

export type FormulaScope = Record<string, number>;

export class FormulaError extends Error {}

/** متغیرهای استاندارد فرمول برای نمایش راهنما، چیپ‌ها و ترجمه فارسی */
export const FORMULA_VARIABLES: { name: string; label: string }[] = [
  { name: "W", label: "طول یونیت" },
  { name: "H", label: "ارتفاع یونیت" },
  { name: "D", label: "عمق یونیت" },
  { name: "T", label: "ضخامت ورق" },
  { name: "BT", label: "ضخامت پشت‌بند" },
  { name: "RAIL", label: "سهم ریل کشو" },
  { name: "GD", label: "عمق شیار" },
  { name: "GW", label: "پهنای شیار" },
  { name: "GO", label: "فاصله شیار از لبه" },
];

/** ترجمه فارسی روان فرمول برای نمایش زیر ورودی، مثلاً «طول یونیت − ۲ × ضخامت ورق» */
export function describeFormula(expr: string): string {
  if (!expr || !expr.trim()) return "";
  let s = expr;
  const sorted = [...FORMULA_VARIABLES].sort(
    (a, b) => b.name.length - a.name.length
  );
  for (const v of sorted) {
    s = s.replace(new RegExp(`\\b${v.name}\\b`, "g"), v.label);
  }
  return s
    .replace(/\*/g, " × ")
    .replace(/\//g, " ÷ ")
    .replace(/-/g, " − ")
    .replace(/\+/g, " + ")
    .replace(/>=/g, " بزرگ‌تر یا مساوی ")
    .replace(/<=/g, " کوچک‌تر یا مساوی ")
    .replace(/>/g, " بزرگ‌تر از ")
    .replace(/</g, " کوچک‌تر از ")
    .replace(/\?/g, " ⟵ آنگاه ")
    .replace(/:/g, " وگرنه ")
    .replace(/\s+/g, " ")
    .trim();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function compileChecked(expr: string, scope: FormulaScope) {
  if (!expr || !expr.trim()) {
    throw new FormulaError("فرمول خالی است");
  }
  let node: any;
  try {
    node = math.parse(expr);
  } catch (e) {
    throw new FormulaError(
      `خطای نگارش فرمول: ${e instanceof Error ? e.message : String(e)}`
    );
  }
  node.traverse((n: any, path: string, parent: any) => {
    if (n.type === "FunctionNode") {
      const fnName: string = n.fn?.name ?? "";
      if (!ALLOWED_FUNCTIONS.has(fnName)) {
        throw new FormulaError(`تابع غیرمجاز در فرمول: ${fnName}`);
      }
    } else if (n.type === "SymbolNode") {
      // نام تابع، خودش SymbolNode است — آن را رد کن
      if (parent && parent.type === "FunctionNode" && path === "fn") return;
      if (!(n.name in scope)) {
        throw new FormulaError(`متغیر ناشناخته در فرمول: ${n.name}`);
      }
    } else if (
      n.type === "AssignmentNode" ||
      n.type === "FunctionAssignmentNode" ||
      n.type === "BlockNode" ||
      n.type === "ObjectNode"
    ) {
      throw new FormulaError("عبارت غیرمجاز در فرمول");
    }
  });
  return node.compile();
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** اگر فرمول نامعتبر باشد پیام خطا (فارسی) برمی‌گرداند، وگرنه null */
export function validateFormula(expr: string, scope: FormulaScope): string | null {
  try {
    compileChecked(expr, scope);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : "فرمول نامعتبر است";
  }
}

/** ارزیابی فرمول با scope داده‌شده — نتیجه با دقت ۰٫۱ میلی‌متر گرد می‌شود */
export function evaluateFormula(expr: string, scope: FormulaScope): number {
  const compiled = compileChecked(expr, scope);
  const result = compiled.evaluate({ ...scope });
  const num =
    typeof result === "boolean" ? (result ? 1 : 0) : Number(result);
  if (!Number.isFinite(num)) {
    throw new FormulaError("نتیجه فرمول عدد معتبر نیست");
  }
  return Math.round(num * 10) / 10;
}
