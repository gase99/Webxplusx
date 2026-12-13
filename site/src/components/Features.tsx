/** کارت‌های معرفی قابلیت‌های برنامه */
import Reveal from './Reveal';
import { IconScissors, IconGrid, IconTag, IconFile, IconWifiOff, IconDevices, IconChart, IconRuler } from './icons';

const features = [
  {
    icon: IconScissors,
    title: 'چیدمان هوشمند گیلوتینی',
    text: 'قطعات روی ورق به شکل برش‌های مرحله‌ای و کارگاهی چیده می‌شوند؛ با امکان انتخاب چرخش و فاصلهٔ برش برای استفادهٔ بهتر از هر ورق.',
    color: 'from-sky-500 to-blue-600',
  },
  {
    icon: IconGrid,
    title: 'نقشهٔ برش قابل‌اجرا',
    text: 'نمای واضح هر ورق، ترتیب برش‌ها و ابعاد قطعات را ببینید و نقشه را برای برش در کارگاه چاپ یا ذخیره کنید.',
    color: 'from-violet-500 to-indigo-600',
  },
  {
    icon: IconTag,
    title: 'لیبل و مشخصات قطعات',
    text: 'برای هر قطعه اطلاعاتی مثل نام، تعداد، ابعاد و توضیحات ثبت کنید؛ خروجی لیبل به مرتب‌سازی و تحویل سفارش کمک می‌کند.',
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: IconFile,
    title: 'خروجی DXF برای CNC',
    text: 'نقشهٔ چیدمان را در قالب DXF خروجی بگیرید و برای ادامهٔ کار به نرم‌افزار یا دستگاه CNC منتقل کنید.',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: IconRuler,
    title: 'تنظیمات متناسب با کارگاه',
    text: 'ابعاد ورق و قطعات، لبه‌چسبانی، شیار، جهت بافت و فاصلهٔ تیغه را متناسب با نیاز سفارش تنظیم کنید.',
    color: 'from-rose-500 to-pink-600',
  },
  {
    icon: IconChart,
    title: 'گزارش مصرف و پرت',
    text: 'پیش از شروع برش، تعداد ورق موردنیاز و میزان استفاده از هر ورق را بررسی کنید تا تصمیم‌گیری برای سفارش ساده‌تر شود.',
    color: 'from-cyan-500 to-sky-600',
  },
  {
    icon: IconWifiOff,
    title: 'آفلاین و ذخیرهٔ محلی',
    text: 'پس از باز شدن برنامه، پروژه‌ها روی دستگاه شما ذخیره می‌شوند و برای کار روزمره نیازی به اتصال مداوم اینترنت ندارید.',
    color: 'from-blue-600 to-navy-800',
  },
  {
    icon: IconDevices,
    title: 'وب، اندروید و ویندوز',
    text: 'از مرورگر وارد شوید یا نسخهٔ سازگار با دستگاه‌تان را دریافت کنید؛ رابط فارسی روی نمایشگرهای مختلف در دسترس است.',
    color: 'from-fuchsia-500 to-purple-600',
  },
];

export default function Features() {
  return (
    <section id="features" className="scroll-mt-24 py-24 sm:py-28 bg-white bg-grid-light">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold text-brand-600">همه‌چیز برای برش دقیق‌تر</span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black text-navy-950">از فهرست قطعات تا نقشهٔ برش</h2>
          <p className="mt-4 text-base leading-8 text-slate-600">
            ابزارهای کاربردی برای اینکه سفارش را شفاف آماده کنید، پرت ورق را ببینید و خروجی موردنیاز کارگاه را داشته باشید.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Reveal key={feature.title} delay={(index % 4) * 70}>
                <article className="group h-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-xl hover:shadow-navy-900/5">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${feature.color} text-white shadow-lg shadow-slate-900/10 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold text-navy-950">{feature.title}</h3>
                  <p className="mt-2.5 text-sm leading-7 text-slate-600">{feature.text}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
