/**
 * تنظیمات وب‌سایت معرفی A-Cut 2Dpro
 * ===================================
 * نام کاربری ربات تلگرام و تعداد پروژهٔ رایگان از فایل مرکزی برنامه
 * (`src/config/constants.ts`) خوانده می‌شود تا در همهٔ نسخه‌ها یکسان بماند.
 * ⚠️ بعد از ساخت ربات با @BotFather، نام واقعی ربات را در همان فایل
 * (TELEGRAM_BOT_USERNAME) وارد کنید؛ سایت و برنامه هر دو همان را نشان می‌دهند.
 */
import { FREE_PROJECT_LIMIT, TELEGRAM_BOT_URL, TELEGRAM_BOT_USERNAME } from '../../src/config/constants';

/** آدرس برنامه — روی GitHub Pages زیر مسیر app/ منتشر می‌شود */
export const APP_URL = import.meta.env.DEV
  ? 'https://gase99.github.io/Webxplusx/'
  : `${import.meta.env.BASE_URL}app/`;

/** لینک ربات تلگرام صدور لایسنس */
export { TELEGRAM_BOT_URL, TELEGRAM_BOT_USERNAME };

/** تعداد پروژهٔ رایگان قبل از نیاز به لایسنس */
export { FREE_PROJECT_LIMIT };

/** لینک مخزن گیت‌هاب */
export const REPO_URL = 'https://github.com/gase99/Webxplusx';

/** لینک دانلود نسخهٔ اندروید (APK) — بیلد خودکار GitHub Actions */
export const ANDROID_URL = `${REPO_URL}/actions/workflows/build-android.yml`;

/** لینک دانلود نسخهٔ ویندوز (EXE) — بیلد خودکار GitHub Actions */
export const WINDOWS_URL = `${REPO_URL}/actions/workflows/windows-exe.yml`;

/** مسیر تصاویر محیط برنامه (داخل public) */
export const SCREENSHOT = (name: string) => `${import.meta.env.BASE_URL}screenshots/${name}`;

/** مسیر لوگو */
export const LOGO_URL = `${import.meta.env.BASE_URL}logo.svg`;
