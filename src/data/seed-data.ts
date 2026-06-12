// داده‌های پیش‌فرض اولیه — فرمول‌های نمونه بر اساس روش رایج کابینت‌سازی؛ کاملاً قابل ویرایش در تنظیمات.
// این ماژول عمداً به دیتابیس وابسته نیست تا در تست‌ها هم قابل استفاده باشد.
//
// ساختار زمینی‌ها (تأیید کاربر): کف به عرض کامل بریده می‌شود (کف = W×D)
// و بدنه‌ها روی آن می‌نشینند (بدنه = (H−T)×D). هوایی‌ها: کف/سقف بین بدنه‌ها.
import type {
  CncConfig,
  GlobalSettings,
  PartDef,
  PartEdgeBanding,
  UnitTemplate,
} from "@/lib/types";

export const EB2 = "eb-2";
export const EB05 = "eb-05";

const NO_BAND: PartEdgeBanding = { l1: null, l2: null, w1: null, w2: null };

function eb(banding: Partial<PartEdgeBanding>): PartEdgeBanding {
  return { ...NO_BAND, ...banding };
}

const ALL_EDGES = eb({ l1: EB2, l2: EB2, w1: EB2, w2: EB2 });

// ابعاد شیار از استاندارد سراسری تنظیمات (GD/GW/GO) خوانده می‌شود
const BACK_GROOVE = { enabled: true, side: "لبه پشت" };

let partSeq = 0;
function part(
  p: Pick<
    PartDef,
    "name" | "materialCategory" | "qtyFormula" | "lengthFormula" | "widthFormula"
  > &
    Partial<PartDef>
): PartDef {
  partSeq += 1;
  return {
    id: `seed-part-${partSeq}`,
    edgeBanding: NO_BAND,
    deductEdgeBand: false,
    grainDirection: "length",
    groove: null,
    ...p,
  };
}

/** درب با کسر خودکار ضخامت نوار از ابعاد برش */
function doorPart(
  p: Pick<PartDef, "name" | "qtyFormula" | "lengthFormula" | "widthFormula"> &
    Partial<PartDef>
): PartDef {
  return part({
    materialCategory: "door",
    edgeBanding: ALL_EDGES,
    deductEdgeBand: true,
    ...p,
  });
}

export function defaultSettings(): GlobalSettings {
  return {
    id: "global",
    displayUnit: "mm",
    mdfThickness: 16,
    backPanelThickness: 3,
    railAllowance: 25,
    edgeBandTypes: [
      { id: EB2, name: "نوار ۲ میل", thickness: 2 },
      { id: EB05, name: "نوار نیم میل", thickness: 0.5 },
    ],
    groove: { depth: 8, width: 4, offsetFromEdge: 10 },
    defaultBaseHeight: 720,
    defaultBaseDepth: 550,
    defaultWallHeight: 720,
    defaultWallDepth: 330,
    sheetSizes: [
      { id: "sheet-366", name: "ورق ۳۶۶×۱۸۳", length: 3660, width: 1830 },
      { id: "sheet-280", name: "ورق ۲۸۰×۱۲۲", length: 2800, width: 1220 },
    ],
    defaultSheetSizeId: "sheet-366",
    kerf: 4,
    sheetTrim: 10,
    cnc: defaultCncConfig(),
    setupCompleted: false,
    updatedAt: Date.now(),
  };
}

/** پیش‌فرض پست‌پروسسور CNC — کنترلر کارگاه هنوز نامشخص؛ NC Studio رایج‌ترین است */
export function defaultCncConfig(): CncConfig {
  return {
    preset: "ncstudio",
    toolDiameter: 6,
    passDepth: 6,
    cutThrough: 0.5,
    safeZ: 10,
    feedRate: 3000,
    plungeRate: 600,
    spindleSpeed: 18000,
    customHeader: "",
    customFooter: "",
  };
}

const SAMPLE_NOTE =
  "فرمول‌های نمونه — حتماً مطابق روش کارگاه خودتان بازبینی و ویرایش کنید.";

export function defaultTemplates(): UnitTemplate[] {
  const now = Date.now();
  partSeq = 0;

  const tpl = (
    id: string,
    name: string,
    category: UnitTemplate["category"],
    parts: PartDef[]
  ): UnitTemplate => ({
    id,
    name,
    category,
    description: SAMPLE_NOTE,
    parts,
    createdAt: now,
    updatedAt: now,
  });

  return [
    tpl("tpl-base", "کابینت زمینی ساده", "base", [
      part({
        name: "کف",
        materialCategory: "body",
        qtyFormula: "1",
        lengthFormula: "W",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "بدنه (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "H - T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "قید بالا",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "W - 2*T",
        widthFormula: "100",
        edgeBanding: eb({ l1: EB2 }),
      }),
      part({
        name: "طبقه",
        materialCategory: "body",
        qtyFormula: "1",
        lengthFormula: "W - 2*T - 2",
        widthFormula: "D - 50",
        edgeBanding: eb({ l1: EB2 }),
      }),
      part({
        name: "پشت‌بند",
        materialCategory: "back",
        qtyFormula: "1",
        lengthFormula: "W - 2*T + 2*GD - 2",
        widthFormula: "H - 100",
        grainDirection: "none",
      }),
      doorPart({
        name: "درب",
        qtyFormula: "W > 600 ? 2 : 1",
        lengthFormula: "H - 3",
        widthFormula: "W > 600 ? (W - 6) / 2 : W - 3",
      }),
    ]),

    tpl("tpl-wall", "کابینت هوایی ساده", "wall", [
      part({
        name: "بدنه (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "H",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "سقف و کف",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "W - 2*T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "طبقه",
        materialCategory: "body",
        qtyFormula: "1",
        lengthFormula: "W - 2*T - 2",
        widthFormula: "D - 30",
        edgeBanding: eb({ l1: EB2 }),
      }),
      part({
        name: "پشت‌بند",
        materialCategory: "back",
        qtyFormula: "1",
        lengthFormula: "W - 2*T + 2*GD - 2",
        widthFormula: "H - 2*T + 2*GD - 2",
        grainDirection: "none",
      }),
      doorPart({
        name: "درب",
        qtyFormula: "W > 600 ? 2 : 1",
        lengthFormula: "H - 3",
        widthFormula: "W > 600 ? (W - 6) / 2 : W - 3",
      }),
    ]),

    tpl("tpl-drawer", "زمینی کشودار (۳ کشو)", "drawer", [
      part({
        name: "کف",
        materialCategory: "body",
        qtyFormula: "1",
        lengthFormula: "W",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "بدنه (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "H - T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "قید بالا",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "W - 2*T",
        widthFormula: "100",
      }),
      doorPart({
        name: "نما کشو",
        qtyFormula: "3",
        lengthFormula: "(H - 12) / 3",
        widthFormula: "W - 3",
        grainDirection: "width",
      }),
      part({
        name: "بدنه کشو (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "6",
        lengthFormula: "D - 100",
        widthFormula: "120",
        edgeBanding: eb({ l1: EB05 }),
      }),
      part({
        name: "جلو و عقب کشو",
        materialCategory: "body",
        qtyFormula: "6",
        lengthFormula: "W - 4*T - RAIL",
        widthFormula: "120",
        edgeBanding: eb({ l1: EB05 }),
      }),
      part({
        name: "کف کشو",
        materialCategory: "back",
        qtyFormula: "3",
        lengthFormula: "W - 2*T - RAIL - 1",
        widthFormula: "D - 100",
        grainDirection: "none",
      }),
      part({
        name: "پشت‌بند",
        materialCategory: "back",
        qtyFormula: "1",
        lengthFormula: "W - 2*T + 2*GD - 2",
        widthFormula: "H - 100",
        grainDirection: "none",
      }),
    ]),

    tpl("tpl-corner-base", "کنج زمینی ۹۰", "corner-base", [
      part({
        name: "کف (دو تکه)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "W",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
      }),
      part({
        name: "بدنه (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "H - T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "قید بالا",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "W - D - T",
        widthFormula: "100",
      }),
      doorPart({
        name: "درب",
        qtyFormula: "1",
        lengthFormula: "H - 3",
        widthFormula: "W - D - T - 3",
      }),
      part({
        name: "پشت‌بند (دو تکه)",
        materialCategory: "back",
        qtyFormula: "2",
        lengthFormula: "W - T",
        widthFormula: "H - 100",
        grainDirection: "none",
      }),
    ]),

    tpl("tpl-corner-wall", "کنج هوایی ۹۰", "corner-wall", [
      part({
        name: "بدنه (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "H",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "سقف و کف (دو تکه)",
        materialCategory: "body",
        qtyFormula: "4",
        lengthFormula: "W - T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
      }),
      doorPart({
        name: "درب",
        qtyFormula: "1",
        lengthFormula: "H - 3",
        widthFormula: "W - D - T - 3",
      }),
      part({
        name: "پشت‌بند (دو تکه)",
        materialCategory: "back",
        qtyFormula: "2",
        lengthFormula: "W - T",
        widthFormula: "H - 2*T + 2*GD - 2",
        grainDirection: "none",
      }),
    ]),

    tpl("tpl-open", "قفسه باز", "open", [
      part({
        name: "بدنه (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "H",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "سقف و کف",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "W - 2*T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "طبقه",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "W - 2*T - 2",
        widthFormula: "D - 20",
        edgeBanding: eb({ l1: EB2 }),
      }),
      part({
        name: "پشت‌بند",
        materialCategory: "back",
        qtyFormula: "1",
        lengthFormula: "W - 2*T + 2*GD - 2",
        widthFormula: "H - 2*T + 2*GD - 2",
        grainDirection: "none",
      }),
    ]),

    tpl("tpl-tall", "کمد بلند", "tall", [
      part({
        name: "کف",
        materialCategory: "body",
        qtyFormula: "1",
        lengthFormula: "W",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "بدنه (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "H - T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "سقف",
        materialCategory: "body",
        qtyFormula: "1",
        lengthFormula: "W - 2*T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
        groove: BACK_GROOVE,
      }),
      part({
        name: "طبقه",
        materialCategory: "body",
        qtyFormula: "4",
        lengthFormula: "W - 2*T - 2",
        widthFormula: "D - 50",
        edgeBanding: eb({ l1: EB2 }),
      }),
      doorPart({
        name: "درب (بالا و پایین)",
        qtyFormula: "W > 600 ? 4 : 2",
        lengthFormula: "(H - 9) / 2",
        widthFormula: "W > 600 ? (W - 6) / 2 : W - 3",
      }),
      part({
        name: "پشت‌بند",
        materialCategory: "back",
        qtyFormula: "1",
        lengthFormula: "W - 2*T + 2*GD - 2",
        widthFormula: "H - 2*T + 2*GD - 2",
        grainDirection: "none",
      }),
    ]),

    tpl("tpl-hood", "کابینت هود", "hood", [
      part({
        name: "بدنه (چپ و راست)",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "H",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
      }),
      part({
        name: "سقف",
        materialCategory: "body",
        qtyFormula: "1",
        lengthFormula: "W - 2*T",
        widthFormula: "D",
        edgeBanding: eb({ l1: EB2 }),
      }),
      part({
        name: "قید",
        materialCategory: "body",
        qtyFormula: "2",
        lengthFormula: "W - 2*T",
        widthFormula: "80",
      }),
      doorPart({
        name: "درب",
        qtyFormula: "1",
        lengthFormula: "H - 3",
        widthFormula: "W - 3",
      }),
    ]),
  ];
}
