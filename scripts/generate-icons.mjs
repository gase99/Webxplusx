#!/usr/bin/env node
/**
 * A-Cut 2Dpro — تولید همهٔ آیکون‌ها از لوگوی برداری برند
 * -------------------------------------------------------
 * منبع یگانه: public/logo.svg (لوگوی رسمی — ۴ قطعهٔ ورق + خط برش نارنجی + حرف A)
 * رندر با @resvg/resvg-js (بدون مرورگر) → خروجی‌ها:
 *
 *   PWA      public/icons/icon-192.png, icon-512.png           (گوشهٔ گرد، شفاف)
 *            public/icons/icon-maskable-192.png, -512.png      (تمام‌صفحه، ناحیهٔ امن ۸۰٪)
 *            public/icons/apple-touch-icon.png                 (۱۸۰، بدون شفافیت)
 *   دسکتاپ   desktop/assets/icon.png, desktop/build/icon.png    (۵۱۲)
 *            desktop/build/icon.ico                            (۱۶ تا ۲۵۶، PNG داخل ICO)
 *   اندروید  mipmap-{dpi}: ic_launcher / _round / _foreground  +  drawable-{port,land}-{dpi}: splash
 *
 * اجرا:  npm run icons
 */
import { Resvg } from '@resvg/resvg-js';
import { dirname, join } from 'node:path';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LOGO = readFileSync(join(ROOT, 'public', 'logo.svg'), 'utf8');

/** رنگ‌های برند */
const NAVY = '#0B2545';
const BLUE = '#1D4E89';

/* ---------------- اجزای SVG ---------------- */
const defs = LOGO.match(/<defs>[\s\S]*?<\/defs>/)?.[0] ?? '';
/** همهٔ اجزای لوگو به جز مستطیل پس‌زمینه (قطعه‌ها، خط برش، حرف A) */
const artwork = LOGO.replace(/^[\s\S]*?<rect[^>]*fill="url\(#bg\)"[^>]*\/>/, '').replace(/<\/svg>\s*$/, '');

const svg = (body, size = 512) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${defs}${body}</svg>`;

/** اجزای لوگو با مقیاس s حول مرکز */
const scaled = (s) => `<g transform="translate(256 256) scale(${s}) translate(-256 -256)">${artwork}</g>`;

const VARIANTS = {
  /** لوگوی اصلی با گوشه‌های گرد و پس‌زمینهٔ شفاف */
  rounded: LOGO,
  /** تمام‌صفحه (maskable / apple): کل مربع پر، محتوا در ناحیهٔ امن */
  full: svg(`<rect width="512" height="512" fill="url(#bg)"/>${scaled(0.82)}`),
  /** دایره‌ای (ic_launcher_round) */
  round: svg(`<circle cx="256" cy="256" r="256" fill="url(#bg)"/>${scaled(0.78)}`),
  /** پیش‌زمینهٔ آیکون تطبیقی اندروید (۱۰۸dp؛ محتوا در ۶۶dp مرکزی) */
  foreground: svg(scaled(0.6)),
};

function render(svgText, width, height = width) {
  const resvg = new Resvg(svgText, { fitTo: { mode: 'width', value: width }, background: 'rgba(0,0,0,0)' });
  const png = resvg.render().asPng();
  if (height === width) return png;
  throw new Error('render: only square output');
}

/** صفحهٔ آغاز اندروید: پس‌زمینهٔ سرمه‌ای + لوگو در مرکز */
function splash(width, height) {
  const icon = Math.round(Math.min(width, height) * 0.34);
  const x = (width - icon) / 2;
  const y = (height - icon) / 2;
  const text = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <defs><linearGradient id="sp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${NAVY}"/><stop offset="1" stop-color="${BLUE}"/></linearGradient></defs>
    <rect width="${width}" height="${height}" fill="url(#sp)"/>
    <svg x="${x}" y="${y}" width="${icon}" height="${icon}" viewBox="0 0 512 512">${LOGO.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')}</svg>
  </svg>`;
  return new Resvg(text, { fitTo: { mode: 'width', value: width } }).render().asPng();
}

/** فایل ICO با تصاویر PNG داخلی (پشتیبانی ویندوز ویستا به بعد) */
function ico(sizes) {
  const images = sizes.map((size) => ({ size, data: render(VARIANTS.rounded, size) }));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + images.length * 16;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.data)]);
}

function write(relative, data) {
  const file = join(ROOT, relative);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  console.log(`✓ ${relative} (${data.length.toLocaleString('en')} bytes)`);
}

/* ---------------- PWA ---------------- */
write('public/icons/icon-192.png', render(VARIANTS.rounded, 192));
write('public/icons/icon-512.png', render(VARIANTS.rounded, 512));
write('public/icons/icon-maskable-192.png', render(VARIANTS.full, 192));
write('public/icons/icon-maskable-512.png', render(VARIANTS.full, 512));
write('public/icons/apple-touch-icon.png', render(VARIANTS.full, 180));

/* ---------------- دسکتاپ (Electron) ---------------- */
if (existsSync(join(ROOT, 'desktop'))) {
  write('desktop/assets/icon.png', render(VARIANTS.rounded, 512));
  write('desktop/build/icon.png', render(VARIANTS.rounded, 512));
  write('desktop/build/icon.ico', ico([16, 24, 32, 48, 64, 128, 256]));
}

/* ---------------- اندروید (Capacitor) ---------------- */
const RES = 'android/app/src/main/res';
if (existsSync(join(ROOT, RES))) {
  const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [name, factor] of Object.entries(densities)) {
    write(`${RES}/mipmap-${name}/ic_launcher.png`, render(VARIANTS.rounded, Math.round(48 * factor)));
    write(`${RES}/mipmap-${name}/ic_launcher_round.png`, render(VARIANTS.round, Math.round(48 * factor)));
    write(`${RES}/mipmap-${name}/ic_launcher_foreground.png`, render(VARIANTS.foreground, Math.round(108 * factor)));
  }
  const splashSizes = {
    drawable: [480, 320],
    'drawable-land-mdpi': [480, 320],
    'drawable-land-hdpi': [800, 480],
    'drawable-land-xhdpi': [1280, 720],
    'drawable-land-xxhdpi': [1600, 960],
    'drawable-land-xxxhdpi': [1920, 1280],
    'drawable-port-mdpi': [320, 480],
    'drawable-port-hdpi': [480, 800],
    'drawable-port-xhdpi': [720, 1280],
    'drawable-port-xxhdpi': [960, 1600],
    'drawable-port-xxxhdpi': [1280, 1920],
  };
  for (const [folder, [width, height]] of Object.entries(splashSizes)) {
    write(`${RES}/${folder}/splash.png`, splash(width, height));
  }
}
