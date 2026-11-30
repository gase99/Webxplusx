// رندر فریم‌به‌فریم compose.html → JPEG
const puppeteer = require('puppeteer-core');
const chromium = require('@sparticuz/chromium');
const fs = require('fs');
const path = require('path');
const VID = '/home/user/Webxplusx/.arena/video';
const REPO = '/home/user/Webxplusx';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const [mode = 'main', from = '0', to = '-1', outDir = VID + '/frames/' + mode, stillTimes = ''] = process.argv.slice(2);
(async () => {
  const browser = await puppeteer.launch({ args: [...chromium.args, '--font-render-hinting=none'], executablePath: await chromium.executablePath(), headless: true });
  const page = await browser.newPage();
  const W = mode === 'story' ? 1080 : 1920, H = mode === 'story' ? 1920 : 1080;
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.host !== 'v.local') return r.abort();
    let file;
    if (u.pathname === '/fonts/vazir.woff2') file = '/tmp/shot/node_modules/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2';
    else if (u.pathname === '/fonts/twemoji.woff2') file = '/tmp/video/tw/package/twemoji.woff2';
    else if (u.pathname.startsWith('/repo/')) file = path.join(REPO, decodeURIComponent(u.pathname.slice(6)));
    else file = path.join(VID, decodeURIComponent(u.pathname));
    if (!fs.existsSync(file)) { console.log('404', u.pathname); return r.respond({ status: 404, body: '' }); }
    r.respond({ status: 200, contentType: MIME[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await page.goto('http://v.local/compose.html?mode=' + mode, { waitUntil: 'load' });
  await page.waitForFunction('window.READY || window.READY_ERROR', { timeout: 60000 });
  const err = await page.evaluate('window.READY_ERROR');
  if (err) { console.log('ERR', err); process.exit(1); }
  const FPS = 30;
  const dur = await page.evaluate('window.DURATION');
  fs.mkdirSync(outDir, { recursive: true });
  if (stillTimes) {
    for (const ts of stillTimes.split(',')) {
      await page.evaluate((t) => window.render(t), parseFloat(ts));
      await page.screenshot({ path: path.join(outDir, `still-${ts}.jpg`), type: 'jpeg', quality: 85 });
    }
    await browser.close();
    return;
  }
  const total = Math.round(dur * FPS);
  const a = parseInt(from), b = parseInt(to) < 0 ? total : Math.min(total, parseInt(to));
  const t0 = Date.now();
  for (let f = a; f < b; f++) {
    await page.evaluate((t) => window.render(t), f / FPS);
    await page.screenshot({ path: path.join(outDir, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93 });
    if (f % 150 === 0) console.log(`frame ${f}/${b} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  console.log('DONE', a, b, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  await browser.close();
})();
