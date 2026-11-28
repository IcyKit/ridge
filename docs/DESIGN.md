# RIDGE Design System — GRANITE (Approved)

**Approved Concept**: `GRANITE` (Selected and refined by product owner on 2026-11-28).

## 1. Brand Identity
- **Product**: RIDGE — Личный тренировочный дневник (`TRAIN · CLIMB · RECOVER`).
- **Character**: Calm monolithic outdoor utility — soft stone surfaces, clear hierarchy, high legibility in gyms and outdoors, zero social noise.

## 2. Color Tokens

### Brand Foundations
- **Accent Orange**: `#F2643B` — active workouts, primary CTAs, focus rings, climbing send peaks.
- **Carbon**: `#151515` — dark foundations and primary ink in light mode.
- **Chalk**: `#F4F2ED` — light card/text baseline.
- **Forest**: `#647D6D` — primary Granite atmosphere, completed states, recovery & stability indicators.

### Light Theme (Chalk Stone)
- Canvas background (`--granite-canvas`): `#F2F1EC` (subtle warm off-white, full-viewport height `min-h-screen`).
- Surface / Card (`--card`): `#FAF9F6`
- Secondary surface (`--secondary`): `#E9E6DF`
- Text (`--foreground`): `#151515`
- Muted text (`--muted-foreground`): `#5C5B57`
- Border: `rgba(21, 21, 21, 0.12)`

### Dark Theme (Carbon)
- Canvas background (`--granite-canvas`): `#141514` (full-viewport height `min-h-screen`).
- Surface / Card (`--card`): `#1C1C1B`
- Secondary surface (`--secondary`): `#252523`
- Text (`--foreground`): `#F4F2ED`
- Muted text (`--muted-foreground`): `#9E9C96`
- Border: `rgba(244, 242, 237, 0.12)`

## 3. Typography
- **Display headings**: `Golos Text`, `Manrope`, sans-serif (`font-extrabold`, tight tracking).
- **UI & body**: `Manrope`, `Golos Text`, `-apple-system`, sans-serif.
- **Numeric telemetry**: `IBM Plex Mono`, `tabular-nums` for weights, heights, durations, grades, dates.

## 4. Layout, Radius & Spacing
- **Spacing**: `4px` base grid (`8, 12, 16, 20, 24, 32px` steps).
- **Monolith cards**: `20px` (`rounded-[20px]`) for main sections, `16px` (`rounded-2xl`) for nested set rows, `9999px` (`rounded-full`) for navigation pills, action buttons, and metric steppers.
- **Full-height background**: Shell uses `flex-1 min-h-full flex flex-col` so the mineral-green backdrop fills the entire viewport regardless of content height.

## 5. Navigation & Responsive Rules
- **Desktop (`lg+`, ≥1024px)**: Sticky top header with compact RIDGE GRANITE badge, centered floating pill navigation (`Обзор`, `Тренировка`, `Скалолазание`, `Журнал`, `Аналитика`, `Восстановление`), plus quick links to `Каталог` and `Настройки`.
- **Mobile (`<lg`, 390px–768px)**:
  - Compact top header with brand badge, quick links (`Аналитика`, `Каталог`, `Настройки`), and active session badge.
  - Docked bottom 5-tab bar (`Обзор`, `Сессия`, `Скалы`, `Лента`, `Ресурс`) with iOS safe-area bottom padding (`env(safe-area-inset-bottom)`).
  - Weekly activity rings use `grid-cols-4 sm:grid-cols-7` on phones so rings never clip at 390px.

## 6. Interaction Patterns
- **Vertical Exercise Accordion (Zero Horizontal Scroll)**: Active workouts stack all exercises vertically (`space-y-3`). Collapsed cards show index, name, and set count; tapping expands the exercise in place.
- **Exercise Removal**: Top-right corner of every exercise card holds a `Trash2` (`40×40px`) button with non-blocking undo / confirmation so mistakes in the gym are safe.
- **One-Handed Set Entry**:
  - Top row inside each set card: circular `44×44px` completion toggle, set index, unilateral side toggle (when `sideMode === 'unilateral'`), duplicate & delete set buttons.
  - Bottom row: full-width pill steppers (`grid-cols-1 sm:grid-cols-2`) driven strictly by `exercise.measurementConfig.allowed`.
- **Accessibility**: Minimum `44×44px` primary touch targets, explicit `<label>` associations, keyboard navigation, visible `:focus-visible` ring (`#F2643B`), and `prefers-reduced-motion` support.
