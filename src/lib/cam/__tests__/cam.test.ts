import { describe, expect, it } from "vitest";
import { sheetLayoutToDxf } from "../dxf";
import { passDepths, sheetLayoutToGcode } from "../gcode";
import { defaultCncConfig } from "@/data/seed-data";
import type { CncConfig, SheetSize } from "../../types";
import type { NestPiece, SheetLayout } from "../../nesting/nesting";

const SHEET: SheetSize = {
  id: "s1",
  name: "ورق تست",
  length: 2440,
  width: 1220,
};
const TRIM = 10;

function piece(num: number, length: number, width: number): NestPiece {
  return {
    key: `p${num}`,
    num,
    label: `قطعه ${num}`,
    unitLabel: "تست",
    length,
    width,
    grain: "none",
  };
}

/** چیدمان دستی قطعی: یک قطعه 600×400 در گوشه و یکی 300×200 کنارش */
const LAYOUT: SheetLayout = {
  placements: [
    { piece: piece(1, 600, 400), x: 0, y: 0, length: 600, width: 400, rotated: false },
    { piece: piece(2, 300, 200), x: 610, y: 0, length: 300, width: 200, rotated: false },
  ],
  placedArea: 600 * 400 + 300 * 200,
  usedPercent: 10,
};

const CNC: CncConfig = defaultCncConfig();

describe("sheetLayoutToDxf", () => {
  const dxf = sheetLayoutToDxf(LAYOUT, SHEET, TRIM);

  it("ساختار R12 معتبر: HEADER/TABLES/ENTITIES/EOF", () => {
    expect(dxf).toContain("AC1009");
    expect(dxf).toContain("ENTITIES");
    expect(dxf.trimEnd().endsWith("EOF")).toBe(true);
  });

  it("یک POLYLINE برای ورق + یکی per قطعه و یک TEXT per قطعه", () => {
    expect(dxf.match(/^POLYLINE$/gm)).toHaveLength(3);
    expect(dxf.match(/^TEXT$/gm)).toHaveLength(2);
    expect(dxf.match(/^SEQEND$/gm)).toHaveLength(3);
  });

  it("مختصات y قرینه می‌شود تا نما با SVG یکی باشد", () => {
    // قطعه ۱: x=trim=10، y پایین = 1220 − 10 − 400 = 810
    expect(dxf).toContain("810");
    // برچسب مرکز قطعه ۱: (310, 1010)
    expect(dxf).toContain("1 (600x400)");
  });

  it("متن برچسب فقط ASCII است", () => {
    const textLines = dxf.split(/\r\n/);
    const idx = textLines.findIndex((l) => l.includes("(600x400)"));
    // eslint-disable-next-line no-control-regex
    expect(/^[\x00-\x7F]*$/.test(textLines[idx])).toBe(true);
  });
});

describe("passDepths", () => {
  it("ضخامت ۱۶ + عبور ۰.۵ با پاس ۶ → سه پاس تا −۱۶.۵", () => {
    expect(passDepths(16, CNC)).toEqual([6, 12, 16.5]);
  });

  it("پاس بزرگ‌تر از ضخامت → تک‌پاس", () => {
    expect(passDepths(3, { ...CNC, passDepth: 10, cutThrough: 0.5 })).toEqual([
      3.5,
    ]);
  });

  it("passDepth صفر/نامعتبر → تک‌پاس کامل (بدون حلقه بی‌نهایت)", () => {
    expect(passDepths(16, { ...CNC, passDepth: 0 })).toEqual([16.5]);
  });
});

describe("sheetLayoutToGcode", () => {
  const gcode = sheetLayoutToGcode(LAYOUT, SHEET, TRIM, CNC, {
    thickness: 16,
    label: "body sheet 1/1",
  });

  it("سربرگ preset پیش‌فرض NC Studio + اسپیندل", () => {
    expect(gcode).toContain("G90 G54");
    expect(gcode).toContain("G21");
    expect(gcode).toContain("M03 S18000");
    expect(gcode).toContain("M30");
  });

  it("مسیر برش به اندازه شعاع تیغ بیرون قطعه می‌رود", () => {
    // قطعه ۱: گوشه (10, 810)، شعاع تیغ 3 → شروع کانتور X7 Y807
    expect(gcode).toContain("G0 X7 Y807");
    // ضلع مقابل: X = 10+600+3 = 613، Y = 810+400+3 = 1213
    expect(gcode).toContain("G1 X613 Y1213");
  });

  it("برش چندپاسه تا عمق کامل با فید نفوذ", () => {
    expect(gcode).toContain("G1 Z-6 F600");
    expect(gcode).toContain("G1 Z-12 F600");
    expect(gcode).toContain("G1 Z-16.5 F600");
  });

  it("هر قطعه کامنت و بالابردن تیغ به Z ایمن دارد", () => {
    expect(gcode).toContain("(piece 1: 600x400)");
    expect(gcode).toContain("(piece 2: 300x200)");
    expect(gcode.match(/^G0 Z10$/gm)!.length).toBeGreaterThanOrEqual(3);
  });

  it("preset های Mach3 و GRBL سربرگ/پایان خودشان را دارند", () => {
    const mach3 = sheetLayoutToGcode(LAYOUT, SHEET, TRIM, { ...CNC, preset: "mach3" }, { thickness: 16, label: "t" });
    expect(mach3).toContain("G21 G90 G94 G17");
    expect(mach3).toContain("M3 S18000");
    const grbl = sheetLayoutToGcode(LAYOUT, SHEET, TRIM, { ...CNC, preset: "grbl" }, { thickness: 16, label: "t" });
    expect(grbl).toContain("G94");
    expect(grbl).toContain("M5");
  });

  it("preset سفارشی: header/footer کاربر با توکن‌های {S} و {SAFEZ}", () => {
    const custom = sheetLayoutToGcode(
      LAYOUT,
      SHEET,
      TRIM,
      {
        ...CNC,
        preset: "custom",
        customHeader: "G21 G90\nM3 S{S}",
        customFooter: "G0 Z{SAFEZ}\nM5\nM2",
      },
      { thickness: 16, label: "t" }
    );
    expect(custom).toContain("M3 S18000");
    expect(custom).toContain("G0 Z10");
    expect(custom.trimEnd().endsWith("M2")).toBe(true);
  });

  it("کل فایل فقط ASCII است (سازگاری کنترلر)", () => {
    // eslint-disable-next-line no-control-regex
    expect(/^[\x00-\x7F]*$/.test(gcode)).toBe(true);
  });
});
