# Dwell Time Demo

Interactive **prototype UI** for exploring **dwell time** in a transport and store-delivery context: how long vehicles or flows spend at locations, how that compares to targets, and where deviations cluster. This repository is a **demonstration** built on the Prosera Next.js prototyping shell (fixed app frame with a flexible main content area).

## What you can explore in the demo

- **Location-level summaries** — roll-up metrics per location from generated JSON under `public/data/`.
- **Time views** — weekday and monthly aggregations for patterns and trends.
- **Event drill-down** — per-location event lists (types, codes, brands, editors) with demo-safe terminology mapping via `src/lib/demo-terminology.ts`.
- **Deviation framing** — categories (e.g. Critical through On Track) and supporting charts/tables in the main experience.
- **Executive-style metrics** — high-level figures aligned with the demo datasets (see `public/data/executive-summary-metrics.json`).

All on-screen data is **demo/sample** material for UX and workflow validation, not a live production feed.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router), React, TypeScript  
- [Tailwind CSS](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/)-style components  
- [Recharts](https://recharts.org/) for charts  
- Optional CSV pipeline: `papaparse` and Node scripts under `scripts/`

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
npm start
```

### Lint

```bash
npm run lint
```

## Data pipeline (optional)

If you refresh metrics from source CSVs:

- **`npm run process-data`** — regenerates JSON under `public/data/` from inputs in `docs/data/` (see `scripts/process-data.js`).
- **`npm run validate-data`** — checks generated metrics against expectations (`scripts/validate-dwell-metrics.js`).

Requirements and column assumptions are documented in `docs/data/METRICS_VALIDATION.md` and related notes in `docs/data/`.

## How this repo is organized

| Area | Purpose |
|------|--------|
| `src/app/` | Next.js routes and pages; main dwell experience lives in the primary page content. |
| `src/lib/dwell-data.ts`, `src/types/dwell.ts` | Dwell-specific data loading and types. |
| `public/data/` | Served JSON consumed by the UI (locations, events, summaries). |
| `docs/data/` | Source artifacts (e.g. CSV, BRD-style notes) for the demo scenario. |
| `src/components/custom/` | Prototype components (`user00_*` naming). |
| `src/config/sidebar-menu.ts` | Sidebar labels and navigation for the shell. |

## Prosera shell and AI rules

The app uses a **frame + fill** pattern: do not rework the global sidebar/header/footer layout in `page.tsx` for routine changes; adjust navigation via `src/config/sidebar-menu.ts`. Wider component inventory and PM-oriented notes live in **`PROSERA-COMPONENTS.md`** and **`.cursorrules`** (Cursor / AI assistance).

## License and use

Demo and prototype code for evaluation and presentation. Third-party libraries remain under their respective licenses.
