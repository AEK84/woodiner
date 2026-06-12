"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Folder01Icon, PlusSignIcon } from "hugeicons-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db/db";
import type { Project } from "@/lib/types";
import { faDate, faNum } from "@/lib/i18n/format";
import { Button, Card, EmptyState } from "@/components/ui";
import ProjectForm from "@/components/ProjectForm";

export default function DashboardPage() {
  const router = useRouter();
  const projects = useLiveQuery(() =>
    db.projects.orderBy("updatedAt").reverse().toArray()
  );
  const settings = useLiveQuery(() => db.settings.get("global"));
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | undefined>(undefined);

  async function handleSubmit(data: {
    name: string;
    customerName: string;
    materials: Project["materials"];
    defaults: Project["defaults"];
  }) {
    const now = Date.now();
    if (editing) {
      await db.projects.update(editing.id, { ...data, updatedAt: now });
    } else {
      const project: Project = {
        id: crypto.randomUUID(),
        ...data,
        units: [],
        manualParts: [],
        partOverrides: {},
        createdAt: now,
        updatedAt: now,
      };
      await db.projects.add(project);
      router.push(`/project?id=${project.id}`);
    }
  }

  async function duplicateProject(p: Project) {
    const now = Date.now();
    await db.projects.add({
      ...p,
      id: crypto.randomUUID(),
      name: `${p.name} (کپی)`,
      units: p.units.map((u) => ({ ...u, id: crypto.randomUUID() })),
      // کلید overrideها به id یونیت وابسته است و با کپی معتبر نمی‌ماند
      partOverrides: {},
      createdAt: now,
      updatedAt: now,
    });
  }

  async function deleteProject(p: Project) {
    if (window.confirm(`پروژه «${p.name}» برای همیشه حذف شود؟`)) {
      await db.projects.delete(p.id);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="text-xl sm:text-2xl font-bold">پروژه‌ها</h1>
        <Button
          onClick={() => {
            setEditing(undefined);
            setFormOpen(true);
          }}
        >
          <PlusSignIcon size={18} />
          پروژه جدید
        </Button>
      </div>

      {projects === undefined ? null : projects.length === 0 ? (
        <EmptyState
          icon={<Folder01Icon size={64} />}
          title="هنوز پروژه‌ای ندارید"
          description="اولین پروژه را بسازید، یونیت‌ها را اضافه کنید و لیست برش دقیق تحویل بگیرید."
          action={
            <Button
              onClick={() => {
                setEditing(undefined);
                setFormOpen(true);
              }}
            >
              <PlusSignIcon size={18} />
              ساخت اولین پروژه
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => (
            <Card key={p.id} className="flex flex-col gap-3">
              <Link href={`/project?id=${p.id}`} className="block">
                <h2 className="font-bold text-lg text-wood-800 hover:underline">
                  {p.name}
                </h2>
              </Link>
              <div className="text-sm text-stone-500 space-y-1">
                {p.customerName ? <p>مشتری: {p.customerName}</p> : null}
                <p>
                  {faNum(p.units.length)} یونیت · بروزرسانی:{" "}
                  {faDate(p.updatedAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 mt-auto pt-2 border-t border-stone-100">
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() => router.push(`/project?id=${p.id}`)}
                >
                  باز کردن
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => router.push(`/cutlist?id=${p.id}`)}
                >
                  لیست برش
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditing(p);
                    setFormOpen(true);
                  }}
                >
                  ویرایش
                </Button>
                <Button variant="ghost" onClick={() => duplicateProject(p)}>
                  کپی
                </Button>
                <Button variant="danger" onClick={() => deleteProject(p)}>
                  حذف
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ProjectForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        project={editing}
        settings={settings}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
