import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import { randomUUID } from "node:crypto";

// هر build یک revision تازه می‌گیرد تا صفحات precache شده بعد از انتشار نسخه جدید دوباره دانلود شوند
const revision = randomUUID();

// GitHub Pages زیرمسیر دارد (/woodiner)؛ در CI ست می‌شود، build محلی روی ریشه می‌ماند
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  // خروجی static export صفحات HTML را در manifest پیش‌فرض ندارد — دستی precache می‌شوند
  additionalPrecacheEntries: [
    "/",
    "/project/",
    "/cutlist/",
    "/print/",
    "/nesting/",
    "/settings/",
    "/manifest.webmanifest",
    "/icons/icon-192.png",
    "/icons/icon-512.png",
    "/icons/icon-512-maskable.png",
  ].map((url) => ({ url: `${basePath}${url}`, revision })),
});

const nextConfig: NextConfig = {
  // خروجی کاملاً استاتیک (پوشه out/) — لازمه PWA آفلاین و میزبانی روی هر هاست استاتیک
  output: "export",
  // پوشه + index.html به‌جای فایل .html — با همه هاست‌های استاتیک سازگار است
  trailingSlash: true,
  basePath,
};

export default withSerwist(nextConfig);
