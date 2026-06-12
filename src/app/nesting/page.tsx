"use client";

import { Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Download04Icon,
  HelpCircleIcon,
  InformationCircleIcon,
  PrinterIcon,
} from "hugeicons-react";
import { db } from "@/lib/db/db";
import type {
  CutPart,
  GlobalSettings,
  MaterialCategory,
  NestingMode,
  Project,
  ProjectNestingPrefs,
  SheetSize,
} from "@/lib/types";
import { GRAIN_LABELS, MATERIAL_LABELS, MATERIAL_ORDER } from "@/lib/labels";
import { generateCutlist } from "@/lib/engine/cutlist";
import {
  nestParts,
  suggestSheet,
  type NestResult,
  type SheetLayout,
} from "@/lib/nesting/nesting";
import { sheetLayoutToDxf } from "@/lib/cam/dxf";
import { sheetLayoutToGcode } from "@/lib/cam/gcode";
import { downloadBlob } from "@/lib/export/download";
import { defaultCncConfig } from "@/data/seed-data";
import { faNum } from "@/lib/i18n/format";
import { toDisplay, unitSuffix } from "@/lib/units";
import type { DisplayUnit } from "@/lib/types";
import { Button, Card, EmptyState, Select } from "@/components/ui";

const DEFAULT_PREFS: ProjectNestingPrefs = {
  mode: "guillotine",
  sheetByCategory: {},
};

const MODE_LABELS: Record<NestingMode, { title: string; hint: string }> = {
  guillotine: {
    title: "برش دورکن (گیوتینی)",
    hint: "همه برش‌ها سرتاسری — قابل اجرا روی اره دورکن",
  },
  maxrects: {
    title: "چیدمان آزاد (CNC)",
    hint: "پرت کمتر — مناسب برش CNC",
  },
};

export default function NestingPage() {
  return (
    <Suspense fallback={null}>
      <NestingView />
    </Suspense>
  );
}

interface GroupNest {
  cat: MaterialCategory;
  parts: CutPart[];
  sheet: SheetSize;
  nest: NestResult;
  /** id ورق پیشنهادی با کمترین مصرف — null یعنی محاسبه‌نشدنی */
  suggestedId: string | null;
}

function NestingView() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const project = useLiveQuery(() => db.projects.get(id), [id]);
  const templates = useLiveQuery(() => db.templates.toArray());
  const settings = useLiveQuery(() => db.settings.get("global"));

  const prefs = project?.nestingPrefs ?? DEFAULT_PREFS;

  const groups = useMemo<GroupNest[] | null>(() => {
    if (!project || !templates || !settings) return null;
    if (settings.sheetSizes.length === 0) return [];
    const result = generateCutlist(project, templates, settings);
    const opts = {
      mode: prefs.mode,
      kerf: settings.kerf ?? 0,
      trim: settings.sheetTrim ?? 10,
    };
    const fallbackId =
      settings.defaultSheetSizeId ?? settings.sheetSizes[0].id;
    return MATERIAL_ORDER.flatMap((cat) => {
      const parts = result.parts.filter((p) => p.materialCategory === cat);
      if (parts.length === 0) return [];
      const sheetId = prefs.sheetByCategory[cat] ?? fallbackId;
      const sheet =
        settings.sheetSizes.find((s) => s.id === sheetId) ??
        settings.sheetSizes[0];
      return [
        {
          cat,
          parts,
          sheet,
          nest: nestParts(parts, sheet, opts),
          suggestedId: suggestSheet(parts, settings.sheetSizes, opts),
        },
      ];
    });
  }, [project, templates, settings, prefs]);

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
  if (!groups) return null;

  const unit = settings.displayUnit ?? "mm";

  async function savePrefs(next: ProjectNestingPrefs) {
    await db.projects.update(id, {
      nestingPrefs: next,
      updatedAt: Date.now(),
    });
  }

  return (
    <div className="space-y-5">
      {/* سربرگ */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <nav className="text-xs text-stone-400 mb-1 no-print">
            <Link href="/" className="hover:underline">
              پروژه‌ها
            </Link>{" "}
            /{" "}
            <Link href={`/cutlist?id=${project.id}`} className="hover:underline">
              لیست برش
            </Link>{" "}
            / نقشه برش
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold">
            نقشه برش ورق — {project.name}
          </h1>
        </div>
        <Button variant="secondary" onClick={() => window.print()} className="no-print">
          <PrinterIcon size={18} />
          چاپ / ذخیره PDF
        </Button>
      </div>

      {settings.sheetSizes.length === 0 ? (
        <EmptyState
          icon={<InformationCircleIcon size={64} />}
          title="هیچ سایز ورقی تعریف نشده"
          description="اول در تنظیمات، ابعاد ورق را تعریف کنید."
          action={
            <Link href="/settings">
              <Button variant="secondary">رفتن به تنظیمات</Button>
            </Link>
          }
        />
      ) : groups.length === 0 ? (
        <EmptyState
          icon={<InformationCircleIcon size={64} />}
          title="قطعه‌ای برای چیدمان نیست"
          description="اول در پروژه یونیت اضافه کنید."
          action={
            <Link href={`/project?id=${project.id}`}>
              <Button variant="secondary">رفتن به پروژه</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* انتخاب روش چیدمان */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            {(Object.keys(MODE_LABELS) as NestingMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => savePrefs({ ...prefs, mode: m })}
                title={MODE_LABELS[m].hint}
                className={`px-4 min-h-11 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  prefs.mode === m
                    ? "bg-wood-700 text-white"
                    : "bg-white border border-stone-200 text-stone-600 hover:bg-wood-50"
                }`}
              >
                {MODE_LABELS[m].title}
              </button>
            ))}
            <p className="text-xs text-stone-400 basis-full sm:basis-auto">
              {MODE_LABELS[prefs.mode].hint}
            </p>
          </div>

          {/* جمع‌بندی کل */}
          <Card className="print:border-0 print:shadow-none">
            <h2 className="font-bold mb-3">برآورد ورق</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              {groups.map((g) => (
                <div key={g.cat}>
                  <p className="text-xs text-stone-400 mb-1">
                    {MATERIAL_LABELS[g.cat]} — {project.materials[g.cat] || "—"}
                  </p>
                  <p className="font-bold text-lg">
                    {faNum(g.nest.sheets.length)} ورق{" "}
                    <span className="font-normal text-sm text-stone-500">
                      ({g.sheet.name})
                    </span>
                  </p>
                  <p className="text-xs text-stone-500">
                    پرت {faNum(g.nest.wastePercent)}٪ — قطعات{" "}
                    {faNum(g.nest.placedAreaM2)} از{" "}
                    {faNum(g.nest.sheetsAreaM2)} مترمربع
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-stone-400 mt-3 flex items-center gap-1.5">
              <InformationCircleIcon size={16} className="shrink-0" />
              با تیغه {faNum(toDisplay(settings.kerf, unit))}{" "}
              {unitSuffix(unit)} و پیرایش لبه{" "}
              {faNum(toDisplay(settings.sheetTrim ?? 10, unit))}{" "}
              {unitSuffix(unit)} از هر طرف ورق (قابل تغییر در تنظیمات).
            </p>
          </Card>

          {/* گروه‌های متریال */}
          {groups.map((g) => (
            <GroupSection
              key={g.cat}
              group={g}
              project={project}
              settings={settings}
              unit={unit}
              onSheetChange={(sheetId) =>
                savePrefs({
                  ...prefs,
                  sheetByCategory: {
                    ...prefs.sheetByCategory,
                    [g.cat]: sheetId,
                  },
                })
              }
            />
          ))}
        </>
      )}
    </div>
  );
}

/* ---------- بخش یک گروه متریال: انتخاب ورق + نقشه‌ها + جدول راهنما ---------- */
function GroupSection({
  group,
  project,
  settings,
  unit,
  onSheetChange,
}: {
  group: GroupNest;
  project: Project;
  settings: GlobalSettings;
  unit: DisplayUnit;
  onSheetChange: (sheetId: string) => void;
}) {
  const { cat, parts, sheet, nest, suggestedId } = group;
  const trim = settings.sheetTrim ?? 10;
  const cnc = settings.cnc ?? defaultCncConfig();
  const thickness =
    cat === "back" ? settings.backPanelThickness : settings.mdfThickness;
  const safeName = project.name.replace(/[\\/:*?"<>|]/g, "-");

  function exportDxf(layout: SheetLayout, i: number) {
    downloadBlob(
      sheetLayoutToDxf(layout, sheet, trim),
      `برش-${MATERIAL_LABELS[cat]}-${safeName}-ورق${i + 1}.dxf`,
      "application/dxf"
    );
  }

  function exportGcode(layout: SheetLayout, i: number) {
    if (
      cnc.toolDiameter > (settings.kerf ?? 0) &&
      !confirm(
        `قطر تیغ فرز CNC (${faNum(cnc.toolDiameter)} میلی‌متر) از فاصله بین قطعات چیدمان (ضخامت تیغه ${faNum(settings.kerf ?? 0)} میلی‌متر) بیشتر است؛ مسیر برش ممکن است قطعه کناری را بخورد.\n\nدر تنظیمات، «ضخامت تیغه برش» را دست‌کم برابر قطر تیغ فرز بگذارید. ادامه می‌دهید؟`
      )
    ) {
      return;
    }
    downloadBlob(
      sheetLayoutToGcode(layout, sheet, trim, cnc, {
        thickness,
        label: `${cat} sheet ${i + 1}/${nest.sheets.length}`,
      }),
      `برش-${MATERIAL_LABELS[cat]}-${safeName}-ورق${i + 1}.nc`,
      "text/plain;charset=utf-8"
    );
  }

  const suggested =
    suggestedId && suggestedId !== sheet.id
      ? settings.sheetSizes.find((s) => s.id === suggestedId)
      : null;

  return (
    <section className="space-y-3 print:break-before-page">
      <div className="flex flex-wrap items-center gap-3 border-b-2 border-stone-300 pb-2">
        <h2 className="font-bold text-lg">
          {MATERIAL_LABELS[cat]}
          <span className="font-normal text-sm text-stone-500 ms-2">
            {project.materials[cat] || ""}
          </span>
        </h2>
        <span className="text-sm text-stone-500">
          {faNum(nest.sheets.length)} ورق — پرت {faNum(nest.wastePercent)}٪
        </span>
        <div className="ms-auto flex items-center gap-2 no-print">
          <div className="w-44">
            <Select
              value={sheet.id}
              onChange={(e) => onSheetChange(e.target.value)}
            >
              {settings.sheetSizes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          {suggested ? (
            <button
              type="button"
              onClick={() => onSheetChange(suggested.id)}
              className="text-xs text-wood-700 hover:underline cursor-pointer min-h-11"
              title="این سایز ورق برای این گروه مصرف کمتری دارد"
            >
              پیشنهاد بهینه: {suggested.name}
            </button>
          ) : suggestedId === sheet.id ? (
            <span className="text-xs text-emerald-700">✓ بهینه</span>
          ) : null}
        </div>
      </div>

      {nest.unplaced.length > 0 ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm">
          <p className="font-bold text-red-700 mb-1 flex items-center gap-1.5">
            <InformationCircleIcon size={18} className="shrink-0" />
            {faNum(nest.unplaced.length)} قطعه در این ورق جا نمی‌شود:
          </p>
          <ul className="text-red-600 space-y-0.5">
            {dedupeUnplaced(nest).map((u) => (
              <li key={u.key}>
                {u.label} ({u.unitLabel}) —{" "}
                <bdi className="ltr font-mono">
                  {toDisplay(u.length, unit)}×{toDisplay(u.width, unit)}
                </bdi>{" "}
                × {faNum(u.count)} — ورق بزرگ‌تر انتخاب کنید یا قید رگه/ابعاد
                را بازبینی کنید
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* نقشه ورق‌ها */}
      <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-1 gap-4">
        {nest.sheets.map((layout, i) => (
          <figure
            key={i}
            className="bg-white rounded-xl border border-stone-200 p-3 print:break-inside-avoid"
          >
            <figcaption className="text-sm font-medium mb-2 flex justify-between">
              <span>
                ورق {faNum(i + 1)} از {faNum(nest.sheets.length)} —{" "}
                {sheet.name}
              </span>
              <span className="text-stone-500">
                استفاده {faNum(layout.usedPercent)}٪
              </span>
            </figcaption>
            <SheetSvg
              layout={layout}
              sheet={sheet}
              trim={settings.sheetTrim ?? 10}
              unit={unit}
            />
            <div className="flex items-center gap-2 mt-2 no-print">
              <Button
                variant="secondary"
                className="text-xs"
                title="فایل نقشه CAD این ورق — لایه CUT مسیر برش"
                onClick={() => exportDxf(layout, i)}
              >
                <Download04Icon size={16} />
                DXF
              </Button>
              <Button
                variant="secondary"
                className="text-xs"
                title={`خروجی CNC با پست‌پروسسور تنظیمات (آزمایشی) — قبل از دستگاه با شبیه‌ساز مثل NC Viewer بررسی کنید`}
                onClick={() => exportGcode(layout, i)}
              >
                <Download04Icon size={16} />
                G-code
                <span className="text-[10px] text-amber-600 font-normal">
                  آزمایشی
                </span>
              </Button>
            </div>
          </figure>
        ))}
      </div>
      <p className="text-xs text-stone-400 no-print flex items-center gap-1.5">
        <InformationCircleIcon size={16} className="shrink-0" />
        خروجی G-code آزمایشی است — پارامترها (قطر تیغ، عمق پاس، فید، preset
        کنترلر) در تنظیمات ← برش CNC؛ قبل از اجرا روی دستگاه، فایل را با
        شبیه‌سازی مثل NC Viewer بررسی کنید. مبدأ کار: گوشه ورق، Z صفر روی سطح
        ورق.
      </p>

      {/* جدول راهنمای شماره قطعات */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-x-auto print:break-inside-avoid">
        <table className="w-full text-sm min-w-[520px]">
          <thead>
            <tr className="bg-wood-50 text-wood-900 text-xs">
              <th className="px-3 py-2 font-bold">#</th>
              <th className="px-3 py-2 font-bold text-start">قطعه</th>
              <th className="px-3 py-2 font-bold text-start">یونیت</th>
              <th className="px-3 py-2 font-bold">
                طول×عرض (<bdi className="ltr">{unitSuffix(unit)}</bdi>)
              </th>
              <th className="px-3 py-2 font-bold">تعداد</th>
              <th className="px-3 py-2 font-bold">رگه</th>
            </tr>
          </thead>
          <tbody>
            {parts.map((p, i) => (
              <tr key={p.key} className="border-t border-stone-100">
                <td className="px-3 py-1.5 text-center font-bold text-wood-700">
                  {faNum(i + 1)}
                </td>
                <td className="px-3 py-1.5">{p.partName}</td>
                <td className="px-3 py-1.5 text-stone-500">{p.unitLabel}</td>
                <td className="px-3 py-1.5 text-center font-mono">
                  <bdi className="ltr">
                    {toDisplay(p.length, unit)}×{toDisplay(p.width, unit)}
                  </bdi>
                </td>
                <td className="px-3 py-1.5 text-center">{faNum(p.qty)}</td>
                <td className="px-3 py-1.5 text-center text-xs text-stone-500">
                  {GRAIN_LABELS[p.grainDirection]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** قطعات جانشده هم‌شکل را برای نمایش جمع می‌زند */
function dedupeUnplaced(nest: NestResult) {
  const map = new Map<
    string,
    { key: string; label: string; unitLabel: string; length: number; width: number; count: number }
  >();
  for (const u of nest.unplaced) {
    const existing = map.get(u.key);
    if (existing) existing.count += 1;
    else
      map.set(u.key, {
        key: u.key,
        label: u.label,
        unitLabel: u.unitLabel,
        length: u.length,
        width: u.width,
        count: 1,
      });
  }
  return [...map.values()];
}

/* ---------- نقشه SVG یک ورق ---------- */
function SheetSvg({
  layout,
  sheet,
  trim,
  unit,
}: {
  layout: SheetLayout;
  sheet: SheetSize;
  trim: number;
  unit: DisplayUnit;
}) {
  const L = sheet.length;
  const W = sheet.width;
  const stroke = Math.max(L, W) / 900; // ضخامت خط متناسب با مقیاس ورق

  return (
    // دستگاه مختصات SVG مستقل از RTL صفحه است؛ مبدأ گوشه بالا
    <svg
      viewBox={`${-stroke} ${-stroke} ${L + 2 * stroke} ${W + 2 * stroke}`}
      role="img"
      aria-label={`نقشه برش ${sheet.name}`}
      className="w-full h-auto select-none"
    >
      {/* ورق و ناحیه مفید بعد از پیرایش */}
      <rect x={0} y={0} width={L} height={W} fill="#fafaf9" stroke="#44403c" strokeWidth={stroke * 2} />
      {trim > 0 ? (
        <rect
          x={trim}
          y={trim}
          width={L - 2 * trim}
          height={W - 2 * trim}
          fill="none"
          stroke="#d6d3d1"
          strokeWidth={stroke}
          strokeDasharray={`${stroke * 6} ${stroke * 6}`}
        />
      ) : null}

      {layout.placements.map((p, i) => {
        const x = trim + p.x;
        const y = trim + p.y;
        const minSide = Math.min(p.length, p.width);
        const numSize = Math.min(minSide * 0.42, Math.max(L, W) * 0.035);
        const dimSize = numSize * 0.55;
        const showDims = p.length > dimSize * 7 && p.width > numSize * 2.2;
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={p.length}
              height={p.width}
              fill="#f3e9da"
              stroke="#855a31"
              strokeWidth={stroke}
            />
            <text
              x={x + p.length / 2}
              y={y + p.width / 2 + (showDims ? -dimSize * 0.35 : numSize * 0.35)}
              textAnchor="middle"
              fontSize={numSize}
              fontWeight="bold"
              fill="#5a3d22"
            >
              {faNum(p.piece.num)}
            </text>
            {showDims ? (
              <text
                x={x + p.length / 2}
                y={y + p.width / 2 + dimSize * 1.1}
                textAnchor="middle"
                fontSize={dimSize}
                fill="#78716c"
              >
                {faNum(toDisplay(p.length, unit))}×{faNum(toDisplay(p.width, unit))}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
