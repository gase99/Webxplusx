# Android / mobile UI density pass

This change makes the phone layout denser. It applies only below **640px** (Tailwind's `sm` breakpoint), which covers phones at 360–432px. Tablet and desktop render pixel-identically to the approved version.

## How it is isolated

| Mechanism | Purpose |
|---|---|
| `@media screen and (max-width: 639.98px)` | Mobile only. It never applies to tablet or desktop, or to print/PDF capture. |
| One additive block at the end of `src/index.css` | No existing rule was edited. |
| `main#main-content[data-page=<tab>]` (`src/App.tsx`) | Hook for excluding the protected «ثبت قطعات» page as a whole. |
| `:not(:where(.cutting-map, .label-sheet, .control-sheet) *)` | Excludes the cutting map and its controls, the label preview and the control sheet. |
| `.panel:not(:has(…protected…))` | Panels that wrap protected content keep their padding, so the content width is unchanged. Without `:has()` support, this rule is dropped and the panel keeps its original padding. |
| Unlayered CSS vs. Tailwind's `@layer utilities` | Overrides win without `!important`. |

The sidebar drawer (approved design) is unchanged. Its sizes were already within the target scale:
- nav labels 14px
- rows 41px
- calculate button 44px

The sheet-size form and the «اندازه‌های رایج ورق» chips are protected.

## Typography (measured at 360px)

| Element | Before | After |
|---|---|---|
| Page title (top bar) | 19.2px | 19.2px (already within 18–20) |
| Section heading `.panel-title` | ~21px (clamp) | **16px** |
| Card title (`text-base` bold) | 16px | **14.4px** |
| Body text (`text-sm`) | 14px | **13px** (line-height 1.6–1.75) |
| Inherited base text | 17px | **14px** |
| Secondary text (`.stat-hint`, `.badge`) | 12.2–12.5px | **11.2px** |
| Stat label / value | 13.8px / ~24px | **12px / 20px** |
| Button label `.btn` | 16px | **14px** |
| Empty-state headings (`text-xl`) | 20px | **17px** |

## Component sizing

| Component | Before | After |
|---|---|---|
| `.panel` | radius 1.35rem, padding 1rem, heavy shadow | radius 1rem, padding 0.875rem, softer shadow |
| `.stat-card` | radius 1.1rem, padding 0.9/1rem | radius 0.75rem, padding 0.6/0.75rem |
| `.btn` | padding 0.72/1.15rem, radius 0.95rem | padding 0.5/0.95rem, radius 0.75rem, **min-height 40px** |
| `.btn.text-xs` (compact) | n/a | min-height 32px |
| `.badge` | padding 0.2/0.65rem | padding 0.1/0.55rem |
| `.field-input` / `.field-select` | 1.08rem, padding 0.72/0.9rem | 0.9rem, padding 0.5/0.75rem |
| `.info-box`, `.empty-state`, `.panel-soft` | larger radius and padding | calibrated down |
| `space-y-5` / `space-y-4` / `gap-3` | 1.25 / 1 / 0.75rem | 0.875 / 0.75 / 0.625rem |
| Lock screen card | padding 1.75/1.5rem, title 1.35rem | padding 1.25/1rem, title 1.125rem |

## Results

**Responsive (360 / 375 / 390 / 412 / 432px):**
- No horizontal overflow on any page.
- No element outside the viewport.
- No new touch target under 28px. Buttons are ≥40px, compact buttons ≥32px.
- Page height: map −5 to −7%, outputs −7 to −8%, help/settings −12 to −15%. Parts page ±0.

**Desktop / tablet (768 / 1024 / 1440px):** every page and drawer state is pixel-identical to the baseline. The exceptions are the live storage-usage readout («۱٫۶۵ → ۱٫۶۶ MB») and sub-threshold backdrop-blur anti-aliasing noise.

**Protected components:**
- The «ثبت قطعات» page is pixel-identical at all five phone widths.
- The geometry of every descendant matches the baseline at all five phone widths: size, relative position, font size, line height, padding and margin. This covers `.data-entry` (325 elements), `.cutting-map` (400), `.label-sheet` (394), `.control-sheet` (186), and the sidebar sheet form and size chips.

**Checks:** `tsc -b` clean · `vitest` 111/111 (new test for the `data-page` hook) · `vite build` OK.

Before/after screenshots: [`docs/screenshots/mobile-density/`](screenshots/mobile-density/).
