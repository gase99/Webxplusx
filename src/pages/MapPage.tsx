import LayoutPanel from '../components/LayoutPanel';
import ErrorBoundary from '../components/ErrorBoundary';
import type { PageProps } from './props';

/**
 * A-Cut 2Dpro — صفحهٔ «نقشه»
 * =========================
 * نقشهٔ برش هر ورق، لیبل‌های کارگاهی و علائم لبه. نتیجه همان نتیجهٔ محاسبهٔ
 * مشترک است، پس جابه‌جایی بین این صفحه و «خروجی‌ها» چیزی را از بین نمی‌برد.
 */
export default function MapPage({ app }: PageProps) {
  const { rows, settings, setSettings, engine } = app;

  return (
    <div className="space-y-4">
      <ErrorBoundary label="نقشهٔ برش">
        <LayoutPanel page="map" parts={rows} settings={settings} onSettingsChange={setSettings} engine={engine} />
      </ErrorBoundary>
    </div>
  );
}
