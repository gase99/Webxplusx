// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * تست رابط کاربری (بدون مرورگر واقعی):
 *  - منوی کناری (Sidebar) با چهار صفحه و حالت فعال درست کار می‌کند
 *  - تنظیمات ورق/تیغه/نوار و دکمهٔ محاسبه در منوی کناری‌اند
 *  - جابه‌جایی بین صفحه‌ها وضعیت (قطعات وارد‌شده) را از بین نمی‌برد
 *  - دکمهٔ بازگشت (history) از صفحهٔ داخلی به صفحهٔ قطعات برمی‌گردد
 */

// IndexedDB در jsdom موجود نیست ⇒ دیتابیس و مهاجرت را خنثی می‌کنیم
vi.mock('../db/database', () => ({
  listProjects: async () => [],
  migrateLegacyProjects: async () => 0,
  putProject: async () => 'ok',
  deleteProject: async () => {},
  estimateStorage: async () => null,
  isDatabaseSupported: () => false,
  classifyDbError: (error: unknown) => error,
  DbError: class DbError extends Error {},
  DB_ERROR_MESSAGES: {},
}));

const flush = async (times = 4) => {
  for (let i = 0; i < times; i++) {
    await act(async () => {
      await Promise.resolve();
    });
  }
};

let container: HTMLDivElement;
let root: Root;

async function mountApp() {
  const { default: App } = await import('../App');
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(<App />);
  });
  await flush();
}

const text = () => container.textContent ?? '';

/** دکمهٔ صفحه در منوی کناری بر اساس data-tab */
const tabButton = (tab: string) => container.querySelector<HTMLButtonElement>(`.sidebar [data-tab="${tab}"]`);

const sidebar = () => container.querySelector<HTMLElement>('aside.sidebar');

beforeEach(async () => {
  localStorage.clear();
  window.history.replaceState(null, '', '#/parts');
  document.documentElement.classList.remove('dark');
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  await mountApp();
});

afterEach(() => {
  if (root) act(() => root.unmount());
  container?.remove();
  vi.restoreAllMocks();
});

describe('پوستهٔ سایدباری — منوی کناری و صفحه‌ها', () => {
  it('منوی کناری با لوگو، چهار صفحه و بدون نوار پایین رندر می‌شود', () => {
    expect(sidebar()).not.toBeNull();
    expect(container.querySelector('nav.bottom-nav')).toBeNull();
    // لوگوی برند جدید
    expect(sidebar()?.querySelector('svg[aria-label="A-Cut 2Dpro"]')).not.toBeNull();
    for (const tab of ['parts', 'map', 'results', 'more']) {
      expect(tabButton(tab)).not.toBeNull();
    }
    // هیچ سربرگ سراسری (banner) وجود ندارد
    const banners = Array.from(container.querySelectorAll('header')).filter(
      (element) => element.getAttribute('role') === 'banner',
    );
    expect(banners).toHaveLength(0);
  });

  it('برنامه با صفحهٔ ثبت قطعات بالا می‌آید و صفحهٔ فعال علامت خورده است', () => {
    expect(tabButton('parts')?.getAttribute('aria-current')).toBe('page');
    expect(tabButton('map')?.getAttribute('aria-current')).toBeNull();
    expect(container.querySelector('.app-topbar h1')?.textContent).toBe('ثبت قطعات');
    // جدول ورود قطعات همان جدول قبلی است
    expect(container.querySelectorAll('main input[type="text"]').length).toBeGreaterThan(0);
  });

  it('پیوند قدیمی داشبورد به صفحهٔ قطعات می‌رود', async () => {
    act(() => root.unmount());
    container.remove();
    window.history.replaceState(null, '', '#/dashboard');
    await mountApp();
    expect(tabButton('parts')?.getAttribute('aria-current')).toBe('page');
  });

  it('تنظیمات ورق در منوی کناری است و تغییر آن در نوار عنوان دیده می‌شود', async () => {
    const preset = Array.from(sidebar()!.querySelectorAll<HTMLButtonElement>('.sb-chip')).find((el) =>
      el.textContent?.includes('۲۴۴۰'),
    );
    expect(preset).toBeTruthy();
    await act(async () => preset!.click());
    await flush();
    expect(preset!.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.app-topbar-stats')?.textContent).toContain('۲۴۴۰×۱۲۲۰');
  });

  it('ناحیهٔ محتوا صفحهٔ فعال را در data-page اعلام می‌کند (قلاب CSS فشرده‌سازی موبایل)', async () => {
    const main = () => container.querySelector<HTMLElement>('main#main-content');
    // صفحهٔ «ثبت قطعات» محافظت‌شده است و CSS موبایل آن را با همین مقدار مستثنا می‌کند
    expect(main()?.dataset.page).toBe('parts');
    for (const tab of ['map', 'results', 'more', 'parts']) {
      await act(async () => tabButton(tab)?.click());
      await flush();
      expect(main()?.dataset.page).toBe(tab);
    }
  });

  it('جابه‌جایی بین صفحه‌ها داده را از بین نمی‌برد', async () => {
    const before = container.querySelectorAll('main input[type="text"]').length;
    await act(async () => tabButton('map')?.click());
    await flush();
    expect(tabButton('map')?.getAttribute('aria-current')).toBe('page');
    expect(text()).toContain('نقشهٔ برش');
    await act(async () => tabButton('parts')?.click());
    await flush();
    expect(container.querySelectorAll('main input[type="text"]').length).toBe(before);
  });

  it('دکمهٔ بازگشت (history) از صفحهٔ داخلی به صفحهٔ قطعات برمی‌گردد', async () => {
    await act(async () => tabButton('results')?.click());
    await flush();
    expect(window.location.hash).toBe('#/results');
    expect(tabButton('results')?.getAttribute('aria-current')).toBe('page');

    await act(async () => {
      window.history.replaceState({ tab: 'parts' }, '', '#/parts');
      window.dispatchEvent(new PopStateEvent('popstate', { state: { tab: 'parts' } }));
    });
    await flush();
    expect(tabButton('parts')?.getAttribute('aria-current')).toBe('page');
  });

  it('صفحهٔ «راهنما و تنظیمات» تنظیمات الگوریتم، ابزارهای تشخیصی و راهنما را دارد', async () => {
    await act(async () => tabButton('more')?.click());
    await flush();
    const pageText = container.querySelector('main')?.textContent ?? '';
    expect(pageText).toContain('روش چیدمان را انتخاب کنید');
    for (const name of ['گیلوتینی', 'MaxRects', 'Skyline', 'Shelf', 'بهینه‌ساز']) {
      expect(pageText).toContain(name);
    }
    expect(pageText).toContain('گزارش رخدادها');
    expect(pageText).toContain('جریان ورود سریع');
  });

  it('انتخاب الگوریتم از منوی کناری در localStorage ذخیره می‌شود', async () => {
    const algoSection = sidebar()!.querySelector<HTMLButtonElement>('[data-section="algo"]');
    await act(async () => algoSection!.click());
    await flush();
    const skylineButton = Array.from(sidebar()!.querySelectorAll('[role="radio"]')).find((el) =>
      el.textContent?.includes('Skyline'),
    );
    expect(skylineButton).toBeTruthy();
    await act(async () => (skylineButton as HTMLElement).click());
    await flush();
    const stored = JSON.parse(localStorage.getItem('acut_packing_settings') ?? '{}');
    expect(stored.selection.id).toBe('skyline');
  });

  it('محاسبه از منوی کناری انجام می‌شود و نتیجه در صفحه‌های نقشه/خروجی می‌ماند', async () => {
    const runButton = sidebar()!.querySelector<HTMLButtonElement>('.sidebar-calc-btn');
    expect(runButton).toBeTruthy();

    await act(async () => runButton!.click());
    await flush(8);

    // بعد از محاسبه به نقشه می‌رود و پیام «هنوز محاسبه نشده» نیست
    expect(tabButton('map')?.getAttribute('aria-current')).toBe('page');
    expect(text()).not.toContain('هنوز چیدمانی');

    await act(async () => tabButton('results')?.click());
    await flush();
    const resultsText = text();
    await act(async () => tabButton('map')?.click());
    await flush();
    expect(text().length).toBeGreaterThan(200);
    expect(resultsText.length).toBeGreaterThan(200);
  });

  it('deep link با hash کار می‌کند (رفرش صفحه ناوبری را نمی‌شکند)', async () => {
    act(() => root.unmount());
    container.remove();
    window.history.replaceState(null, '', '#/map');
    await mountApp();
    expect(tabButton('map')?.getAttribute('aria-current')).toBe('page');
    expect(text()).toContain('نقشهٔ برش');
  });

  it('منوی کناری جمع می‌شود و وضعیت آن ذخیره می‌شود', async () => {
    const collapse = sidebar()!.querySelector<HTMLButtonElement>('.sidebar-collapse-btn');
    await act(async () => collapse!.click());
    await flush();
    expect(sidebar()?.classList.contains('is-collapsed')).toBe(true);
    expect(localStorage.getItem('acut_sidebar_collapsed')).toBe('1');
  });

  it('کشوی موبایل با دکمهٔ منو باز و با پس‌زمینه بسته می‌شود', async () => {
    const menu = container.querySelector<HTMLButtonElement>('.app-topbar-menu');
    await act(async () => menu!.click());
    await flush();
    expect(sidebar()?.classList.contains('is-open')).toBe(true);
    const scrim = container.querySelector<HTMLElement>('.sidebar-scrim');
    await act(async () => scrim!.click());
    await flush();
    expect(sidebar()?.classList.contains('is-open')).toBe(false);
  });
});
