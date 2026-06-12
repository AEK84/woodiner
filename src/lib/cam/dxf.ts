// خروجی DXF (R12 / AC1009 — سازگارترین نسخه با نرم‌افزارهای CAM) از چیدمان یک ورق
// — ریاضی خالص، تست‌دار، بدون وابستگی UI
//
// قراردادها:
//   - واحد میلی‌متر؛ مبدأ گوشه پایین-چپ ورق، محور y رو به بالا.
//   - محور y موتور nesting از لبه دیگر شمرده می‌شود (مثل SVG)؛ اینجا قرینه
//     می‌شود تا نمای DXF دقیقاً با نقشه چاپی صفحه نقشه برش یکی باشد.
//   - لایه‌ها: SHEET (کادر ورق)، CUT (مسیر برش قطعات)، LABEL (شماره قطعه).
//   - متن برچسب‌ها فقط ASCII (ارقام لاتین) — DXF R12 از یونیکد پشتیبانی مطمئن ندارد.
import type { SheetSize } from "../types";
import type { SheetLayout } from "../nesting/nesting";

type Tag = [code: number, value: string | number];

/** عدد بدون صفر اضافه — DXF حساس به فرمت نیست ولی فایل کوچک‌تر می‌ماند */
function num(v: number): string {
  return String(Math.round(v * 1000) / 1000);
}

function rectTags(
  layer: string,
  x: number,
  y: number,
  l: number,
  w: number
): Tag[] {
  const corners: [number, number][] = [
    [x, y],
    [x + l, y],
    [x + l, y + w],
    [x, y + w],
  ];
  const tags: Tag[] = [
    [0, "POLYLINE"],
    [8, layer],
    [66, 1], // vertexها در ادامه می‌آیند
    [70, 1], // polyline بسته
  ];
  for (const [cx, cy] of corners) {
    tags.push([0, "VERTEX"], [8, layer], [10, num(cx)], [20, num(cy)], [30, 0]);
  }
  tags.push([0, "SEQEND"], [8, layer]);
  return tags;
}

function textTags(
  layer: string,
  x: number,
  y: number,
  height: number,
  text: string
): Tag[] {
  return [
    [0, "TEXT"],
    [8, layer],
    [10, num(x)],
    [20, num(y)],
    [30, 0],
    [40, num(height)],
    [1, text],
    [72, 1], // وسط‌چین افقی
    [73, 2], // وسط‌چین عمودی
    [11, num(x)],
    [21, num(y)],
    [31, 0],
  ];
}

function layerTags(name: string, color: number): Tag[] {
  return [
    [0, "LAYER"],
    [2, name],
    [70, 0],
    [62, color],
    [6, "CONTINUOUS"],
  ];
}

/** DXF کامل یک ورق: کادر ورق + مستطیل برش هر قطعه + شماره قطعه در مرکز */
export function sheetLayoutToDxf(
  layout: SheetLayout,
  sheet: SheetSize,
  trim: number
): string {
  const W = sheet.width;
  const tags: Tag[] = [
    // HEADER — فقط نسخه؛ R12 متغیر واحد ندارد، mm طبق قرارداد فایل
    [0, "SECTION"],
    [2, "HEADER"],
    [9, "$ACADVER"],
    [1, "AC1009"],
    [0, "ENDSEC"],
    // TABLES — نوع خط و لایه‌ها
    [0, "SECTION"],
    [2, "TABLES"],
    [0, "TABLE"],
    [2, "LTYPE"],
    [70, 1],
    [0, "LTYPE"],
    [2, "CONTINUOUS"],
    [70, 0],
    [3, "Solid line"],
    [72, 65],
    [73, 0],
    [40, 0],
    [0, "ENDTAB"],
    [0, "TABLE"],
    [2, "LAYER"],
    [70, 3],
    ...layerTags("SHEET", 8), // خاکستری
    ...layerTags("CUT", 1), // قرمز — مسیر برش
    ...layerTags("LABEL", 3), // سبز
    [0, "ENDTAB"],
    [0, "ENDSEC"],
    // ENTITIES
    [0, "SECTION"],
    [2, "ENTITIES"],
    ...rectTags("SHEET", 0, 0, sheet.length, W),
  ];

  for (const p of layout.placements) {
    const x = trim + p.x;
    const y = W - (trim + p.y) - p.width; // قرینه‌سازی y تا نما با SVG یکی شود
    tags.push(...rectTags("CUT", x, y, p.length, p.width));
    const textH = Math.min(Math.min(p.length, p.width) * 0.35, 60);
    tags.push(
      ...textTags(
        "LABEL",
        x + p.length / 2,
        y + p.width / 2,
        textH,
        `${p.piece.num} (${num(p.length)}x${num(p.width)})`
      )
    );
  }

  tags.push([0, "ENDSEC"], [0, "EOF"]);
  return tags.map(([c, v]) => `${c}\r\n${v}`).join("\r\n") + "\r\n";
}
