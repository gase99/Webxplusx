# وب‌سایت A-Cut 2Dpro

سایت معرفی فارسی و راست‌چین پروژه در این پوشه ساخته شده است؛ برنامهٔ اصلی و تنظیمات ساخت آن تغییر نمی‌کنند.

## اجرای محلی

```bash
cd site
npm install
npm run dev
```

## ساخت نسخهٔ نهایی

```bash
cd site
npm run build
```

خروجی استاتیک در `site/dist/` قرار می‌گیرد. مسیر پایه برای GitHub Pages در `vite.config.ts` روی `/Webxplusx/` است.

## ربات تلگرام لایسنس

نام کاربری و URL ربات از ثابت‌های مرکزی برنامه در `../src/config/constants.ts` خوانده می‌شود. مقدار فعلی `AcutLicenseBot` نمونه است؛ پس از ساخت ربات با BotFather، `TELEGRAM_BOT_USERNAME` را به نام واقعی تغییر دهید. متن و دکمه‌های سایت نیز با همان مقدار هماهنگ می‌شوند.

## انتشار با برنامه روی GitHub Pages

Workflow موجود `.github/workflows/deploy.yml` اکنون هر دو خروجی را در یک انتشار Pages می‌سازد:

- سایت معرفی: `https://gase99.github.io/Webxplusx/`
- برنامه: `https://gase99.github.io/Webxplusx/app/`

ابتدا برنامه با base `/Webxplusx/app/` ساخته و در زیرپوشهٔ `app/` قرار می‌گیرد؛ سپس خروجی همین پوشه در ریشهٔ Pages کپی می‌شود. Workflow با push به `main` یا اجرای دستی منتشر می‌کند.
