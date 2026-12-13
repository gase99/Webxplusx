/** گالری تصاویر واقعی برنامه */
import { useState } from 'react';
import { SCREENSHOT } from '../config';
import Reveal from './Reveal';

const screens = [
  { id: 'dashboard', title: 'داشبورد و شروع پروژه', description: 'نگاهی سریع به وضعیت کار و ابزارهای اصلی', file: 'dashboard.png' },
  { id: 'parts', title: 'فهرست قطعات و ورق‌ها', description: 'تعریف ابعاد، تعداد و مشخصات سفارش', file: 'parts.png' },
  { id: 'map', title: 'نقشهٔ چیدمان برش', description: 'مشاهدهٔ چیدمان قطعات روی ورق', file: 'map.png' },
  { id: 'results', title: 'نتایج و گزارش برش', description: 'بررسی ورق‌ها و خروجی‌های آماده', file: 'results.png' },
];

export default function Showcase() {
  const [active, setActive] = useState(screens[0]);
  return (
    <section id="showcase" className="scroll-mt-24 overflow-hidden bg-navy-950 py-24 sm:py-28">
      <div className="absolute" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold text-brand-400">محیط برنامه</span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-black text-white">ساده، فارسی و آمادهٔ کارگاه</h2>
          <p className="mt-4 text-base leading-8 text-slate-300">پیش از شروع، بخش‌های مختلف A-Cut 2Dpro را در تصاویر واقعی برنامه ببینید.</p>
        </Reveal>

        <Reveal className="mt-12">
          <div className="browser-frame mx-auto max-w-5xl">
            <div className="browser-bar">
              <span className="browser-dot bg-red-400" />
              <span className="browser-dot bg-amber-400" />
              <span className="browser-dot bg-emerald-400" />
              <span className="browser-url">A-Cut 2Dpro · {active.title}</span>
            </div>
            <img
              key={active.file}
              src={SCREENSHOT(active.file)}
              alt={`تصویر بخش ${active.title} در برنامهٔ A-Cut 2Dpro`}
              className="block w-full"
              loading="lazy"
            />
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {screens.map((screen) => (
              <button
                type="button"
                key={screen.id}
                onClick={() => setActive(screen)}
                aria-pressed={active.id === screen.id}
                className={`rounded-2xl border p-4 text-start transition-all duration-200 ${
                  active.id === screen.id
                    ? 'border-brand-400/60 bg-brand-500/15 shadow-lg shadow-brand-900/20'
                    : 'border-white/10 bg-white/[0.035] hover:border-white/25 hover:bg-white/[0.07]'
                }`}
              >
                <span className={`block text-sm font-bold ${active.id === screen.id ? 'text-brand-300' : 'text-white'}`}>{screen.title}</span>
                <span className="mt-1 block text-xs leading-5 text-slate-400">{screen.description}</span>
              </button>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
