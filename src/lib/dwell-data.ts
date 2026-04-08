import type {
  LocationSummary,
  LocationWeekday,
  LocationMonthly,
  EventDetail,
  ActionLog,
  DeviationCategory,
  RootCauseGroup,
  RootCauseGroupWithTrend,
  MonthlyTrendPoint,
} from "@/types/dwell"
import {
  demoEventDisplay,
  demoTypeDisplay,
  demoBrandDisplay,
  demoEditorDisplay,
  demoFlowCodeDisplay,
} from "@/lib/demo-terminology"

// ---- Shared Constants ----

export const HOURLY_RATE = 40

// ---- Data Fetching ----

// Intentionally no in-memory caching: the UI reads generated JSON from `public/data`,
// and after CSV re-processing we want the next request to reflect fresh data immediately.

export async function getLocationsSummary(): Promise<LocationSummary[]> {
  const res = await fetch(`/data/locations-summary.json?cb=${Date.now()}`, {
    cache: "no-store",
  })
  return res.json()
}

export async function getWeekdaySummary(): Promise<LocationWeekday[]> {
  const res = await fetch(`/data/weekday-summary.json?cb=${Date.now()}`, {
    cache: "no-store",
  })
  return res.json()
}

export async function getMonthlySummary(): Promise<LocationMonthly[]> {
  const res = await fetch(`/data/monthly-summary.json?cb=${Date.now()}`, {
    cache: "no-store",
  })
  return res.json()
}

export async function getLocationEvents(
  locationFile: string
): Promise<EventDetail[]> {
  const res = await fetch(`/data/locations/${locationFile}?cb=${Date.now()}`, {
    cache: "no-store",
  })
  const raw: unknown = await res.json()
  if (!Array.isArray(raw)) return []
  return (raw as EventDetail[]).map((row) => ({
    ...row,
    event: demoEventDisplay(row.event),
    type: demoTypeDisplay(row.type),
    brand: demoBrandDisplay(row.brand),
    editor: demoEditorDisplay(row.editor),
    code: demoFlowCodeDisplay(row.code),
  }))
}

// ---- Deviation Category Helpers ----

export const CATEGORY_ORDER: DeviationCategory[] = [
  "Critical",
  "High",
  "Medium",
  "Slightly Above",
  "On Track",
]

export const CATEGORY_COLORS: Record<
  DeviationCategory,
  { bg: string; text: string; border: string; badge: string }
> = {
  Critical: {
    bg: "bg-red-50 dark:bg-red-950/30",
    text: "text-red-700 dark:text-red-400",
    border: "border-red-200 dark:border-red-800",
    badge: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300",
  },
  High: {
    bg: "bg-orange-50 dark:bg-orange-950/30",
    text: "text-orange-700 dark:text-orange-400",
    border: "border-orange-200 dark:border-orange-800",
    badge:
      "bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300",
  },
  Medium: {
    bg: "bg-amber-50 dark:bg-amber-950/30",
    text: "text-amber-700 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-800",
    badge:
      "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300",
  },
  "Slightly Above": {
    bg: "bg-blue-50 dark:bg-blue-950/30",
    text: "text-blue-700 dark:text-blue-400",
    border: "border-blue-200 dark:border-blue-800",
    badge: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300",
  },
  "On Track": {
    bg: "bg-green-50 dark:bg-green-950/30",
    text: "text-green-700 dark:text-green-400",
    border: "border-green-200 dark:border-green-800",
    badge:
      "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
  },
}

export function getCategoryFromDeviation(deviation: number): DeviationCategory {
  if (deviation <= 0) return "On Track"
  if (deviation <= 5) return "Slightly Above"
  if (deviation <= 10) return "Medium"
  if (deviation <= 15) return "High"
  return "Critical"
}

// ---- Root Cause Analysis ----

type DimensionKey =
  | "event"
  | "code"
  | "brand"
  | "type"
  | "trailer"
  | "editor"
  | "unit"
  | "truck"

const DIMENSION_LABELS: Record<DimensionKey, string> = {
  event: "Event Type",
  code: "Delivery Code",
  brand: "Brand",
  type: "Truck Type",
  trailer: "Trailer",
  editor: "Logistics Partner",
  unit: "Unit",
  truck: "Truck Asset",
}

export function getDimensionLabel(key: string): string {
  return DIMENSION_LABELS[key as DimensionKey] || key
}

export function buildRootCauseGroups(
  events: EventDetail[],
  dimensionKey: DimensionKey
): RootCauseGroup[] {
  const groups: Record<
    string,
    { count: number; criticalCount: number; lostMinutes: number }
  > = {}

  for (const e of events) {
    const val = e[dimensionKey] || "(empty)"
    if (!groups[val]) groups[val] = { count: 0, criticalCount: 0, lostMinutes: 0 }
    groups[val].count++
    if (e.deviationCategory === "Critical") groups[val].criticalCount++
    if (e.deviation > 0) groups[val].lostMinutes += e.deviation
  }

  return Object.entries(groups)
    .map(([value, data]) => ({
      dimension: getDimensionLabel(dimensionKey),
      value,
      count: data.count,
      criticalCount: data.criticalCount,
      percentCritical:
        data.count > 0
          ? Math.round((data.criticalCount / data.count) * 10000) / 100
          : 0,
      totalLostMinutes: data.lostMinutes,
    }))
    .sort((a, b) => b.criticalCount - a.criticalCount)
}

export function buildWeekdayGroups(events: EventDetail[]): RootCauseGroup[] {
  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ]
  const groups: Record<
    string,
    { count: number; criticalCount: number; lostMinutes: number }
  > = {}

  for (const e of events) {
    if (!e.arrivalTime) continue
    const date = new Date(e.arrivalTime)
    if (isNaN(date.getTime())) continue
    const dayName = dayNames[date.getDay()]
    if (!groups[dayName])
      groups[dayName] = { count: 0, criticalCount: 0, lostMinutes: 0 }
    groups[dayName].count++
    if (e.deviationCategory === "Critical") groups[dayName].criticalCount++
    if (e.deviation > 0) groups[dayName].lostMinutes += e.deviation
  }

  const dayOrder = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ]
  return dayOrder
    .filter((d) => groups[d])
    .map((d) => ({
      dimension: "Weekday",
      value: d,
      count: groups[d].count,
      criticalCount: groups[d].criticalCount,
      percentCritical:
        groups[d].count > 0
          ? Math.round((groups[d].criticalCount / groups[d].count) * 10000) /
            100
          : 0,
      totalLostMinutes: groups[d].lostMinutes,
    }))
}

const MONTH_ORDER = ["Oct", "Nov", "Dec"]

function getMonthKey(dateStr: string): string | null {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return null
  const m = d.getMonth()
  if (m === 9) return "Oct"
  if (m === 10) return "Nov"
  if (m === 11) return "Dec"
  return null
}

export function buildRootCauseGroupsWithTrend(
  events: EventDetail[],
  dimensionKey: DimensionKey
): RootCauseGroupWithTrend[] {
  const groups: Record<
    string,
    {
      count: number
      criticalCount: number
      lostMinutes: number
      monthly: Record<string, { count: number; criticalCount: number; lostMinutes: number }>
    }
  > = {}

  for (const e of events) {
    const val = e[dimensionKey] || "(empty)"
    if (!groups[val]) {
      groups[val] = {
        count: 0,
        criticalCount: 0,
        lostMinutes: 0,
        monthly: { Oct: { count: 0, criticalCount: 0, lostMinutes: 0 }, Nov: { count: 0, criticalCount: 0, lostMinutes: 0 }, Dec: { count: 0, criticalCount: 0, lostMinutes: 0 } },
      }
    }
    groups[val].count++
    if (e.deviationCategory === "Critical") groups[val].criticalCount++
    if (e.deviation > 0) groups[val].lostMinutes += e.deviation

    const mk = getMonthKey(e.arrivalTime)
    if (mk && groups[val].monthly[mk]) {
      groups[val].monthly[mk].count++
      if (e.deviationCategory === "Critical") groups[val].monthly[mk].criticalCount++
      if (e.deviation > 0) groups[val].monthly[mk].lostMinutes += e.deviation
    }
  }

  return Object.entries(groups)
    .map(([value, data]) => ({
      dimension: getDimensionLabel(dimensionKey),
      value,
      count: data.count,
      criticalCount: data.criticalCount,
      percentCritical: data.count > 0 ? Math.round((data.criticalCount / data.count) * 10000) / 100 : 0,
      totalLostMinutes: data.lostMinutes,
      trend: MONTH_ORDER.map((m) => ({
        month: m,
        count: data.monthly[m].count,
        criticalCount: data.monthly[m].criticalCount,
        percentCritical: data.monthly[m].count > 0 ? Math.round((data.monthly[m].criticalCount / data.monthly[m].count) * 10000) / 100 : 0,
        totalLostMinutes: data.monthly[m].lostMinutes,
      })),
    }))
    .sort((a, b) => b.criticalCount - a.criticalCount)
}

export function buildWeekdayGroupsWithTrend(events: EventDetail[]): RootCauseGroupWithTrend[] {
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  const groups: Record<
    string,
    {
      count: number
      criticalCount: number
      lostMinutes: number
      monthly: Record<string, { count: number; criticalCount: number; lostMinutes: number }>
    }
  > = {}
  const weekdayTripMap = new Map<
    string,
    {
      dayName: string
      monthKey: string | null
      isCritical: boolean
    }
  >()

  for (const e of events) {
    if (!e.arrivalTime || !e.trip) continue
    const date = new Date(e.arrivalTime)
    if (isNaN(date.getTime())) continue
    const dayName = dayNames[date.getDay()]
    if (!groups[dayName]) {
      groups[dayName] = {
        count: 0,
        criticalCount: 0,
        lostMinutes: 0,
        monthly: { Oct: { count: 0, criticalCount: 0, lostMinutes: 0 }, Nov: { count: 0, criticalCount: 0, lostMinutes: 0 }, Dec: { count: 0, criticalCount: 0, lostMinutes: 0 } },
      }
    }
    if (e.deviation > 0) groups[dayName].lostMinutes += e.deviation

    const mk = getMonthKey(e.arrivalTime)
    if (mk && groups[dayName].monthly[mk] && e.deviation > 0) {
      groups[dayName].monthly[mk].lostMinutes += e.deviation
    }

    const existing = weekdayTripMap.get(e.trip)
    if (!existing) {
      weekdayTripMap.set(e.trip, {
        dayName,
        monthKey: mk,
        isCritical: e.deviationCategory === "Critical",
      })
    } else if (e.deviationCategory === "Critical") {
      existing.isCritical = true
    }
  }

  for (const trip of weekdayTripMap.values()) {
    const dayGroup = groups[trip.dayName]
    if (!dayGroup) continue
    dayGroup.count++
    if (trip.isCritical) dayGroup.criticalCount++

    if (trip.monthKey && dayGroup.monthly[trip.monthKey]) {
      dayGroup.monthly[trip.monthKey].count++
      if (trip.isCritical) dayGroup.monthly[trip.monthKey].criticalCount++
    }
  }

  const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
  return dayOrder
    .filter((d) => groups[d])
    .map((d) => ({
      dimension: "Weekday",
      value: d,
      count: groups[d].count,
      criticalCount: groups[d].criticalCount,
      percentCritical: groups[d].count > 0 ? Math.round((groups[d].criticalCount / groups[d].count) * 10000) / 100 : 0,
      totalLostMinutes: groups[d].lostMinutes,
      trend: MONTH_ORDER.map((m) => ({
        month: m,
        count: groups[d].monthly[m].count,
        criticalCount: groups[d].monthly[m].criticalCount,
        percentCritical: groups[d].monthly[m].count > 0 ? Math.round((groups[d].monthly[m].criticalCount / groups[d].monthly[m].count) * 10000) / 100 : 0,
        totalLostMinutes: groups[d].monthly[m].lostMinutes,
      })),
    }))
}

// ---- Action logs (session memory only — cleared on page reload; not persisted) ----

const ACTIONS_STORAGE_KEY_LEGACY = "dwell-action-logs"

let actionLogsSession: ActionLog[] = []

function initActionLogsCleanup(): void {
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(ACTIONS_STORAGE_KEY_LEGACY)
  } catch {
    /* ignore */
  }
}

if (typeof window !== "undefined") {
  initActionLogsCleanup()
}

export function getActionLogs(): ActionLog[] {
  if (typeof window === "undefined") return []
  return [...actionLogsSession]
}

export function getActionLogsForLocation(depot: string): ActionLog[] {
  return getActionLogs().filter((a) => a.depot === depot)
}

export function saveActionLog(action: ActionLog): void {
  if (typeof window === "undefined") return
  actionLogsSession = [action, ...actionLogsSession]
}

// ---- Formatting Helpers ----

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${String(Math.round(minutes)).padStart(2, "0")}m`
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return m > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${h}h 00m`
}

/**
 * Format dwell duration stored as **minutes** as decimal **hours** (single consistent unit for tables).
 */
export function formatDwellHoursFromMinutes(
  minutes: number,
  decimals: number = 2
): string {
  if (!Number.isFinite(minutes)) return "—"
  const hours = minutes / 60
  return `${hours.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} h`
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`
}
