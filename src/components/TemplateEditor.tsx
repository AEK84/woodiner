"use client";

import { useMemo, useState } from "react";
import { Calculator01Icon, PlusSignIcon } from "hugeicons-react";
import type {
  GlobalSettings,
  MaterialCategory,
  PartDef,
  UnitCategory,
  UnitTemplate,
} from "@/lib/types";
import {
  BASE_LIKE,
  CATEGORY_LABELS,
  GRAIN_LABELS,
  MATERIAL_LABELS,
  MATERIAL_ORDER,
} from "@/lib/labels";
import {
  describeFormula,
  evaluateFormula,
  validateFormula,
  type FormulaScope,
} from "@/lib/engine/formula";
import { buildScope } from "@/lib/engine/cutlist";
import { faNum } from "@/lib/i18n/format";
import { toDisplay, unitSuffix } from "@/lib/units";
import { Button, Field, Modal, Select, TextInput } from "./ui";
import FormulaCalculator from "./FormulaCalculator";

interface TemplateEditorProps {
  open: boolean;
  onClose: () => void;
  template?: UnitTemplate; // undefined = قالب جدید
  settings: GlobalSettings;
  onSave: (template: UnitTemplate) => void;
}

function emptyPart(): PartDef {
  return {
    id: crypto.randomUUID(),
    name: "",
    materialCategory: "body",
    qtyFormula: "1",
    lengthFormula: "W - 2*T",
    widthFormula: "D",
    edgeBanding: { l1: null, l2: null, w1: null, w2: null },
    deductEdgeBand: false,
    grainDirection: "length",
    groove: null,
  };
}

/** فیلد فرمول: با کلیک، ماشین‌حساب فرمول باز می‌شود */
function FormulaField({
  label,
  value,
  onChange,
  scope,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  scope: FormulaScope;
}) {
  const [calcOpen, setCalcOpen] = useState(false);
  const error = validateFormula(value, scope);
  let preview = "";
  if (!error) {
    try {
      preview = String(evaluateFormula(value, scope));
    } catch {
      preview = "؟";
    }
  }

  return (
    <div>
      <span className="block text-xs font-medium text-stone-600 mb-1">
        {label}
      </span>
      <button
        type="button"
        onClick={() => setCalcOpen(true)}
        className={`w-full rounded-lg border bg-white px-3 min-h-11 text-sm cursor-pointer flex items-center justify-between gap-2 hover:border-wood-400 ${
          error ? "border-red-300" : "border-stone-300"
        }`}
      >
        <bdi className="ltr font-mono truncate">{value || "—"}</bdi>
        <Calculator01Icon size={18} className="text-wood-600 shrink-0" />
      </button>
      {error ? (
        <span className="block text-xs text-red-600 mt-1">{error}</span>
      ) : (
        <span className="block text-xs mt-1">
          <span className="text-stone-500">{describeFormula(value)}</span>{" "}
          <span className="text-emerald-700">
            = <bdi className="ltr font-mono">{preview}</bdi> mm
          </span>
        </span>
      )}
      <FormulaCalculator
        open={calcOpen}
        title={label}
        initialValue={value}
        scope={scope}
        onSubmit={onChange}
        onClose={() => setCalcOpen(false)}
      />
    </div>
  );
}

const EDGE_KEYS: { key: "l1" | "l2" | "w1" | "w2"; label: string }[] = [
  { key: "l1", label: "لبه طولی ۱" },
  { key: "l2", label: "لبه طولی ۲" },
  { key: "w1", label: "لبه عرضی ۱" },
  { key: "w2", label: "لبه عرضی ۲" },
];

export default function TemplateEditor({
  open,
  onClose,
  template,
  settings,
  onSave,
}: TemplateEditorProps) {
  const [name, setName] = useState(template?.name ?? "");
  const [category, setCategory] = useState<UnitCategory>(
    template?.category ?? "base"
  );
  const [parts, setParts] = useState<PartDef[]>(
    template ? template.parts.map((p) => ({ ...p })) : [emptyPart()]
  );
  const [error, setError] = useState("");

  // شناسه نوارهای حذف‌شده که هنوز در این قالب ارجاع دارند
  const knownBandIds = useMemo(
    () => new Set(settings.edgeBandTypes.map((t) => t.id)),
    [settings.edgeBandTypes]
  );

  // پیش‌نمایش فرمول‌ها با ابعاد نمونه بر اساس دسته قالب
  const previewScope = useMemo(() => {
    const baseLike = BASE_LIKE.includes(category);
    return buildScope(
      {
        width: 800,
        height: baseLike ? settings.defaultBaseHeight : settings.defaultWallHeight,
        depth: baseLike ? settings.defaultBaseDepth : settings.defaultWallDepth,
      },
      settings
    );
  }, [category, settings]);

  function updatePart(idx: number, patch: Partial<PartDef>) {
    setParts((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }

  function save() {
    if (!name.trim()) {
      setError("نام قالب را وارد کنید");
      return;
    }
    if (parts.length === 0) {
      setError("حداقل یک قطعه تعریف کنید");
      return;
    }
    for (const p of parts) {
      if (!p.name.trim()) {
        setError("نام همه قطعات را وارد کنید");
        return;
      }
      for (const f of [p.qtyFormula, p.lengthFormula, p.widthFormula]) {
        const err = validateFormula(f, previewScope);
        if (err) {
          setError(`قطعه «${p.name}»: ${err}`);
          return;
        }
      }
    }
    const now = Date.now();
    onSave({
      id: template?.id ?? crypto.randomUUID(),
      name: name.trim(),
      category,
      description: template?.description,
      parts,
      createdAt: template?.createdAt ?? now,
      updatedAt: now,
    });
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={template ? `ویرایش قالب: ${template.name}` : "قالب یونیت جدید"}
      wide
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="نام قالب *">
            <TextInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلاً کابینت زمینی سینک"
            />
          </Field>
          <Field
            label="دسته"
            hint="تعیین می‌کند ارتفاع/عمق یونیت از کدام پیش‌فرض پروژه پر شود"
          >
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value as UnitCategory)}
            >
              {(Object.keys(CATEGORY_LABELS) as UnitCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="bg-wood-50 border border-wood-200 rounded-xl p-4 text-xs text-stone-600">
          فرمول‌ها همیشه به <b>میلی‌متر</b> محاسبه می‌شوند. برای درج متغیر روی
          چیپ‌های فارسی زیر هر فرمول کلیک کنید؛ ترجمه فارسی فرمول هم زیر آن
          نمایش داده می‌شود. شرط:{" "}
          <bdi className="ltr font-mono">W &gt; 600 ? 2 : 1</bdi> — پیش‌نمایش با
          یونیت نمونه <bdi className="ltr font-mono">800</bdi> میلی‌متری.
        </div>

        <div className="space-y-4">
          {parts.map((p, idx) => (
            <div
              key={p.id}
              className="border border-stone-200 rounded-xl p-4 space-y-3 bg-stone-50/50"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-stone-500">
                  قطعه {faNum(idx + 1)}
                </span>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setParts((prev) => [
                        ...prev.slice(0, idx + 1),
                        { ...p, id: crypto.randomUUID(), name: `${p.name} (کپی)` },
                        ...prev.slice(idx + 1),
                      ])
                    }
                  >
                    کپی
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() =>
                      setParts((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    حذف
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="نام قطعه *">
                  <TextInput
                    value={p.name}
                    onChange={(e) => updatePart(idx, { name: e.target.value })}
                    placeholder="مثلاً بدنه چپ"
                  />
                </Field>
                <Field label="گروه متریال *">
                  <Select
                    value={p.materialCategory}
                    onChange={(e) =>
                      updatePart(idx, {
                        materialCategory: e.target.value as MaterialCategory,
                      })
                    }
                  >
                    {MATERIAL_ORDER.map((m) => (
                      <option key={m} value={m}>
                        {MATERIAL_LABELS[m]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormulaField
                  label="تعداد"
                  value={p.qtyFormula}
                  onChange={(v) => updatePart(idx, { qtyFormula: v })}
                  scope={previewScope}
                />
                <FormulaField
                  label="فرمول طول"
                  value={p.lengthFormula}
                  onChange={(v) => updatePart(idx, { lengthFormula: v })}
                  scope={previewScope}
                />
                <FormulaField
                  label="فرمول عرض"
                  value={p.widthFormula}
                  onChange={(v) => updatePart(idx, { widthFormula: v })}
                  scope={previewScope}
                />
              </div>

              {/* پشت‌بند (فیبر) نوار و شیار ندارد */}
              {p.materialCategory !== "back" ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {EDGE_KEYS.map(({ key, label }) => {
                      const current = p.edgeBanding[key];
                      const missing = current && !knownBandIds.has(current);
                      return (
                        <Field key={key} label={`نوار ${label}`}>
                          <Select
                            value={missing ? "" : (current ?? "")}
                            onChange={(e) =>
                              updatePart(idx, {
                                edgeBanding: {
                                  ...p.edgeBanding,
                                  [key]: e.target.value || null,
                                },
                              })
                            }
                          >
                            <option value="">بدون نوار</option>
                            {settings.edgeBandTypes.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </Select>
                          {missing ? (
                            <span className="block text-[11px] text-red-600 mt-0.5">
                              نوار قبلی حذف شده — دوباره انتخاب کنید
                            </span>
                          ) : null}
                        </Field>
                      );
                    })}
                    <Field label="جهت رگه">
                      <Select
                        value={p.grainDirection}
                        onChange={(e) =>
                          updatePart(idx, {
                            grainDirection: e.target
                              .value as PartDef["grainDirection"],
                          })
                        }
                      >
                        {(["length", "width", "none"] as const).map((g) => (
                          <option key={g} value={g}>
                            {GRAIN_LABELS[g]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-stone-200 pt-3">
                    <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={p.deductEdgeBand}
                        onChange={(e) =>
                          updatePart(idx, { deductEdgeBand: e.target.checked })
                        }
                        className="size-5 accent-wood-700"
                      />
                      کسر ضخامت نوار از ابعاد برش
                      <span className="text-xs text-stone-400 font-normal">
                        (برای درب‌ها — اندازه بعد از نوارکاری دقیق درمی‌آید)
                      </span>
                    </label>
                    <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={p.groove?.enabled ?? false}
                        onChange={(e) =>
                          updatePart(idx, {
                            groove: e.target.checked
                              ? { enabled: true, side: "لبه پشت" }
                              : null,
                          })
                        }
                        className="size-5 accent-wood-700"
                      />
                      شیار دارد
                    </label>
                    {p.groove?.enabled ? (
                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="w-44">
                          <TextInput
                            value={p.groove.side}
                            onChange={(e) =>
                              updatePart(idx, {
                                groove: { enabled: true, side: e.target.value },
                              })
                            }
                            placeholder="محل شیار"
                          />
                        </div>
                        <span className="text-xs text-stone-500">
                          ابعاد از استاندارد سراسری: عمق{" "}
                          <bdi className="ltr">
                            {toDisplay(settings.groove.depth, settings.displayUnit)}
                          </bdi>{" "}
                          × پهنا{" "}
                          <bdi className="ltr">
                            {toDisplay(settings.groove.width, settings.displayUnit)}
                          </bdi>{" "}
                          × فاصله{" "}
                          <bdi className="ltr">
                            {toDisplay(
                              settings.groove.offsetFromEdge,
                              settings.displayUnit
                            )}
                          </bdi>{" "}
                          {unitSuffix(settings.displayUnit)}
                        </span>
                      </div>
                    ) : null}
                  </div>
                </>
              ) : (
                <p className="text-xs text-stone-400 border-t border-stone-200 pt-3">
                  قطعات پشت‌بند (فیبر) نوار و شیار ندارند.
                </p>
              )}
            </div>
          ))}
        </div>

        <Button
          variant="secondary"
          onClick={() => setParts((prev) => [...prev, emptyPart()])}
          className="w-full"
        >
          <PlusSignIcon size={16} />
          افزودن قطعه
        </Button>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex gap-3 sticky bottom-0 bg-white pt-3 pb-1 border-t border-stone-100">
          <Button onClick={save} className="flex-1">
            ذخیره قالب
          </Button>
          <Button variant="secondary" onClick={onClose}>
            انصراف
          </Button>
        </div>
      </div>
    </Modal>
  );
}
