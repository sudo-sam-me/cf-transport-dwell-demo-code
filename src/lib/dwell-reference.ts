import type { ReferenceTables } from "@/types/dwell"
import {
  eventCodeForReferenceLookup,
  typeCodeForReferenceLookup,
  brandCodeForReferenceLookup,
  editorCodeForReferenceLookup,
  flowCodeForReferenceLookup,
} from "@/lib/demo-terminology"

// Intentionally no in-memory caching: reference lookups are generated into
// `public/data` and should reflect the latest CSV processing immediately.

export async function getReferenceTables(): Promise<ReferenceTables> {
  const res = await fetch(`/data/reference-tables.json?cb=${Date.now()}`, {
    cache: "no-store",
  })
  return res.json()
}

function buildLookup(items: { code: string; [k: string]: string }[], valueKey: string): Record<string, string> {
  const map: Record<string, string> = {}
  for (const item of items) {
    map[item.code] = (item as Record<string, string>)[valueKey] || item.code
  }
  return map
}

let eventLookup: Record<string, string> | null = null
let typeLookup: Record<string, string> | null = null
let brandLookup: Record<string, string> | null = null
let codeLookup: Record<string, string> | null = null
let unitLookup: Record<string, string> | null = null
let editorLookup: Record<string, string> | null = null

export async function initReferenceLookups(): Promise<void> {
  const tables = await getReferenceTables()
  eventLookup = buildLookup(tables.events, "meaningEN")
  typeLookup = buildLookup(tables.types, "descriptionEN")
  brandLookup = buildLookup(tables.brands, "description")
  codeLookup = buildLookup(tables.codes, "meaningEN")
  unitLookup = buildLookup(tables.units, "descriptionEN")
  editorLookup = buildLookup(tables.editors, "description")
}

export function decodeEvent(code: string): string {
  const key = eventCodeForReferenceLookup(code)
  return eventLookup?.[key] || code
}

export function decodeType(code: string): string {
  const key = typeCodeForReferenceLookup(code)
  return typeLookup?.[key] || code
}

export function decodeBrand(code: string): string {
  const key = brandCodeForReferenceLookup(code)
  return brandLookup?.[key] || code
}

export function decodeCode(code: string): string {
  const key = flowCodeForReferenceLookup(code)
  return codeLookup?.[key] || code
}

export function decodeUnit(code: string): string {
  return unitLookup?.[code] || code
}

export function decodeEditor(code: string): string {
  const key = editorCodeForReferenceLookup(code)
  return editorLookup?.[key] || code
}
