import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  precacheOptions: {
    cleanupOutdatedCaches: true,
    // مسیرها query param دارند (/project/?id=...) — برای match شدن با precache همه پارامترها نادیده گرفته می‌شوند
    ignoreURLParametersMatching: [/.*/],
  },
  // به‌روزرسانی خودکار و بی‌صدا: نسخه جدید بلافاصله فعال می‌شود (تصمیم کاربر)
  skipWaiting: true,
  clientsClaim: true,
  runtimeCaching: defaultCache,
});

serwist.addEventListeners();
