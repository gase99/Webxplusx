// پاسخ محلی به درخواست Google Fonts برنامه: Vazirmatn + ایموجی رنگی (هر دو زیر نام Vazirmatn)
const fs = require('fs');
const EMO = '/tmp/video/fs/package';
const VAZ = '/tmp/shot/node_modules/vazirmatn/fonts/webfonts/Vazirmatn[wght].woff2';
let css = `@font-face{font-family:'Vazirmatn';font-weight:100 900;font-style:normal;src:url(https://fonts.gstatic.com/local/vazir.woff2) format('woff2');}\n`;
// ایموجی رنگی COLRv0 (Twemoji) — فقط برای محدوده‌های ایموجی
const EMOJI_RANGE = 'U+203C,U+2049,U+2122,U+2139,U+2194-21AA,U+231A-23FF,U+24C2,U+25AA-25FE,U+2600-27BF,U+2934-2935,U+2B05-2B55,U+3030,U+303D,U+3297,U+3299,U+FE0F,U+1F000-1FAFF';
css += `@font-face{font-family:'Vazirmatn';font-weight:100 900;src:url(https://fonts.gstatic.com/local/emoji/twemoji.woff2) format('woff2');unicode-range:${EMOJI_RANGE};}\n`;
module.exports = function handleFonts(req) {
  const url = req.url();
  if (url.startsWith('https://fonts.googleapis.com/')) {
    return req.respond({ status: 200, contentType: 'text/css', headers: { 'access-control-allow-origin': '*' }, body: css }), true;
  }
  if (url === 'https://fonts.gstatic.com/local/vazir.woff2') {
    return req.respond({ status: 200, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(VAZ) }), true;
  }
  const m = url.match(/^https:\/\/fonts\.gstatic\.com\/local\/emoji\/(.+)$/);
  if (m) {
    return req.respond({ status: 200, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync('/tmp/video/tw/package/twemoji.woff2') }), true;
  }
  if (/googleapis|gstatic/.test(url)) return req.abort(), true;
  return false;
};
module.exports.css = css;
