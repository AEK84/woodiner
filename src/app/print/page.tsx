"use client";

import { Suspense, useMemo } from "react";
import Link from "next/link";
import { ArrowRight01Icon, PrinterIcon } from "hugeicons-react";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db/db";
import type { CutPart, DisplayUnit, MaterialCategory, Project } from "@/lib/types";
import { GRAIN_LABELS, MATERIAL_LABELS, MATERIAL_ORDER } from "@/lib/labels";
import { generateCutlist } from "@/lib/engine/cutlist";
import { faDate, faNum } from "@/lib/i18n/format";
import { toDisplay, unitLabelFa } from "@/lib/units";

export default function PrintPage() {
  return (
    <Suspense fallback={null}>
      <PrintView />
    </Suspense>
  );
}

function PrintView() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const project = useLiveQuery(() => db.projects.get(id), [id]);
  const templates = useLiveQuery(() => db.templates.toArray());
  const settings = useLiveQuery(() => db.settings.get("global"));

  const result = useMemo(() => {
    if (!project || !templates || !settings) return null;
    return generateCutlist(project, templates, settings);
  }, [project, templates, settings]);

  if (!project || !result || !settings) return null;

  const unit = settings.displayUnit ?? "mm";
  const sections = MATERIAL_ORDER.map((cat) => ({
    cat,
    parts: result.parts.filter((p) => p.materialCategory === cat),
  })).filter((s) => s.parts.length > 0);

  return (
    <div className="bg-white min-h-dvh text-stone-900 text-sm">
      {/* نوار ابزار — در چاپ مخفی */}
      <div className="no-print sticky top-0 bg-stone-100 border-b border-stone-200 px-4 py-3 flex items-center justify-between gap-3">
        <Link
          href={`/cutlist?id=${project.id}`}
          className="text-wood-700 hover:underline inline-flex items-center gap-1"
        >
          <ArrowRight01Icon size={18} />
          بازگشت به لیست برش
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="bg-wood-700 text-white rounded-lg px-6 min-h-11 font-medium cursor-pointer hover:bg-wood-800 inline-flex items-center gap-2"
        >
          <PrinterIcon size={18} />
          چاپ / ذخیره PDF
        </button>
      </div>

      <div className="max-w-4xl mx-auto p-6 print:p-0">
        {/* سربرگ */}
        <header className="border-b-2 border-stone-800 pb-3 mb-5">
          <div className="flex items-baseline justify-between gap-4 flex-wrap">
            <h1 className="text-xl font-bold">لیست برش — {project.name}</h1>
            <p className="text-stone-500">{faDate(Date.now())}</p>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-1 mt-2 text-stone-600">
            <span>مشتری: {project.customerName || "—"}</span>
            {MATERIAL_ORDER.map((cat) => (
              <span key={cat}>
                {MATERIAL_LABELS[cat]}: {project.materials[cat] || "—"}
              </span>
            ))}
          </div>
        </header>

        {sections.map(({ cat, parts }) => (
          <PrintSection
            key={cat}
            cat={cat}
            parts={parts}
            project={project}
            unit={unit}
          />
        ))}

        {/* جمع‌بندی */}
        <section className="mt-6 border-t-2 border-stone-800 pt-3">
          <h2 className="font-bold mb-2">جمع‌بندی</h2>
          <div className="flex flex-wrap gap-x-10 gap-y-1 text-stone-700">
            <span>
              {faNum(result.totals.partCount)} ردیف —{" "}
              {faNum(result.totals.pieceCount)} عدد برش
            </span>
            {MATERIAL_ORDER.map((cat) =>
              result.totals.areaByCategory[cat] > 0 ? (
                <span key={cat}>
                  مساحت {MATERIAL_LABELS[cat]}:{" "}
                  <bdi className="ltr">{result.totals.areaByCategory[cat]}</bdi>{" "}
                  m²
                </span>
              ) : null
            )}
            {Object.entries(result.totals.edgeBandMetersByType).map(
              ([typeId, meters]) => {
                const t = settings.edgeBandTypes.find((x) => x.id === typeId);
                return (
                  <span key={typeId}>
                    {t?.name ?? "نوار"}: <bdi className="ltr">{meters}</bdi> متر
                  </span>
                );
              }
            )}
          </div>
        </section>

        <footer className="mt-8 text-xs text-stone-400 text-center">
          تولید شده با وودینر — اعداد به {unitLabelFa(unit)}
        </footer>
      </div>
    </div>
  );
}

function PrintSection({
  cat,
  parts,
  project,
  unit,
}: {
  cat: MaterialCategory;
  parts: CutPart[];
  project: Project;
  unit: DisplayUnit;
}) {
  // پشت‌بند (فیبر) نوار و شیار ندارد
  const showBand = cat !== "back";
  return (
    <section className="mb-6 break-inside-avoid-page">
      <h2 className="font-bold bg-stone-100 print:bg-transparent print:border-b print:border-stone-400 rounded px-3 py-1.5 mb-2">
        {MATERIAL_LABELS[cat]}{" "}
        <span className="font-normal text-stone-500">
          — {project.materials[cat] || "—"} ({faNum(parts.length)} ردیف)
        </span>
      </h2>
      <table className="w-full border-collapse">
        <thead>
          <tr className="text-xs text-stone-500 border-b border-stone-300">
            <th className="py-1 px-2 text-start font-medium">#</th>
            <th className="py-1 px-2 text-start font-medium">یونیت</th>
            <th className="py-1 px-2 text-start font-medium">قطعه</th>
            <th className="py-1 px-2 font-medium">طول</th>
            <th className="py-1 px-2 font-medium">عرض</th>
            <th className="py-1 px-2 font-medium">تعداد</th>
            {showBand ? (
              <>
                <th className="py-1 px-2 text-start font-medium">نوار</th>
                <th className="py-1 px-2 text-start font-medium">شیار</th>
              </>
            ) : null}
            <th className="py-1 px-2 text-start font-medium">رگه</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((p, i) => (
            <tr key={p.key} className="border-b border-stone-200">
              <td className="py-1 px-2 text-stone-400">{faNum(i + 1)}</td>
              <td className="py-1 px-2">{p.unitLabel}</td>
              <td className="py-1 px-2 font-medium">{p.partName}</td>
              <td className="py-1 px-2 text-center font-mono">
                <bdi className="ltr">{toDisplay(p.length, unit)}</bdi>
              </td>
              <td className="py-1 px-2 text-center font-mono">
                <bdi className="ltr">{toDisplay(p.width, unit)}</bdi>
              </td>
              <td className="py-1 px-2 text-center font-mono">
                <bdi className="ltr">{p.qty}</bdi>
              </td>
              {showBand ? (
                <>
                  <td className="py-1 px-2 text-xs">{p.edgeBandingText}</td>
                  <td className="py-1 px-2 text-xs">{p.grooveText}</td>
                </>
              ) : null}
              <td className="py-1 px-2 text-xs">
                {GRAIN_LABELS[p.grainDirection]}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
