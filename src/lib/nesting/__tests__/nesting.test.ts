import { describe, expect, it } from "vitest";
import {
  expandParts,
  nestParts,
  suggestSheet,
  type NestOptions,
  type NestResult,
} from "../nesting";
import type { CutPart, GrainDirection, SheetSize } from "../../types";

const SHEET: SheetSize = {
  id: "s1",
  name: "ورق تست",
  length: 2440,
  width: 1220,
};

function part(
  length: number,
  width: number,
  qty = 1,
  grain: GrainDirection = "none",
  key = `${length}x${width}`
): CutPart {
  return {
    key,
    unitLabel: "تست",
    partName: key,
    materialCategory: "body",
    length,
    width,
    qty,
    edgeBandingText: "—",
    grooveText: "—",
    grainDirection: grain,
    source: "manual",
    overridden: [],
  };
}

const OPTS: NestOptions = { mode: "maxrects", kerf: 0, trim: 0 };
const MODES = ["maxrects", "guillotine"] as const;

/** هیچ دو قطعه‌ای روی یک ورق نباید هم‌پوشانی داشته باشند */
function assertNoOverlap(result: NestResult, gap = 0) {
  for (const sheet of result.sheets) {
    const ps = sheet.placements;
    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i];
        const b = ps[j];
        const separated =
          a.x + a.length + gap <= b.x ||
          b.x + b.length + gap <= a.x ||
          a.y + a.width + gap <= b.y ||
          b.y + b.width + gap <= a.y;
        expect(separated, `هم‌پوشانی قطعه ${i} و ${j}`).toBe(true);
      }
    }
  }
}

/** همه قطعات باید داخل ناحیه مفید ورق باشند */
function assertInBounds(result: NestResult, usableL: number, usableW: number) {
  for (const sheet of result.sheets) {
    for (const p of sheet.placements) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.x + p.length).toBeLessThanOrEqual(usableL + 1e-9);
      expect(p.y + p.width).toBeLessThanOrEqual(usableW + 1e-9);
    }
  }
}

describe("expandParts", () => {
  it("تعداد را به قطعات منفرد با شماره ردیف مشترک باز می‌کند", () => {
    const pieces = expandParts([part(700, 500, 3), part(400, 300, 2)]);
    expect(pieces).toHaveLength(5);
    expect(pieces.filter((p) => p.num === 1)).toHaveLength(3);
    expect(pieces.filter((p) => p.num === 2)).toHaveLength(2);
  });
});

describe.each(MODES)("چیدمان (%s)", (mode) => {
  it("چهار قطعه نصف‌ورق دقیقاً در دو ورق جا می‌شوند", () => {
    const r = nestParts([part(2440, 610, 4)], SHEET, { ...OPTS, mode });
    expect(r.sheets).toHaveLength(2);
    expect(r.unplaced).toHaveLength(0);
    expect(r.placedPieces).toBe(4);
    expect(r.wastePercent).toBe(0);
    assertNoOverlap(r);
    assertInBounds(r, 2440, 1220);
  });

  it("قطعه بزرگ‌تر از ورق در unplaced گزارش می‌شود", () => {
    const r = nestParts(
      [part(3000, 500, 1, "none", "بزرگ"), part(500, 400, 2)],
      SHEET,
      { ...OPTS, mode }
    );
    expect(r.unplaced).toHaveLength(1);
    expect(r.unplaced[0].key).toBe("بزرگ");
    expect(r.placedPieces).toBe(2);
    expect(r.sheets).toHaveLength(1);
  });

  it("kerf بین قطعات فاصله می‌اندازد ولی قطعه چسبیده به لبه مجاز است", () => {
    const kerf = 4;
    // دو قطعه 1218 + kerf=4 → 2440 جا می‌شود (تیغه‌خور قطعه آخر بیرون ورق)
    const r = nestParts([part(1218, 1220, 2, "length")], SHEET, {
      ...OPTS,
      mode,
      kerf,
    });
    expect(r.sheets).toHaveLength(1);
    assertNoOverlap(r, kerf);
    assertInBounds(r, 2440, 1220);
  });

  it("حاشیه پیرایش از ناحیه مفید کم می‌شود", () => {
    const trim = 10;
    // 2440−20=2420 → قطعه 2430 جا نمی‌شود، 2420 جا می‌شود
    const r1 = nestParts([part(2430, 600)], SHEET, { ...OPTS, mode, trim });
    expect(r1.unplaced).toHaveLength(1);
    const r2 = nestParts([part(2420, 600)], SHEET, { ...OPTS, mode, trim });
    expect(r2.unplaced).toHaveLength(0);
    assertInBounds(r2, 2420, 1200);
  });

  it("قید رگه: قطعه «راه طول» نمی‌چرخد و «آزاد» می‌چرخد", () => {
    // فقط با چرخش ۹۰ درجه جا می‌شود (طول قطعه > طول ورق نیست ولی عرضش بزرگ است)
    const tall = part(1100, 2300, 1, "length", "راه-طول");
    const r1 = nestParts([tall], SHEET, { ...OPTS, mode });
    expect(r1.unplaced).toHaveLength(1); // بدون چرخش جا نمی‌شود

    const free = part(1100, 2300, 1, "none", "آزاد");
    const r2 = nestParts([free], SHEET, { ...OPTS, mode });
    expect(r2.unplaced).toHaveLength(0);
    expect(r2.sheets[0].placements[0].rotated).toBe(true);
  });

  it("قطعه «راه عرض» همیشه چرخیده چیده می‌شود", () => {
    const r = nestParts([part(600, 400, 1, "width")], SHEET, {
      ...OPTS,
      mode,
    });
    const p = r.sheets[0].placements[0];
    expect(p.rotated).toBe(true);
    expect(p.length).toBe(400);
    expect(p.width).toBe(600);
  });

  it("درصد پرت و مساحت‌ها درست محاسبه می‌شود", () => {
    // یک قطعه 1220×1220 روی ورق 2440×1220 → پرت ۵۰٪
    const r = nestParts([part(1220, 1220)], SHEET, { ...OPTS, mode });
    expect(r.sheets).toHaveLength(1);
    expect(r.wastePercent).toBe(50);
    expect(r.placedAreaM2).toBeCloseTo(1.49, 2);
    expect(r.sheetsAreaM2).toBeCloseTo(2.98, 2);
  });

  it("چیدمان واقعی آشپزخانه: بدون هم‌پوشانی و داخل ورق", () => {
    const parts = [
      part(704, 550, 6, "length", "بدنه"),
      part(768, 550, 6, "length", "کف-سقف"),
      part(768, 100, 6, "length", "قید"),
      part(700, 396, 8, "length", "درب"),
      part(564, 150, 4, "none", "جلو-کشو"),
    ];
    const r = nestParts(parts, SHEET, { ...OPTS, mode, kerf: 4, trim: 10 });
    expect(r.unplaced).toHaveLength(0);
    expect(r.placedPieces).toBe(30);
    assertNoOverlap(r, 4);
    assertInBounds(r, 2420, 1200);
    // چیدمان منطقی: ۳۰ قطعه (~۷٫۵ مترمربع) نباید بیش از ۵ ورق ۲٫۹۸ متری بگیرد
    expect(r.sheets.length).toBeLessThanOrEqual(5);
  });
});

describe("برش گیوتینی", () => {
  it("فضاهای آزاد گیوتینی هرگز هم‌پوشانی ندارند (قطعات کنار هم چفت می‌شوند)", () => {
    // در حالت گیوتینی هر قطعه دقیقاً در یک ناحیه آزاد مجزا می‌نشیند
    const r = nestParts(
      [part(1000, 600, 2), part(800, 500, 2), part(400, 300, 4)],
      SHEET,
      { mode: "guillotine", kerf: 0, trim: 0 }
    );
    expect(r.unplaced).toHaveLength(0);
    expect(r.sheets.length).toBeLessThanOrEqual(2);
    assertNoOverlap(r);
    assertInBounds(r, 2440, 1220);
  });
});

describe("پیشنهاد ورق بهینه", () => {
  const SMALL: SheetSize = {
    id: "s2",
    name: "ورق کوچک",
    length: 1830,
    width: 915,
  };

  it("ورقی که قطعات را با مساحت کمتر جا می‌دهد پیشنهاد می‌شود", () => {
    // قطعات کوچک: ورق کوچک (1.67m²) کافی است و پرت کمتری دارد
    const id = suggestSheet([part(900, 450, 4)], [SHEET, SMALL], OPTS);
    expect(id).toBe("s2");
  });

  it("اگر قطعه فقط در ورق بزرگ جا شود، همان پیشنهاد می‌شود", () => {
    const id = suggestSheet([part(2200, 1000)], [SMALL, SHEET], OPTS);
    expect(id).toBe("s1");
  });

  it("بدون قطعه یا بدون سایز، null برمی‌گرداند", () => {
    expect(suggestSheet([], [SHEET], OPTS)).toBeNull();
    expect(suggestSheet([part(100, 100)], [], OPTS)).toBeNull();
  });
});
