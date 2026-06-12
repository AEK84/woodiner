import type { GrainDirection, MaterialCategory, UnitCategory } from "./types";

export const MATERIAL_LABELS: Record<MaterialCategory, string> = {
  body: "بدنه",
  door: "درب",
  back: "پشت‌بند",
};

export const MATERIAL_ORDER: MaterialCategory[] = ["body", "door", "back"];

export const CATEGORY_LABELS: Record<UnitCategory, string> = {
  base: "زمینی",
  wall: "هوایی",
  tall: "کمد بلند",
  "corner-base": "کنج زمینی",
  "corner-wall": "کنج هوایی",
  open: "قفسه باز",
  hood: "هود",
  drawer: "کشودار",
};

export const GRAIN_LABELS: Record<GrainDirection, string> = {
  length: "راه طول",
  width: "راه عرض",
  none: "آزاد",
};

// کدام دسته‌ها از پیش‌فرض‌های «زمینی» پروژه autofill می‌شوند و کدام از «هوایی»
export const BASE_LIKE: UnitCategory[] = ["base", "drawer", "corner-base"];
export const WALL_LIKE: UnitCategory[] = ["wall", "corner-wall", "open", "hood"];
