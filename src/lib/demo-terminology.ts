/**
 * Demo display vs source exports: JSON under `public/data` keeps **source** codes from CSVs;
 * the app maps to **demo** codes at the boundary (`getLocationEvents` for row fields; `demoDepotDisplay` for store ids in tables and copy).
 *
 * Add new pairs here and apply the same mapping in `scripts/demo-terminology.js` for any
 * server-side tooling that must stay aligned.
 */

export const SOURCE_DWELL_EVENT_CODE = "LUL" as const
export const DEMO_DWELL_EVENT_CODE = "LOD" as const

/** Map a stored/source event code to the demo label shown in the UI. */
export function demoEventDisplay(value: string | undefined | null): string {
  const c = String(value ?? "").trim()
  if (c === SOURCE_DWELL_EVENT_CODE) return DEMO_DWELL_EVENT_CODE
  return c
}

/**
 * Resolve a demo or source event code to the key used in reference tables
 * (tables are built from source exports, so demo codes alias to source keys).
 */
export function eventCodeForReferenceLookup(code: string): string {
  const c = String(code ?? "").trim()
  if (c === DEMO_DWELL_EVENT_CODE) return SOURCE_DWELL_EVENT_CODE
  return c
}

/** Transport `type` on event rows: source → demo. */
export const SOURCE_TO_DEMO_TYPE_CODE: Readonly<Record<string, string>> = {
  TRC: "VAN",
  STRTRU: "CAR",
}

export const SOURCE_TYPE_TRUCK_CODE = "TRC" as const
export const DEMO_TYPE_VAN_CODE = "VAN" as const

const DEMO_TO_SOURCE_TYPE_CODE: Readonly<Record<string, string>> =
  Object.fromEntries(
    Object.entries(SOURCE_TO_DEMO_TYPE_CODE).map(([src, demo]) => [demo, src])
  ) as Record<string, string>

/** Map a stored/source transport type code to the demo label shown in the UI. */
export function demoTypeDisplay(value: string | undefined | null): string {
  const c = String(value ?? "").trim()
  return SOURCE_TO_DEMO_TYPE_CODE[c] ?? c
}

export function typeCodeForReferenceLookup(code: string): string {
  const c = String(code ?? "").trim()
  return DEMO_TO_SOURCE_TYPE_CODE[c] ?? c
}

/** Brand / enseigne `brand` on event rows: source → demo. */
export const SOURCE_TO_DEMO_BRAND_CODE: Readonly<Record<string, string>> = {
  DEP: "WHS",
  CMI: "MKT",
  PLA: "CHY",
  CMF: "FRA",
  EXP: "XPS",
  ROB: "RPS",
}

const DEMO_TO_SOURCE_BRAND_CODE: Readonly<Record<string, string>> =
  Object.fromEntries(
    Object.entries(SOURCE_TO_DEMO_BRAND_CODE).map(([src, demo]) => [demo, src])
  ) as Record<string, string>

export function demoBrandDisplay(value: string | undefined | null): string {
  const c = String(value ?? "").trim()
  if (!c) return c
  return SOURCE_TO_DEMO_BRAND_CODE[c] ?? c
}

export function brandCodeForReferenceLookup(code: string): string {
  const c = String(code ?? "").trim()
  return DEMO_TO_SOURCE_BRAND_CODE[c] ?? c
}

/** Flow / delivery code: source (CSV) → demo label in the UI. */
export const SOURCE_TO_DEMO_FLOW_CODE: Readonly<Record<string, string>> = {
  FRS: "FSH",
  SEC: "DGD",
  PSC: "FPR",
}

const DEMO_TO_SOURCE_FLOW_CODE: Readonly<Record<string, string>> =
  Object.fromEntries(
    Object.entries(SOURCE_TO_DEMO_FLOW_CODE).map(([src, demo]) => [demo, src])
  ) as Record<string, string>

export function demoFlowCodeDisplay(value: string | undefined | null): string {
  const c = String(value ?? "").trim()
  return SOURCE_TO_DEMO_FLOW_CODE[c] ?? c
}

export function flowCodeForReferenceLookup(code: string): string {
  const c = String(code ?? "").trim()
  return DEMO_TO_SOURCE_FLOW_CODE[c] ?? c
}

/**
 * Partner / editor `editor` on event rows. JSON often uses `DISTRI-LOG`; reference tables use `DISTRILOG`.
 */
export const SOURCE_TO_DEMO_EDITOR_CODE: Readonly<Record<string, string>> = {
  JOST: "TRVO",
  "DISTRI-LOG": "FLYP",
  DISTRILOG: "FLYP",
}

const DEMO_TO_SOURCE_EDITOR_CODE: Readonly<Record<string, string>> = {
  TRVO: "JOST",
  FLYP: "DISTRILOG",
}

export function demoEditorDisplay(value: string | undefined | null): string {
  const c = String(value ?? "").trim()
  if (!c) return c
  return SOURCE_TO_DEMO_EDITOR_CODE[c] ?? c
}

/** Resolve demo editor code or raw CSV variant to the `reference-tables.json` editors[].code key. */
export function editorCodeForReferenceLookup(code: string): string {
  const c = String(code ?? "").trim()
  const fromDemo = DEMO_TO_SOURCE_EDITOR_CODE[c]
  if (fromDemo) return fromDemo
  if (c === "DISTRI-LOG") return "DISTRILOG"
  return c
}

/**
 * Store / depot id shown in lists and copy. Data & `locationFile` stay on source suffixes (GB, CA).
 * Suffix rules: **GB→AA**, **CA→BB** on the last two characters.
 */
export function demoDepotDisplay(value: string | undefined | null): string {
  const s = String(value ?? "").trim()
  if (!s) return s
  if (s.endsWith("GB")) return s.slice(0, -2) + "AA"
  if (s.endsWith("CA")) return s.slice(0, -2) + "BB"
  return s
}

/** Map a searched or displayed demo depot id back to the source key (for rare URL/query use). */
export function depotSourceFromDemoDisplay(value: string | undefined | null): string {
  const s = String(value ?? "").trim()
  if (!s) return s
  if (s.endsWith("AA")) return s.slice(0, -2) + "GB"
  if (s.endsWith("BB")) return s.slice(0, -2) + "CA"
  return s
}
