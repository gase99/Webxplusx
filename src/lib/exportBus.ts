/**
 * A-Cut 2Dpro — صف درخواست خروجی از سایدبار
 * =========================================
 * دکمه‌های «دریافت خروجی» در سایدبار خودشان سند چاپی نمی‌سازند (طرح چاپ و
 * منطق آن فقط در `LayoutPanel` صفحهٔ خروجی‌ها است و دست‌نخورده می‌ماند).
 * سایدبار درخواست را اینجا ثبت می‌کند و به صفحهٔ خروجی‌ها می‌رود؛ همان صفحه
 * پس از نصب‌شدن درخواست را برمی‌دارد و دقیقاً همان دکمهٔ قبلی را اجرا می‌کند.
 */
export type ExportKind = 'map' | 'labels' | 'dxf' | 'json';

const EVENT_NAME = 'acut:export-request';
let pending: ExportKind | null = null;

/** ثبت درخواست خروجی (اگر صفحهٔ خروجی‌ها باز باشد، فوراً خبردار می‌شود) */
export function requestExport(kind: ExportKind): void {
  pending = kind;
  window.dispatchEvent(new CustomEvent<ExportKind>(EVENT_NAME, { detail: kind }));
}

/** برداشتن درخواست معلق (فقط یک‌بار اجرا می‌شود) */
export function consumePendingExport(): ExportKind | null {
  const kind = pending;
  pending = null;
  return kind;
}

/** گوش‌دادن به درخواست‌های تازه — تابع لغو برمی‌گرداند */
export function subscribeExport(listener: () => void): () => void {
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
