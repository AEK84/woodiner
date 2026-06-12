// تولید لیست برش: یونیت‌ها × قالب‌ها × فرمول‌ها ← قطعات نهایی + جمع‌بندی متریال
import type {
  CutPart,
  EdgeBandType,
  GlobalSettings,
  MaterialCategory,
  PartEdgeBanding,
  PartGroove,
  Project,
  UnitInstance,
  UnitTemplate,
} from "../types";
import { evaluateFormula, type FormulaScope } from "./formula";
import { toDisplay } from "../units";

export interface CutlistError {
  unitLabel: string;
  partName: string;
  message: string;
}

export interface CutlistTotals {
  /** متراژ نوار به متر، به تفکیک id نوع نوار */
  edgeBandMetersByType: Record<string, number>;
  /** مساحت قطعات به مترمربع، به تفکیک گروه متریال */
  areaByCategory: Record<MaterialCategory, number>;
  partCount: number;
  pieceCount: number;
}

export interface CutlistResult {
  parts: CutPart[];
  errors: CutlistError[];
  totals: CutlistTotals;
}

export function buildScope(
  unit: Pick<UnitInstance, "width" | "height" | "depth">,
  settings: GlobalSettings
): FormulaScope {
  return {
    W: unit.width,
    H: unit.height,
    D: unit.depth,
    T: settings.mdfThickness,
    BT: settings.backPanelThickness,
    RAIL: settings.railAllowance ?? 0,
    GD: settings.groove.depth,
    GW: settings.groove.width,
    GO: settings.groove.offsetFromEdge,
  };
}

/** خلاصه متنی نوار قطعه، مثلاً: «۲ طول + ۱ عرض (نوار ۲ میل)» */
export function edgeBandingText(
  banding: PartEdgeBanding,
  types: EdgeBandType[]
): string {
  const counts: Record<string, { l: number; w: number }> = {};
  for (const k of ["l1", "l2"] as const) {
    const t = banding[k];
    if (t) {
      counts[t] ??= { l: 0, w: 0 };
      counts[t].l += 1;
    }
  }
  for (const k of ["w1", "w2"] as const) {
    const t = banding[k];
    if (t) {
      counts[t] ??= { l: 0, w: 0 };
      counts[t].w += 1;
    }
  }
  const names = new Map(types.map((t) => [t.id, t.name]));
  const segments: string[] = [];
  for (const [typeId, c] of Object.entries(counts)) {
    const pieces: string[] = [];
    if (c.l) pieces.push(`${c.l} طول`);
    if (c.w) pieces.push(`${c.w} عرض`);
    segments.push(
      `${pieces.join(" + ")} (${names.get(typeId) ?? "نوار حذف‌شده!"})`
    );
  }
  return segments.join("، ") || "—";
}

/** ابعاد شیار همیشه از استاندارد سراسری تنظیمات خوانده و در واحد نمایش گزارش می‌شود */
export function grooveText(
  groove: PartGroove | null,
  settings: GlobalSettings
): string {
  if (!groove || !groove.enabled) return "—";
  const g = settings.groove;
  const u = settings.displayUnit ?? "mm";
  const d = (mm: number) => toDisplay(mm, u);
  return `شیار ${groove.side} | عمق ${d(g.depth)} | پهنا ${d(g.width)} | فاصله ${d(g.offsetFromEdge)}`;
}

/** مجموع ضخامت نوار لبه‌های انتخاب‌شده — برای کسر خودکار از ابعاد برش */
function bandThickness(
  typeId: string | null,
  types: EdgeBandType[]
): number {
  if (!typeId) return 0;
  return types.find((t) => t.id === typeId)?.thickness ?? 0;
}

export function generateCutlist(
  project: Project,
  templates: UnitTemplate[],
  settings: GlobalSettings
): CutlistResult {
  const tplMap = new Map(templates.map((t) => [t.id, t]));
  const parts: CutPart[] = [];
  const errors: CutlistError[] = [];
  const edgeBandMetersByType: Record<string, number> = {};
  const areaByCategory: Record<MaterialCategory, number> = {
    body: 0,
    door: 0,
    back: 0,
  };

  for (const unit of project.units) {
    const tpl = tplMap.get(unit.templateId);
    if (!tpl) {
      errors.push({
        unitLabel: unit.label,
        partName: "—",
        message: "قالب این یونیت پیدا نشد (شاید حذف شده باشد)",
      });
      continue;
    }
    const scope = buildScope(unit, settings);

    for (const def of tpl.parts) {
      try {
        const qtyRaw = evaluateFormula(def.qtyFormula, scope);
        const qty = Math.max(0, Math.round(qtyRaw)) * Math.max(1, unit.qty);
        if (qty === 0) continue;
        let length = evaluateFormula(def.lengthFormula, scope);
        let width = evaluateFormula(def.widthFormula, scope);

        // کسر خودکار ضخامت نوار: نوار لبه‌های عرضی از طول و لبه‌های طولی از عرض کم می‌شود
        if (def.deductEdgeBand) {
          const types = settings.edgeBandTypes;
          length -=
            bandThickness(def.edgeBanding.w1, types) +
            bandThickness(def.edgeBanding.w2, types);
          width -=
            bandThickness(def.edgeBanding.l1, types) +
            bandThickness(def.edgeBanding.l2, types);
          length = Math.round(length * 10) / 10;
          width = Math.round(width * 10) / 10;
        }
        if (length <= 0 || width <= 0) {
          throw new Error("ابعاد محاسبه‌شده صفر یا منفی است — فرمول را بررسی کنید");
        }

        const key = `${unit.id}:${def.id}`;
        const override = project.partOverrides?.[key] ?? {};
        const overridden: ("length" | "width" | "qty")[] = [];
        let finalLength = length;
        let finalWidth = width;
        let finalQty = qty;
        if (override.length != null) {
          finalLength = override.length;
          overridden.push("length");
        }
        if (override.width != null) {
          finalWidth = override.width;
          overridden.push("width");
        }
        if (override.qty != null) {
          finalQty = override.qty;
          overridden.push("qty");
        }

        // پشت‌بند (فیبر) نوار و شیار ندارد — نه نمایش داده می‌شود نه در متراژ جمع می‌شود
        const isBack = def.materialCategory === "back";

        if (!isBack) {
          // جمع متراژ نوار (بر اساس ابعاد نهایی)
          for (const k of ["l1", "l2"] as const) {
            const t = def.edgeBanding[k];
            if (t) {
              edgeBandMetersByType[t] =
                (edgeBandMetersByType[t] ?? 0) + (finalLength * finalQty) / 1000;
            }
          }
          for (const k of ["w1", "w2"] as const) {
            const t = def.edgeBanding[k];
            if (t) {
              edgeBandMetersByType[t] =
                (edgeBandMetersByType[t] ?? 0) + (finalWidth * finalQty) / 1000;
            }
          }
        }
        areaByCategory[def.materialCategory] +=
          (finalLength * finalWidth * finalQty) / 1e6; // mm² → m²

        parts.push({
          key,
          unitLabel: unit.label,
          partName: def.name,
          materialCategory: def.materialCategory,
          length: finalLength,
          width: finalWidth,
          qty: finalQty,
          edgeBandingText: isBack
            ? "—"
            : override.edgeBandingText ??
              edgeBandingText(def.edgeBanding, settings.edgeBandTypes),
          grooveText: isBack
            ? "—"
            : override.grooveText ?? grooveText(def.groove, settings),
          grainDirection: def.grainDirection,
          source: "computed",
          overridden,
          computed: { length, width, qty },
        });
      } catch (e) {
        errors.push({
          unitLabel: unit.label,
          partName: def.name,
          message: e instanceof Error ? e.message : String(e),
        });
      }
    }
  }

  for (const mp of project.manualParts ?? []) {
    areaByCategory[mp.materialCategory] +=
      (mp.length * mp.width * mp.qty) / 1e6;
    parts.push({
      key: `manual:${mp.id}`,
      unitLabel: mp.note || "دستی",
      partName: mp.partName,
      materialCategory: mp.materialCategory,
      length: mp.length,
      width: mp.width,
      qty: mp.qty,
      edgeBandingText: mp.edgeBandingText || "—",
      grooveText: mp.grooveText || "—",
      grainDirection: "none",
      source: "manual",
      overridden: [],
    });
  }

  const round = (n: number) => Math.round(n * 10) / 10;
  for (const k of Object.keys(edgeBandMetersByType)) {
    edgeBandMetersByType[k] = round(edgeBandMetersByType[k]);
  }
  (Object.keys(areaByCategory) as MaterialCategory[]).forEach((k) => {
    areaByCategory[k] = round(areaByCategory[k]);
  });

  return {
    parts,
    errors,
    totals: {
      edgeBandMetersByType,
      areaByCategory,
      partCount: parts.length,
      pieceCount: parts.reduce((sum, p) => sum + p.qty, 0),
    },
  };
}
