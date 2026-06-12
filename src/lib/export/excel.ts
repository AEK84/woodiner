import type { CutPart, DisplayUnit, Project } from "../types";
import { cutlistHeaders, cutPartRow } from "./csv";
import { downloadBlob } from "./download";

export interface ExcelSection {
  title: string; // نام شیت، مثلاً «بدنه»
  materialName: string;
  parts: CutPart[];
  /** برای پشت‌بند (فیبر) ستون نوار/شیار حذف می‌شود */
  includeBandGroove: boolean;
}

/** خروجی Excel چندشیته با شیت‌های راست‌به‌چپ — exceljs به صورت lazy لود می‌شود */
export async function exportExcel(
  project: Project,
  sections: ExcelSection[],
  filename: string,
  unit: DisplayUnit
): Promise<void> {
  const mod = await import("exceljs");
  const ExcelJS = mod.default ?? mod;
  const workbook = new ExcelJS.Workbook();
  workbook.created = new Date();

  for (const section of sections) {
    if (section.parts.length === 0) continue;
    const ws = workbook.addWorksheet(section.title, {
      views: [{ rightToLeft: true }],
    });

    const headers = cutlistHeaders(unit, section.includeBandGroove);
    ws.columns = headers.map((h) => {
      if (h === "ردیف" || h === "تعداد") return { width: 7 };
      if (h.startsWith("طول") || h.startsWith("عرض")) return { width: 12 };
      if (h === "نوار") return { width: 28 };
      if (h === "شیار") return { width: 32 };
      if (h === "جهت رگه") return { width: 11 };
      return { width: 22 };
    });

    const info = ws.addRow([
      `پروژه: ${project.name}`,
      `مشتری: ${project.customerName || "—"}`,
      `متریال: ${section.materialName || "—"}`,
      `تاریخ: ${new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date())}`,
    ]);
    info.font = { bold: true };
    ws.addRow([]);

    const header = ws.addRow(headers);
    header.font = { bold: true };
    header.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE5D0B1" },
      };
      cell.border = { bottom: { style: "thin" } };
      cell.alignment = { horizontal: "center" };
    });

    section.parts.forEach((p, i) => {
      const row = ws.addRow(
        cutPartRow(p, i, section.materialName, unit, section.includeBandGroove)
      );
      // ستون‌های عددی وسط‌چین
      [1, 4, 5, 6].forEach((c) => {
        row.getCell(c).alignment = { horizontal: "center" };
      });
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(
    buffer,
    filename,
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
}
