// سرور استاتیک ساده برای پوشه out/ — بدون وابستگی، مناسب تست PWA روی گوشی از طریق شبکه خانگی
// اجرا: npm run preview  (یا: node scripts/serve-out.mjs [port])
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, normalize, extname, dirname } from "node:path";
import { networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "out");
const port = Number(process.argv[2]) || 3210;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, "");
    let file = join(root, path);
    if (!file.startsWith(root)) {
      res.writeHead(403).end();
      return;
    }
    const s = await stat(file).catch(() => null);
    if (s?.isDirectory()) file = join(file, "index.html");
    else if (!s && !extname(file)) file += ".html"; // clean URL بدون اسلش انتهایی
    const body = await readFile(file).catch(() => null);
    if (!body) {
      const nf = await readFile(join(root, "404.html")).catch(() => null);
      res.writeHead(404, { "content-type": MIME[".html"] }).end(nf ?? "Not Found");
      return;
    }
    res
      .writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" })
      .end(body);
  } catch {
    res.writeHead(500).end();
  }
}).listen(port, "0.0.0.0", () => {
  const lan = Object.values(networkInterfaces())
    .flat()
    .find((i) => i?.family === "IPv4" && !i.internal)?.address;
  console.log(`preview:  http://localhost:${port}`);
  if (lan) console.log(`از گوشی (همان وای‌فای):  http://${lan}:${port}`);
});
