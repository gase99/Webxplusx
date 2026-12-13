/** روند سادهٔ کار با اپ */
import Reveal from './Reveal';
import { IconCheck, IconScissors, IconGrid, IconDownload } from './icons';

const steps = [
  { icon: IconCheck, number: '۰۱', title: 'قطعات و ورق‌ها را وارد کنید', text: 'ابعاد، تعداد و مشخصات قطعات و همین‌طور ابعاد ورق خام را ثبت کنید.' },
  { icon: IconScissors, number: '۰۲', title: 'چیدمان را محاسبه کنید', text: 'تنظیمات برش را انتخاب کنید و از برنامه بخواهید چیدمان مناسب را پیدا کند.' },
  { icon: IconGrid, number: '۰۳', title: 'نقشه و نتیجه را بررسی کنید', text: 'نقشهٔ هر ورق، ترتیب برش و خلاصهٔ مصرف را قبل از اجرا ببینید.' },
  { icon: IconDownload, number: '۰۴', title: 'خروجی بگیرید و اجرا کنید', text: 'نقشه و فهرست موردنیاز کارگاه را چاپ یا ذخیره کنید؛ برای CNC فایل DXF بگیرید.' },
];

export default function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 bg-slate-50 py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold text-brand-600">چهار گام تا نقشهٔ برش</span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black text-navy-950">از سفارش تا اجرا، مرحله‌به‌مرحله</h2>
          <p className="mt-4 text-base leading-8 text-slate-600">روند کار را ساده نگه داشتیم تا سریع‌تر از ورود قطعات به نقشهٔ آمادهٔ کارگاه برسید.</p>
        </Reveal>
        <div className="relative mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute top-8 right-[12%] left-[12%] hidden h-px bg-gradient-to-l from-transparent via-brand-300 to-transparent lg:block" aria-hidden="true" />
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <Reveal key={step.number} delay={index * 90}>
                <article className="relative h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-brand-500 to-blue-700 text-white shadow-lg shadow-brand-700/20">
                    <Icon className="h-7 w-7" />
                  </div>
                  <span className="absolute top-6 end-6 text-3xl font-black text-slate-100">{step.number}</span>
                  <h3 className="mt-5 text-lg font-extrabold text-navy-950">{step.title}</h3>
                  <p className="mt-2.5 text-sm leading-7 text-slate-600">{step.text}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
