// مدل داده مرکزی — طراحی‌شده برای سازگاری با بک‌اند فاز ۲ (همه entityها id/createdAt/updatedAt دارند)

export type MaterialCategory = "body" | "door" | "back";

export type UnitCategory =
  | "base"
  | "wall"
  | "tall"
  | "corner-base"
  | "corner-wall"
  | "open"
  | "hood"
  | "drawer";

export type GrainDirection = "length" | "width" | "none";

/** واحد نمایش — ذخیره داخلی همیشه میلی‌متر است */
export type DisplayUnit = "mm" | "cm";

export interface EdgeBandType {
  id: string;
  name: string;
  thickness: number; // mm
}

export interface SheetSize {
  id: string;
  name: string;
  length: number; // mm
  width: number; // mm
}

export interface GrooveSpec {
  depth: number; // عمق شیار (mm)
  width: number; // پهنای شیار (mm)
  offsetFromEdge: number; // فاصله از لبه (mm)
}

/* ---------- خروجی CNC (G-code — آزمایشی) ---------- */
export type CncPreset = "ncstudio" | "mach3" | "grbl" | "custom";

export interface CncConfig {
  preset: CncPreset;
  toolDiameter: number; // mm — قطر تیغ فرز؛ مسیر برش به اندازه شعاع بیرون قطعه می‌رود
  passDepth: number; // mm — حداکثر عمق برش در هر پاس
  cutThrough: number; // mm — عبور تیغ از زیر ورق برای برش کامل
  safeZ: number; // mm — ارتفاع حرکت ایمن بالای ورق
  feedRate: number; // mm/min — سرعت برش افقی
  plungeRate: number; // mm/min — سرعت نفوذ عمودی
  spindleSpeed: number; // دور اسپیندل (RPM)
  customHeader: string; // فقط preset=custom — خطوط ابتدای فایل ({S}=دور اسپیندل، {SAFEZ}=ارتفاع ایمن)
  customFooter: string; // فقط preset=custom — خطوط انتهای فایل
}

export interface GlobalSettings {
  id: string; // singleton: "global"
  displayUnit: DisplayUnit; // واحد نمایش ابعاد در کل اپ
  mdfThickness: number; // T
  backPanelThickness: number; // BT
  railAllowance: number; // RAIL — سهم ریل کشو
  edgeBandTypes: EdgeBandType[];
  groove: GrooveSpec; // استاندارد شیار پشت‌بند
  defaultBaseHeight: number;
  defaultBaseDepth: number;
  defaultWallHeight: number;
  defaultWallDepth: number;
  sheetSizes: SheetSize[];
  defaultSheetSizeId: string | null; // ورق پیش‌فرض نقشه برش — در صفحه nesting قابل تغییر است
  kerf: number; // ضخامت تیغه برش — در nesting بین قطعات لحاظ می‌شود
  sheetTrim: number; // حاشیه پیرایش لبه ورق (mm) — از هر چهار طرف غیرقابل استفاده
  cnc: CncConfig; // پست‌پروسسور خروجی G-code (آزمایشی)
  setupCompleted: boolean; // آیا ویزارد راه‌اندازی اولیه انجام/رد شده
  updatedAt: number;
}

// نوار هر چهار لبه قطعه: l1/l2 لبه‌های طولی، w1/w2 لبه‌های عرضی — مقدار = id نوع نوار یا null
export interface PartEdgeBanding {
  l1: string | null;
  l2: string | null;
  w1: string | null;
  w2: string | null;
}

// ابعاد شیار همیشه از استاندارد سراسری (GD/GW/GO در تنظیمات) خوانده می‌شود
export interface PartGroove {
  enabled: boolean;
  side: string; // توضیح محل شیار، مثلاً «لبه پشت»
}

export interface PartDef {
  id: string;
  name: string; // مثلاً «بدنه چپ»
  materialCategory: MaterialCategory;
  qtyFormula: string;
  lengthFormula: string;
  widthFormula: string;
  edgeBanding: PartEdgeBanding;
  /** کسر خودکار ضخامت نوارهای انتخاب‌شده از ابعاد برش (برای درب‌ها پیش‌فرض روشن) */
  deductEdgeBand: boolean;
  grainDirection: GrainDirection;
  groove: PartGroove | null;
}

export interface UnitTemplate {
  id: string;
  name: string;
  category: UnitCategory;
  description?: string;
  parts: PartDef[];
  createdAt: number;
  updatedAt: number;
}

export interface UnitInstance {
  id: string;
  templateId: string;
  label: string; // برچسب دلخواه، مثلاً «زمینی کنار گاز»
  width: number;
  height: number;
  depth: number;
  qty: number;
}

// ویرایش دستی غیرمخرب سلول‌های لیست برش — کلید: `${unitId}:${partDefId}`
export interface CutPartOverride {
  length?: number;
  width?: number;
  qty?: number;
  edgeBandingText?: string;
  grooveText?: string;
}

export interface ManualPart {
  id: string;
  partName: string;
  materialCategory: MaterialCategory;
  length: number;
  width: number;
  qty: number;
  edgeBandingText?: string;
  grooveText?: string;
  note?: string;
}

export interface ProjectMaterials {
  body: string;
  door: string;
  back: string;
}

export interface ProjectDefaults {
  baseHeight: number;
  baseDepth: number;
  wallHeight: number;
  wallDepth: number;
}

// ترجیحات نقشه برش هر پروژه — انتخاب کاربر در صفحه nesting ذخیره می‌شود
export type NestingMode = "guillotine" | "maxrects";

export interface ProjectNestingPrefs {
  mode: NestingMode;
  /** ورق انتخابی هر گروه متریال — نبودن کلید = ورق پیش‌فرض تنظیمات */
  sheetByCategory: Partial<Record<MaterialCategory, string>>;
}

export interface Project {
  id: string;
  name: string;
  customerName: string;
  materials: ProjectMaterials;
  defaults: ProjectDefaults;
  units: UnitInstance[];
  manualParts: ManualPart[];
  partOverrides: Record<string, CutPartOverride>;
  nestingPrefs?: ProjectNestingPrefs;
  createdAt: number;
  updatedAt: number;
}

// قطعه نهایی محاسبه‌شده برای لیست برش
export interface CutPart {
  key: string; // `${unitId}:${partDefId}` یا `manual:${id}`
  unitLabel: string;
  partName: string;
  materialCategory: MaterialCategory;
  length: number;
  width: number;
  qty: number;
  edgeBandingText: string;
  grooveText: string;
  grainDirection: GrainDirection;
  source: "computed" | "manual";
  overridden: ("length" | "width" | "qty")[];
  computed?: { length: number; width: number; qty: number };
}
