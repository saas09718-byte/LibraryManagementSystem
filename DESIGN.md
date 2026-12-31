# Design System — Archival Desk

<!-- impeccable:design-schema 1 -->

## Design Direction & Visitor Mode

- **Mode**: Operate (daily indoor academic library circulation counter under daylight and overhead LED illumination).
- **Visual World**: **Archival Desk** — a committed deep **Botanical Pine-Slate (`#0D2024`)** persistent navigation rail paired with a warm **Mineral Paper (`#F4F5F2`)** operational canvas, pure porcelain `#FFFFFF` surfaces, warm mineral `#DFE3DF` hairlines, and **Deep Archival Teal (`#0E5A68`)** primary actions.
- **Signature Interactions & Components**:
  - `MetricStrip` (`src/components/ds/MetricStrip.tsx`): unified single-surface 4-column architectural metrics ledger replacing repetitive card grids across Dashboard, Members, and Reports.
  - `CopyMeter` (`src/components/ds/CopyMeter.tsx`): inline proportional stock health meter (`AvailableCopies / TotalCopies`) shifting across Healthy (`#0D9488`), Low Stock (`#D97706`), and Out of Stock (`#A51D26`).
  - `CategoryTag` & `MemberAvatar` (`src/components/ds/VisualIdentity.tsx`): semantic catalog color dots per genre and warm monogram borrower avatars.
  - **Above-the-Fold Split-Desk Circulation Workbench** (`/loans`): collapsible selected-borrower summary bar + multi-book cart + integrated Return Ticket with live overdue fine math and dedicated `@media print` formatting.
  - **Global Command Search (`Ctrl+K`)**: instant keyboard jump across catalog ISBN/title/author, member contacts, and desk actions.

## Color Tokens (`src/app/globals.css`)

| Role | Token | Value | Usage |
|---|---|---|---|
| Navigation Rail Ground | `--color-rail-bg` | `#0d2024` | Persistent left navigation & login brand panel |
| Navigation Surface | `--color-rail-surface` | `#142d33` | Active nav item & staff footer pill |
| Navigation Ink / Muted | `--color-rail-ink` / `--color-rail-muted` | `#f3f6f5` / `#8faab0` | Tinted rail typography (never flat neutral gray) |
| Navigation Active Accent | `--color-rail-accent` | `#18b8a2` | 3px active bar & active icon tint |
| Workspace Canvas | `--color-canvas` | `#f4f5f2` | Warm mineral paper daylight background |
| Primary Surface | `--color-surface` | `#ffffff` | Unified strips, tables, forms, slips |
| Subtle Surface | `--color-surface-subtle` | `#ecefea` | Table headers, segmented tracks, recessed areas |
| Hairline Border | `--color-border-subtle` / `--color-border-strong` | `#dfe3df` / `#c5ccc6` | Single-layer structural elevation (no ghost shadows) |
| Primary Ink / Secondary / Muted | `--color-ink-primary` / `--color-ink-secondary` / `--color-ink-muted` | `#112024` / `#42555b` / `#64767c` | WCAG AA+ hierarchy |
| Brand Action | `--color-brand` / `--color-brand-hover` | `#0e5a68` / `#0a4652` | Primary CTAs, active tabs, focus rings |
| Semantic OK | `--color-status-ok-ink` / `-bg` / `-border` | `#0b6649` / `#ecfdf5` / `#a7f3d0` | Available, Active, Returned on time |
| Semantic Warn | `--color-status-warn-ink` / `-bg` / `-border` | `#924f05` / `#fffbeb` / `#fde68a` | Low stock (1 copy), Due today |
| Semantic Danger | `--color-status-danger-ink` / `-bg` / `-border` | `#a51d26` / `#fef2f2` / `#fecaca` | Overdue, Out of stock, Inactive, Fines |
| Semantic Info | `--color-status-info-ink` / `-bg` / `-border` | `#184f73` / `#eef6fc` / `#b8dff5` | Active circulation / Borrowed |

## Typography & Reading Craft

- **UI Sans**: `Geist` (`--font-geist-sans`) via `next/font/google`, fixed `rem` scale (`12px` badges/meta, `13px` controls/cells, `14px` body, `15px` section headers, `24px` page header, `28px` ledger numerals), with `text-wrap: balance` on headings and `text-wrap: pretty` on prose.
- **Data Monospace**: `Geist Mono` (`--font-geist-mono`) reserved strictly for real data measurements: ISBNs, Loan IDs (`LN-0001`), Member IDs (`MB-0001`), Book IDs (`BK-0001`), copy ratios (`4/5`), dates, and dollar fines (`$2.50`).
- **Tabular Numerals**: `.tabular-nums` applied across every numeric cell, ledger figure, and slip.

## Elevation, Motion & Browser Surfaces

- **Single-layer elevation**: Structural containers use `1px` borders (`rounded-xl`, `12px` radius) with zero drop shadows; overlays (`SlideOver`, `ConfirmDialog`, `CommandPalette`, `Toast`) use `--shadow-overlay` / `--shadow-popover`.
- **No nested cards**: Sections inside cards divide cleanly via `1px` hairlines or subtle surface fills.
- **Motion**: `150ms` state transitions, `200ms` drawer slide-in (`cubic-bezier(0.16, 1, 0.3, 1)`), honoring `prefers-reduced-motion`.
- **Browser Surfaces**: Custom `::selection` (`#cbe7ec`), `caret-color: var(--color-brand)`, `:focus-visible` ring (`#127c8f`), thin themed scrollbars, and `@media print` receipt/report styling.

## Primitive Component Inventory (`src/components/ds/`)

- `MetricStrip` (architectural 4-column unified metrics ledger)
- `Button` (`primary`, `secondary`, `ghost`, `danger`; `sm`, `md`, `lg`; built-in `loading` spinner)
- `Badge` (`ok`, `warn`, `danger`, `info`, `neutral`; optional status `dot`)
- `CategoryTag`, `MemberAvatar`, `getCategoryColor`
- `Card`, `CardHeader`
- `Input`, `Select`, `SearchInput`, `FormField` (cascade-safe custom widths)
- `CopyMeter` (signature proportional stock bar)
- `SegmentedControl` (tactile mode/tab selector with optional counts)
- `SlideOver` (accessible right-side drawer replacing disruptive modals)
- `ConfirmDialog` (destructive confirmation)
- `PageHeader` (direct heading hierarchy with bottom hairline, zero eyebrow labels)
- `EmptyState`, `TableSkeleton`, `ToastProvider` / `useToast`
