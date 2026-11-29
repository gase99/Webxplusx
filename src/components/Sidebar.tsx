import { useState, type ReactNode } from 'react';
import { ALGORITHMS, type AlgorithmId, type AlgorithmVariant } from '../algorithm';
import { BAND_COLOR_PRESETS, SHEET_COLOR_PRESETS, type LayoutSettings } from '../types/project';
import { requestExport, type ExportKind } from '../lib/exportBus';
import { fa } from '../i18n/fa';
import type { AppController } from '../pages/props';
import BrandLogo from './BrandLogo';

/**
 * A-Cut 2Dpro — منوی کناری (Sidebar)
 * ==================================
 * جایگزین نوار پایین، صفحهٔ داشبورد و پنل بزرگ تنظیمات بالای جدول:
 *  - فضای کار: ثبت قطعات، نقشهٔ برش، چاپ و خروجی (همان صفحه‌های قبلی، بدون تغییر)
 *  - تنظیمات فشرده: ورق/تیغه/نوار، الگوریتم چیدمان
 *  - پروژه‌ها و دریافت سریع خروجی
 *  - تم، راهنما و دربارهٔ برنامه
 *
 * دسکتاپ: ستون ثابت سمت راست (RTL) که به نوار آیکونی جمع می‌شود.
 * موبایل: کشوی کناری با دکمهٔ ☰ و پس‌زمینهٔ تیره.
 */

export type AppTab = 'parts' | 'map' | 'results' | 'more';

export interface TabDefinition {
  id: AppTab;
  label: string;
  hint: string;
}

/** صفحه‌های اصلی (ترتیب نمایش در منو) */
export const TABS: TabDefinition[] = [
  { id: 'parts', label: fa.nav.parts, hint: fa.nav.partsHint },
  { id: 'map', label: fa.nav.map, hint: fa.nav.mapHint },
  { id: 'results', label: fa.nav.results, hint: fa.nav.resultsHint },
  { id: 'more', label: fa.nav.more, hint: fa.nav.moreHint },
];

const faNumber = new Intl.NumberFormat('fa-IR');
const faDateTime = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' });

/** اندازه‌های رایج ورق خام در بازار (طول × عرض — میلی‌متر) */
const STOCK_PRESETS: { label: string; length: number; width: number }[] = [
  { label: '۳۶۶۰ × ۱۸۳۰', length: 3660, width: 1830 },
  { label: '۲۴۴۰ × ۱۲۲۰', length: 2440, width: 1220 },
  { label: '۲۸۰۰ × ۲۰۷۰', length: 2800, width: 2070 },
];

/** تبدیل ارقام فارسی/عربی به لاتین (هم‌رفتار با جدول ورود اطلاعات) */
export function parseMm(raw: string): number {
  const normalized = raw
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^0-9.]/g, '');
  const value = parseFloat(normalized);
  return Number.isFinite(value) ? value : 0;
}

type SectionId = 'sheet' | 'algo' | 'projects' | 'export';

interface SidebarProps {
  app: AppController;
  /** کشوی موبایل باز است؟ */
  mobileOpen: boolean;
  onCloseMobile: () => void;
  /** حالت جمع‌شدهٔ دسکتاپ (فقط آیکون) */
  collapsed: boolean;
  onToggleCollapsed: () => void;
}

export default function Sidebar({ app, mobileOpen, onCloseMobile, collapsed, onToggleCollapsed }: SidebarProps) {
  const { tab, setTab, engine, stats, currentProjectName, isDirty, currentProjectId } = app;
  const [open, setOpen] = useState<Record<SectionId, boolean>>({
    sheet: true,
    algo: false,
    projects: false,
    export: false,
  });

  const go = (next: AppTab) => {
    setTab(next);
    onCloseMobile();
  };

  const toggleSection = (id: SectionId) => {
    if (collapsed) {
      // در حالت آیکونی، کلیک روی بخش منو را باز می‌کند و همان بخش را نشان می‌دهد
      onToggleCollapsed();
      setOpen((prev) => ({ ...prev, [id]: true }));
      return;
    }
    setOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCalculate = () => {
    engine.calculate();
    go('map');
  };

  const counts: Partial<Record<AppTab, string>> = {
    parts: stats.rowCount > 0 ? faNumber.format(stats.rowCount) : undefined,
    map: engine.result ? faNumber.format(engine.result.summary.sheetCount) : undefined,
    results: engine.result && engine.isStale ? '!' : undefined,
  };

  const progressPercent = Math.round((engine.progress?.ratio ?? 0) * 100);

  return (
    <aside
      className={`sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-open' : ''}`}
      aria-label={fa.nav.aria}
    >
      {/* برند */}
      <div className="sidebar-brand">
        <BrandLogo className="sidebar-logo" title="A-Cut 2Dpro" />
        <div className="sidebar-brand-text">
          <strong dir="ltr">A-Cut 2Dpro</strong>
          <span title={fa.app.tagline}>{fa.app.shortTagline}</span>
        </div>
        <button
          type="button"
          className="sidebar-icon-btn sidebar-collapse-btn"
          onClick={onToggleCollapsed}
          title={collapsed ? 'باز کردن منو' : 'جمع کردن منو'}
          aria-label={collapsed ? 'باز کردن منو' : 'جمع کردن منو'}
          aria-expanded={!collapsed}
        >
          <Icon name="chevron-side" />
        </button>
        <button
          type="button"
          className="sidebar-icon-btn sidebar-close-btn"
          onClick={onCloseMobile}
          aria-label="بستن منو"
        >
          <Icon name="x" />
        </button>
      </div>

      {/* پروژهٔ جاری */}
      <button
        type="button"
        className="sidebar-project"
        onClick={() => toggleSection('projects')}
        title={`پروژهٔ جاری: ${currentProjectName}`}
      >
        <span
          className={`sidebar-project-dot ${isDirty ? 'is-dirty' : ''}`}
          title={isDirty ? 'تغییرات ذخیره نشده' : 'ذخیره شده'}
        />
        <span className="sidebar-project-text">
          <b>{currentProjectName}</b>
          <small>
            {isDirty ? 'تغییرات ذخیره نشده' : currentProjectId ? 'همهٔ تغییرات ذخیره شده' : 'ذخیره نشده'}
          </small>
        </span>
      </button>

      {/* دکمهٔ اصلی محاسبه */}
      <div className="sidebar-calc">
        <button
          type="button"
          className="sidebar-calc-btn"
          onClick={handleCalculate}
          disabled={!engine.canCalculate || engine.busy}
          title="محاسبهٔ چیدمان"
        >
          <Icon name="bolt" />
          <span className="sidebar-label">{engine.busy ? 'در حال محاسبه…' : fa.dashboard.calculate}</span>
        </button>
        {engine.busy && (
          <div className="sidebar-progress">
            <div
              className="sidebar-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label="پیشرفت محاسبه"
            >
              <div className="sidebar-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="sidebar-progress-row sidebar-label">
              <span>{faNumber.format(progressPercent)}٪</span>
              <button type="button" onClick={engine.cancel}>
                لغو
              </button>
            </div>
          </div>
        )}
        {!engine.busy && engine.result && engine.isStale && (
          <p className="sidebar-note sidebar-label">⚠ نتیجه با ورودی‌های فعلی هم‌خوان نیست</p>
        )}
      </div>

      <nav className="sidebar-scroll">
        <p className="sidebar-group">فضای کار</p>
        {TABS.filter((item) => item.id !== 'more').map((item) => (
          <button
            key={item.id}
            type="button"
            data-tab={item.id}
            aria-current={tab === item.id ? 'page' : undefined}
            aria-label={`${item.label} — ${item.hint}`}
            data-tip={item.label}
            className={`sidebar-item ${tab === item.id ? 'is-active' : ''}`}
            onClick={() => go(item.id)}
          >
            <Icon name={item.id} />
            <span className="sidebar-label">{item.label}</span>
            {counts[item.id] && <span className="sidebar-count">{counts[item.id]}</span>}
          </button>
        ))}

        <p className="sidebar-group">تنظیمات</p>
        <SectionButton id="sheet" icon="sheet" label="ورق، تیغه و نوار" open={open.sheet} onToggle={toggleSection} />
        {open.sheet && (
          <div className="sidebar-section">
            <SheetSettings settings={app.settings} onChange={app.setSettings} />
          </div>
        )}

        <SectionButton id="algo" icon="algo" label="الگوریتم چیدمان" open={open.algo} onToggle={toggleSection} />
        {open.algo && (
          <div className="sidebar-section">
            <AlgorithmSettings
              app={app}
              onCompare={() => {
                go('results');
                window.setTimeout(
                  () => document.getElementById('algorithm-comparison')?.scrollIntoView({ behavior: 'smooth' }),
                  400,
                );
              }}
              onAdvanced={() => go('more')}
            />
          </div>
        )}

        <p className="sidebar-group">پروژه</p>
        <SectionButton
          id="projects"
          icon="folder"
          label="پروژه‌ها"
          open={open.projects}
          onToggle={toggleSection}
          count={app.projects.length > 0 ? faNumber.format(app.projects.length) : undefined}
        />
        {open.projects && (
          <div className="sidebar-section">
            <ProjectsSection app={app} onShowAll={() => go('more')} onDone={onCloseMobile} />
          </div>
        )}

        <SectionButton id="export" icon="download" label="دریافت خروجی" open={open.export} onToggle={toggleSection} />
        {open.export && (
          <div className="sidebar-section">
            <ExportSection
              disabled={!engine.result || engine.isStale}
              onExport={(kind) => {
                requestExport(kind);
                go('results');
              }}
            />
          </div>
        )}
      </nav>

      <div className="sidebar-foot">
        <button
          type="button"
          className="sidebar-item"
          onClick={app.toggleTheme}
          data-tip={app.theme === 'dark' ? 'حالت روشن' : 'حالت تاریک'}
          aria-label={app.theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
        >
          <Icon name={app.theme === 'dark' ? 'sun' : 'moon'} />
          <span className="sidebar-label">{app.theme === 'dark' ? 'حالت روشن' : 'حالت تاریک'}</span>
        </button>
        <button
          type="button"
          data-tab="more"
          aria-current={tab === 'more' ? 'page' : undefined}
          aria-label={`${fa.nav.more} — ${fa.nav.moreHint}`}
          className={`sidebar-item ${tab === 'more' ? 'is-active' : ''}`}
          onClick={() => go('more')}
          data-tip={fa.nav.more}
        >
          <Icon name="help" />
          <span className="sidebar-label">{fa.nav.more}</span>
        </button>
        <p className="sidebar-credit sidebar-label">
          <span dir="ltr">A-Cut 2Dpro</span> · {fa.app.designer} · <span dir="ltr">@Webxplusx</span>
        </p>
      </div>
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/*  بخش‌ها                                                             */
/* ------------------------------------------------------------------ */

function SectionButton({
  id,
  icon,
  label,
  open,
  onToggle,
  count,
}: {
  id: SectionId;
  icon: IconName;
  label: string;
  open: boolean;
  onToggle: (id: SectionId) => void;
  count?: string;
}) {
  return (
    <button
      type="button"
      className="sidebar-item"
      aria-expanded={open}
      data-section={id}
      data-tip={label}
      onClick={() => onToggle(id)}
    >
      <Icon name={icon} />
      <span className="sidebar-label">{label}</span>
      {count && <span className="sidebar-count">{count}</span>}
      <span className="sidebar-chevron">
        <Icon name="chevron-down" small />
      </span>
    </button>
  );
}

function MmField({
  label,
  value,
  placeholder,
  onChange,
  hideZero = false,
}: {
  label: string;
  value: number;
  placeholder: string;
  onChange: (value: number) => void;
  hideZero?: boolean;
}) {
  return (
    <label className="sb-field">
      <span className="sb-field-label">
        {label}
        <i dir="ltr">mm</i>
      </span>
      <input
        type="text"
        inputMode="decimal"
        dir="ltr"
        value={hideZero && !value ? '' : String(value)}
        placeholder={placeholder}
        onChange={(e) => onChange(parseMm(e.target.value))}
        onFocus={(e) => e.target.select()}
        className="sb-input"
      />
    </label>
  );
}

function SheetSettings({ settings, onChange }: { settings: LayoutSettings; onChange: (s: LayoutSettings) => void }) {
  const set = (patch: Partial<LayoutSettings>) => onChange({ ...settings, ...patch });
  return (
    <>
      <div className="sb-grid">
        <MmField label="طول ورق" value={settings.stockLength} placeholder="3660" hideZero onChange={(v) => set({ stockLength: v })} />
        <MmField label="عرض ورق" value={settings.stockWidth} placeholder="1830" hideZero onChange={(v) => set({ stockWidth: v })} />
        <MmField label="تیغه (Blade)" value={settings.kerf} placeholder="4" onChange={(v) => set({ kerf: v })} />
        <MmField label="ضخامت نوار" value={settings.bandThickness} placeholder="0" onChange={(v) => set({ bandThickness: v })} />
      </div>

      <p className="sb-mini-label">اندازه‌های رایج ورق</p>
      <div className="sb-chips">
        {STOCK_PRESETS.map((preset) => {
          const active = settings.stockLength === preset.length && settings.stockWidth === preset.width;
          return (
            <button
              key={preset.label}
              type="button"
              className={`sb-chip ${active ? 'is-active' : ''}`}
              aria-pressed={active}
              onClick={() => set({ stockLength: preset.length, stockWidth: preset.width })}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <SwatchRow label="رنگ ورق" value={settings.sheetColor} presets={SHEET_COLOR_PRESETS} onChange={(v) => set({ sheetColor: v })} />
      <SwatchRow label="رنگ نوار" value={settings.bandColor} presets={BAND_COLOR_PRESETS} onChange={(v) => set({ bandColor: v })} />

      <ToggleRow
        label="چرخش ۹۰° قطعات مجاز"
        hint="اگر رگهٔ چوب مهم است خاموش کنید"
        checked={settings.allowRotation}
        onChange={(v) => set({ allowRotation: v })}
      />
    </>
  );
}

function SwatchRow({
  label,
  value,
  presets,
  onChange,
}: {
  label: string;
  value: string;
  presets: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="sb-swatch-row">
      <span className="sb-mini-label">{label}</span>
      <div className="sb-swatches">
        {presets.slice(0, 5).map((color) => (
          <button
            key={color}
            type="button"
            className={`sb-swatch ${value.toLowerCase() === color.toLowerCase() ? 'is-active' : ''}`}
            style={{ backgroundColor: color }}
            title={color}
            aria-label={`${label}: ${color}`}
            onClick={() => onChange(color)}
          />
        ))}
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} — رنگ دلخواه`}
          title="رنگ دلخواه"
          className="sb-color"
        />
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="sb-toggle">
      <span>
        <span className="sb-toggle-label">{label}</span>
        {hint && <span className="sb-toggle-hint">{hint}</span>}
      </span>
      <input type="checkbox" className="sb-switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function AlgorithmSettings({
  app,
  onCompare,
  onAdvanced,
}: {
  app: AppController;
  onCompare: () => void;
  onAdvanced: () => void;
}) {
  const { packing, setSelection, setAutoRecalculate } = app;
  const active = ALGORITHMS.find((algorithm) => algorithm.id === packing.selection.id) ?? ALGORITHMS[0];

  const selectAlgorithm = (id: AlgorithmId) => {
    const algorithm = ALGORITHMS.find((candidate) => candidate.id === id) ?? ALGORITHMS[0];
    setSelection({ ...packing.selection, id, variant: algorithm.variants[0].value });
  };

  return (
    <>
      <div className="sb-algos" role="radiogroup" aria-label="الگوریتم چیدمان (منوی کناری)">
        {ALGORITHMS.map((algorithm) => {
          const isActive = algorithm.id === packing.selection.id;
          return (
            <button
              key={algorithm.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              className={`sb-algo ${isActive ? 'is-active' : ''}`}
              onClick={() => selectAlgorithm(algorithm.id)}
            >
              <span className="sb-algo-dot" />
              <span className="sb-algo-name">{algorithm.label}</span>
              {algorithm.slow && <span className="sb-algo-tag">کند</span>}
            </button>
          );
        })}
      </div>
      <label className="sb-field mt-2">
        <span className="sb-field-label">تنظیم دقیق «{active.label}»</span>
        <select
          className="sb-input"
          value={packing.selection.variant}
          onChange={(e) => setSelection({ ...packing.selection, variant: e.target.value as AlgorithmVariant })}
        >
          {active.variants.map((variant) => (
            <option key={variant.value} value={variant.value}>
              {variant.label}
            </option>
          ))}
        </select>
      </label>
      <ToggleRow label="محاسبهٔ خودکار پس از تغییر" checked={packing.autoRecalculate} onChange={setAutoRecalculate} />
      <div className="sb-links">
        <button type="button" className="sb-sub-btn" onClick={onCompare}>
          <Icon name="results" small />
          مقایسهٔ الگوریتم‌ها
        </button>
        <button type="button" className="sb-sub-btn" onClick={onAdvanced}>
          <Icon name="settings" small />
          تنظیمات پیشرفته
        </button>
      </div>
    </>
  );
}

function ProjectsSection({ app, onShowAll, onDone }: { app: AppController; onShowAll: () => void; onDone: () => void }) {
  const recent = [...app.projects].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);
  return (
    <>
      <button type="button" className="sb-sub-btn" onClick={app.newProject}>
        <Icon name="plus" small />
        پروژهٔ جدید
      </button>
      <button type="button" className="sb-sub-btn" onClick={() => app.saveProject(false)}>
        <Icon name="save" small />
        ذخیره
      </button>
      <button type="button" className="sb-sub-btn" onClick={() => app.saveProject(true)}>
        <Icon name="copy" small />
        ذخیره با نام جدید
      </button>
      {recent.length > 0 && (
        <>
          <p className="sb-mini-label">اخیر</p>
          {recent.map((project) => (
            <button
              key={project.id}
              type="button"
              className={`sb-project ${project.id === app.currentProjectId ? 'is-active' : ''}`}
              onClick={() => {
                app.openProject(project);
                onDone();
              }}
              title={`باز کردن «${project.name}»`}
            >
              <span>{project.name}</span>
              <small>{faDateTime.format(project.updatedAt)}</small>
            </button>
          ))}
        </>
      )}
      <button type="button" className="sb-sub-btn sb-sub-btn--muted" onClick={onShowAll}>
        <Icon name="folder" small />
        همهٔ پروژه‌ها
      </button>
    </>
  );
}

function ExportSection({ disabled, onExport }: { disabled: boolean; onExport: (kind: ExportKind) => void }) {
  const items: { kind: ExportKind; label: string; icon: IconName }[] = [
    { kind: 'map', label: 'نقشه و لیست قطعات (چاپ/PDF)', icon: 'file' },
    { kind: 'labels', label: 'لیبل قطعات (۳×۵ روی A4)', icon: 'tag' },
    { kind: 'dxf', label: 'فایل DXF برای CNC', icon: 'grid' },
    { kind: 'json', label: 'JSON خروجی', icon: 'code' },
  ];
  return (
    <>
      {items.map((item) => (
        <button
          key={item.kind}
          type="button"
          className="sb-sub-btn"
          disabled={disabled}
          onClick={() => onExport(item.kind)}
        >
          <Icon name={item.icon} small />
          {item.label}
        </button>
      ))}
      {disabled && <p className="sb-hint">ابتدا «محاسبهٔ چیدمان» را بزنید.</p>}
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  آیکون‌ها (خطی، هم‌وزن)                                             */
/* ------------------------------------------------------------------ */

type IconName =
  | AppTab
  | 'sheet'
  | 'algo'
  | 'folder'
  | 'download'
  | 'bolt'
  | 'moon'
  | 'sun'
  | 'help'
  | 'chevron-down'
  | 'chevron-side'
  | 'x'
  | 'plus'
  | 'save'
  | 'copy'
  | 'file'
  | 'tag'
  | 'grid'
  | 'code'
  | 'settings'
  | 'menu';

const ICON_PATHS: Record<IconName, ReactNode> = {
  parts: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M9 9v11M15 9v11" />
    </>
  ),
  map: (
    <>
      <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
      <path d="M2.5 10.5h8v9M10.5 4.5v6h11M14 10.5v9" />
    </>
  ),
  results: (
    <>
      <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="7" />
    </>
  ),
  more: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 1.7-2.5 2-2.5 3.5M12 17h.01" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 1.7-2.5 2-2.5 3.5M12 17h.01" />
    </>
  ),
  sheet: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="1.5" />
      <path d="M7 6v3M11 6v3M15 6v3" />
    </>
  ),
  algo: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M6 8.5v3a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3M18 8.5v7" />
    </>
  ),
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
  download: <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />,
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  'chevron-side': <path d="m9 6 6 6-6 6" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  plus: <path d="M12 5v14M5 12h14" />,
  save: (
    <>
      <path d="M5 3h11l3 3v15H5z" />
      <path d="M8 3v6h8M8 21v-7h8v7" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" />
      <path d="M14 3v5h5" />
    </>
  ),
  tag: (
    <>
      <path d="M20 12l-8 8-9-9V3h8z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </>
  ),
  grid: <path d="M4 4h16v16H4zM4 12h16M12 4v16" />,
  code: (
    <path d="M8 4H6a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h2M16 4h2a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-2" />
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
};

export function Icon({ name, small = false }: { name: IconName; small?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={small ? 'sb-icon sb-icon--sm' : 'sb-icon'}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}
