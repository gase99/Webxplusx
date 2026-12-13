/** فراخوان نهایی برای شروع استفاده از برنامه */
import { APP_URL } from '../config';
import TelegramButton from './TelegramButton';
import Reveal from './Reveal';
import { IconArrowLeft } from './icons';

interface FinalCTAProps { goLicense: () => void }

export default function FinalCTA({ goLicense }: FinalCTAProps) {
  return (
    <section className="bg-slate-50 px-4 py-20 sm:px-6 lg:px-8">
      <Reveal className="mx-auto max-w-6xl">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-l from-navy-900 via-navy-800 to-[#075985] px-6 py-12 text-center shadow-2xl shadow-navy-900/15 sm:px-12 sm:py-16">
          <div className="absolute inset-0 bg-grid-dark opacity-70" aria-hidden="true" />
          <div className="absolute -top-28 start-0 h-72 w-72 rounded-full bg-brand-400/20 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <h2 className="text-3xl font-black text-white sm:text-4xl">برش دقیق‌تر را از همین امروز شروع کنید</h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-slate-300">
              A-Cut 2Dpro را باز کنید، پروژهٔ اول‌تان را بسازید و چیدمان قطعات را ببینید. برای ادامهٔ استفاده، راهنمای لایسنس همیشه در دسترس شماست.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a href={APP_URL} className="group inline-flex items-center gap-2 rounded-2xl bg-brand-500 px-7 py-4 font-bold text-white shadow-lg shadow-brand-900/30 transition hover:-translate-y-0.5 hover:bg-brand-400">
                ورود به برنامه <IconArrowLeft className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
              </a>
              <TelegramButton size="lg" />
            </div>
            <button type="button" onClick={goLicense} className="mt-5 text-sm font-semibold text-brand-300 underline-offset-4 hover:underline">
              مطالعهٔ مراحل تهیه و فعال‌سازی لایسنس
            </button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
