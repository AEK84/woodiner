// مسیر پایه استقرار — برای GitHub Pages در CI مقدار "/woodiner" ست می‌شود (workflow)
// build محلی بدون env = ریشه دامنه (npm run preview همچنان کار می‌کند)
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
