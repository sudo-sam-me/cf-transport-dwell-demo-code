# Codebase Review: Dependencies & Unused Files

This document summarizes a folder-by-folder, file-by-file review of the prosera-library codebase: entry points, dependency flow, and **files/folders that are not referenced** by the running app.

---

## 1. Entry Points & Dependency Overview

### App entry
- **`src/app/layout.tsx`** – Root layout; reads `src/config/sidebar-menu.ts` for metadata (title, favicon); uses `@/lib/error-utils`.
- **`src/app/page.tsx`** – Home page; loads sidebar config via `/api/sidebar-config`, uses builder dialogs/dropdowns, `User00ComponentShowcase`, `User00SidebarBranding`, `User00DarkModeToggle`, `@/lib/sidebar-config-loader`.

### Settings pages (all use shared sidebar shell + `@/lib/sidebar-config-loader`)
- **`src/app/settings/changelog/page.tsx`** – Changelog; calls changelog APIs, snapshot APIs, `@/lib/error-utils`.
- **`src/app/settings/export/page.tsx`** – Export; uses `@/components/prosera/user00_folder-tree-selector`, `@/lib/error-utils`.
- **`src/app/settings/export/generate-components-docs/page.tsx`** – Generate components docs; uses `@/config/sidebar-menu`, `@/lib/sidebar-config-loader`, `@/lib/error-utils`.
- **`src/app/settings/integration/page.tsx`** – Integration (e.g. GitHub).
- **`src/app/settings/layout/page.tsx`** – Layout/spacing; uses `@/config/layout-spacing`, `@/lib/spacing-utils`, layout-spacing API.
- **`src/app/settings/menu/page.tsx`** – Menu editor; uses `User00IconPicker`, `User00PageSelector`, `@/lib/error-utils`, `/api/page/delete`, `/api/logo-upload`, `/api/favicon-upload`.
- **`src/app/settings/snapshot/page.tsx`** – Snapshots; uses `User00FolderTreeSelector`, snapshot APIs.

### Layout builder (page composer)
- **`src/app/api/page/initialize/route.ts`** – Renders the layout-builder UI (with sidebar shell); uses `@/lib/layout-generator`, `@/lib/error-utils`, `@/hooks/use-layout`, `@/hooks/use-page-components`, `ComponentRenderer`, `ComponentReferenceList`, `PageComponentsProvider`, `@/config/layout-spacing`, builder dialogs, prosera branding/dark-mode. This is the only place that uses the layout composer and component picker flow.

### Key dependency chains
- **Sidebar config:** `sidebar-config` API → `sidebar-menu.json` (and `sidebar-menu.default.json`). App also imports `@/config/sidebar-menu` (e.g. `sidebarBranding` in `user00_sidebar-branding.tsx`) and layout reads `sidebar-menu.ts` from disk for metadata.
- **Layout:** `use-layout` → `layout-io` (fetch `/api/layout/read`, `/api/layout/write`) → `layout-schema` (validation). `layout-generator` used by `api/page/initialize`.
- **Components list:** `use-components` → `/api/components/list` → `component-registry` (builds list from builder/complete/prosera dirs). Used by `component-picker` and `component-reference-list` on the layout builder.
- **Component rendering:** `ComponentRenderer` uses a local `loadComponent()` (dynamic import by path); it does **not** use `@/lib/component-loader`.
- **Export:** `api/github-export` uses `src/lib/export/config/sidebar-menu-with-export.ts` and `sidebar-menu-without-export.ts`; docs reference `docs/export/EXPORT-PROCESS.md`.

---

## 2. Files / Folders NOT Used by the App

Items below are never imported or never called in the current codebase (excluding backup files and docs that are only referenced in other docs).

### 2.1 Backup / archive (safe to ignore or remove from repo)
- **`01-29-26v1.zip`** – Archive; not part of app.
- **`src/app/page.tsxbak`** and all **`src/app/settings/**/page.tsxbak`** – Backups of pages; not used by Next.js.

### 2.2 Assets
- **`src/assets/svg/logo.tsx`** – No imports of `@/assets/` anywhere; this asset is unused.

### 2.3 Lib
- **`src/lib/component-loader.ts`** – Not imported. `component-renderer.tsx` implements its own `loadComponent()` and does not use this module.

### 2.4 Hooks
- **`src/hooks/use-component-picker.ts`** – Not imported anywhere. Layout builder uses `usePageComponents` and component picker UI state is local to the initialize route, not this hook.

### 2.5 Prosera components
- **`src/components/prosera/placeholder.tsx`** – Deprecated wrapper; comment says to use `ComponentRenderer` instead. Never imported.
- **`src/components/prosera/resize-handle.tsx`** – Not imported anywhere.
- **`src/components/prosera/promote-component-dialog.tsx`** – Not imported; the “promote component” UI is not wired in.

### 2.6 API route with no caller
- **`src/app/api/components/promote/route.ts`** – No frontend or other API calls `/api/components/promote`. Would be used by `PromoteComponentDialog` if it were integrated.

### 2.7 Builder primitives (duplicates of `@/components/ui/`)

The app and all builder compound components (e.g. `dialog-search`, `dropdown-profile`) import from **`@/components/ui/`**, not from `@/components/builder/`. The following builder files are therefore **never imported** and are redundant with `src/components/ui/`:

- `src/components/builder/accordion.tsx`
- `src/components/builder/avatar.tsx`
- `src/components/builder/badge.tsx`
- `src/components/builder/button.tsx`
- `src/components/builder/calendar.tsx`
- `src/components/builder/card.tsx`
- `src/components/builder/checkbox.tsx`
- `src/components/builder/collapsible.tsx`
- `src/components/builder/dialog.tsx`
- `src/components/builder/dropdown-menu.tsx`
- `src/components/builder/input.tsx`
- `src/components/builder/label.tsx`
- `src/components/builder/pagination.tsx`
- `src/components/builder/popover.tsx`
- `src/components/builder/progress.tsx`
- `src/components/builder/select.tsx`
- `src/components/builder/separator.tsx`
- `src/components/builder/sheet.tsx`
- `src/components/builder/skeleton.tsx`
- `src/components/builder/sonner.tsx`
- `src/components/builder/switch.tsx`
- `src/components/builder/table.tsx`
- `src/components/builder/tooltip.tsx`
- `src/components/builder/sidebar.tsx`

**Builder modules that are used** (by app or other components):  
`dialog-search`, `dialog-activity`, `dropdown-language`, `dropdown-notification`, `dropdown-profile`, `typebar-chart`, `typebar-chart-multiple`, `typeline-chart-custom-label`, `button-group-07`, `button-group-12`, `date-picker-02`, `x-chart-pan-zoom/` (XAxisViewport, XAxisPanZoomControls).

### 2.8 Complete: right-sidebar and demand-forecast

- **`src/components/complete/right-sidebar-component/`** (entire folder: RightRail, sections, context, hooks, UsageExample, README/CONFIG/INTEGRATION) – Not imported by any app page or other component. Only referenced in its own README/INTEGRATION. Effectively a standalone, unused package.
- **`src/components/complete/user00_demand-forecast-multi-series/`** (entire folder) – Not imported by any app page or component. Only mentioned in its own README. Unused.

### 2.9 Public static assets
- **`public/file.svg`**, **`public/globe.svg`**, **`public/next.svg`**, **`public/vercel.svg`**, **`public/window.svg`** – No references in `src/`. May be leftovers from templates or used only outside this repo; currently unused by the app.

---

## 3. Summary Table

| Category              | Unused items |
|------------------------|-------------|
| Backup / archive       | `01-29-26v1.zip`, all `*.tsxbak` under `src/app` |
| Assets                 | `src/assets/svg/logo.tsx` |
| Lib                    | `src/lib/component-loader.ts` |
| Hooks                  | `src/hooks/use-component-picker.ts` |
| Prosera components    | `placeholder.tsx`, `resize-handle.tsx`, `promote-component-dialog.tsx` |
| API                    | `src/app/api/components/promote/route.ts` (no caller) |
| Builder primitives     | 24 files listed in 2.7 (accordion, avatar, badge, button, … sidebar) |
| Complete               | `right-sidebar-component/`, `user00_demand-forecast-multi-series/` |
| Public                 | All 5 SVGs in `public/` (no refs in src) |

---

## 4. Decisions applied (post-review)

- **Backups / archive** – Kept: all `*.tsxbak` and `01-29-26v1.zip` retained.
- **Assets** – Removed: `src/assets/svg/logo.tsx`.
- **Lib** – Removed: `src/lib/component-loader.ts` (confirmed unused by any component).
- **Hooks** – Removed: `src/hooks/use-component-picker.ts`.
- **Prosera** – Investigated `resize-handle.tsx`: it is **not** tied to the RightRail. RightRail implements its own left and bottom edge resize (inline divs with `onMouseDown`) and does not import `resize-handle`. Removed: `placeholder.tsx`, `resize-handle.tsx`, `promote-component-dialog.tsx`.
- **API** – Removed: `src/app/api/components/promote/route.ts`.
- **Builder primitives** – Kept: treated as a library for building complete components; no removal.
- **Complete / RightRail** – RightRail is now on the demo page (localhost:3000): `src/app/page.tsx` renders `RightRail` with Ask and Mail sections (floating right rail, resizable on left and bottom).
- **Public** – Removed: `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` (not imported anywhere).

This review is based on static import and API-call usage; dynamic or runtime-only references would require additional checks (e.g. string-based routes or config-driven imports).
