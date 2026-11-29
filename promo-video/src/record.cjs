// A-Cut 2Dpro — ضبط واقعی صفحه از نسخهٔ ساخته‌شدهٔ برنامه (vite preview)
// هر فریم یک اسکرین‌شات واقعی از برنامه است؛ مدت نمایش هر فریم در manifest ثبت می‌شود.
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const fs = require('fs');
const path = require('path');
const handleFonts = require('./fonts.cjs');

const OUT = '/home/user/Webxplusx/.arena/video/cap';
const URL = 'http://localhost:4173/Webxplusx/';
const VW = 1600, VH = 900, DSF = 1.2; // → 1920×1080

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({
    args: [...chromium.args, '--font-render-hinting=none'],
    executablePath: await chromium.executablePath(),
    headless: true,
  });
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', (r) => { if (!handleFonts(r)) r.continue(); });
  page.on('dialog', (d) => d.accept());
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.setViewport({ width: VW, height: VH, deviceScaleFactor: DSF });
  const cdp = await page.target().createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT + '/download' }).catch(() =>
    cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT + '/download' }),
  );

  // وضعیت تازه: تم روشن، بدون پروژهٔ قبلی
  await cdp.send('Storage.clearDataForOrigin', { origin: 'http://localhost:4173', storageTypes: 'all' });
  await page.goto(URL + 'offline.html', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.setItem('acut_theme', 'light'));
  await sleep(300);
  await page.goto(URL + '#/parts', { waitUntil: 'domcontentloaded' });
  await page.evaluateHandle('document.fonts.ready');
  await sleep(1200);
  // دستیار: چشمک‌زدن caret در اسکرین‌شات‌ها یکنواخت بماند
  await page.addStyleTag({ content: '*{caret-color:#0891b2 !important} html{scroll-behavior:auto !important}' });

  /* ---------------- ابزار ضبط ---------------- */
  const scenes = {};
  let scene = null;
  let cursor = [VW * 0.5 * DSF, VH * 0.6 * DSF];
  const begin = (name) => {
    scene = name;
    scenes[name] = { frames: [], rects: {} };
    fs.mkdirSync(path.join(OUT, name), { recursive: true });
  };
  const shot = async (dur, extra = {}) => {
    const s = scenes[scene];
    const file = path.join(scene, String(s.frames.length).padStart(4, '0') + '.jpg');
    await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 90 });
    s.frames.push({ f: file, d: dur, cursor: [...cursor], ...extra });
  };
  const rectOf = async (selector, fn) => {
    const r = await page.evaluate(
      (sel, fnSrc) => {
        const el = fnSrc ? new Function('return (' + fnSrc + ')')()() : document.querySelector(sel);
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return [b.left, b.top, b.width, b.height];
      },
      selector,
      fn ? fn.toString() : null,
    );
    return r && r.map((v) => Math.round(v * DSF));
  };
  const saveRect = async (name, selector, fn) => {
    const r = await rectOf(selector, fn);
    // rect ها همراه با آخرین فریم ذخیره می‌شوند (به مختصات همان فریم)
    scenes[scene].rects[name] = { rect: r, frame: scenes[scene].frames.length };
    return r;
  };
  const moveTo = async (handle) => {
    const b = await handle.boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    cursor = [Math.round(x * DSF), Math.round(y * DSF)];
    return [x, y];
  };
  const clickEl = async (handle, opts = {}) => {
    await handle.evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
    await sleep(60);
    const [x, y] = await moveTo(handle);
    await page.mouse.click(x, y, opts);
    await sleep(80);
  };
  const $label = (label) => page.$(`input[aria-label="${label}"]`);
  const $text = (sel, text) =>
    page.evaluateHandle(
      (s, t) => [...document.querySelectorAll(s)].find((el) => el.textContent.includes(t)) || null,
      sel,
      text,
    );
  const sbField = (label) =>
    page.evaluateHandle(
      (t) => [...document.querySelectorAll('.sb-field')].find((el) => el.textContent.includes(t))?.querySelector('input'),
      label,
    );
  const typeChars = async (text, perChar = 0.09) => {
    for (const ch of text) {
      await page.keyboard.type(ch);
      await sleep(25);
      await shot(perChar);
    }
  };

  /* ================= صحنهٔ ۳: ورود اطلاعات ================= */
  begin('s3');
  // پروژهٔ تازه: «پاک‌کردن همه» (دادهٔ نمونهٔ پیش‌فرض حذف می‌شود)
  await clickEl(await $text('main button', 'پاک‌کردن همه'));
  await sleep(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(0.8, { click: true });
  const sheetBtn = await page.$('[data-section="sheet"]');
  if ((await sheetBtn.evaluate((b) => b.getAttribute('aria-expanded'))) !== 'true') {
    await clickEl(sheetBtn);
    await sleep(250);
    await shot(0.6, { click: true });
  }
  for (const [label, value] of [
    ['طول ورق', '3660'],
    ['عرض ورق', '1830'],
    ['تیغه (Blade)', '4'],
    ['ضخامت نوار', '1'],
  ]) {
    const input = await sbField(label);
    await clickEl(input, { clickCount: 3 });
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await shot(0.25, { click: true });
    await typeChars(value, 0.12);
    await shot(0.35);
  }
  await saveRect('sheetSettings', '[data-section="sheet"]', () => document.querySelector('.sidebar-section'));

  const rows = [
    { name: 'بدنه کناری', L: '720', W: '560', Q: '2', flags: { bandLength: '2', grooveLength: '1' } },
    { name: 'درب کابینت', L: '715', W: '396', Q: '4', flags: { bandLength: '2', bandWidth: '2', farsiLength: '2' } },
    { name: 'طبقه', L: '564', W: '520', Q: '3', flags: { bandLength: '1' } },
    { name: 'سقف و کف', L: '564', W: '560', Q: '2', flags: { bandLength: '2', grooveWidth: '1' } },
  ];
  const FLAG_LABEL = {
    bandLength: 'نوار در طول',
    bandWidth: 'نوار در عرض',
    farsiLength: 'برش فارسی ۴۵ درجه در طول',
    farsiWidth: 'برش فارسی ۴۵ درجه در عرض',
    grooveLength: 'شیار در طول',
    grooveWidth: 'شیار در عرض',
  };
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const n = i + 1;
    if (i === 0) {
      await clickEl(await $label(`نام قطعه ردیف ${n}`));
      await shot(0.3, { click: true });
    }
    await typeChars(r.name, i < 2 ? 0.075 : 0.05);
    for (const [key, val] of [['L', r.L], ['W', r.W], ['Q', r.Q]]) {
      await page.keyboard.press('Enter');
      await sleep(40);
      await shot(0.16, { key: 'Enter' });
      await typeChars(val, i < 2 ? 0.08 : 0.055);
    }
    for (const [flag, val] of Object.entries(r.flags)) {
      await clickEl(await $label(`${FLAG_LABEL[flag]} — ردیف ${n}`));
      await shot(0.18, { click: true });
      await typeChars(val, 0.25);
    }
    // برگشت به «تعداد» و Enter ⇒ ردیف جدید
    await clickEl(await $label(`تعداد ردیف ${n}`));
    await page.keyboard.press('Enter');
    await sleep(120);
    await shot(0.3, { click: true, key: 'Enter' });
  }
  await shot(1.2);
  await saveRect('table', 'main table');
  await saveRect('flagHead', null, () => {
    const th = [...document.querySelectorAll('main th')].filter((el) => /نوار|فارسی|شیار/.test(el.textContent));
    if (!th.length) return null;
    const rs = th.map((e) => e.getBoundingClientRect());
    const box = document.createElement('div');
    const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top));
    const rr = Math.max(...rs.map((r) => r.right));
    const rowsEls = document.querySelectorAll('main tbody tr');
    const last = rowsEls[Math.min(3, rowsEls.length - 1)].getBoundingClientRect();
    return { getBoundingClientRect: () => ({ left: l, top: t, width: rr - l, height: last.bottom - t }) };
  });
  await shot(1.0);

  /* ================= صحنهٔ ۴: محاسبه و مقایسه ================= */
  begin('s4');
  await shot(0.4);
  const calc = await page.$('.sidebar-calc-btn');
  await clickEl(calc);
  for (let k = 0; k < 30; k++) {
    await shot(0.08, k === 0 ? { click: true } : {});
    const busy = await page.evaluate(() => !!document.querySelector('.sidebar-progress'));
    if (!busy && k > 2) break;
  }
  await sleep(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(200);
  await shot(1.0);
  // صفحهٔ خروجی ← مقایسهٔ الگوریتم‌ها
  await clickEl(await page.$('.sidebar [data-tab="results"]'));
  await sleep(500);
  await page.evaluate(() => document.getElementById('algorithm-comparison')?.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => window.scrollBy(0, -70));
  await sleep(300);
  await shot(0.7, { click: true });
  const cmp = await $text('#algorithm-comparison button', 'مقایسهٔ الگوریتم‌ها');
  await clickEl(cmp);
  for (let k = 0; k < 60; k++) {
    await shot(0.1, k === 0 ? { click: true } : {});
    const busy = await page.evaluate(() =>
      [...document.querySelectorAll('#algorithm-comparison button')].some((b) => b.textContent.includes('در حال مقایسه')),
    );
    if (!busy && k > 2) break;
  }
  await sleep(300);
  // اسکرول نرم واقعی تا جدول مقایسه
  const targetY = await page.evaluate(() => {
    const t = document.querySelector('#algorithm-comparison');
    return t ? t.getBoundingClientRect().top + window.scrollY - 70 : window.scrollY;
  });
  const startY = await page.evaluate(() => window.scrollY);
  for (let k = 1; k <= 12; k++) {
    const e = 0.5 - Math.cos((Math.PI * k) / 12) / 2;
    await page.evaluate((y) => window.scrollTo(0, y), startY + (targetY - startY) * e);
    await shot(0.06);
  }
  await sleep(200);
  await shot(1.2);
  await saveRect('cmpTable', '#algorithm-comparison table');
  // انتخاب بهترین (کمترین ورق/پرت) — ردیفی که هایلایت شده
  const bestInfo = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#algorithm-comparison tbody tr')];
    return rows.map((r) => ({ text: r.textContent.replace(/\s+/g, ' ').trim(), cls: r.className }));
  });
  fs.writeFileSync(OUT + '/comparison.json', JSON.stringify(bestInfo, null, 2));
  const bestBtn = await page.evaluateHandle(() => {
    const rows = [...document.querySelectorAll('#algorithm-comparison tbody tr')];
    const best = rows.find((r) => /کمترین|بهترین|🏆|★/.test(r.textContent)) || rows[0];
    return [...best.querySelectorAll('button')].find((b) => /انتخاب|فعال/.test(b.textContent)) || null;
  });
  if (bestBtn && (await bestBtn.evaluate((b) => b && !b.disabled && b.textContent.includes('انتخاب')).catch(() => false))) {
    await clickEl(bestBtn);
    await sleep(400);
    await shot(1.2, { click: true });
  } else {
    await shot(1.2);
  }
  await saveRect('cmpTable2', '#algorithm-comparison table');

  /* ================= صحنهٔ ۵: نقشه ================= */
  begin('s5');
  await clickEl(await page.$('.sidebar [data-tab="map"]'));
  await sleep(700);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(300);
  await shot(1.5, { click: true });
  await saveRect('cards', null, () => document.querySelector('main .grid'));
  const mapSvg = await page.$('main svg[viewBox]:not(.sb-icon)');
  await page.evaluate(() => {
    const svgs = [...document.querySelectorAll('main svg')].filter((s) => s.getBoundingClientRect().width > 600);
    svgs[0]?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -80);
  });
  await sleep(400);
  await shot(2.0);
  await saveRect('map', null, () => [...document.querySelectorAll('main svg')].find((s) => s.getBoundingClientRect().width > 600));
  // محل برچسب‌های لبه (ن/ش/ف) روی نقشه
  const marks = await page.evaluate((dsf) => {
    const svg = [...document.querySelectorAll('main svg')].find((s) => s.getBoundingClientRect().width > 600);
    if (!svg) return [];
    return [...svg.querySelectorAll('text')]
      .filter((t) => /^[نشف\s]+$/.test(t.textContent.trim()) && t.textContent.trim().length)
      .map((t) => {
        const b = t.getBoundingClientRect();
        return { t: t.textContent.trim(), x: Math.round((b.left + b.width / 2) * dsf), y: Math.round((b.top + b.height / 2) * dsf) };
      });
  }, DSF);
  scenes.s5.marks = marks;
  void mapSvg;

  /* ================= صحنهٔ ۶: خروجی‌ها ================= */
  begin('s6');
  await clickEl(await page.$('.sidebar [data-tab="results"]'));
  await sleep(600);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(200);
  await shot(1.2, { click: true });
  await saveRect('exportPanel', null, () => [...document.querySelectorAll('main section, main .panel')].find((e) => e.textContent.includes('دکمه‌های خروجی')));
  // برگهٔ کنترل تولید (روی صفحه)
  await page.evaluate(() => {
    const h = [...document.querySelectorAll('main h3, main h4')].find((e) => e.textContent.includes('برگهٔ کنترل تولید'));
    h?.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -80);
  });
  await sleep(300);
  await shot(1.5);
  await page.evaluate(() => {
    const h = [...document.querySelectorAll('main h4')].find((e) => e.textContent.includes('فاکتور متریال'));
    h?.scrollIntoView({ block: 'center' });
  });
  await sleep(300);
  await shot(1.5);
  await saveRect('material', null, () => [...document.querySelectorAll('main h4')].find((e) => e.textContent.includes('فاکتور متریال'))?.parentElement?.parentElement);

  // دانلود DXF واقعی
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(200);
  const dxfBtn = await $text('main button', 'DXF');
  await clickEl(dxfBtn);
  await sleep(1500);
  await shot(1.0, { click: true });

  // اسناد چاپی واقعی (همان خروجی «چاپ») → PDF
  await page.evaluate(() => {
    window.print = () => {};
  });
  for (const kind of ['map', 'labels']) {
    const btn = await $text('main button', kind === 'map' ? 'چاپ نقشه' : 'چاپ لیبل');
    await btn.click();
    await sleep(900);
    await page.pdf({ path: `${OUT}/print-${kind}.pdf`, preferCSSPageSize: true, printBackground: true });
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await sleep(400);
  }

  /* ================= صحنهٔ ۷: دستگاه‌ها ================= */
  begin('s7');
  await page.evaluate(() => window.scrollTo(0, 0));
  await clickEl(await page.$('.sidebar [data-tab="map"]'));
  await sleep(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await sleep(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(200);
  await page.screenshot({ path: `${OUT}/s7/desktop.jpg`, type: 'jpeg', quality: 92 });
  await clickEl(await page.$('.sidebar [data-tab="parts"]'));
  await sleep(400);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/s7/windows.jpg`, type: 'jpeg', quality: 92 });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await sleep(600);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/s7/phone.jpg`, type: 'jpeg', quality: 92 });
  await page.evaluate(() => {
    const svgs = [...document.querySelectorAll('main svg')];
    void svgs;
  });
  await page.goto(URL + '#/map', { waitUntil: 'domcontentloaded' });
  await sleep(1200);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/s7/phone-map.jpg`, type: 'jpeg', quality: 92 });

  fs.writeFileSync(OUT + '/manifest.json', JSON.stringify(scenes, null, 1));
  console.log(Object.entries(scenes).map(([k, v]) => `${k}: ${v.frames.length} frames, ${v.frames.reduce((a, f) => a + f.d, 0).toFixed(1)}s`).join('\n'));
  await browser.close();
})().catch((e) => {
  console.error('FAILED', e);
  process.exit(1);
});
