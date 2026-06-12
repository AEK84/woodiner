"use client";

import { useEffect, useState } from "react";
import type { GlobalSettings, Project } from "@/lib/types";
import { parseNum } from "@/lib/i18n/format";
import { fromDisplay, toDisplay, unitSuffix } from "@/lib/units";
import { Button, Field, Modal, TextInput, UnitInput } from "./ui";

interface ProjectFormProps {
  open: boolean;
  onClose: () => void;
  /** برای ویرایش، پروژه موجود؛ برای ایجاد، undefined */
  project?: Project;
  settings?: GlobalSettings;
  onSubmit: (data: {
    name: string;
    customerName: string;
    materials: Project["materials"];
    defaults: Project["defaults"];
  }) => void;
}

export default function ProjectForm({
  open,
  onClose,
  project,
  settings,
  onSubmit,
}: ProjectFormProps) {
  const [name, setName] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [bodyMaterial, setBodyMaterial] = useState("");
  const [doorMaterial, setDoorMaterial] = useState("");
  const [backMaterial, setBackMaterial] = useState("");
  const [baseHeight, setBaseHeight] = useState("");
  const [baseDepth, setBaseDepth] = useState("");
  const [wallHeight, setWallHeight] = useState("");
  const [wallDepth, setWallDepth] = useState("");
  const [error, setError] = useState("");

  const unit = settings?.displayUnit ?? "mm";

  // با هر بار باز شدن، فرم از پروژه (ویرایش) یا تنظیمات (ایجاد) پر می‌شود
  useEffect(() => {
    if (!open) return;
    setError("");
    setName(project?.name ?? "");
    setCustomerName(project?.customerName ?? "");
    setBodyMaterial(project?.materials.body ?? "MDF سفید");
    setDoorMaterial(project?.materials.door ?? "");
    setBackMaterial(project?.materials.back ?? "فیبر سفید");
    const show = (mm: number) => String(toDisplay(mm, unit));
    setBaseHeight(
      show(project?.defaults.baseHeight ?? settings?.defaultBaseHeight ?? 720)
    );
    setBaseDepth(
      show(project?.defaults.baseDepth ?? settings?.defaultBaseDepth ?? 550)
    );
    setWallHeight(
      show(project?.defaults.wallHeight ?? settings?.defaultWallHeight ?? 720)
    );
    setWallDepth(
      show(project?.defaults.wallDepth ?? settings?.defaultWallDepth ?? 330)
    );
  }, [open, project, settings, unit]);

  function submit() {
    if (!name.trim()) {
      setError("نام پروژه را وارد کنید");
      return;
    }
    const nums = {
      baseHeight: fromDisplay(parseNum(baseHeight), unit),
      baseDepth: fromDisplay(parseNum(baseDepth), unit),
      wallHeight: fromDisplay(parseNum(wallHeight), unit),
      wallDepth: fromDisplay(parseNum(wallDepth), unit),
    };
    if (Object.values(nums).some((n) => !Number.isFinite(n) || n <= 0)) {
      setError("ابعاد پیش‌فرض باید عدد مثبت باشند");
      return;
    }
    onSubmit({
      name: name.trim(),
      customerName: customerName.trim(),
      materials: {
        body: bodyMaterial.trim(),
        door: doorMaterial.trim(),
        back: backMaterial.trim(),
      },
      defaults: nums,
    });
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? "ویرایش پروژه" : "پروژه جدید"}
    >
      <div className="space-y-4">
        <Field label="نام پروژه *">
          <TextInput
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثلاً آشپزخانه آقای رضایی"
            autoFocus
          />
        </Field>
        <Field label="نام مشتری">
          <TextInput
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="نام و نام خانوادگی"
          />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="نوع MDF بدنه">
            <TextInput
              value={bodyMaterial}
              onChange={(e) => setBodyMaterial(e.target.value)}
              placeholder="مثلاً MDF سفید ۱۶"
            />
          </Field>
          <Field label="نوع MDF درب">
            <TextInput
              value={doorMaterial}
              onChange={(e) => setDoorMaterial(e.target.value)}
              placeholder="مثلاً های‌گلاس"
            />
          </Field>
          <Field label="نوع ورق پشت">
            <TextInput
              value={backMaterial}
              onChange={(e) => setBackMaterial(e.target.value)}
              placeholder="مثلاً فیبر سفید ۳ میل"
            />
          </Field>
        </div>

        <div className="border-t border-stone-200 pt-4">
          <h3 className="text-sm font-bold text-stone-600 mb-3">
            پیش‌فرض‌های ابعاد یونیت — هنگام افزودن یونیت خودکار پر می‌شوند
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="ارتفاع زمینی">
              <UnitInput
                unit={unitSuffix(unit)}
                value={baseHeight}
                onChange={(e) => setBaseHeight(e.target.value)}
              />
            </Field>
            <Field label="عمق زمینی">
              <UnitInput
                unit={unitSuffix(unit)}
                value={baseDepth}
                onChange={(e) => setBaseDepth(e.target.value)}
              />
            </Field>
            <Field label="ارتفاع هوایی">
              <UnitInput
                unit={unitSuffix(unit)}
                value={wallHeight}
                onChange={(e) => setWallHeight(e.target.value)}
              />
            </Field>
            <Field label="عمق هوایی">
              <UnitInput
                unit={unitSuffix(unit)}
                value={wallDepth}
                onChange={(e) => setWallDepth(e.target.value)}
              />
            </Field>
          </div>
        </div>

        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <div className="flex gap-3 pt-2">
          <Button onClick={submit} className="flex-1">
            {project ? "ذخیره تغییرات" : "ایجاد پروژه"}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            انصراف
          </Button>
        </div>
      </div>
    </Modal>
  );
}
