import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { BASE_PATH } from "@/lib/base-path";

const vazirmatn = localFont({
  src: "../fonts/Vazirmatn-Variable.woff2",
  display: "swap",
  weight: "100 900",
  variable: "--font-vazirmatn",
});

export const metadata: Metadata = {
  title: "وودینر — مدیریت پروژه کابینت و لیست برش",
  description:
    "محاسبه پارامتریک قطعات کابینت، تولید لیست برش دقیق و خروجی برای برشکاری",
  appleWebApp: {
    capable: true,
    title: "وودینر",
    statusBarStyle: "default",
  },
  icons: {
    apple: `${BASE_PATH}/icons/icon-192.png`,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#855a31",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
