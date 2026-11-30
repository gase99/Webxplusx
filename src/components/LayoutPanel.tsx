import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { LayoutResult, PackingProgress } from '../algorithm';
import type { CutPart } from '../types/part';
import type { LayoutSettings } from '../types/project';
import { downloadDxf } from '../exportDxf';
import { consumePendingExport, subscribeExport } from '../lib/exportBus';
import { logger } from '../lib/logger';
import { prefersPdfExport } from '../platform';
import CuttingMap from './CuttingMap';
import LabelSheet from './LabelSheet';
import ControlSheet, { PrintPartsList } from './ControlSheet';

const faNumber = new Intl.NumberFormat('fa-IR');
const faDecimal = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 });

export type LayoutPage = 'map' | 'results';

/**
 * نمای موتور چیدمان که App می‌سازد و به همهٔ صفحه‌ها می‌دهد؛ به این ترتیب
 * «محاسبه» فقط یک‌بار تعریف شده و نتیجه بین صفحه‌ها مشترک است.
 */
export interface LayoutEngineView {
  result: LayoutResult | null;
  resultParts: CutPart[];
  isStale: boolean;
  busy: boolean;
  progress: PackingProgress | null;
  error: string | null;
  warnings: string[];
  canCalculate: boolean;
  /** اجرای محاسبه (نتیجه در App ذخیره می‌شود) */
  calculate: () => void;
  cancel: () => void;
}

interface LayoutPanelProps {
  page: LayoutPage;
  parts: CutPart[];
  /** تنظیمات ورق/تیغه — کنترل‌شده از App تا بخشی از پروژه باشد */
  settings: LayoutSettings;
  onSettingsChange: (settings: LayoutSettings) => void;
  /** موتور مشترک محاسبه (نتیجه، وضعیت قدیمی‌بودن، اجرا و لغو) */
  engine: LayoutEngineView;
}

/**
 * پنل صفحه‌های «نقشه و لیبل‌ها» و «خروجی‌ها» (تنظیمات ورق/تیغه/نوار به منوی
 * کناری منتقل شده است). هر دو صفحه همیشه یک نتیجهٔ مشترک را نشان می‌دهند.
 */
export default function LayoutPanel({
  page,
  parts,
  settings,
  onSettingsChange,
  engine,
}: LayoutPanelProps) {
  const {
    result,
    resultParts,
    isStale,
    busy,
    error,
    canCalculate,
    calculate,
  } = engine;
  // تنظیمات و قطعات از منوی کناری/صفحهٔ قطعات تغییر می‌کنند؛ این پنل فقط نمایش و خروجی است
  void onSettingsChange;
  void parts;
  const resultRef = useRef<HTMLDivElement | null>(null);
  const isFirstResultRef = useRef(true);
  /** حالت سند چاپی فعال در دسکتاپ: نقشه (همراه فهرست قطعات) یا لیبل */
  const [printMode, setPrintMode] = useState<'map' | 'labels' | null>(null);
  /** درخواست ساخت PDF — جایگزین چاپ روی موبایل/APK/PWA که window.print ندارد */
  const [pdfRequest, setPdfRequest] = useState<'map' | 'labels' | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const printPortalRef = useRef<HTMLDivElement | null>(null);
  /** موبایل/اپ بومی/PWA نصب‌شده ← خروجی PDF؛ مرورگر دسکتاپ ← چاپ مستقیم */
  const prefersPdf = useMemo(() => prefersPdfExport(), []);
  const pdfBusy = pdfRequest !== null;
  const [showJson, setShowJson] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCalculate = calculate;

  useEffect(() => {
    // در بارگذاری اولیه (مثلاً بازیابی پیش‌نویس) صفحه اسکرول نشود
    if (isFirstResultRef.current) {
      isFirstResultRef.current = false;
      return;
    }
    if (result && page === 'map') {
      resultRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [result, page]);

  // وقتی حالت چاپ فعال شد (فقط دسکتاپ): سند در Portal رندر شده؛ بعد از دو فریم چاپ را باز کن
  useEffect(() => {
    if (!printMode) return;
    document.documentElement.dataset.printMode = printMode;
    const clear = () => setPrintMode(null);
    window.addEventListener('afterprint', clear);
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('afterprint', clear);
      delete document.documentElement.dataset.printMode;
    };
  }, [printMode]);

  // موبایل/APK/PWA: window.print کار نمی‌کند؛ همان سند Portal با حالت ضبط
  // (data-pdf-capture) بیرون از دید و با عرض A4 چیده و به PDF تبدیل می‌شود.
  useEffect(() => {
    if (!pdfRequest || !result) return;
    let cancelled = false;
    const kind = pdfRequest;
    document.documentElement.dataset.pdfCapture = kind;
    const title = kind === 'map' ? 'نقشهٔ برش و فهرست قطعات' : 'لیبل قطعات';
    const filename =
      kind === 'map'
        ? `ACut_map_${result.stock.length}x${result.stock.width}_${result.summary.sheetCount}sheets.pdf`
        : `ACut_labels_${result.stock.length}x${result.stock.width}.pdf`;
    void (async () => {
      try {
        // صبر برای چیدمان نهایی سند در Portal و آماده‌شدن فونت‌ها قبل از ضبط
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
        await document.fonts?.ready;
        await new Promise<void>((resolve) => window.setTimeout(resolve, 60));
        if (cancelled) return;
        const portalEl = printPortalRef.current;
        if (!portalEl) throw new Error('سند خروجی پیدا نشد');
        // بارگذاری پویا: بستهٔ PDF فقط هنگام نیاز گرفته می‌شود
        const { generateAndDeliverPdf } = await import('../exportPdf');
        if (cancelled) return;
        await generateAndDeliverPdf(portalEl, kind, filename, title);
      } catch (err) {
        logger.error('ساخت PDF ناموفق بود', err);
        if (!cancelled) {
          setPdfError(
            'ساخت فایل PDF ناموفق بود؛ لطفاً چند ثانیه صبر و دوباره تلاش کنید. اگر مشکل ادامه داشت، از نسخهٔ دسکتاپ چاپ بگیرید.',
          );
        }
      } finally {
        if (!cancelled) {
          delete document.documentElement.dataset.pdfCapture;
          setPdfRequest(null);
        }
      }
    })();
    return () => {
      cancelled = true;
      delete document.documentElement.dataset.pdfCapture;
    };
  }, [pdfRequest, result]);

  /** دکمه‌های خروجی: روی موبایل به PDF و روی دسکتاپ به چاپ مستقیم می‌روند */
  const requestDocument = (kind: 'map' | 'labels') => {
    setPdfError(null);
    if (prefersPdf) setPdfRequest(kind);
    else setPrintMode(kind);
  };

  const handleDownloadDxf = () => {
    if (result) downloadDxf(result, resultParts);
  };

  const handleCopyJson = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  /**
   * درخواست‌های «دریافت خروجی» از منوی کناری: همان دکمه‌های همین صفحه اجرا
   * می‌شوند تا طرح چاپ و منطق خروجی فقط یک‌جا باشد.
   */
  const exportActionsRef = useRef({ requestDocument, handleDownloadDxf });
  exportActionsRef.current = { requestDocument, handleDownloadDxf };
  useEffect(() => {
    if (page !== 'results') return;
    const run = () => {
      const kind = consumePendingExport();
      if (!kind || !result || isStale) return;
      if (kind === 'map' || kind === 'labels') exportActionsRef.current.requestDocument(kind);
      else if (kind === 'dxf') exportActionsRef.current.handleDownloadDxf();
      else if (kind === 'json') setShowJson(true);
    };
    run();
    return subscribeExport(run);
  }, [page, result, isStale]);

  return (
    <>
      {page === 'map' && (
        <section className="space-y-5" aria-labelledby="drawing-title">
          <div className="panel p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <span className="badge mb-2">نقشه · چیدمان</span>
                <h2 id="drawing-title" className="panel-title">
                  نقشهٔ برش، لیبل‌ها و راهنمای علائم
                </h2>
                <p className="mt-1 text-sm font-semibold text-muted">
                  چیدمان گیلوتینی روی ورق‌های خام، همراه با لیبل‌های کارگاهی قطعات.
                </p>
              </div>
              <div className="ms-auto flex flex-wrap items-center gap-2">
                {result && (
                  <span
                    className={`badge ${
                      isStale
                        ? 'border-amber-400/70 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                        : 'border-emerald-400/70 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    {isStale ? '⚠ نتیجه قدیمی است' : '✓ نتیجه به‌روز'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCalculate}
                  disabled={!canCalculate || busy}
                  className="btn btn-success"
                >
                  {busy ? '⏳ در حال محاسبه…' : 'محاسبه / به‌روزرسانی نقشه'}
                </button>
              </div>
            </div>

            {error && (
              <p className="mt-3 rounded-xl border-2 border-rose-400/60 bg-rose-500/10 px-4 py-3 text-base font-bold text-rose-700 dark:text-rose-200">
                ⚠ {error}
              </p>
            )}

            {!result && (
              <div className="empty-state mt-4">
                <p className="text-xl font-black text-[var(--text)]">هنوز چیدمانی محاسبه نشده است</p>
                <p className="mt-2 text-base font-semibold">
                  ابتدا در صفحهٔ «ثبت قطعات» قطعات را وارد و ابعاد ورق را در منوی کناری تنظیم کنید، سپس
                  دکمهٔ «محاسبهٔ چیدمان» را بزنید.
                </p>
              </div>
            )}
          </div>

          {result && (
            <div ref={resultRef} className="scroll-mt-4 space-y-5">
              {isStale && (
                <p className="rounded-xl border-2 border-amber-400/70 bg-amber-500/12 px-4 py-3 text-base font-bold text-amber-800 dark:text-amber-200">
                  ⚠ داده‌ها بعد از محاسبه تغییر کرده‌اند؛ نقشه و لیبل‌های زیر مربوط به نتیجهٔ قبلی
                  هستند. برای خروجی درست، دوباره «محاسبه / به‌روزرسانی نقشه» را بزنید.
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <ResultCard
                  title="ورق‌های مصرفی"
                  value={`${faNumber.format(result.summary.sheetCount)} صفحه`}
                  hint={`هر ورق ${faNumber.format(result.stock.length)} × ${faNumber.format(result.stock.width)}`}
                />
                <ResultCard
                  title="درصد پرت"
                  value={`${faDecimal.format(result.summary.wastePercentage)}٪`}
                  hint="شامل خوراک تیغه (Kerf)"
                  accent="text-rose-700 dark:text-rose-300"
                />
                <ResultCard
                  title="بهره‌وری ورق"
                  value={`${faDecimal.format(result.summary.utilizationPercentage)}٪`}
                  hint={`${faDecimal.format(result.summary.usedArea / 1_000_000)} از ${faDecimal.format(result.summary.totalSheetArea / 1_000_000)} مترمربع`}
                  accent="text-emerald-700 dark:text-emerald-300"
                />
                <ResultCard
                  title="قطعات چیده‌شده"
                  value={`${faNumber.format(result.summary.placedCount)} از ${faNumber.format(result.summary.totalParts)}`}
                  hint={
                    result.summary.unplacedCount > 0
                      ? `${faNumber.format(result.summary.unplacedCount)} قطعه جا نشد!`
                      : 'همهٔ قطعات چیده شدند'
                  }
                  accent={result.summary.unplacedCount > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-[var(--text)]'}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {result.sheets.map((sheet) => (
                  <span key={sheet.sheetIndex} className="badge text-sm">
                    صفحهٔ {faNumber.format(sheet.sheetIndex + 1)}: بهره‌وری{' '}
                    <b className="text-[var(--text)]">{faDecimal.format(sheet.utilizationPercentage)}٪</b>
                    {' · '}پرت {faDecimal.format(sheet.wastePercentage)}٪
                  </span>
                ))}
              </div>

              {result.sheets.length > 0 && (
                <CuttingMap
                  sheets={result.sheets}
                  stock={result.stock}
                  parts={resultParts}
                  sheetColor={settings.sheetColor}
                  bandColor={settings.bandColor}
                />
              )}

              {result.placements.length > 0 && (
                <section className="panel p-4 sm:p-5" aria-labelledby="labels-title">
                  <div className="flex flex-wrap items-center gap-2">
                    <div>
                      <span className="badge mb-2">لیبل‌ها</span>
                      <h3 id="labels-title" className="panel-title">
                        🏷️ لیبل قطعات برای کارگاه
                      </h3>
                    </div>
                    <span className="badge ms-auto text-sm">
                      {faNumber.format(result.placements.length)} لیبل · شبکهٔ ۳ × ۵ روی A4
                    </span>
                  </div>
                  <div className="table-scroll mt-4 overflow-x-auto rounded-2xl border-2 border-[var(--border)] bg-slate-300/70 p-3 dark:bg-slate-950/60">
                    <LabelSheet
                      placements={result.placements}
                      parts={resultParts}
                      bandColor={settings.bandColor}
                    />
                  </div>
                </section>
              )}

              {result.unplaced.length > 0 && (
                <div className="rounded-xl border-2 border-rose-400/70 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-800 dark:text-rose-200">
                  <p className="text-base font-black">
                    ⚠ این قطعات حتی در ورق خالی هم جا نمی‌شوند (در هیچ‌کدام از دو جهت):
                  </p>
                  <ul className="mt-1 list-inside list-disc space-y-0.5">
                    {result.unplaced.map((p) => (
                      <li key={`${p.id}-${p.instanceIndex}`}>
                        «{p.name?.trim() || 'بدون نام'}» نمونهٔ {faNumber.format(p.instanceIndex)} —{' '}
                        <span dir="ltr" className="tabular-nums">
                          {p.length} × {p.width} mm
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-sm font-semibold leading-7 text-muted">
                مبدأ نقشه (۰،۰) گوشهٔ شروع ورق است. فاصله‌های باریک بین قطعات همان خوراک تیغه
                (Kerf) است. علامت هر عملیات دقیقاً روی همان لبه کشیده شده است: نوار رنگی، کانال
                دو خطی = شیار و خط دندانه‌ای = فارسی ۴۵°. برای دیدن جزئیات، روی هر قطعه مکث کنید.
              </p>
            </div>
          )}
        </section>
      )}

      {page === 'results' && (
        <section className="space-y-5" aria-labelledby="outputs-title">
          <div className="panel p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <span className="badge mb-2">خروجی‌ها · نتایج</span>
                <h2 id="outputs-title" className="panel-title">
                  نتایج، چاپ، PDF و DXF
                </h2>
                <p className="mt-1 text-sm font-semibold text-muted">
                  خلاصهٔ نتیجه به‌همراه خروجی چاپی/PDF نقشه و لیبل‌ها و فایل DXF برای CNC.
                </p>
              </div>
              <span className="badge ms-auto">مرحلهٔ ۳ از ۳</span>
            </div>

            {error && (
              <p className="mt-3 rounded-xl border-2 border-rose-400/60 bg-rose-500/10 px-4 py-3 text-base font-bold text-rose-700 dark:text-rose-200">
                ⚠ {error}
              </p>
            )}

            {!result && (
              <div className="empty-state mt-4">
                <p className="text-xl font-black text-[var(--text)]">هنوز خروجی‌ای آماده نیست</p>
                <p className="mt-2 text-base font-semibold">
                  ابتدا در صفحهٔ «ثبت قطعات» قطعات را وارد و «محاسبهٔ چیدمان» را اجرا کنید.
                </p>
              </div>
            )}
          </div>

          {result && (
            <>
              {isStale && (
                <p className="rounded-xl border-2 border-amber-400/70 bg-amber-500/12 px-4 py-3 text-base font-bold text-amber-800 dark:text-amber-200">
                  ⚠ نتیجهٔ فعلی قدیمی است. تا دوباره محاسبه نکنید، خروجی‌ها قفل می‌مانند تا نقشهٔ
                  اشتباه به کارگاه نرود.
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <ResultCard
                  title="ورق‌های مصرفی"
                  value={`${faNumber.format(result.summary.sheetCount)} صفحه`}
                  hint={`${result.stock.length} × ${result.stock.width} mm`}
                />
                <ResultCard
                  title="درصد پرت"
                  value={`${faDecimal.format(result.summary.wastePercentage)}٪`}
                  hint="شامل خوراک تیغه"
                  accent="text-rose-700 dark:text-rose-300"
                />
                <ResultCard
                  title="بهره‌وری"
                  value={`${faDecimal.format(result.summary.utilizationPercentage)}٪`}
                  hint="نسبت مساحت قطعات به ورق"
                  accent="text-emerald-700 dark:text-emerald-300"
                />
                <ResultCard
                  title="قطعات"
                  value={`${faNumber.format(result.summary.placedCount)} از ${faNumber.format(result.summary.totalParts)}`}
                  hint={result.summary.unplacedCount > 0 ? `${faNumber.format(result.summary.unplacedCount)} قطعه جا نشد` : 'همه چیده شدند'}
                  accent={result.summary.unplacedCount > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-[var(--text)]'}
                />
              </div>

              <div className="panel p-4 sm:p-5">
                <h3 className="panel-title">📤 دکمه‌های خروجی</h3>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => requestDocument('map')}
                    disabled={isStale || pdfBusy}
                    title={
                      isStale
                        ? 'ابتدا دوباره محاسبه کنید'
                        : prefersPdf
                          ? 'ساخت PDF از نقشهٔ سیاه‌وسفید + فهرست گروه‌بندی‌شدهٔ قطعات و فاکتور متریال'
                          : 'چاپ نقشهٔ سیاه‌وسفید و فهرست گروه‌بندی‌شدهٔ قطعات + فاکتور متریال'
                    }
                    className="btn btn-primary py-4 text-base"
                  >
                    {pdfRequest === 'map'
                      ? '⏳ در حال ساخت PDF…'
                      : prefersPdf
                        ? '📄 دانلود PDF نقشه و لیست قطعات'
                        : '🖨️ چاپ نقشه و لیست قطعات'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadDxf}
                    disabled={isStale}
                    title={isStale ? 'ابتدا دوباره محاسبه کنید' : 'فایل DXF (R12) با لایه‌های CUT / GROOVE / FARSI_45 برای CNC'}
                    className="btn btn-secondary py-4 text-base"
                  >
                    ⬇️ دانلود DXF برای CNC
                  </button>
                  <button
                    type="button"
                    onClick={() => requestDocument('labels')}
                    disabled={isStale || pdfBusy}
                    title={
                      isStale
                        ? 'ابتدا دوباره محاسبه کنید'
                        : prefersPdf
                          ? 'ساخت PDF برچسب قطعات — شبکهٔ ۳×۵ روی A4'
                          : 'چاپ برچسب قطعات — شبکهٔ ۳×۵ روی A4'
                    }
                    className="btn btn-secondary py-4 text-base"
                  >
                    {pdfRequest === 'labels'
                      ? '⏳ در حال ساخت PDF…'
                      : prefersPdf
                        ? '📄 دانلود PDF لیبل‌ها'
                        : '🏷️ چاپ لیبل‌ها'}
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowJson((v) => !v)}
                    className="btn btn-secondary"
                  >
                    {showJson ? 'پنهان‌کردن JSON' : 'مشاهدهٔ JSON خروجی'}
                  </button>
                  <button type="button" onClick={handleCopyJson} className="btn btn-secondary">
                    {copied ? '✓ کپی شد' : 'کپی JSON'}
                  </button>
                  <span className="text-sm font-semibold text-muted">
                    در DXF هر ورق کنار بعدی قرار می‌گیرد؛ کد هر قطعه (مثل S1-03) با لیبل چاپی‌اش یکی است.
                  </span>
                </div>

                {prefersPdf && (
                  <p className="mt-3 text-sm font-semibold leading-6 text-muted">
                    📄 چاپ مستقیم روی گوشی پشتیبانی نمی‌شود؛ دکمه‌های بالا فایل <b>PDF (A4)</b> می‌سازند
                    تا آن را ذخیره یا اشتراک‌گذاری کنید و از همان‌جا چاپ بگیرید.
                  </p>
                )}

                {pdfError && (
                  <p className="mt-3 rounded-xl border-2 border-rose-400/60 bg-rose-500/10 px-4 py-3 text-sm font-bold text-rose-700 dark:text-rose-200">
                    ⚠ {pdfError}
                  </p>
                )}
              </div>

              {result.sheets.length > 0 && (
                <div className="panel p-4 sm:p-5">
                  <h3 className="panel-title">📋 برگهٔ کنترل تولید و فاکتور متریال</h3>
                  <ControlSheet result={result} parts={resultParts} />
                </div>
              )}

              {showJson && (
                <pre
                  dir="ltr"
                  className="max-h-[480px] overflow-auto rounded-2xl border-2 border-[var(--border)] bg-slate-950 p-4 text-left font-mono text-[12px] leading-6 text-emerald-200"
                >
                  {JSON.stringify(result, null, 2)}
                </pre>
              )}
            </>
          )}
        </section>
      )}

      {/*
        سند خروجی: از طریق Portal روی body رندر می‌شود و روی صفحه دیده نمی‌شود —
        در دسکتاپ برای چاپ (printMode) و در موبایل برای ضبط و تبدیل به PDF.
      */}
      {(printMode || pdfRequest) &&
        result &&
        createPortal(
          <div className="print-portal" ref={printPortalRef}>
            {(printMode ?? pdfRequest) === 'map' ? (
              <PrintMapDocument result={result} parts={resultParts} />
            ) : (
              <div className="print-doc-labels">
                <LabelSheet
                  placements={result.placements}
                  parts={resultParts}
                  bandColor={settings.bandColor}
                />
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  اجزای کوچک                                                         */
/* ------------------------------------------------------------------ */

/**
 * سند چاپی نقشهٔ برش: سربرگ خلاصه + نقشه‌ها + فهرست گروه‌بندی‌شدهٔ قطعات
 * و فاکتور متریال (بدون کنترل‌های تعاملی).
 */
function PrintMapDocument({ result, parts }: { result: LayoutResult; parts: CutPart[] }) {
  const today = new Date().toLocaleDateString('fa-IR');
  const { summary } = result;
  return (
    <div className="print-doc-map text-slate-900">
      <header className="mb-3 flex flex-wrap items-end gap-x-4 gap-y-1 border-b-2 border-slate-800 pb-2">
        <div>
          <h1 className="text-lg font-black">
            نقشهٔ برش <span dir="ltr">A-Cut 2Dpro</span>
          </h1>
          <p className="text-xs text-slate-500">تاریخ: {today}</p>
        </div>
        <ul className="ms-auto flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
          <li>
            ورق خام:{' '}
            <span dir="ltr" className="tabular-nums">
              {result.stock.length} × {result.stock.width} mm
            </span>
          </li>
          <li>
            تیغه (Kerf): <span dir="ltr" className="tabular-nums">{result.kerf} mm</span>
          </li>
          <li>ضخامت نوار: <span dir="ltr" className="tabular-nums">{result.bandThickness ?? 0} mm</span> (از ابعاد نوارخورده کسر شده)</li>
          <li>صفحات مصرفی: {faNumber.format(summary.sheetCount)}</li>
          <li>بهره‌وری: {faDecimal.format(summary.utilizationPercentage)}٪</li>
          <li>پرت: {faDecimal.format(summary.wastePercentage)}٪</li>
          <li>
            قطعات: {faNumber.format(summary.placedCount)} از {faNumber.format(summary.totalParts)}
          </li>
        </ul>
      </header>
      <CuttingMap sheets={result.sheets} stock={result.stock} parts={parts} forPrint />
      <PrintPartsList result={result} parts={parts} />
    </div>
  );
}

function ResultCard({
  title,
  value,
  hint,
  accent = 'text-[var(--text)]',
}: {
  title: string;
  value: string;
  hint: string;
  accent?: string;
}) {
  return (
    <div className="stat-card">
      <p className="stat-label">{title}</p>
      <p className={`stat-value ${accent}`}>{value}</p>
      <p className="stat-hint">{hint}</p>
    </div>
  );
}
