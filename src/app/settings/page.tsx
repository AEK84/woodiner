"use client";

import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db/db";
import type {
  CncPreset,
  DisplayUnit,
  GlobalSettings,
  UnitTemplate,
} from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/labels";
import { CNC_PRESET_LABELS } from "@/lib/cam/gcode";
import { defaultCncConfig } from "@/data/seed-data";
import { faNum, parseNum } from "@/lib/i18n/format";
import { fromDisplay, toDisplay, unitLabelFa, unitSuffix } from "@/lib/units";
import { downloadBlob } from "@/lib/export/download";
import {
  Compass01Icon,
  Download04Icon,
  PlusSignIcon,
  Upload04Icon,
} from "hugeicons-react";
import {
  Button,
  Card,
  Field,
  Modal,
  Select,
  TextInput,
  UnitInput,
} from "@/components/ui";
import TemplateEditor from "@/components/TemplateEditor";

export default function SettingsPage() {
  const settings = useLiveQuery(() => db.settings.get("global"));
  const templates = useLiveQuery(() => db.templates.orderBy("name").toArray());

  if (!settings || !templates) return null;
  return <SettingsView settings={settings} templates={templates} />;
}

function SettingsView({
  settings,
  templates,
}: {
  settings: GlobalSettings;
  templates: UnitTemplate[];
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-bold">تنظیمات</h1>
        <Button
          variant="secondary"
          onClick={async () => {
            await db.settings.update("global", { setupCompleted: false });
          }}
        >
          <Compass01Icon size={18} />
          اجرای مجدد راهنمای راه‌اندازی
        </Button>
      </div>
      <GlobalVarsSection settings={settings} />
      <EdgeBandSection settings={settings} templates={templates} />
      <SheetSizesSection settings={settings} />
      <CncSection settings={settings} />
      <TemplatesSection settings={settings} templates={templates} />
      <BackupSection settings={settings} templates={templates} />
    </div>
  );
}

/* ---------- متغیرهای سراسری ---------- */
function GlobalVarsSection({ settings }: { settings: GlobalSettings }) {
  const unit = settings.displayUnit;
  const [form, setForm] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    // واحد به صورت یونیورسال روی همه مقادیر اعمال می‌شود
    const show = (mm: number) => String(toDisplay(mm, unit));
    setForm({
      mdfThickness: show(settings.mdfThickness),
      backPanelThickness: show(settings.backPanelThickness),
      railAllowance: show(settings.railAllowance),
      grooveDepth: show(settings.groove.depth),
      grooveWidth: show(settings.groove.width),
      grooveOffset: show(settings.groove.offsetFromEdge),
      defaultBaseHeight: show(settings.defaultBaseHeight),
      defaultBaseDepth: show(settings.defaultBaseDepth),
      defaultWallHeight: show(settings.defaultWallHeight),
      defaultWallDepth: show(settings.defaultWallDepth),
      kerf: show(settings.kerf),
      sheetTrim: show(settings.sheetTrim),
    });
  }, [settings, unit]);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setSaved(false);
  };

  async function save() {
    const nums: Record<string, number> = {};
    for (const [k, v] of Object.entries(form)) {
      const n = parseNum(v);
      if (!Number.isFinite(n) || n < 0) {
        alert("یکی از مقادیر نامعتبر است");
        return;
      }
      // ورودی در واحد نمایش است؛ ذخیره همیشه میلی‌متر
      nums[k] = fromDisplay(n, unit);
    }
    await db.settings.update("global", {
      mdfThickness: nums.mdfThickness,
      backPanelThickness: nums.backPanelThickness,
      railAllowance: nums.railAllowance,
      groove: {
        depth: nums.grooveDepth,
        width: nums.grooveWidth,
        offsetFromEdge: nums.grooveOffset,
      },
      defaultBaseHeight: nums.defaultBaseHeight,
      defaultBaseDepth: nums.defaultBaseDepth,
      defaultWallHeight: nums.defaultWallHeight,
      defaultWallDepth: nums.defaultWallDepth,
      kerf: nums.kerf,
      sheetTrim: nums.sheetTrim,
      updatedAt: Date.now(),
    });
    setSaved(true);
  }

  async function changeUnit(next: DisplayUnit) {
    await db.settings.update("global", {
      displayUnit: next,
      updatedAt: Date.now(),
    });
  }

  const fieldRows: { key: string; label: string }[][] = [
    [
      { key: "mdfThickness", label: "ضخامت ورق MDF — T" },
      { key: "backPanelThickness", label: "ضخامت پشت‌بند — BT" },
      { key: "railAllowance", label: "سهم ریل کشو — RAIL" },
      { key: "kerf", label: "ضخامت تیغه برش" },
    ],
    [
      { key: "grooveDepth", label: "عمق شیار — GD" },
      { key: "grooveWidth", label: "پهنای شیار — GW" },
      { key: "grooveOffset", label: "فاصله شیار از لبه — GO" },
      { key: "sheetTrim", label: "پیرایش لبه ورق (هر طرف)" },
    ],
    [
      { key: "defaultBaseHeight", label: "ارتفاع پیش‌فرض زمینی" },
      { key: "defaultBaseDepth", label: "عمق پیش‌فرض زمینی" },
      { key: "defaultWallHeight", label: "ارتفاع پیش‌فرض هوایی" },
      { key: "defaultWallDepth", label: "عمق پیش‌فرض هوایی" },
    ],
  ];

  return (
    <Card>
      <h2 className="font-bold mb-4">متغیرهای سراسری</h2>

      <div className="mb-5">
        <Field
          label="واحد اندازه در کل اپ"
          hint="در همه ورودی‌ها و خروجی‌ها اعمال می‌شود؛ ذخیره داخلی و فرمول‌ها میلی‌متر می‌مانند تا دقت برش حفظ شود"
        >
          <Select
            value={unit}
            onChange={(e) => changeUnit(e.target.value as DisplayUnit)}
          >
            <option value="mm">میلی‌متر (mm)</option>
            <option value="cm">سانتی‌متر (cm)</option>
          </Select>
        </Field>
      </div>

      <div className="space-y-4">
        {fieldRows.map((row, i) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {row.map((f) => (
              <Field key={f.key} label={f.label}>
                <UnitInput
                  unit={unitSuffix(unit)}
                  value={form[f.key] ?? ""}
                  onChange={set(f.key)}
                />
              </Field>
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3 mt-4">
        <Button onClick={save}>ذخیره تنظیمات</Button>
        {saved ? <span className="text-sm text-emerald-700">✓ ذخیره شد</span> : null}
      </div>
    </Card>
  );
}

/* ---------- انواع نوار + رفع باگ حذف: انتقال قطعات به نوار جایگزین ---------- */
function EdgeBandSection({
  settings,
  templates,
}: {
  settings: GlobalSettings;
  templates: UnitTemplate[];
}) {
  const unit = settings.displayUnit ?? "mm";
  const [name, setName] = useState("");
  const [thickness, setThickness] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);
  const [remapTarget, setRemapTarget] = useState("");

  function usageCount(typeId: string): number {
    let count = 0;
    for (const t of templates) {
      for (const p of t.parts) {
        for (const k of ["l1", "l2", "w1", "w2"] as const) {
          if (p.edgeBanding[k] === typeId) count += 1;
        }
      }
    }
    return count;
  }

  async function add() {
    const t = fromDisplay(parseNum(thickness), unit);
    if (!name.trim() || !Number.isFinite(t) || t <= 0) {
      alert("نام و ضخامت معتبر وارد کنید");
      return;
    }
    await db.settings.update("global", {
      edgeBandTypes: [
        ...settings.edgeBandTypes,
        { id: crypto.randomUUID(), name: name.trim(), thickness: t },
      ],
      updatedAt: Date.now(),
    });
    setName("");
    setThickness("");
  }

  async function updateThickness(id: string, value: string) {
    const t = fromDisplay(parseNum(value), unit);
    if (!Number.isFinite(t) || t <= 0) return;
    await db.settings.update("global", {
      edgeBandTypes: settings.edgeBandTypes.map((b) =>
        b.id === id ? { ...b, thickness: t } : b
      ),
      updatedAt: Date.now(),
    });
  }

  /** حذف با انتقال: همه ارجاع‌های قالب‌ها به نوار جایگزین (یا بدون نوار) منتقل می‌شود */
  async function confirmRemove() {
    if (!removing) return;
    const target = remapTarget || null;
    for (const t of templates) {
      const uses = t.parts.some((p) =>
        (["l1", "l2", "w1", "w2"] as const).some(
          (k) => p.edgeBanding[k] === removing
        )
      );
      if (!uses) continue;
      await db.templates.update(t.id, {
        parts: t.parts.map((p) => ({
          ...p,
          edgeBanding: {
            l1: p.edgeBanding.l1 === removing ? target : p.edgeBanding.l1,
            l2: p.edgeBanding.l2 === removing ? target : p.edgeBanding.l2,
            w1: p.edgeBanding.w1 === removing ? target : p.edgeBanding.w1,
            w2: p.edgeBanding.w2 === removing ? target : p.edgeBanding.w2,
          },
        })),
        updatedAt: Date.now(),
      });
    }
    await db.settings.update("global", {
      edgeBandTypes: settings.edgeBandTypes.filter((t) => t.id !== removing),
      updatedAt: Date.now(),
    });
    setRemoving(null);
    setRemapTarget("");
  }

  const removingType = settings.edgeBandTypes.find((t) => t.id === removing);
  const removingUsage = removing ? usageCount(removing) : 0;

  return (
    <Card>
      <h2 className="font-bold mb-1">انواع نوار PVC</h2>
      <p className="text-xs text-stone-500 mb-4">
        در قطعاتی که «کسر نوار» فعال دارند، همین ضخامت از ابعاد برش کم می‌شود.
      </p>
      <ul className="space-y-2 mb-4">
        {settings.edgeBandTypes.map((t) => (
          <li
            key={t.id}
            className="flex items-center gap-3 bg-stone-50 rounded-lg px-4 py-2"
          >
            <span className="flex-1">{t.name}</span>
            <div className="w-28">
              <UnitInput
                unit={unitSuffix(unit)}
                defaultValue={String(toDisplay(t.thickness, unit))}
                onBlur={(e) => updateThickness(t.id, e.target.value)}
              />
            </div>
            <Button variant="danger" onClick={() => setRemoving(t.id)}>
              حذف
            </Button>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_auto] gap-3 items-end">
        <Field label="نام نوار">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثلاً نوار ۱ میل"
          />
        </Field>
        <Field label="ضخامت">
          <UnitInput
            unit={unitSuffix(unit)}
            value={thickness}
            onChange={(e) => setThickness(e.target.value)}
          />
        </Field>
        <Button variant="secondary" onClick={add}>
          <PlusSignIcon size={16} />
          افزودن
        </Button>
      </div>

      <Modal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={`حذف «${removingType?.name ?? ""}»`}
      >
        <div className="space-y-4">
          {removingUsage > 0 ? (
            <>
              <p className="text-sm">
                این نوار در <b>{faNum(removingUsage)}</b> لبه از قطعات قالب‌ها
                استفاده شده است. قبل از حذف، آن لبه‌ها به چه نواری منتقل شوند؟
              </p>
              <Field label="نوار جایگزین">
                <Select
                  value={remapTarget}
                  onChange={(e) => setRemapTarget(e.target.value)}
                >
                  <option value="">بدون نوار (حذف نوار از لبه‌ها)</option>
                  {settings.edgeBandTypes
                    .filter((t) => t.id !== removing)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </Select>
              </Field>
            </>
          ) : (
            <p className="text-sm">
              این نوار در هیچ قالبی استفاده نشده و بدون اثر جانبی حذف می‌شود.
            </p>
          )}
          <div className="flex gap-3">
            <Button variant="danger" onClick={confirmRemove} className="flex-1">
              {removingUsage > 0 ? "انتقال و حذف" : "حذف"}
            </Button>
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              انصراف
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}

/* ---------- ابعاد ورق ---------- */
function SheetSizesSection({ settings }: { settings: GlobalSettings }) {
  const unit = settings.displayUnit;
  const [name, setName] = useState("");
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");

  async function add() {
    const l = parseNum(length);
    const w = parseNum(width);
    if (!name.trim() || !Number.isFinite(l) || !Number.isFinite(w) || l <= 0 || w <= 0) {
      alert("نام و ابعاد معتبر وارد کنید");
      return;
    }
    const id = crypto.randomUUID();
    await db.settings.update("global", {
      sheetSizes: [
        ...settings.sheetSizes,
        {
          id,
          name: name.trim(),
          length: fromDisplay(l, unit),
          width: fromDisplay(w, unit),
        },
      ],
      // اولین ورق تعریف‌شده خودکار پیش‌فرض می‌شود
      ...(settings.sheetSizes.length === 0 ? { defaultSheetSizeId: id } : {}),
      updatedAt: Date.now(),
    });
    setName("");
    setLength("");
    setWidth("");
  }

  async function remove(id: string) {
    const rest = settings.sheetSizes.filter((s) => s.id !== id);
    await db.settings.update("global", {
      sheetSizes: rest,
      // حذف ورق پیش‌فرض → اولین ورق باقی‌مانده پیش‌فرض شود
      ...(settings.defaultSheetSizeId === id
        ? { defaultSheetSizeId: rest[0]?.id ?? null }
        : {}),
      updatedAt: Date.now(),
    });
  }

  async function setDefault(id: string) {
    await db.settings.update("global", {
      defaultSheetSizeId: id,
      updatedAt: Date.now(),
    });
  }

  return (
    <Card>
      <h2 className="font-bold mb-1">ابعاد ورق</h2>
      <p className="text-xs text-stone-500 mb-4">
        در نقشه برش (چیدمان قطعات روی ورق) استفاده می‌شود — ورق پیش‌فرض را
        علامت بزنید؛ در صفحه نقشه برش هم برای هر گروه قابل تغییر است.
      </p>
      <ul className="space-y-2 mb-4">
        {settings.sheetSizes.map((s) => (
          <li
            key={s.id}
            className="flex items-center gap-3 bg-stone-50 rounded-lg px-4 py-2"
          >
            <label className="flex items-center gap-2 cursor-pointer min-h-11">
              <input
                type="radio"
                name="default-sheet"
                checked={settings.defaultSheetSizeId === s.id}
                onChange={() => setDefault(s.id)}
                className="accent-wood-700 size-4"
              />
              <span className="text-xs text-stone-500">پیش‌فرض</span>
            </label>
            <span className="flex-1">
              {s.name} —{" "}
              <bdi className="ltr font-mono text-sm">
                {toDisplay(s.length, unit)}×{toDisplay(s.width, unit)}
              </bdi>{" "}
              {unit}
            </span>
            <Button variant="danger" onClick={() => remove(s.id)}>
              حذف
            </Button>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px_130px_auto] gap-3 items-end">
        <Field label="نام">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="طول">
          <UnitInput
            unit={unitSuffix(unit)}
            value={length}
            onChange={(e) => setLength(e.target.value)}
          />
        </Field>
        <Field label="عرض">
          <UnitInput
            unit={unitSuffix(unit)}
            value={width}
            onChange={(e) => setWidth(e.target.value)}
          />
        </Field>
        <Button variant="secondary" onClick={add}>
          <PlusSignIcon size={16} />
          افزودن
        </Button>
      </div>
    </Card>
  );
}

/* ---------- برش CNC: پست‌پروسسور خروجی G-code (آزمایشی) ---------- */
const TEXTAREA_CLASS =
  "w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-mono text-left focus:outline-none focus:ring-2 focus:ring-wood-400";

function CncSection({ settings }: { settings: GlobalSettings }) {
  const unit = settings.displayUnit ?? "mm";
  const cnc = settings.cnc ?? defaultCncConfig();
  const [form, setForm] = useState<Record<string, string>>({});
  const [preset, setPreset] = useState<CncPreset>(cnc.preset);
  const [header, setHeader] = useState(cnc.customHeader);
  const [footer, setFooter] = useState(cnc.customFooter);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const show = (mm: number) => String(toDisplay(mm, unit));
    setForm({
      toolDiameter: show(cnc.toolDiameter),
      passDepth: show(cnc.passDepth),
      cutThrough: show(cnc.cutThrough),
      safeZ: show(cnc.safeZ),
      feedRate: String(cnc.feedRate),
      plungeRate: String(cnc.plungeRate),
      spindleSpeed: String(cnc.spindleSpeed),
    });
    setPreset(cnc.preset);
    setHeader(cnc.customHeader);
    setFooter(cnc.customFooter);
    // فقط با تغییر منبع db همگام شود؛ تایپ کاربر را بازنویسی نکند
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.cnc, unit]);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setSaved(false);
  };

  async function save() {
    const mm = (key: string) => fromDisplay(parseNum(form[key]), unit);
    const plain = (key: string) => parseNum(form[key]);
    await db.settings.update("global", {
      cnc: {
        preset,
        toolDiameter: mm("toolDiameter"),
        passDepth: mm("passDepth"),
        cutThrough: mm("cutThrough"),
        safeZ: mm("safeZ"),
        feedRate: plain("feedRate"),
        plungeRate: plain("plungeRate"),
        spindleSpeed: plain("spindleSpeed"),
        customHeader: header,
        customFooter: footer,
      },
      updatedAt: Date.now(),
    });
    setSaved(true);
  }

  const lengthFields: { key: string; label: string }[] = [
    { key: "toolDiameter", label: "قطر تیغ فرز" },
    { key: "passDepth", label: "عمق هر پاس" },
    { key: "cutThrough", label: "عبور از زیر ورق" },
    { key: "safeZ", label: "ارتفاع ایمن Z" },
  ];
  const speedFields: { key: string; label: string; suffix: string }[] = [
    { key: "feedRate", label: "سرعت برش", suffix: "mm/min" },
    { key: "plungeRate", label: "سرعت نفوذ", suffix: "mm/min" },
    { key: "spindleSpeed", label: "دور اسپیندل", suffix: "rpm" },
  ];

  return (
    <Card>
      <h2 className="font-bold mb-1">
        برش CNC{" "}
        <span className="text-xs font-normal text-amber-600">(آزمایشی)</span>
      </h2>
      <p className="text-xs text-stone-400 mb-4">
        پارامترهای خروجی G-code صفحه نقشه برش. برای برش CNC، «ضخامت تیغه برش»
        در متغیرهای سراسری را دست‌کم برابر قطر تیغ فرز بگذارید تا مسیر برش
        قطعات مجاور را نخورد.
      </p>
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Field label="کنترلر دستگاه">
            <Select
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value as CncPreset);
                setSaved(false);
              }}
            >
              {(Object.keys(CNC_PRESET_LABELS) as CncPreset[]).map((p) => (
                <option key={p} value={p}>
                  {CNC_PRESET_LABELS[p]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {lengthFields.map((f) => (
            <Field key={f.key} label={f.label}>
              <UnitInput
                unit={unitSuffix(unit)}
                value={form[f.key] ?? ""}
                onChange={set(f.key)}
              />
            </Field>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {speedFields.map((f) => (
            <Field key={f.key} label={f.label}>
              <UnitInput
                unit={f.suffix}
                value={form[f.key] ?? ""}
                onChange={set(f.key)}
              />
            </Field>
          ))}
        </div>
        {preset === "custom" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              label="خطوط ابتدای فایل (header)"
              hint="توکن‌ها: {S} = دور اسپیندل، {SAFEZ} = ارتفاع ایمن"
            >
              <textarea
                dir="ltr"
                rows={4}
                className={TEXTAREA_CLASS}
                value={header}
                onChange={(e) => {
                  setHeader(e.target.value);
                  setSaved(false);
                }}
              />
            </Field>
            <Field label="خطوط انتهای فایل (footer)">
              <textarea
                dir="ltr"
                rows={4}
                className={TEXTAREA_CLASS}
                value={footer}
                onChange={(e) => {
                  setFooter(e.target.value);
                  setSaved(false);
                }}
              />
            </Field>
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-3 mt-4">
        <Button onClick={save}>ذخیره تنظیمات CNC</Button>
        {saved ? (
          <span className="text-sm text-emerald-700">✓ ذخیره شد</span>
        ) : null}
      </div>
    </Card>
  );
}

/* ---------- قالب‌های یونیت ---------- */
function TemplatesSection({
  settings,
  templates,
}: {
  settings: GlobalSettings;
  templates: UnitTemplate[];
}) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<UnitTemplate | undefined>(undefined);

  async function remove(t: UnitTemplate) {
    if (
      !window.confirm(
        `قالب «${t.name}» حذف شود؟ یونیت‌هایی که از آن استفاده کرده‌اند دیگر محاسبه نمی‌شوند.`
      )
    )
      return;
    await db.templates.delete(t.id);
  }

  async function duplicate(t: UnitTemplate) {
    const now = Date.now();
    await db.templates.add({
      ...t,
      id: crypto.randomUUID(),
      name: `${t.name} (کپی)`,
      parts: t.parts.map((p) => ({ ...p, id: crypto.randomUUID() })),
      createdAt: now,
      updatedAt: now,
    });
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="font-bold">قالب‌های یونیت و فرمول‌ها</h2>
        <Button
          onClick={() => {
            setEditing(undefined);
            setEditorOpen(true);
          }}
        >
          <PlusSignIcon size={18} />
          قالب جدید
        </Button>
      </div>
      <p className="text-xs text-stone-500 mb-4">
        فرمول قطعات هر نوع کابینت اینجا تعریف می‌شود — قالب‌های پیش‌فرض نمونه
        هستند و حتماً مطابق روش کارگاه خودتان بازبینی کنید.
      </p>
      <div className="space-y-2">
        {templates.map((t) => (
          <div
            key={t.id}
            className="flex flex-wrap items-center gap-3 bg-stone-50 rounded-lg px-4 py-3"
          >
            <div className="flex-1 min-w-40">
              <p className="font-bold">{t.name}</p>
              <p className="text-xs text-stone-500">
                {CATEGORY_LABELS[t.category]} · {faNum(t.parts.length)} قطعه
              </p>
            </div>
            <div className="flex gap-1">
              <Button
                variant="secondary"
                onClick={() => {
                  setEditing(t);
                  setEditorOpen(true);
                }}
              >
                ویرایش
              </Button>
              <Button variant="ghost" onClick={() => duplicate(t)}>
                کپی
              </Button>
              <Button variant="danger" onClick={() => remove(t)}>
                حذف
              </Button>
            </div>
          </div>
        ))}
      </div>

      {editorOpen ? (
        <TemplateEditor
          key={editing?.id ?? "new"}
          open={editorOpen}
          onClose={() => setEditorOpen(false)}
          template={editing}
          settings={settings}
          onSave={async (tpl) => {
            await db.templates.put(tpl);
          }}
        />
      ) : null}
    </Card>
  );
}

/* ---------- پشتیبان‌گیری و بازیابی ---------- */
function BackupSection({
  settings,
  templates,
}: {
  settings: GlobalSettings;
  templates: UnitTemplate[];
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  async function exportBackup() {
    const projects = await db.projects.toArray();
    const data = {
      app: "woodiner",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      templates,
      projects,
    };
    const date = new Date().toISOString().slice(0, 10);
    downloadBlob(
      JSON.stringify(data, null, 2),
      `woodiner-backup-${date}.json`,
      "application/json"
    );
  }

  async function importBackup(file: File) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (data?.app !== "woodiner" || !data.settings || !data.templates) {
        setMessage("✖ فایل پشتیبان معتبر نیست");
        return;
      }
      if (
        !window.confirm(
          "بازیابی پشتیبان، همه تنظیمات و قالب‌ها و پروژه‌های فعلی را جایگزین می‌کند. ادامه می‌دهید؟"
        )
      )
        return;
      await db.transaction("rw", db.settings, db.templates, db.projects, async () => {
        await db.settings.clear();
        await db.templates.clear();
        await db.projects.clear();
        await db.settings.add(data.settings);
        await db.templates.bulkAdd(data.templates);
        if (Array.isArray(data.projects) && data.projects.length > 0) {
          await db.projects.bulkAdd(data.projects);
        }
      });
      setMessage("✔ پشتیبان با موفقیت بازیابی شد");
    } catch (e) {
      setMessage(`✖ خطا در بازیابی: ${e instanceof Error ? e.message : e}`);
    }
  }

  return (
    <Card>
      <h2 className="font-bold mb-1">پشتیبان‌گیری و بازیابی</h2>
      <p className="text-xs text-stone-500 mb-4">
        داده‌ها فقط روی همین مرورگر ذخیره می‌شوند — هر چند وقت یک بار پشتیبان
        بگیرید. توجه: داده‌های هر پورت/آدرس جدا هستند؛ همیشه با یک آدرس ثابت
        کار کنید.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={exportBackup}>
          <Download04Icon size={18} />
          دریافت فایل پشتیبان (JSON)
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          <Upload04Icon size={18} />
          بازیابی از فایل
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importBackup(f);
            e.target.value = "";
          }}
        />
      </div>
      {message ? <p className="text-sm mt-3">{message}</p> : null}
    </Card>
  );
}
