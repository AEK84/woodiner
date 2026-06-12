"use client";

import { useEffect, useRef, useState } from "react";
import { Calculator01Icon, Cancel01Icon } from "hugeicons-react";
import {
  describeFormula,
  evaluateFormula,
  validateFormula,
  FORMULA_VARIABLES,
  type FormulaScope,
} from "@/lib/engine/formula";
import { Button } from "./ui";

interface FormulaCalculatorProps {
  open: boolean;
  title: string;
  initialValue: string;
  scope: FormulaScope;
  onSubmit: (value: string) => void;
  onClose: () => void;
}

/** دکمه‌های صفحه‌کلید: برچسب نمایشی ← متن درج‌شونده */
const KEYPAD: { label: string; insert: string }[][] = [
  [
    { label: "7", insert: "7" },
    { label: "8", insert: "8" },
    { label: "9", insert: "9" },
    { label: "÷", insert: " / " },
  ],
  [
    { label: "4", insert: "4" },
    { label: "5", insert: "5" },
    { label: "6", insert: "6" },
    { label: "×", insert: " * " },
  ],
  [
    { label: "1", insert: "1" },
    { label: "2", insert: "2" },
    { label: "3", insert: "3" },
    { label: "−", insert: " - " },
  ],
  [
    { label: "0", insert: "0" },
    { label: ".", insert: "." },
    { label: "( )", insert: "()" },
    { label: "+", insert: " + " },
  ],
];

const CONDITION_KEYS: { label: string; insert: string; hint: string }[] = [
  { label: ">", insert: " > ", hint: "بزرگ‌تر از" },
  { label: "<", insert: " < ", hint: "کوچک‌تر از" },
  { label: "؟", insert: " ? ", hint: "آنگاه" },
  { label: ":", insert: " : ", hint: "وگرنه" },
];

export default function FormulaCalculator({
  open,
  title,
  initialValue,
  scope,
  onSubmit,
  onClose,
}: FormulaCalculatorProps) {
  const [expr, setExpr] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setExpr(initialValue);
      // فوکوس روی ورودی تا تایپ مستقیم هم ممکن باشد
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, initialValue]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const error = validateFormula(expr, scope);
  let preview = "";
  if (!error) {
    try {
      preview = String(evaluateFormula(expr, scope));
    } catch {
      preview = "؟";
    }
  }

  /** درج متن در محل مکان‌نما — برای «( )» مکان‌نما داخل پرانتز می‌رود */
  function insert(text: string) {
    const el = inputRef.current;
    const start = el?.selectionStart ?? expr.length;
    const end = el?.selectionEnd ?? expr.length;
    const next = expr.slice(0, start) + text + expr.slice(end);
    setExpr(next);
    const cursor =
      text === "()" ? start + 1 : start + text.length;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(cursor, cursor);
    });
  }

  function backspace() {
    const el = inputRef.current;
    const start = el?.selectionStart ?? expr.length;
    const end = el?.selectionEnd ?? expr.length;
    if (start === end && start === 0) return;
    const from = start === end ? start - 1 : start;
    const next = expr.slice(0, from) + expr.slice(end);
    setExpr(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(from, from);
    });
  }

  function submit() {
    if (error) return;
    onSubmit(expr.trim());
    onClose();
  }

  const keyClass =
    "min-h-12 rounded-xl bg-white border border-stone-200 font-mono text-lg cursor-pointer hover:bg-wood-50 active:bg-wood-100 select-none";

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="bg-stone-50 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[94dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-stone-50 border-b border-stone-200 px-4 py-3 flex items-center justify-between gap-3 z-10">
          <h2 className="font-bold flex items-center gap-2">
            <Calculator01Icon size={20} className="text-wood-700" />
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200 cursor-pointer"
          >
            <Cancel01Icon size={20} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {/* نمایشگر فرمول — تایپ مستقیم هم ممکن است */}
          <input
            ref={inputRef}
            type="text"
            dir="ltr"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            className={`w-full rounded-xl border-2 bg-white px-3 min-h-14 font-mono text-lg text-left focus:outline-none ${
              error ? "border-red-300" : "border-wood-300 focus:border-wood-500"
            }`}
          />

          {/* ترجمه فارسی و نتیجه زنده */}
          <div className="min-h-10 text-xs leading-5">
            {error ? (
              <span className="text-red-600">{error}</span>
            ) : (
              <>
                <span className="text-stone-500">{describeFormula(expr)}</span>{" "}
                <span className="text-emerald-700 font-bold">
                  = <bdi className="ltr font-mono">{preview}</bdi> mm
                </span>
              </>
            )}
          </div>

          {/* متغیرها */}
          <div>
            <p className="text-[11px] text-stone-400 mb-1">متغیرها:</p>
            <div className="flex flex-wrap gap-1.5">
              {FORMULA_VARIABLES.map((v) => (
                <button
                  key={v.name}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insert(v.name);
                  }}
                  className="text-xs bg-wood-100 text-wood-800 hover:bg-wood-200 rounded-full px-3 min-h-9 cursor-pointer"
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {/* صفحه‌کلید */}
          <div className="grid grid-cols-4 gap-2" dir="ltr">
            {KEYPAD.flat().map((k) => (
              <button
                key={k.label}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  insert(k.insert);
                }}
                className={keyClass}
              >
                {k.label}
              </button>
            ))}
          </div>

          {/* شرط و ویرایش */}
          <div className="grid grid-cols-6 gap-2" dir="ltr">
            {CONDITION_KEYS.map((k) => (
              <button
                key={k.label}
                type="button"
                title={k.hint}
                onMouseDown={(e) => {
                  e.preventDefault();
                  insert(k.insert);
                }}
                className={`${keyClass} text-base`}
              >
                {k.label}
              </button>
            ))}
            <button
              type="button"
              title="پاک کردن آخرین"
              onMouseDown={(e) => {
                e.preventDefault();
                backspace();
              }}
              className={`${keyClass} text-base`}
            >
              ⌫
            </button>
            <button
              type="button"
              title="پاک کردن همه"
              onMouseDown={(e) => {
                e.preventDefault();
                setExpr("");
                inputRef.current?.focus();
              }}
              className={`${keyClass} text-base text-red-600`}
            >
              C
            </button>
          </div>

          <p className="text-[11px] text-stone-400">
            فرمول‌ها همیشه بر حسب میلی‌متر محاسبه می‌شوند. شرط: «؟» یعنی آنگاه و
            «:» یعنی وگرنه — مثلاً طول یونیت &gt; 600 ؟ 2 : 1
          </p>

          <div className="flex gap-2 pt-1">
            <Button onClick={submit} disabled={!!error} className="flex-1">
              تایید فرمول
            </Button>
            <Button variant="secondary" onClick={onClose}>
              انصراف
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
