"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ClipboardIcon,
  HelpCircleIcon,
  RulerIcon,
} from "hugeicons-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db/db";
import type { Project, UnitInstance } from "@/lib/types";
import { CATEGORY_LABELS } from "@/lib/labels";
import { faNum } from "@/lib/i18n/format";
import { toDisplay, unitSuffix } from "@/lib/units";
import { Button, Card, EmptyState, Modal } from "@/components/ui";
import ProjectForm from "@/components/ProjectForm";
import UnitForm from "@/components/UnitForm";

export default function ProjectPage() {
  return (
    <Suspense fallback={null}>
      <ProjectEditor />
    </Suspense>
  );
}

function ProjectEditor() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const project = useLiveQuery(() => db.projects.get(id), [id]);
  const templates = useLiveQuery(() => db.templates.toArray());
  const settings = useLiveQuery(() => db.settings.get("global"));
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<UnitInstance | null>(null);

  if (project === undefined || templates === undefined || settings === undefined)
    return null;
  if (!project) {
    return (
      <EmptyState
        icon={<HelpCircleIcon size={64} />}
        title="پروژه پیدا نشد"
        action={
          <Link href="/">
            <Button variant="secondary">بازگشت به پروژه‌ها</Button>
          </Link>
        }
      />
    );
  }

  const tplName = (templateId: string) =>
    templates.find((t) => t.id === templateId)?.name ?? "قالب حذف‌شده";
  const tplCategory = (templateId: string) => {
    const t = templates.find((t) => t.id === templateId);
    return t ? CATEGORY_LABELS[t.category] : "—";
  };

  async function addUnit(data: Omit<UnitInstance, "id">) {
    await db.projects.update(id, {
      units: [...project!.units, { ...data, id: crypto.randomUUID() }],
      updatedAt: Date.now(),
    });
  }

  async function updateUnit(unitId: string, data: Omit<UnitInstance, "id">) {
    await db.projects.update(id, {
      units: project!.units.map((u) =>
        u.id === unitId ? { ...data, id: unitId } : u
      ),
      updatedAt: Date.now(),
    });
    setEditingUnit(null);
  }

  async function removeUnit(unit: UnitInstance) {
    if (!window.confirm(`یونیت «${unit.label}» حذف شود؟`)) return;
    // ویرایش‌های دستی مربوط به این یونیت هم پاک می‌شوند
    const overrides = Object.fromEntries(
      Object.entries(project!.partOverrides).filter(
        ([key]) => !key.startsWith(`${unit.id}:`)
      )
    );
    await db.projects.update(id, {
      units: project!.units.filter((u) => u.id !== unit.id),
      partOverrides: overrides,
      updatedAt: Date.now(),
    });
  }

  async function duplicateUnit(unit: UnitInstance) {
    await db.projects.update(id, {
      units: [
        ...project!.units,
        { ...unit, id: crypto.randomUUID(), label: `${unit.label} (کپی)` },
      ],
      updatedAt: Date.now(),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <nav className="text-xs text-stone-400 mb-1">
            <Link href="/" className="hover:underline">
              پروژه‌ها
            </Link>{" "}
            / {project.name}
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold">{project.name}</h1>
          {project.customerName ? (
            <p className="text-sm text-stone-500">
              مشتری: {project.customerName}
            </p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditProjectOpen(true)}>
            ویرایش مشخصات
          </Button>
          <Link href={`/cutlist?id=${project.id}`}>
            <Button disabled={project.units.length === 0}>
              <ClipboardIcon size={18} />
              محاسبه و دریافت خروجی
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <h2 className="font-bold mb-4">افزودن یونیت</h2>
        <UnitForm
          templates={templates}
          project={project}
          displayUnit={settings?.displayUnit ?? "mm"}
          onSubmit={addUnit}
        />
      </Card>

      <section>
        <h2 className="font-bold mb-3">
          یونیت‌های پروژه{" "}
          <span className="text-sm font-normal text-stone-400">
            ({faNum(project.units.length)})
          </span>
        </h2>
        {project.units.length === 0 ? (
          <EmptyState
            icon={<RulerIcon size={64} />}
            title="هنوز یونیتی اضافه نشده"
            description="از فرم بالا نوع یونیت را انتخاب کنید — ارتفاع و عمق خودکار پر می‌شود و فقط طول را وارد می‌کنید."
          />
        ) : (
          <div className="space-y-2">
            {project.units.map((u) => (
              <Card key={u.id} className="!p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-40">
                    <p className="font-bold">{u.label}</p>
                    <p className="text-xs text-stone-500">
                      {tplName(u.templateId)} · {tplCategory(u.templateId)}
                    </p>
                  </div>
                  <div className="text-sm text-stone-600">
                    <bdi className="ltr font-mono">
                      {toDisplay(u.width, settings?.displayUnit ?? "mm")}×
                      {toDisplay(u.height, settings?.displayUnit ?? "mm")}×
                      {toDisplay(u.depth, settings?.displayUnit ?? "mm")}
                    </bdi>{" "}
                    {unitSuffix(settings?.displayUnit ?? "mm")}
                    {u.qty > 1 ? (
                      <span className="ms-2 inline-block bg-wood-100 text-wood-800 rounded px-2 text-xs">
                        ×{faNum(u.qty)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" onClick={() => setEditingUnit(u)}>
                      ویرایش
                    </Button>
                    <Button variant="ghost" onClick={() => duplicateUnit(u)}>
                      کپی
                    </Button>
                    <Button variant="danger" onClick={() => removeUnit(u)}>
                      حذف
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {project.units.length > 0 ? (
        <div className="sticky bottom-4 flex justify-center no-print">
          <Link href={`/cutlist?id=${project.id}`}>
            <Button className="shadow-lg !px-8 !min-h-12 text-base">
              <ClipboardIcon size={20} />
              محاسبه و دریافت خروجی ({faNum(project.units.length)} یونیت)
            </Button>
          </Link>
        </div>
      ) : null}

      <ProjectForm
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        project={project}
        settings={settings}
        onSubmit={async (data) => {
          await db.projects.update(id, { ...data, updatedAt: Date.now() });
        }}
      />

      <Modal
        open={editingUnit !== null}
        onClose={() => setEditingUnit(null)}
        title="ویرایش یونیت"
        wide
      >
        {editingUnit ? (
          <UnitForm
            templates={templates}
            project={project}
            displayUnit={settings?.displayUnit ?? "mm"}
            unit={editingUnit}
            onSubmit={(data) => updateUnit(editingUnit.id, data)}
            onCancel={() => setEditingUnit(null)}
          />
        ) : null}
      </Modal>
    </div>
  );
}
