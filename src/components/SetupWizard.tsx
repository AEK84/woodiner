"use client";

import { useMemo, useState } from "react";
import {
  CheckmarkCircle02Icon,
  Video01Icon,
} from "hugeicons-react";
import { db } from "@/lib/db/db";
import type { DisplayUnit, GlobalSettings, UnitTemplate } from "@/lib/types";
import { describeFormula } from "@/lib/engine/formula";
import { faNum, parseNum } from "@/lib/i18n/format";
import { fromDisplay, toDisplay, unitLabelFa, unitSuffix } from "@/lib/units";
import { Button, Field, UnitInput } from "./ui";

/** جای ویدیوی آموزشی هر مرحله — بعداً لینک واقعی جایگزین می‌شود */
function VideoSlot({ topic }: { topic: string }) {
  return (
    <div className="border-2 border-dashed border-stone-200 rounded-xl p-3 flex items-center gap-3 text-stone-400 text-sm">
      <Video01Icon size={24} aria-hidden />
      <span>ویدیوی آموزشی «{topic}» — به‌زودی</span>
    </div>
  );
}

interface SetupWizardProps {
  settings: GlobalSettings;
  templates: UnitTemplate[];
  onClose: () => void;
}

export default function SetupWizard({
  settings,
  templates,
  onClose,
}: SetupWizardProps) {
  const initialUnit = settings.displayUnit ?? "mm";
  const [step, setStep] = useState(0);
  const [unit, setUnit] = useState<DisplayUnit>(initialUnit);

  const show = (mm: number, u: DisplayUnit) => String(toDisplay(mm, u));

  // همه مقادیر در واحد انتخابی نمایش/ویرایش می‌شوند (یونیورسال)
  const [mdf, setMdf] = useState(show(settings.mdfThickness, initialUnit));
  const [back, setBack] = useState(
    show(settings.backPanelThickness, initialUnit)
  );
  const [rail, setRail] = useState(show(settings.railAllowance, initialUnit));
  const [bands, setBands] = useState(
    settings.edgeBandTypes.map((b) => ({
      ...b,
      thicknessStr: show(b.thickness, initialUnit),
    }))
  );
  const [baseH, setBaseH] = useState(
    show(settings.defaultBaseHeight, initialUnit)
  );
  const [baseD, setBaseD] = useState(
    show(settings.defaultBaseDepth, initialUnit)
  );
  const [wallH, setWallH] = useState(
    show(settings.defaultWallHeight, initialUnit)
  );
  const [wallD, setWallD] = useState(
    show(settings.defaultWallDepth, initialUnit)
  );
  const [grooveD, setGrooveD] = useState(show(settings.groove.depth, initialUnit));
  const [grooveW, setGrooveW] = useState(show(settings.groove.width, initialUnit));
  const [grooveO, setGrooveO] = useState(
    show(settings.groove.offsetFromEdge, initialUnit)
  );
  const [error, setError] = useState("");

  /** تغییر واحد: همه مقادیر واردشده به واحد جدید تبدیل می‌شوند */
  function switchUnit(next: DisplayUnit) {
    if (next === unit) return;
    const convert = (s: string) => {
      const n = parseNum(s);
      if (!Number.isFinite(n)) return s;
      return String(toDisplay(fromDisplay(n, unit), next));
    };
    setMdf(convert(mdf));
    setBack(convert(back));
    setRail(convert(rail));
    setBands((prev) =>
      prev.map((b) => ({ ...b, thicknessStr: convert(b.thicknessStr) }))
    );
    setBaseH(convert(baseH));
    setBaseD(convert(baseD));
    setWallH(convert(wallH));
    setWallD(convert(wallD));
    setGrooveD(convert(grooveD));
    setGrooveW(convert(grooveW));
    setGrooveO(convert(grooveO));
    setUnit(next);
  }

  const sampleTemplates = useMemo(
    () =>
      ["tpl-base", "tpl-wall"]
        .map((id) => templates.find((t) => t.id === id))
        .filter((t): t is UnitTemplate => !!t),
    [templates]
  );

  async function skipAll() {
    await db.settings.update("global", {
      setupCompleted: true,
      updatedAt: Date.now(),
    });
    onClose();
  }

  async function finish() {
    const toMm = (s: string) => fromDisplay(parseNum(s), unit);
    const nums = {
      mdf: toMm(mdf),
      back: toMm(back),
      rail: toMm(rail),
      baseH: toMm(baseH),
      baseD: toMm(baseD),
      wallH: toMm(wallH),
      wallD: toMm(wallD),
      grooveD: toMm(grooveD),
      grooveW: toMm(grooveW),
      grooveO: toMm(grooveO),
    };
    if (Object.values(nums).some((n) => !Number.isFinite(n) || n < 0)) {
      setError("همه مقادیر باید عدد معتبر باشند — مراحل را بازبینی کنید");
      return;
    }
    const bandTypes = bands.map((b) => {
      const t = toMm(b.thicknessStr);
      return {
        id: b.id,
        name: b.name,
        thickness: Number.isFinite(t) && t > 0 ? t : b.thickness,
      };
    });
    await db.settings.update("global", {
      displayUnit: unit,
      mdfThickness: nums.mdf,
      backPanelThickness: nums.back,
      railAllowance: nums.rail,
      edgeBandTypes: bandTypes,
      defaultBaseHeight: nums.baseH,
      defaultBaseDepth: nums.baseD,
      defaultWallHeight: nums.wallH,
      defaultWallDepth: nums.wallD,
      groove: {
        depth: nums.grooveD,
        width: nums.grooveW,
        offsetFromEdge: nums.grooveO,
      },
      setupCompleted: true,
      updatedAt: Date.now(),
    });
    onClose();
  }

  const u = unitSuffix(unit);

  const steps: {
    title: string;
    subtitle: string;
    video: string;
    body: React.ReactNode;
  }[] = [
    {
      title: "به وودینر خوش آمدید",
      subtitle:
        "در چند قدم کوتاه، اعداد پایه کارگاه شما را تنظیم می‌کنیم تا همه محاسبات از اول دقیق باشند. هر مقدار را بعداً هم می‌توانید از «تنظیمات» تغییر دهید.",
      video: "آشنایی با وودینر",
      body: (
        <div className="space-y-3">
          <p className="text-sm font-bold text-stone-700">
            اندازه‌ها را با چه واحدی وارد می‌کنید؟
          </p>
          <div className="grid grid-cols-2 gap-3">
            {(["cm", "mm"] as DisplayUnit[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => switchUnit(opt)}
                className={`rounded-xl border-2 p-4 text-center cursor-pointer transition-colors ${
                  unit === opt
                    ? "border-wood-600 bg-wood-50"
                    : "border-stone-200 hover:border-wood-300"
                }`}
              >
                <span className="block text-2xl font-bold ltr">
                  {unitSuffix(opt)}
                </span>
                <span className="block text-sm text-stone-600">
                  {unitLabelFa(opt)}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-stone-500">
            این واحد در همه ورودی‌ها و خروجی‌های اپ اعمال می‌شود و داخل هر فیلد
            هم نمایش داده می‌شود.
          </p>
        </div>
      ),
    },
    {
      title: "ضخامت‌ها و نوار",
      subtitle:
        "این مقادیر در فرمول همه قطعات استفاده می‌شوند — یک بار درست تنظیم کنید، همیشه درست محاسبه می‌شود.",
      video: "ضخامت ورق و نوار",
      body: (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Field label="ضخامت ورق MDF" hint="متغیر T در فرمول‌ها">
              <UnitInput
                unit={u}
                value={mdf}
                onChange={(e) => setMdf(e.target.value)}
              />
            </Field>
            <Field label="ضخامت پشت‌بند" hint="متغیر BT — معمولاً فیبر ۳ میل">
              <UnitInput
                unit={u}
                value={back}
                onChange={(e) => setBack(e.target.value)}
              />
            </Field>
            <Field label="سهم ریل کشو" hint="متغیر RAIL — فضای دو طرف کشو">
              <UnitInput
                unit={u}
                value={rail}
                onChange={(e) => setRail(e.target.value)}
              />
            </Field>
          </div>
          <div>
            <p className="text-sm font-bold text-stone-700 mb-2">
              ضخامت نوارهای PVC شما:
            </p>
            <div className="space-y-2">
              {bands.map((b, i) => (
                <div key={b.id} className="flex items-center gap-3">
                  <span className="flex-1 text-sm">{b.name}</span>
                  <div className="w-32">
                    <UnitInput
                      unit={u}
                      value={b.thicknessStr}
                      onChange={(e) =>
                        setBands((prev) =>
                          prev.map((x, j) =>
                            j === i
                              ? { ...x, thicknessStr: e.target.value }
                              : x
                          )
                        )
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-stone-500 mt-2">
              نوار جدید را می‌توانید بعداً از تنظیمات اضافه کنید. ضخامت نوار در
              درب‌ها به صورت خودکار از ابعاد برش کم می‌شود.
            </p>
          </div>
        </div>
      ),
    },
    {
      title: "ابعاد پیش‌فرض یونیت‌ها",
      subtitle:
        "وقتی یونیت جدید اضافه می‌کنید، ارتفاع و عمق خودکار با این اعداد پر می‌شود و فقط طول را وارد می‌کنید (همیشه قابل تغییر است).",
      video: "ابعاد استاندارد کابینت",
      body: (
        <div className="grid grid-cols-2 gap-3">
          <Field label="ارتفاع زمینی">
            <UnitInput
              unit={u}
              value={baseH}
              onChange={(e) => setBaseH(e.target.value)}
            />
          </Field>
          <Field label="عمق زمینی">
            <UnitInput
              unit={u}
              value={baseD}
              onChange={(e) => setBaseD(e.target.value)}
            />
          </Field>
          <Field label="ارتفاع هوایی">
            <UnitInput
              unit={u}
              value={wallH}
              onChange={(e) => setWallH(e.target.value)}
            />
          </Field>
          <Field label="عمق هوایی">
            <UnitInput
              unit={u}
              value={wallD}
              onChange={(e) => setWallD(e.target.value)}
            />
          </Field>
        </div>
      ),
    },
    {
      title: "استاندارد شیار",
      subtitle:
        "شیار پشت‌بند در همه قطعات از همین استاندارد پیروی می‌کند — دیگر لازم نیست جایی عدد شیار وارد کنید.",
      video: "تنظیم شیار پشت‌بند",
      body: (
        <div className="grid grid-cols-3 gap-3">
          <Field label="عمق شیار" hint="متغیر GD">
            <UnitInput
              unit={u}
              value={grooveD}
              onChange={(e) => setGrooveD(e.target.value)}
            />
          </Field>
          <Field label="پهنای شیار" hint="متغیر GW">
            <UnitInput
              unit={u}
              value={grooveW}
              onChange={(e) => setGrooveW(e.target.value)}
            />
          </Field>
          <Field label="فاصله از لبه" hint="متغیر GO">
            <UnitInput
              unit={u}
              value={grooveO}
              onChange={(e) => setGrooveO(e.target.value)}
            />
          </Field>
        </div>
      ),
    },
    {
      title: "مرور روش محاسبه قطعات (اختیاری)",
      subtitle:
        "این فرمول‌ها نمونه هستند — یک نگاه بیندازید که با روش کارگاه شما یکی باشند. هر فرمول از «تنظیمات ← قالب‌های یونیت» با ماشین‌حساب قابل ویرایش است.",
      video: "ویرایش فرمول قطعات",
      body: (
        <div className="space-y-4 max-h-72 overflow-y-auto pe-1">
          {sampleTemplates.map((t) => (
            <div key={t.id} className="border border-stone-200 rounded-xl p-3">
              <p className="font-bold text-sm mb-2">{t.name}</p>
              <ul className="space-y-1.5 text-xs text-stone-600">
                {t.parts.map((p) => (
                  <li key={p.id} className="flex flex-wrap gap-x-2">
                    <span className="font-medium text-stone-800 min-w-28">
                      {p.name}:
                    </span>
                    <span>
                      {describeFormula(p.lengthFormula)} ×{" "}
                      {describeFormula(p.widthFormula)}
                      {p.deductEdgeBand ? " (منهای ضخامت نوار)" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="text-xs text-stone-500">
            می‌توانید این مرحله را رد کنید و بعداً از تنظیمات بررسی کنید.
          </p>
        </div>
      ),
    },
    {
      title: "همه‌چیز آماده است",
      subtitle:
        "تنظیمات شما ذخیره می‌شود و می‌توانید اولین پروژه را بسازید. هر زمان از «تنظیمات» می‌توانید همه این مقادیر را تغییر دهید یا این راهنما را دوباره اجرا کنید.",
      video: "ساخت اولین پروژه",
      body: (
        <ul className="text-sm text-stone-600 space-y-2">
          {[
            <>
              واحد اندازه: <b>{unitLabelFa(unit)}</b>
            </>,
            <>
              ورق <bdi className="ltr">{mdf}</bdi>، پشت‌بند{" "}
              <bdi className="ltr">{back}</bdi>، سهم ریل{" "}
              <bdi className="ltr">{rail}</bdi> ({u})
            </>,
            <>
              زمینی: ارتفاع <bdi className="ltr">{baseH}</bdi> × عمق{" "}
              <bdi className="ltr">{baseD}</bdi> — هوایی: ارتفاع{" "}
              <bdi className="ltr">{wallH}</bdi> × عمق{" "}
              <bdi className="ltr">{wallD}</bdi> ({u})
            </>,
            <>
              شیار: عمق <bdi className="ltr">{grooveD}</bdi>، پهنا{" "}
              <bdi className="ltr">{grooveW}</bdi>، فاصله{" "}
              <bdi className="ltr">{grooveO}</bdi> ({u})
            </>,
          ].map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckmarkCircle02Icon
                size={18}
                className="text-emerald-600 shrink-0 mt-0.5"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ),
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[94dvh] overflow-y-auto">
        {/* نشانگر مراحل */}
        <div className="px-5 pt-5">
          <div
            className="flex items-center gap-1.5 mb-4"
            aria-label="مراحل راه‌اندازی"
          >
            {steps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => i < step && setStep(i)}
                aria-label={`مرحله ${faNum(i + 1)}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === step
                    ? "bg-wood-700 flex-[2]"
                    : i < step
                      ? "bg-wood-400 flex-1"
                      : "bg-stone-200 flex-1"
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-stone-400 mb-1">
            مرحله {faNum(step + 1)} از {faNum(steps.length)}
          </p>
          <h2 className="font-bold text-xl">{current.title}</h2>
          <p className="text-sm text-stone-500 mt-1">{current.subtitle}</p>
        </div>

        <div className="px-5 py-4 space-y-4">
          {current.body}
          <VideoSlot topic={current.video} />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-stone-100 px-5 py-3 flex items-center gap-2">
          {step > 0 ? (
            <Button variant="secondary" onClick={() => setStep(step - 1)}>
              قبلی
            </Button>
          ) : null}
          {isLast ? (
            <Button onClick={finish} className="flex-1">
              ذخیره و شروع کار
            </Button>
          ) : (
            <Button onClick={() => setStep(step + 1)} className="flex-1">
              بعدی
            </Button>
          )}
          <Button variant="ghost" onClick={skipAll}>
            رد کردن
          </Button>
        </div>
      </div>
    </div>
  );
}
