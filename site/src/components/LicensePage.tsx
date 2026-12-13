/** صفحهٔ راهنمای تهیه و فعال‌سازی لایسنس */
import { FREE_PROJECT_LIMIT, TELEGRAM_BOT_USERNAME } from '../config';
import TelegramButton from './TelegramButton';
import Reveal from './Reveal';
import { IconShield, IconKey, IconCopy, IconCheck, IconTelegram, IconArrowLeft } from './icons';

interface LicensePageProps {
  goHome: () => void;
}

const steps = [
  { n: '۱', title: 'شناسهٔ نصب را کپی کنید', text: 'در صفحهٔ قفل برنامه، شناسهٔ دستگاه یا نصب خود را پیدا کنید و با دکمهٔ کپی بردارید. این شناسه برای صدور کلید مخصوص همین نصب لازم است.', icon: IconCopy },
  { n: '۲', title: 'وارد ربات تلگرام شوید', text: 'دکمهٔ ورود به ربات را بزنید، ربات را باز کنید و شناسهٔ نصب را برای آن بفرستید. اگر دکمه، ربات را در مرورگر باز کرد، گزینهٔ Open in Telegram را انتخاب کنید.', icon: IconTelegram },
  { n: '۳', title: 'درخواست لایسنس را پیگیری کنید', text: 'درخواست شما برای بررسی به مدیر ارسال می‌شود. پس از تأیید و انجام هماهنگی پرداخت، کلید فعال‌سازی مادام‌العمر برای همان نصب صادر می‌شود.', icon: IconKey },
  { n: '۴', title: 'کلید را در برنامه فعال کنید', text: 'کلید دریافتی را کپی کنید، به برنامه برگردید و در کادر فعال‌سازی بچسبانید. برنامه کلید را بررسی و قفل را باز می‌کند.', icon: IconCheck },
];

export default function LicensePage({ goHome }: LicensePageProps) {
  return (
    <main className="min-h-screen bg-slate-50 pt-24">
      <section className="relative overflow-hidden bg-navy-950 py-16 sm:py-20">
        <div className="absolute inset-0 bg-grid-dark" aria-hidden="true" />
        <div className="absolute -top-48 start-1/3 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <button type="button" onClick={goHome} className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-300 transition hover:text-white">
            <IconArrowLeft className="h-4 w-4" /> بازگشت به صفحهٔ اصلی
          </button>
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-400/30 bg-brand-500/10 px-4 py-1.5 text-sm font-semibold text-brand-300">
              <IconKey className="h-4 w-4" /> راهنمای لایسنس
            </span>
            <h1 className="mt-5 text-3xl font-black leading-tight text-white sm:text-5xl">فعال‌سازی A-Cut 2Dpro</h1>
            <p className="mt-5 max-w-3xl text-base leading-8 text-slate-300 sm:text-lg">
              {FREE_PROJECT_LIMIT.toLocaleString('fa-IR')} پروژهٔ ذخیره‌شدهٔ اول رایگان است. برای ادامهٔ استفاده، شناسهٔ نصب را از داخل برنامه بردارید و از طریق ربات تلگرام درخواست لایسنس کنید.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className="rounded-3xl border border-brand-100 bg-white p-6 shadow-lg shadow-navy-900/5 sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><IconShield className="h-6 w-6" /></div>
              <div>
                <h2 className="text-lg font-extrabold text-navy-950">لایسنس چطور کار می‌کند؟</h2>
                <p className="mt-2 text-sm leading-7 text-slate-600">
                  کلید برای شناسهٔ نصب شما صادر می‌شود، مادام‌العمر است و به اتصال دائمی اینترنت نیاز ندارد. هر بار که می‌خواهید فعال‌سازی کنید، از همان دستگاه و همان شناسه استفاده کنید.
                </p>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal className="mt-12">
          <h2 className="text-2xl font-black text-navy-950">مراحل دریافت و فعال‌سازی</h2>
          <div className="mt-6 space-y-4">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <article key={step.n} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-50 text-brand-600"><Icon className="h-6 w-6" /></div>
                  <div>
                    <h3 className="font-extrabold text-navy-950"><span className="me-2 text-brand-600">{step.n}.</span>{step.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-slate-600">{step.text}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </Reveal>

        <Reveal className="mt-12">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-[#0d4d7c] p-7 text-center shadow-xl shadow-navy-900/15 sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-brand-300"><IconTelegram className="h-8 w-8" /></div>
            <h2 className="mt-5 text-2xl font-black text-white">آمادهٔ درخواست لایسنس هستید؟</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-300">
              ربات را باز کنید و شناسهٔ نصب را بفرستید. درخواست‌ها پس از بررسی مدیر پیگیری می‌شوند.
            </p>
            <div className="mt-6 flex justify-center">
              <TelegramButton size="lg">ورود به ربات و درخواست لایسنس</TelegramButton>
            </div>
            <p className="mt-4 text-xs text-slate-400">ربات: @{TELEGRAM_BOT_USERNAME}</p>
          </div>
        </Reveal>

        <p className="mt-8 text-center text-xs leading-6 text-slate-500">
          نکته: شناسهٔ نصب و لایسنس را فقط با ربات رسمی در میان بگذارید. پرداخت به‌صورت خودکار در سایت انجام نمی‌شود؛ برای شرایط تهیهٔ لایسنس با مدیر ربات هماهنگ کنید.
        </p>
      </section>
    </main>
  );
}
