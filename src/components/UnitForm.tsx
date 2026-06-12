"use client";

import { useEffect, useState } from "react";
import { PlusSignIcon } from "hugeicons-react";
import type {
  DisplayUnit,
  Project,
  UnitInstance,
  UnitTemplate,
} from "@/lib/types";
import { BASE_LIKE, CATEGORY_LABELS, WALL_LIKE } from "@/lib/labels";
import { parseNum } from "@/lib/i18n/format";
import { fromDisplay, toDisplay, unitSuffix } from "@/lib/units";
import { Button, Field, NumberInput, Select, TextInput, UnitInput } from "./ui";

interface UnitFormProps {
  templates: UnitTemplate[];
  project: Project;
  displayUnit: DisplayUnit;
  /** برای ویرایش، یونیت موجود */
  unit?: UnitInstance;
  onSubmit: (unit: Omit<UnitInstance, "id">) => void;
  onCancel?: () => void;
}

/** ارتفاع/عمق پیش‌فرض بر اساس دسته قالب (زمینی یا هوایی) */
function defaultsForTemplate(tpl: UnitTemplate | undefined, project: Project) {
  if (!tpl) return null;
  if (BASE_LIKE.includes(tpl.category)) {
    return {
      height: project.defaults.baseHeight,
      depth: project.defaults.baseDepth,
    };
  }
  if (WALL_LIKE.includes(tpl.category)) {
    return {
      height: project.defaults.wallHeight,
      depth: project.defaults.wallDepth,
    };
  }
  return null;
}

export default function UnitForm({
  templates,
  project,
  displayUnit,
  unit,
  onSubmit,
  onCancel,
}: UnitFormProps) {
  const show = (mm: number) => String(toDisplay(mm, displayUnit));
  const [templateId, setTemplateId] = useState(unit?.templateId ?? "");
  const [label, setLabel] = useState(unit?.label ?? "");
  const [width, setWidth] = useState(unit ? show(unit.width) : "");
  const [height, setHeight] = useState(unit ? show(unit.height) : "");
  const [depth, setDepth] = useState(unit ? show(unit.depth) : "");
  const [qty, setQty] = useState(unit ? String(unit.qty) : "1");
  const [error, setError] = useState("");

  const selectedTemplate = templates.find((t) => t.id === templateId);

  // autofill هوشمند: با انتخاب قالب، ارتفاع/عمق از پیش‌فرض‌های پروژه پر می‌شود (قابل ویرایش)
  useEffect(() => {
    if (unit) return; // در حالت ویرایش مقادیر کاربر را دست نزن
    const d = defaultsForTemplate(selectedTemplate, project);
    if (d) {
      setHeight(show(d.height));
      setDepth(show(d.depth));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId]);

  function submit() {
    if (!templateId) {
      setError("نوع یونیت را انتخاب کنید");
      return;
    }
    const w = fromDisplay(parseNum(width), displayUnit);
    const h = fromDisplay(parseNum(height), displayUnit);
    const d = fromDisplay(parseNum(depth), displayUnit);
    const q = Math.round(parseNum(qty || "1"));
    if ([w, h, d].some((n) => !Number.isFinite(n) || n <= 0)) {
      setError("طول، ارتفاع و عمق باید عدد مثبت باشند");
      return;
    }
    if (!Number.isFinite(q) || q < 1) {
      setError("تعداد باید حداقل ۱ باشد");
      return;
    }
    setError("");
    onSubmit({
      templateId,
      label:
        label.trim() ||
        `${selectedTemplate?.name ?? "یونیت"} ${Math.round(w / 10)}`,
      width: w,
      height: h,
      depth: d,
      qty: q,
    });
    if (!unit) {
      // فرم افزودن برای یونیت بعدی آماده شود — قالب و ابعاع پیش‌فرض می‌مانند
      setLabel("");
      setWidth("");
      setQty("1");
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="نوع یونیت *">
          <Select
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
          >
            <option value="">انتخاب کنید…</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({CATEGORY_LABELS[t.category]})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="برچسب یونیت" hint="مثلاً «زمینی کنار گاز»">
          <TextInput
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={selectedTemplate?.name ?? ""}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Field label="طول *">
          <UnitInput
            unit={unitSuffix(displayUnit)}
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            placeholder={displayUnit === "cm" ? "80" : "800"}
          />
        </Field>
        <Field label="ارتفاع *">
          <UnitInput
            unit={unitSuffix(displayUnit)}
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
        </Field>
        <Field label="عمق *">
          <UnitInput
            unit={unitSuffix(displayUnit)}
            value={depth}
            onChange={(e) => setDepth(e.target.value)}
          />
        </Field>
        <Field label="تعداد">
          <NumberInput value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex gap-3">
        <Button onClick={submit} className="flex-1 sm:flex-none sm:min-w-40">
          {unit ? (
            "ذخیره تغییرات"
          ) : (
            <>
              <PlusSignIcon size={16} />
              افزودن یونیت
            </>
          )}
        </Button>
        {onCancel ? (
          <Button variant="secondary" onClick={onCancel}>
            انصراف
          </Button>
        ) : null}
      </div>
    </div>
  );
}
