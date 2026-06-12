"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Cabinet01Icon } from "hugeicons-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db/db";
import { ensureSeeded } from "@/lib/db/seed";
import SetupWizard from "./SetupWizard";

const NAV_ITEMS = [
  { href: "/", label: "پروژه‌ها" },
  { href: "/settings", label: "تنظیمات" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [seeded, setSeeded] = useState(false);
  const settings = useLiveQuery(() => db.settings.get("global"), [], undefined);
  const templates = useLiveQuery(() => db.templates.toArray(), [], undefined);
  const [wizardDismissed, setWizardDismissed] = useState(false);

  useEffect(() => {
    ensureSeeded()
      .then(() => setSeeded(true))
      .catch((e) => console.error("seed failed", e));
  }, []);

  // صفحه چاپ بدون پوسته رندر می‌شود
  if (pathname?.startsWith("/print")) {
    return <>{children}</>;
  }

  const showWizard =
    seeded &&
    !wizardDismissed &&
    settings !== undefined &&
    settings !== null &&
    settings.setupCompleted === false &&
    templates !== undefined;

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="bg-wood-800 text-white sticky top-0 z-40 shadow no-print">
        <div className="mx-auto w-full max-w-5xl px-4 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="font-bold text-lg flex items-center gap-2">
            <Cabinet01Icon size={24} aria-hidden />
            <span>وودینر</span>
          </Link>
          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/" ||
                    pathname?.startsWith("/project") ||
                    pathname?.startsWith("/cutlist") ||
                    pathname?.startsWith("/nesting")
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 rounded-lg text-sm font-medium min-h-11 flex items-center transition-colors ${
                    active
                      ? "bg-wood-600 text-white"
                      : "text-wood-100 hover:bg-wood-700"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6">
        {children}
      </main>
      <footer className="no-print text-center text-xs text-stone-400 py-4">
        وودینر — دستیار نجار و برشکاری
      </footer>

      {showWizard ? (
        <SetupWizard
          settings={settings}
          templates={templates ?? []}
          onClose={() => setWizardDismissed(true)}
        />
      ) : null}
    </div>
  );
}
