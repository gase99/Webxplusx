/** پانوشت سایت */
import { APP_URL, LOGO_URL, REPO_URL } from '../config';
import { IconTelegram, IconExternal } from './icons';
import TelegramButton from './TelegramButton';

interface FooterProps {
  goLicense: () => void;
}

export default function Footer({ goLicense }: FooterProps) {
  return (
    <footer className="bg-navy-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid gap-10 md:grid-cols-3">
          {/* معرفی */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <img src={LOGO_URL} alt="لوگوی A-Cut 2Dpro" className="w-10 h-10 rounded-xl bg-white p-1" />
              <span className="text-white font-extrabold text-lg">
                A-Cut <span className="text-brand-400">2Dpro</span>
              </span>
            </div>
            <p className="text-sm leading-7 text-slate-400">
              بهینه‌ساز هوشمند برش دوبعدی ورق برای کارگاه‌های چوب، MDF، شیشه و فلز؛
              از ورود قطعات تا نقشهٔ برش، لیبل کارگاهی و فایل DXF — فارسی، آفلاین و بدون نصب.
            </p>
          </div>

          {/* لینک‌های سریع */}
          <nav aria-label="لینک‌های پانوشت">
            <h3 className="text-white font-bold mb-4">دسترسی سریع</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href={APP_URL} className="hover:text-brand-400 transition-colors inline-flex items-center gap-1.5">
                  ورود به برنامهٔ وب
                  <IconExternal className="w-3.5 h-3.5" />
                </a>
              </li>
              <li>
                <button type="button" onClick={goLicense} className="hover:text-brand-400 transition-colors">
                  دریافت لایسنس فعال‌سازی
                </button>
              </li>
              <li>
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:text-brand-400 transition-colors inline-flex items-center gap-1.5">
                  مخزن گیت‌هاب پروژه
                  <IconExternal className="w-3.5 h-3.5" />
                </a>
              </li>
            </ul>
          </nav>

          {/* پشتیبانی */}
          <div>
            <h3 className="text-white font-bold mb-4">پشتیبانی و لایسنس</h3>
            <p className="text-sm leading-7 text-slate-400 mb-4">
              صدور لایسنس و پشتیبانی از طریق ربات تلگرام انجام می‌شود.
              روی دکمهٔ زیر بزنید تا مستقیم وارد ربات شوید.
            </p>
            <TelegramButton size="md" />
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear().toLocaleString('fa-IR')} A-Cut 2Dpro — تمامی حقوق محفوظ است.</p>
          <p className="inline-flex items-center gap-1.5">
            <IconTelegram className="w-4 h-4 text-telegram" />
            لایسنس مادام‌العمر، آفلاین و مخصوص هر نصب
          </p>
        </div>
      </div>
    </footer>
  );
}
