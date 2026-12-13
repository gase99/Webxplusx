/** بخش آغازین صفحهٔ اصلی — معرفی برنامه با اسکرین‌شات واقعی */
import { APP_URL, SCREENSHOT, FREE_PROJECT_LIMIT } from '../config';
import { IconBolt, IconWifiOff, IconShield, IconArrowLeft } from './icons';
import TelegramButton from './TelegramButton';

interface HeroProps {
  goLicense: () => void;
}

export default function Hero({ goLicense }: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-navy-950">
      {/* پس‌زمینه */}
      <div className="absolute inset-0 bg-grid-dark" aria-hidden="true" />
      <div
        className="absolute -top-40 start-1/4 w-[520px] h-[520px] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, #0ea5e9 0%, transparent 65%)' }}
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-52 end-0 w-[460px] h-[460px] rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #16407a 0%, transparent 65%)' }}
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-32 pb-20 lg:pt-40 lg:pb-28">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          {/* متن معرفی */}
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/40 bg-brand-500/10 px-4 py-1.5 text-xs font-semibold text-brand-400">
              <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
              وب · اندروید · ویندوز — فارسی و آفلاین
            </span>

            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-[3.4rem] font-black leading-[1.25] text-white">
              ورق را کامل ببر،
              <br />
              <span className="bg-gradient-to-l from-brand-400 via-sky-300 to-cyan-300 bg-clip-text text-transparent">
                پرت را به حداقل برسان.
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg leading-9 text-slate-300 max-w-xl">
              <strong className="text-white font-bold">A-Cut 2Dpro</strong> بهینه‌ساز هوشمند برش دوبعدی ورق
              برای کارگاه‌های چوب، MDF، شیشه و فلز است. قطعات را وارد کنید؛ برنامه با الگوریتم
              گیلوتینی آن‌ها را با کمترین پرت روی ورق می‌چیند و نقشهٔ برش قابل‌اجرا در کارگاه،
              لیست قطعات، لیبل و فایل DXF برای CNC آماده می‌کند.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <a
                href={APP_URL}
                className="group inline-flex items-center gap-2.5 rounded-2xl bg-brand-600 px-7 py-4 text-base font-bold text-white shadow-xl shadow-brand-600/30 transition-all hover:-translate-y-0.5 hover:bg-brand-500 hover:shadow-brand-500/40"
              >
                شروع رایگان — ورود به برنامه
                <IconArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
              </a>
              <TelegramButton size="lg" />
            </div>

            <p className="mt-4 text-sm text-slate-400">
              {FREE_PROJECT_LIMIT.toLocaleString('fa-IR')} پروژهٔ اول رایگان است؛ بعد از آن با لایسنس مادام‌العمر ادامه می‌دهید.
              <button type="button" onClick={goLicense} className="text-brand-400 font-semibold hover:underline underline-offset-4">
                راهنمای دریافت لایسنس
              </button>
            </p>

            {/* نشان‌های اعتماد */}
            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-slate-300">
              <li className="inline-flex items-center gap-2">
                <IconWifiOff className="w-5 h-5 text-brand-400" />
                کار آفلاین، بدون اینترنت
              </li>
              <li className="inline-flex items-center gap-2">
                <IconBolt className="w-5 h-5 text-brand-400" />
                بدون نصب، در مرورگر
              </li>
              <li className="inline-flex items-center gap-2">
                <IconShield className="w-5 h-5 text-brand-400" />
                داده‌ها فقط روی دستگاه شما
              </li>
            </ul>
          </div>

          {/* اسکرین‌شات برنامه */}
          <div className="relative animate-fade-up" style={{ animationDelay: '150ms' }}>
            <div className="browser-frame relative z-10">
              <div className="browser-bar" aria-hidden="true">
                <span className="browser-dot bg-red-400" />
                <span className="browser-dot bg-amber-400" />
                <span className="browser-dot bg-emerald-400" />
                <span className="browser-url">gase99.github.io/Webxplusx/app/</span>
              </div>
              <img
                src={SCREENSHOT('dashboard.png')}
                alt="محیط داشبورد فارسی برنامهٔ A-Cut 2Dpro"
                className="w-full block"
                loading="eager"
              />
            </div>

            {/* چیپ‌های شناور */}
            <div
              className="absolute -top-5 -end-3 sm:-end-6 z-20 animate-float rounded-2xl bg-white/95 backdrop-blur px-4 py-3 shadow-xl shadow-black/25"
              aria-hidden="true"
            >
              <p className="text-[11px] text-slate-500 font-medium">بهره‌وری ورق</p>
              <p className="text-lg font-black text-navy-900">تا ۹۵٪+</p>
            </div>
            <div
              className="absolute -bottom-6 start-2 sm:-start-4 z-20 animate-float-slow rounded-2xl bg-white/95 backdrop-blur px-4 py-3 shadow-xl shadow-black/25"
              aria-hidden="true"
            >
              <p className="text-[11px] text-slate-500 font-medium">خروجی</p>
              <p className="text-lg font-black text-navy-900">DXF · PDF · لیبل</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
