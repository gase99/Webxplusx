/** پرسش‌های متداول دربارهٔ برنامه و لایسنس */
import { useState } from 'react';
import Reveal from './Reveal';
import { IconChevronDown } from './icons';
import { FREE_PROJECT_LIMIT } from '../config';

const questions = [
  {
    q: 'A-Cut 2Dpro برای چه کسانی مناسب است؟',
    a: 'برای کارگاه‌ها و افرادی که با برش دوبعدی ورق کار می‌کنند؛ از جمله چوب و MDF، شیشه و ورق‌های فلزی. ابعاد و تنظیمات پروژه را مطابق جنس و روش کار خود وارد کنید.',
  },
  {
    q: 'آیا برنامه به اینترنت نیاز دارد؟',
    a: 'برای بارگیری اولیهٔ نسخهٔ وب به اینترنت نیاز دارید. پس از آن برنامه برای کارهای معمول و دسترسی به داده‌های ذخیره‌شده به اتصال دائمی نیاز ندارد. درخواست لایسنس و دریافت کلید از طریق تلگرام انجام می‌شود.',
  },
  {
    q: `چند پروژه رایگان است؟`,
    a: `ذخیرهٔ ${FREE_PROJECT_LIMIT.toLocaleString('fa-IR')} پروژهٔ اول رایگان است. پس از رسیدن به این سقف، برای ذخیرهٔ پروژه‌های بیشتر باید لایسنس فعال کنید.`,
  },
  {
    q: 'لایسنس روی چند دستگاه کار می‌کند؟',
    a: 'کلید به شناسهٔ همان نصب/دستگاه وابسته است. برای نصب روی دستگاه دیگر، شناسهٔ همان نصب را به ربات بدهید تا راهنمایی شوید.',
  },
  {
    q: 'چطور از برش‌ها خروجی بگیرم؟',
    a: 'پس از محاسبهٔ چیدمان، نقشه و گزارش را در برنامه بررسی کنید. بسته به بخش و روش کار می‌توانید آن را چاپ یا ذخیره کنید و برای CNC از خروجی DXF استفاده کنید.',
  },
];

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="scroll-mt-24 bg-white py-24 sm:py-28">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <span className="text-sm font-bold text-brand-600">پاسخ پرسش‌های رایج</span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black text-navy-950">سوالات متداول</h2>
        </Reveal>
        <div className="mt-10 space-y-3">
          {questions.map((item, index) => {
            const expanded = open === index;
            return (
              <Reveal key={item.q} delay={index * 45}>
                <article className={`overflow-hidden rounded-2xl border transition-colors ${expanded ? 'border-brand-200 bg-brand-50/40' : 'border-slate-200 bg-white'}`}>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between gap-4 px-5 py-5 text-start sm:px-6"
                    onClick={() => setOpen(expanded ? null : index)}
                    aria-expanded={expanded}
                  >
                    <span className="font-bold text-navy-950">{item.q}</span>
                    <IconChevronDown className={`h-5 w-5 shrink-0 text-brand-600 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                  </button>
                  <div className={`faq-answer ${expanded ? 'open' : ''}`}>
                    <div>
                      <p className="px-5 pb-5 text-sm leading-7 text-slate-600 sm:px-6">{item.a}</p>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
