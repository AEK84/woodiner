// تولید آیکون‌های موقت PWA (تا رسیدن لوگوی نهایی کاربر) — اجرا: node scripts/make-icons.mjs
// طرح: کابینت دو-درب با پالت چوبی اپ، هم‌خانواده Cabinet01Icon. خروجی: public/icons/*.png
// برای جایگزینی با لوگوی واقعی کافی است سه PNG هم‌نام را در public/icons/ بازنویسی کنید.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const CRC_TABLE = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  // هر سطر با بایت فیلتر 0
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++)
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const BG = [0x85, 0x5a, 0x31]; // wood-700
const FG = [0xfa, 0xf6, 0xf0]; // wood-50

function makeIcon(size, glyphScale) {
  const px = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++)
    px.set([...BG, 255], i * 4);

  const fillRect = (x, y, w, h) => {
    const x0 = Math.round(x), y0 = Math.round(y);
    const x1 = Math.round(x + w), y1 = Math.round(y + h);
    for (let yy = y0; yy < y1; yy++)
      for (let xx = x0; xx < x1; xx++)
        if (xx >= 0 && xx < size && yy >= 0 && yy < size)
          px.set([...FG, 255], (yy * size + xx) * 4);
  };

  // گلیف داخل مربع مرکزی s×s (برای maskable کوچک‌تر تا در ناحیه امن بماند)
  const s = size * glyphScale;
  const o = (size - s) / 2;
  const t = Math.max(2, Math.round(s * 0.055)); // ضخامت خط

  const bx = o + s * 0.18, by = o + s * 0.18, bw = s * 0.64, bh = s * 0.52;
  fillRect(bx, by, bw, t); // لبه بالا
  fillRect(bx, by + bh - t, bw, t); // لبه پایین
  fillRect(bx, by, t, bh); // لبه راست
  fillRect(bx + bw - t, by, t, bh); // لبه چپ
  fillRect(bx + bw / 2 - t / 2, by, t, bh); // تیغه وسط (دو درب)
  // دستگیره‌ها: دو طرف تیغه وسط
  const hh = s * 0.14, hy = by + bh / 2 - hh / 2;
  fillRect(bx + bw / 2 - t / 2 - s * 0.08, hy, t, hh);
  fillRect(bx + bw / 2 - t / 2 + s * 0.08, hy, t, hh);
  // پایه‌ها
  fillRect(bx + t, by + bh, s * 0.07, s * 0.07);
  fillRect(bx + bw - t - s * 0.07, by + bh, s * 0.07, s * 0.07);

  return encodePng(size, px);
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "icon-192.png"), makeIcon(192, 1));
writeFileSync(join(outDir, "icon-512.png"), makeIcon(512, 1));
writeFileSync(join(outDir, "icon-512-maskable.png"), makeIcon(512, 0.78));
console.log("icons written to public/icons/");
