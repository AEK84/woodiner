import { db } from "./db";
import {
  defaultCncConfig,
  defaultSettings,
  defaultTemplates,
} from "@/data/seed-data";
import type { GlobalSettings } from "../types";

/**
 * در اولین اجرا تنظیمات و قالب‌های پیش‌فرض را وارد می‌کند (idempotent).
 * برای داده‌های موجود از نسخه‌های قبلی، فیلدهای جدید را بدون دست زدن به
 * مقادیر کاربر اضافه می‌کند.
 */
export async function ensureSeeded(): Promise<void> {
  const settings = await db.settings.get("global");
  if (!settings) {
    await db.settings.add(defaultSettings());
  } else {
    // migration: فیلدهای افزوده‌شده در نسخه‌های جدید
    const patch: Partial<GlobalSettings> = {};
    if (settings.displayUnit === undefined) patch.displayUnit = "mm";
    if (settings.railAllowance === undefined) patch.railAllowance = 25;
    if (settings.setupCompleted === undefined) patch.setupCompleted = false;
    if (settings.sheetTrim === undefined) patch.sheetTrim = 10;
    if (settings.defaultSheetSizeId === undefined) {
      patch.defaultSheetSizeId = settings.sheetSizes[0]?.id ?? null;
    }
    if (settings.cnc === undefined) patch.cnc = defaultCncConfig();
    if (Object.keys(patch).length > 0) {
      await db.settings.update("global", patch);
    }
  }

  const templateCount = await db.templates.count();
  if (templateCount === 0) {
    await db.templates.bulkAdd(defaultTemplates());
  } else {
    // migration: فیلد deductEdgeBand برای قالب‌های ذخیره‌شده قدیمی
    const templates = await db.templates.toArray();
    for (const t of templates) {
      if (t.parts.some((p) => p.deductEdgeBand === undefined)) {
        await db.templates.update(t.id, {
          parts: t.parts.map((p) => ({
            ...p,
            deductEdgeBand: p.deductEdgeBand ?? p.materialCategory === "door",
          })),
        });
      }
    }
  }
}
