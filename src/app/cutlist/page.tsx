"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ClipboardIcon,
  Download04Icon,
  HelpCircleIcon,
  InformationCircleIcon,
  LayoutTable01Icon,
  PencilEdit01Icon,
  PlusSignIcon,
  PrinterIcon,
  RotateLeft01Icon,
} from "hugeicons-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db/db";
import type {
  CutPart,
  CutPartOverride,
  ManualPart,
  MaterialCategory,
  Project,
} from "@/lib/types";
import { MATERIAL_LABELS, MATERIAL_ORDER } from "@/lib/labels";
import { generateCutlist } from "@/lib/engine/cutlist";
import { faNum, parseNum } from "@/lib/i18n/format";
import { fromDisplay, toDisplay, unitSuffix } from "@/lib/units";
import { exportCsv } from "@/lib/export/csv";
import { exportExcel } from "@/lib/export/excel";
import type { DisplayUnit } from "@/lib/types";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  NumberInput,
  Select,
  TextInput,
  UnitInput,
} from "@/components/ui";

type Tab = MaterialCategory | "all";

export default function CutlistPage() {
  return (
    <Suspense fallback={null}>
      <CutlistView />
    </Suspense>
  );
}

function CutlistView() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const project = useLiveQuery(() => db.projects.get(id), [id]);
  const templates = useLiveQuery(() => db.templates.toArray());
  const settings = useLiveQuery(() => db.settings.get("global"));
  const [tab, setTab] = useState<Tab>("all");
  const [manualOpen, setManualOpen] = useState(false);

  const result = useMemo(() => {
    if (!project || !templates || !settings) return null;
    return generateCutlist(project, templates, settings);
  }, [project, templates, settings]);

  if (project === undefined || !templates || !settings) return null;
  if (!project) {
    return (
      <EmptyState
        icon={<HelpCircleIcon size={64} />}
        title="پروژه پیدا نشد"
        action={
          <Link href="/">
            <Button variant="secondary">بازگشت</Button>
          </Link>
        }
      />
    );
  }
  if (!result) return null;

  const unit = settings.displayUnit ?? "mm";
  const materialName = (cat: MaterialCategory) => project.materials[cat] || "—";
  // پشت‌بند (فیبر) نوار و شیار ندارد — ستون‌هایش در تب پشت‌بند حذف می‌شود
  const showBandCols = tab !== "back";
  const visibleParts =
    tab === "all"
      ? result.parts
      : result.parts.filter((p) => p.materialCategory === tab);

  async function setOverride(key: string, patch: CutPartOverride) {
    const current = project!.partOverrides[key] ?? {};
    const merged = { ...current, ...patch };
    await db.projects.update(id, {
      partOverrides: { ...project!.partOverrides, [key]: merged },
      updatedAt: Date.now(),
    });
  }

  async function clearOverride(key: string) {
    const overrides = { ...project!.partOverrides };
    delete overrides[key];
    await db.projects.update(id, {
      partOverrides: overrides,
      updatedAt: Date.now(),
    });
  }

  async function updateManualPart(partId: string, patch: Partial<ManualPart>) {
    await db.projects.update(id, {
      manualParts: project!.manualParts.map((m) =>
        m.id === partId ? { ...m, ...patch } : m
      ),
      updatedAt: Date.now(),
    });
  }

  async function deleteManualPart(partId: string) {
    await db.projects.update(id, {
      manualParts: project!.manualParts.filter((m) => m.id !== partId),
      updatedAt: Date.now(),
    });
  }

  async function handleCellEdit(
    part: CutPart,
    field: "length" | "width" | "qty",
    raw: string
  ) {
    const n = parseNum(raw);
    if (!Number.isFinite(n) || n <= 0) return;
    // ورودی کاربر در واحد نمایش است؛ ذخیره همیشه میلی‌متر
    const value = field === "qty" ? Math.round(n) : fromDisplay(n, unit);
    if (part.source === "manual") {
      await updateManualPart(part.key.replace("manual:", ""), {
        [field]: value,
      });
    } else {
      // اگر برابر مقدار محاسبه‌شده بود، override پاک شود
      if (part.computed && value === part.computed[field]) {
        const current = { ...(project!.partOverrides[part.key] ?? {}) };
        delete current[field];
        if (Object.keys(current).length === 0) {
          await clearOverride(part.key);
        } else {
          await db.projects.update(id, {
            partOverrides: { ...project!.partOverrides, [part.key]: current },
            updatedAt: Date.now(),
          });
        }
      } else {
        await setOverride(part.key, { [field]: value });
      }
    }
  }

  function exportSections(cats: MaterialCategory[]) {
    return cats
      .map((cat) => ({
        title: MATERIAL_LABELS[cat],
        materialName: materialName(cat),
        parts: result!.parts.filter((p) => p.materialCategory === cat),
        includeBandGroove: cat !== "back",
      }))
      .filter((s) => s.parts.length > 0);
  }

  const safeName = project.name.replace(/[\\/:*?"<>|]/g, "-");

  async function doExportExcel() {
    const cats = tab === "all" ? MATERIAL_ORDER : [tab];
    const suffix = tab === "all" ? "کامل" : MATERIAL_LABELS[tab];
    await exportExcel(
      project!,
      exportSections(cats),
      `لیست-برش-${suffix}-${safeName}.xlsx`,
      unit
    );
  }

  function doExportCsv() {
    if (tab === "all") {
      for (const cat of MATERIAL_ORDER) {
        const parts = result!.parts.filter((p) => p.materialCategory === cat);
        if (parts.length > 0) {
          exportCsv(
            parts,
            materialName(cat),
            `لیست-برش-${MATERIAL_LABELS[cat]}-${safeName}.csv`,
            unit,
            cat !== "back"
          );
        }
      }
    } else {
      exportCsv(
        visibleParts,
        materialName(tab),
        `لیست-برش-${MATERIAL_LABELS[tab]}-${safeName}.csv`,
        unit,
        tab !== "back"
      );
    }
  }

  return (
    <div className="space-y-5">
      {/* سربرگ پروژه */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <nav className="text-xs text-stone-400 mb-1">
            <Link href="/" className="hover:underline">
              پروژه‌ها
            </Link>{" "}
            /{" "}
            <Link href={`/project?id=${project.id}`} className="hover:underline">
              {project.name}
            </Link>{" "}
            / لیست برش
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold">
            لیست برش — {project.name}
          </h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/nesting?id=${project.id}`}>
            <Button>
              <LayoutTable01Icon size={18} />
              نقشه برش ورق
            </Button>
          </Link>
          <Link href={`/print?id=${project.id}`}>
            <Button variant="secondary">
              <PrinterIcon size={18} />
              چاپ / PDF
            </Button>
          </Link>
        </div>
      </div>

      <Card className="!py-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div>
            <p className="text-xs text-stone-400">مشتری</p>
            <p className="font-medium">{project.customerName || "—"}</p>
          </div>
          {MATERIAL_ORDER.map((cat) => (
            <div key={cat}>
              <p className="text-xs text-stone-400">
                متریال {MATERIAL_LABELS[cat]}
              </p>
              <p className="font-medium">{materialName(cat)}</p>
            </div>
          ))}
        </div>
      </Card>

      {result.errors.length > 0 ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm">
          <p className="font-bold text-red-700 mb-2 flex items-center gap-1.5">
            <InformationCircleIcon size={18} className="shrink-0" />
            خطا در محاسبه {faNum(result.errors.length)} قطعه:
          </p>
          <ul className="space-y-1 text-red-600">
            {result.errors.map((e, i) => (
              <li key={i}>
                {e.unitLabel} → {e.partName}: {e.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* تب‌های گروه متریال */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", ...MATERIAL_ORDER] as Tab[]).map((t) => {
          const count =
            t === "all"
              ? result.parts.length
              : result.parts.filter((p) => p.materialCategory === t).length;
          return (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 min-h-11 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                tab === t
                  ? "bg-wood-700 text-white"
                  : "bg-white border border-stone-200 text-stone-600 hover:bg-wood-50"
              }`}
            >
              {t === "all" ? "همه" : MATERIAL_LABELS[t]}{" "}
              <span className="text-xs opacity-75">({faNum(count)})</span>
            </button>
          );
        })}
        <div className="ms-auto">
          <Button variant="secondary" onClick={() => setManualOpen(true)}>
            <PlusSignIcon size={16} />
            قطعه دستی
          </Button>
        </div>
      </div>

      {/* جدول قطعات */}
      {visibleParts.length === 0 ? (
        <EmptyState
          icon={<ClipboardIcon size={64} />}
          title="قطعه‌ای در این گروه نیست"
          description="یونیت اضافه کنید یا قطعه دستی ثبت کنید."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead>
              <tr className="bg-wood-50 text-wood-900 text-xs">
                <th className="px-3 py-3 font-bold text-start">#</th>
                <th className="px-3 py-3 font-bold text-start">یونیت</th>
                <th className="px-3 py-3 font-bold text-start">قطعه</th>
                {tab === "all" ? (
                  <th className="px-3 py-3 font-bold text-start">گروه</th>
                ) : null}
                <th className="px-3 py-3 font-bold">
                  طول (<bdi className="ltr">{unitSuffix(unit)}</bdi>)
                </th>
                <th className="px-3 py-3 font-bold">
                  عرض (<bdi className="ltr">{unitSuffix(unit)}</bdi>)
                </th>
                <th className="px-3 py-3 font-bold">تعداد</th>
                {showBandCols ? (
                  <>
                    <th className="px-3 py-3 font-bold text-start">نوار</th>
                    <th className="px-3 py-3 font-bold text-start">شیار</th>
                  </>
                ) : null}
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {visibleParts.map((p, i) => (
                <tr
                  key={p.key}
                  className={`border-t border-stone-100 ${
                    p.source === "manual" ? "bg-amber-50/50" : ""
                  }`}
                >
                  <td className="px-3 py-2 text-stone-400">{faNum(i + 1)}</td>
                  <td className="px-3 py-2">{p.unitLabel}</td>
                  <td className="px-3 py-2 font-medium">
                    {p.partName}
                    {p.source === "manual" ? (
                      <span className="ms-2 text-xs bg-amber-100 text-amber-800 rounded px-1.5">
                        دستی
                      </span>
                    ) : null}
                  </td>
                  {tab === "all" ? (
                    <td className="px-3 py-2 text-stone-500 text-xs">
                      {MATERIAL_LABELS[p.materialCategory]}
                    </td>
                  ) : null}
                  <EditableCell
                    part={p}
                    field="length"
                    unit={unit}
                    onCommit={handleCellEdit}
                  />
                  <EditableCell
                    part={p}
                    field="width"
                    unit={unit}
                    onCommit={handleCellEdit}
                  />
                  <EditableCell
                    part={p}
                    field="qty"
                    unit={unit}
                    onCommit={handleCellEdit}
                  />
                  {showBandCols ? (
                    <>
                      <td className="px-3 py-2 text-xs text-stone-600">
                        {p.edgeBandingText}
                      </td>
                      <td className="px-3 py-2 text-xs text-stone-600">
                        {p.grooveText}
                      </td>
                    </>
                  ) : null}
                  <td className="px-3 py-2 text-end whitespace-nowrap">
                    {p.overridden.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => clearOverride(p.key)}
                        className="text-xs text-wood-700 hover:underline cursor-pointer min-h-11 inline-flex items-center gap-1"
                        title="بازگشت به مقدار محاسبه‌شده"
                      >
                        <RotateLeft01Icon size={14} />
                        بازنشانی
                      </button>
                    ) : null}
                    {p.source === "manual" ? (
                      <button
                        type="button"
                        onClick={() =>
                          deleteManualPart(p.key.replace("manual:", ""))
                        }
                        className="text-xs text-red-600 hover:underline cursor-pointer min-h-11"
                      >
                        حذف
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-stone-400 flex items-center gap-1.5">
        <InformationCircleIcon size={16} className="shrink-0" />
        روی اعداد طول/عرض/تعداد کلیک کنید تا دستی ویرایش شوند — مقادیر
        ویرایش‌شده با رنگ مشخص می‌شوند و با «بازنشانی» به فرمول برمی‌گردند.
      </p>

      {/* جمع‌بندی متریال */}
      <Card>
        <h2 className="font-bold mb-3">جمع‌بندی متریال</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-stone-400 mb-1">مساحت قطعات</p>
            {MATERIAL_ORDER.map((cat) => (
              <p key={cat}>
                {MATERIAL_LABELS[cat]}:{" "}
                <bdi className="ltr font-mono">
                  {result.totals.areaByCategory[cat]}
                </bdi>{" "}
                مترمربع
              </p>
            ))}
          </div>
          <div>
            <p className="text-xs text-stone-400 mb-1">متراژ نوار</p>
            {Object.entries(result.totals.edgeBandMetersByType).length === 0 ? (
              <p>—</p>
            ) : (
              Object.entries(result.totals.edgeBandMetersByType).map(
                ([typeId, meters]) => {
                  const t = settings!.edgeBandTypes.find((x) => x.id === typeId);
                  return (
                    <p key={typeId}>
                      {t?.name ?? typeId}:{" "}
                      <bdi className="ltr font-mono">{meters}</bdi> متر
                    </p>
                  );
                }
              )
            )}
          </div>
          <div>
            <p className="text-xs text-stone-400 mb-1">تعداد</p>
            <p>
              {faNum(result.totals.partCount)} ردیف قطعه —{" "}
              {faNum(result.totals.pieceCount)} عدد برش
            </p>
            <p className="text-xs text-stone-400 mt-2">
              تعداد دقیق ورق با چیدمان واقعی در{" "}
              <Link
                href={`/nesting?id=${project.id}`}
                className="text-wood-700 hover:underline"
              >
                نقشه برش ورق
              </Link>{" "}
              محاسبه می‌شود.
            </p>
          </div>
        </div>
      </Card>

      {/* خروجی‌ها */}
      <Card>
        <h2 className="font-bold mb-3">
          دریافت خروجی{" "}
          <span className="text-sm font-normal text-stone-400">
            ({tab === "all" ? "همه گروه‌ها" : `فقط ${MATERIAL_LABELS[tab]}`})
          </span>
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button onClick={doExportExcel}>
            <Download04Icon size={18} />
            Excel {tab === "all" ? "(هر گروه یک شیت)" : ""}
          </Button>
          <Button variant="secondary" onClick={doExportCsv}>
            <Download04Icon size={18} />
            CSV
          </Button>
          <Link href={`/print?id=${project.id}`}>
            <Button variant="secondary">
              <PrinterIcon size={18} />
              چاپ / ذخیره PDF
            </Button>
          </Link>
          <Link href={`/nesting?id=${project.id}`}>
            <Button variant="secondary">
              <LayoutTable01Icon size={18} />
              نقشه برش ورق
            </Button>
          </Link>
        </div>
        <p className="text-xs text-stone-400 mt-3">
          برای خروجی تکی هر گروه، اول تب آن گروه (بدنه/درب/پشت‌بند) را انتخاب
          کنید. اعداد در فایل‌ها لاتین هستند.
        </p>
      </Card>

      <ManualPartModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        project={project}
        unit={unit}
      />
    </div>
  );
}

/* ---------- سلول قابل ویرایش ---------- */
function EditableCell({
  part,
  field,
  unit,
  onCommit,
}: {
  part: CutPart;
  field: "length" | "width" | "qty";
  unit: DisplayUnit;
  onCommit: (part: CutPart, field: "length" | "width" | "qty", raw: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const isOverridden = part.overridden.includes(field);
  // نمایش و ویرایش در واحد انتخابی؛ ذخیره در میلی‌متر
  const display =
    field === "qty" ? part[field] : toDisplay(part[field], unit);

  function start() {
    setValue(String(display));
    setEditing(true);
  }

  function commit() {
    setEditing(false);
    if (value.trim() && String(display) !== value.trim()) {
      onCommit(part, field, value);
    }
  }

  return (
    <td className="px-1 py-1 text-center">
      {editing ? (
        <input
          type="text"
          inputMode="decimal"
          dir="ltr"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
          className="w-20 mx-auto block rounded border border-wood-400 px-1 py-1 text-center font-mono text-sm focus:outline-none focus:ring-2 focus:ring-wood-500"
        />
      ) : (
        <button
          type="button"
          onClick={start}
          title={
            isOverridden && part.computed
              ? `مقدار فرمول: ${
                  field === "qty"
                    ? part.computed[field]
                    : toDisplay(part.computed[field], unit)
                }`
              : "برای ویرایش کلیک کنید"
          }
          className={`w-full min-h-9 rounded px-2 font-mono cursor-pointer hover:bg-wood-50 ${
            isOverridden ? "text-amber-700 font-bold bg-amber-50" : ""
          }`}
        >
          <bdi className="ltr">{display}</bdi>
          {isOverridden ? (
            <PencilEdit01Icon size={12} className="inline ms-1 text-amber-700" />
          ) : null}
        </button>
      )}
    </td>
  );
}

/* ---------- افزودن قطعه دستی ---------- */
function ManualPartModal({
  open,
  onClose,
  project,
  unit,
}: {
  open: boolean;
  onClose: () => void;
  project: Project;
  unit: DisplayUnit;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<MaterialCategory>("body");
  const [length, setLength] = useState("");
  const [width, setWidth] = useState("");
  const [qty, setQty] = useState("1");
  const [band, setBand] = useState("");
  const [error, setError] = useState("");

  async function add() {
    const l = fromDisplay(parseNum(length), unit);
    const w = fromDisplay(parseNum(width), unit);
    const q = Math.round(parseNum(qty || "1"));
    if (!name.trim()) {
      setError("نام قطعه را وارد کنید");
      return;
    }
    if (![l, w].every((n) => Number.isFinite(n) && n > 0) || q < 1) {
      setError("ابعاد و تعداد معتبر وارد کنید");
      return;
    }
    await db.projects.update(project.id, {
      manualParts: [
        ...project.manualParts,
        {
          id: crypto.randomUUID(),
          partName: name.trim(),
          materialCategory: category,
          length: l,
          width: w,
          qty: q,
          edgeBandingText: band.trim() || undefined,
        },
      ],
      updatedAt: Date.now(),
    });
    setName("");
    setLength("");
    setWidth("");
    setQty("1");
    setBand("");
    setError("");
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="افزودن قطعه دستی">
      <div className="space-y-4">
        <Field label="نام قطعه *">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثلاً پنل کنار یخچال"
            autoFocus
          />
        </Field>
        <Field label="گروه متریال">
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value as MaterialCategory)}
          >
            {MATERIAL_ORDER.map((m) => (
              <option key={m} value={m}>
                {MATERIAL_LABELS[m]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="طول *">
            <UnitInput
              unit={unitSuffix(unit)}
              value={length}
              onChange={(e) => setLength(e.target.value)}
            />
          </Field>
          <Field label="عرض *">
            <UnitInput
              unit={unitSuffix(unit)}
              value={width}
              onChange={(e) => setWidth(e.target.value)}
            />
          </Field>
          <Field label="تعداد">
            <NumberInput value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
        </div>
        <Field label="توضیح نوار (اختیاری)">
          <TextInput
            value={band}
            onChange={(e) => setBand(e.target.value)}
            placeholder="مثلاً ۲ طول (نوار ۲ میل)"
          />
        </Field>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="flex gap-3">
          <Button onClick={add} className="flex-1">
            افزودن به لیست
          </Button>
          <Button variant="secondary" onClick={onClose}>
            انصراف
          </Button>
        </div>
      </div>
    </Modal>
  );
}
