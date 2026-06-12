"use client";

import { useEffect, type ReactNode } from "react";
import { Cancel01Icon } from "hugeicons-react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-wood-700 text-white hover:bg-wood-800 disabled:bg-stone-300 disabled:text-stone-500",
  secondary:
    "bg-white text-wood-800 border border-wood-300 hover:bg-wood-50 disabled:text-stone-400",
  danger: "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100",
  ghost: "text-stone-600 hover:bg-stone-200",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
}) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 min-h-11 text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed ${BUTTON_STYLES[variant]} ${className}`}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-stone-700 mb-1">
        {label}
      </span>
      {children}
      {hint ? <span className="block text-xs text-stone-400 mt-1">{hint}</span> : null}
    </label>
  );
}

const INPUT_CLASS =
  "w-full rounded-lg border border-stone-300 bg-white px-3 min-h-11 focus:outline-none focus:ring-2 focus:ring-wood-500 focus:border-wood-500";

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type="text" className={INPUT_CLASS} {...props} />;
}

/** ورودی عددی: LTR با کیبورد عددی؛ ارقام فارسی هنگام parse نرمال می‌شوند */
export function NumberInput(
  props: React.InputHTMLAttributes<HTMLInputElement>
) {
  return (
    <input
      type="text"
      inputMode="decimal"
      dir="ltr"
      className={`${INPUT_CLASS} text-left font-mono`}
      {...props}
    />
  );
}

/** ورودی عددی با نمایش واحد داخل خود فیلد (انتهای سمت راستِ ورودی LTR) */
export function UnitInput({
  unit,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { unit: string }) {
  return (
    <div className="relative">
      <input
        type="text"
        inputMode="decimal"
        dir="ltr"
        className={`${INPUT_CLASS} text-left font-mono pr-12`}
        {...props}
      />
      {/* ورودی صراحتاً LTR است؛ پسوند واحد همیشه در انتهای راستِ آن قرار می‌گیرد */}
      <span
        dir="ltr"
        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400 pointer-events-none select-none"
      >
        {unit}
      </span>
    </div>
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={INPUT_CLASS} {...props} />;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-white w-full sm:rounded-2xl rounded-t-2xl shadow-xl max-h-[92dvh] overflow-y-auto ${
          wide ? "sm:max-w-3xl" : "sm:max-w-lg"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-stone-200 px-5 py-3 flex items-center justify-between gap-4 z-10">
          <h2 className="font-bold text-lg">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="min-h-11 min-w-11 flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
          >
            <Cancel01Icon size={20} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white rounded-2xl border border-stone-200 shadow-sm p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="text-center py-16 px-4">
      <div className="mb-4 flex justify-center text-stone-300" aria-hidden>
        {icon}
      </div>
      <h2 className="font-bold text-lg text-stone-700">{title}</h2>
      {description ? (
        <p className="text-sm text-stone-500 mt-1 max-w-md mx-auto">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}
