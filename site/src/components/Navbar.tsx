/** نوار بالای سایت — ثابت، شیشه‌ای و واکنش‌گرا */
import { useEffect, useState } from 'react';
import { APP_URL, LOGO_URL } from '../config';
import { IconMenu, IconX, IconKey } from './icons';
import TelegramButton from './TelegramButton';

interface NavbarProps {
  /** صفحهٔ جاری: 'home' یا 'license' */
  page: 'home' | 'license';
  /** رفتن به صفحهٔ اصلی */
  goHome: () => void;
  /** رفتن به صفحهٔ لایسنس */
  goLicense: () => void;
}

export default function Navbar({ page, goHome, goLicense }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /** اسکرول نرم به بخش‌های صفحهٔ اصلی */
  const scrollTo = (id: string) => {
    setMenuOpen(false);
    if (page !== 'home') {
      goHome();
      // بعد از رندر صفحهٔ اصلی اسکرول می‌کنیم
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openLicense = () => {
    setMenuOpen(false);
    goLicense();
  };

  const linkClass = (active: boolean) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      active ? 'text-brand-400' : 'text-slate-300 hover:text-white hover:bg-white/5'
    }`;

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-navy-950/85 backdrop-blur-xl shadow-lg shadow-black/20 border-b border-white/5'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* لوگو */}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              goHome();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 shrink-0"
            aria-label="A-Cut 2Dpro — صفحهٔ اصلی"
          >
            <img src={LOGO_URL} alt="لوگوی A-Cut 2Dpro" className="w-9 h-9 rounded-xl bg-white p-1" />
            <span className="text-white font-extrabold text-lg tracking-tight">
              A-Cut <span className="text-brand-400">2Dpro</span>
            </span>
          </button>

          {/* لینک‌های دسکتاپ */}
          <nav className="hidden md:flex items-center gap-1" aria-label="ناوبری اصلی">
            <button type="button" className={linkClass(false)} onClick={() => scrollTo('features')}>
              قابلیت‌ها
            </button>
            <button type="button" className={linkClass(false)} onClick={() => scrollTo('showcase')}>
              تصاویر برنامه
            </button>
            <button type="button" className={linkClass(false)} onClick={() => scrollTo('how')}>
              نحوهٔ کار
            </button>
            <button type="button" className={linkClass(false)} onClick={() => scrollTo('faq')}>
              سوالات متداول
            </button>
            <button
              type="button"
              className={`${linkClass(page === 'license')} inline-flex items-center gap-1.5`}
              onClick={openLicense}
            >
              <IconKey className="w-4 h-4" />
              دریافت لایسنس
            </button>
          </nav>

          {/* دکمه‌های سمت چپ */}
          <div className="hidden md:flex items-center gap-2.5">
            <a
              href={APP_URL}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-600/30 transition-all hover:-translate-y-0.5 hover:bg-brand-500"
            >
              ورود به برنامه
            </a>
            <TelegramButton size="md" />
          </div>

          {/* دکمهٔ منوی موبایل */}
          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-white hover:bg-white/10"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'بستن منو' : 'باز کردن منو'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <IconX className="w-6 h-6" /> : <IconMenu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* منوی موبایل */}
      {menuOpen && (
        <div className="md:hidden border-t border-white/10 bg-navy-950/95 backdrop-blur-xl animate-fade-up">
          <nav className="px-4 py-4 flex flex-col gap-1" aria-label="ناوبری موبایل">
            <button type="button" className="text-start px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/5" onClick={() => scrollTo('features')}>
              قابلیت‌ها
            </button>
            <button type="button" className="text-start px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/5" onClick={() => scrollTo('showcase')}>
              تصاویر برنامه
            </button>
            <button type="button" className="text-start px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/5" onClick={() => scrollTo('how')}>
              نحوهٔ کار
            </button>
            <button type="button" className="text-start px-3 py-2.5 rounded-lg text-slate-200 hover:bg-white/5" onClick={() => scrollTo('faq')}>
              سوالات متداول
            </button>
            <button type="button" className="text-start px-3 py-2.5 rounded-lg text-brand-400 hover:bg-white/5 inline-flex items-center gap-2" onClick={openLicense}>
              <IconKey className="w-4 h-4" />
              دریافت لایسنس
            </button>
            <div className="mt-3 flex flex-col gap-2">
              <a
                href={APP_URL}
                className="inline-flex items-center justify-center rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white"
              >
                ورود به برنامه
              </a>
              <TelegramButton size="md" className="w-full" />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
