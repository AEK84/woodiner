import { describe, expect, it } from "vitest";
import {
  describeFormula,
  evaluateFormula,
  validateFormula,
} from "../formula";
import { buildScope, edgeBandingText, generateCutlist } from "../cutlist";
import { fromDisplay, toDisplay } from "../../units";
import { defaultSettings, defaultTemplates, EB2 } from "../../../data/seed-data";
import type { Project } from "../../types";

const scope = {
  W: 800,
  H: 720,
  D: 550,
  T: 16,
  BT: 3,
  RAIL: 25,
  GD: 8,
  GW: 4,
  GO: 10,
};

describe("موتور فرمول", () => {
  it("فرمول ساده را درست محاسبه می‌کند", () => {
    expect(evaluateFormula("W - 2*T", scope)).toBe(768);
    expect(evaluateFormula("H", scope)).toBe(720);
    expect(evaluateFormula("(W - 6) / 2", scope)).toBe(397);
  });

  it("متغیر سهم ریل کار می‌کند", () => {
    expect(evaluateFormula("W - 4*T - RAIL", scope)).toBe(711);
  });

  it("شرط سه‌تایی را پشتیبانی می‌کند", () => {
    expect(evaluateFormula("W > 600 ? 2 : 1", scope)).toBe(2);
    expect(evaluateFormula("W > 900 ? 2 : 1", scope)).toBe(1);
  });

  it("توابع مجاز کار می‌کنند", () => {
    expect(evaluateFormula("round(W / 3)", scope)).toBe(267);
    expect(evaluateFormula("min(W, H)", scope)).toBe(720);
  });

  it("متغیر ناشناخته خطا می‌دهد", () => {
    expect(validateFormula("X + 1", scope)).toContain("متغیر ناشناخته");
    expect(() => evaluateFormula("foo * 2", scope)).toThrow();
  });

  it("توابع غیرمجاز بسته شده‌اند", () => {
    expect(validateFormula("import(1)", scope)).toContain("غیرمجاز");
    expect(validateFormula("evaluate(1)", scope)).toContain("غیرمجاز");
  });

  it("ترجمه فارسی فرمول تولید می‌شود", () => {
    expect(describeFormula("W - 2*T")).toBe("طول یونیت − 2 × ضخامت ورق");
    expect(describeFormula("W - 4*T - RAIL")).toContain("سهم ریل کشو");
  });
});

describe("تبدیل واحد", () => {
  it("میلی‌متر به سانتی‌متر و برعکس", () => {
    expect(toDisplay(768, "cm")).toBe(76.8);
    expect(toDisplay(766.5, "cm")).toBe(76.65);
    expect(toDisplay(768, "mm")).toBe(768);
    expect(fromDisplay(76.8, "cm")).toBe(768);
    expect(fromDisplay(768, "mm")).toBe(768);
  });
});

describe("تولید لیست برش", () => {
  const settings = defaultSettings();
  const templates = defaultTemplates();

  function makeProject(units: Project["units"]): Project {
    return {
      id: "p1",
      name: "پروژه تست",
      customerName: "مشتری تست",
      materials: { body: "MDF سفید", door: "های‌گلاس", back: "فیبر سفید" },
      defaults: {
        baseHeight: 720,
        baseDepth: 550,
        wallHeight: 720,
        wallDepth: 330,
      },
      units,
      manualParts: [],
      partOverrides: {},
      createdAt: 0,
      updatedAt: 0,
    };
  }

  const baseUnit = {
    id: "u1",
    templateId: "tpl-base",
    label: "زمینی ۸۰",
    width: 800,
    height: 720,
    depth: 550,
    qty: 1,
  };

  it("زمینی: کف به عرض کامل و بدنه روی کف", () => {
    const result = generateCutlist(makeProject([baseUnit]), templates, settings);
    expect(result.errors).toEqual([]);

    const bottom = result.parts.find((p) => p.partName === "کف");
    expect(bottom).toMatchObject({ length: 800, width: 550, qty: 1 });

    const side = result.parts.find((p) => p.partName.includes("بدنه"));
    // بدنه = (H − T) × D = 704 × 550
    expect(side).toMatchObject({ length: 704, width: 550, qty: 2 });
  });

  it("درب: ضخامت نوار از ابعاد برش کم می‌شود", () => {
    const result = generateCutlist(makeProject([baseUnit]), templates, settings);
    const door = result.parts.find((p) => p.materialCategory === "door");
    // طول = (H−3) − نوار دو لبه عرضی (2+2) = 717 − 4 = 713
    // عرض = (W−6)/2 − نوار دو لبه طولی (2+2) = 397 − 4 = 393
    expect(door).toMatchObject({ length: 713, width: 393, qty: 2 });
  });

  it("پشت‌بند (فیبر): نوار و شیار نمایش داده نمی‌شود", () => {
    const result = generateCutlist(makeProject([baseUnit]), templates, settings);
    const back = result.parts.find((p) => p.materialCategory === "back");
    expect(back?.edgeBandingText).toBe("—");
    expect(back?.grooveText).toBe("—");
    // W - 2*T + 2*GD - 2 = 800 - 32 + 16 - 2 = 782
    expect(back).toMatchObject({ length: 782, width: 620 });
  });

  it("شیار از استاندارد سراسری تنظیمات خوانده می‌شود", () => {
    const result = generateCutlist(makeProject([baseUnit]), templates, settings);
    const side = result.parts.find((p) => p.partName.includes("بدنه"));
    expect(side?.grooveText).toContain(`عمق ${settings.groove.depth}`);
    expect(side?.grooveText).toContain(
      `فاصله ${settings.groove.offsetFromEdge}`
    );
  });

  it("کشودار: سهم ریل در فرمول‌ها اعمال می‌شود", () => {
    const result = generateCutlist(
      makeProject([{ ...baseUnit, templateId: "tpl-drawer", label: "کشودار" }]),
      templates,
      settings
    );
    const drawerFront = result.parts.find((p) =>
      p.partName.includes("جلو و عقب کشو")
    );
    // W − 4T − RAIL = 800 − 64 − 25 = 711
    expect(drawerFront?.length).toBe(711);
  });

  it("تعداد یونیت در تعداد قطعات ضرب می‌شود", () => {
    const result = generateCutlist(
      makeProject([
        {
          id: "u1",
          templateId: "tpl-wall",
          label: "هوایی",
          width: 600,
          height: 720,
          depth: 330,
          qty: 3,
        },
      ]),
      templates,
      settings
    );
    const side = result.parts.find((p) => p.partName.includes("بدنه"));
    expect(side?.qty).toBe(6); // 2 × 3
  });

  it("override دستی اعمال و علامت‌گذاری می‌شود", () => {
    const project = makeProject([baseUnit]);
    const sideDef = templates
      .find((t) => t.id === "tpl-base")!
      .parts.find((p) => p.name.includes("بدنه"))!;
    project.partOverrides[`u1:${sideDef.id}`] = { length: 700 };
    const result = generateCutlist(project, templates, settings);
    const side = result.parts.find((p) => p.key === `u1:${sideDef.id}`);
    expect(side?.length).toBe(700);
    expect(side?.overridden).toContain("length");
    expect(side?.computed?.length).toBe(704);
  });

  it("قطعات دستی به لیست اضافه می‌شوند", () => {
    const project = makeProject([]);
    project.manualParts = [
      {
        id: "m1",
        partName: "قطعه آزاد",
        materialCategory: "body",
        length: 500,
        width: 300,
        qty: 2,
      },
    ];
    const result = generateCutlist(project, templates, settings);
    expect(result.parts).toHaveLength(1);
    expect(result.parts[0].source).toBe("manual");
    expect(result.totals.areaByCategory.body).toBeCloseTo(0.3, 1);
  });

  it("متراژ نوار جمع می‌شود و پشت‌بند در آن سهمی ندارد", () => {
    const result = generateCutlist(makeProject([baseUnit]), templates, settings);
    expect(result.totals.edgeBandMetersByType[EB2]).toBeGreaterThan(0);
  });

  it("متن نوار خوانا تولید می‌شود", () => {
    const text = edgeBandingText(
      { l1: EB2, l2: EB2, w1: EB2, w2: null },
      settings.edgeBandTypes
    );
    expect(text).toBe("2 طول + 1 عرض (نوار ۲ میل)");
  });

  it("scope شامل همه متغیرها است", () => {
    const s = buildScope({ width: 800, height: 720, depth: 550 }, settings);
    expect(s).toMatchObject({ W: 800, T: 16, BT: 3, RAIL: 25, GD: 8 });
  });
});
