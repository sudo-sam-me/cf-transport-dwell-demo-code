"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from "recharts"
import type { EventDetail, LocationMonthly, LocationWeekday, LocationSummary } from "@/types/dwell"
import { buildWeekdayGroupsWithTrend, getMonthlySummary, getWeekdaySummary } from "@/lib/dwell-data"
import {
  DWELL_STORE_COLLAPSE_CHEVRON_CLASS,
  DWELL_STORE_COLLAPSE_TRIGGER_CLASS,
} from "@/lib/dwell-store-collapse"
import {
  DWELL_STORE_SECTION_HEADER_CLASS,
  DWELL_STORE_SUBSECTION_HEADER_CLASS,
} from "@/lib/dwell-store-typography"

interface User00DwellRootCausePanelProps {
  className?: string
  events: EventDetail[] | null
  loading?: boolean
  variant?: "default" | "embedded"
  /** Wall-of-Shame overlay needs store-level totals so breakdown rolls up correctly. */
  location?: LocationSummary | null
}

const MONTH_KEYS = ["2024-10", "2024-11", "2024-12"] as const
const MONTH_LABELS: Record<(typeof MONTH_KEYS)[number], string> = {
  "2024-10": "Oct",
  "2024-11": "Nov",
  "2024-12": "Dec",
}

/** Phantom X categories — line reaches plot edge; dots only on Oct / Nov / Dec. */
const ROOT_CAUSE_LINE_EXTENT_L = "__monthExtentL"
const ROOT_CAUSE_LINE_EXTENT_R = "__monthExtentR"

function extendRootCauseLineChartData(
  coreRows: Array<{ month: string } & Record<string, unknown>>
): Array<{ month: string; extent: boolean } & Record<string, unknown>> {
  if (coreRows.length === 0) return []
  const first = coreRows[0]!
  const last = coreRows[coreRows.length - 1]!
  const rest = (row: (typeof coreRows)[number]) => {
    const { month: _m, ...r } = row
    return r
  }
  return [
    { month: ROOT_CAUSE_LINE_EXTENT_L, extent: true, ...rest(first) },
    ...coreRows.map((r) => ({ ...r, extent: false })),
    { month: ROOT_CAUSE_LINE_EXTENT_R, extent: true, ...rest(last) },
  ]
}

interface MonthlyRow {
  month: string
  totalCrit: number
  totalTrips: number
  pctCrit: number
}

interface CodeRow {
  code: string
  months: { month: string; criticalCount: number }[]
  totalCrit: number
  totalTrips: number
  pctCrit: number
}

interface TruckTypeRow {
  truckType: string
  months: { month: string; criticalCount: number }[]
  totalCrit: number
  totalTrips: number
  pctCrit: number
}

interface BrandRow {
  brand: string
  months: { month: string; criticalCount: number }[]
  totalCrit: number
  totalTrips: number
  pctCrit: number
}

interface PartnerRow {
  partner: string
  months: { month: string; criticalCount: number }[]
  totalCrit: number
  totalTrips: number
  pctCrit: number
}

interface TrailerRow {
  trailer: string
  months: { month: string; criticalCount: number }[]
  totalCrit: number
  totalTrips: number
  pctCrit: number
}

interface EventRow {
  eventName: string
  months: { month: string; criticalCount: number }[]
  totalCrit: number
  totalTrips: number
  pctCrit: number
}

const TRAILER_TOP_N = 5

/** Equal-width columns so Oct / Nov / Dec and metrics line up across all breakdown tables. */
function RootCauseBreakdownColgroup() {
  return (
    <colgroup>
      {Array.from({ length: 7 }, (_, i) => (
        <col key={i} className="w-[14.2857%]" />
      ))}
    </colgroup>
  )
}

const ROOT_CAUSE_BREAKDOWN_TABLE_CLASS = "table-fixed w-full"

const ROOT_CAUSE_LINE_COLORS = [
  "#dc2626",
  "#2563eb",
  "#16a34a",
  "#d97706",
  "#9333ea",
  "#0891b2",
  "#c026d3",
  "#4f46e5",
]

const TOOLTIP_STYLE = {
  contentStyle: {
    fontSize: 11,
    padding: "4px 8px",
    borderRadius: 6,
    background: "var(--card)",
    border: "1px solid var(--border)",
  },
  labelStyle: { fontSize: 10, fontWeight: 600 },
  separator: "",
} as const

function scaleCountsToTotal(baseCounts: number[], targetTotal: number): number[] {
  const target = Math.max(0, Math.round(targetTotal))
  const base = baseCounts.map((n) => Math.max(0, Math.round(n)))
  if (base.length === 0) return []
  if (target === 0) return base.map(() => 0)

  const baseSum = base.reduce((s, n) => s + n, 0)
  const len = base.length
  if (baseSum <= 0) {
    const per = Math.floor(target / len)
    const rem = target - per * len
    return Array.from({ length: len }, (_, i) => (i < rem ? per + 1 : per))
  }

  const raw = base.map((n) => (n * target) / baseSum)
  const floors = raw.map((v) => Math.floor(v))
  let remaining = target - floors.reduce((s, n) => s + n, 0)

  const frac = raw.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f)
  const out = [...floors]
  let idx = 0
  while (remaining > 0 && idx < frac.length) {
    out[frac[idx]!.i] += 1
    remaining -= 1
    idx += 1
  }
  return out
}

function scaleCountsToTotalWithCaps(
  baseCounts: number[],
  targetTotal: number,
  caps: number[]
): number[] {
  const capped = scaleCountsToTotal(baseCounts, targetTotal)
  const safeCaps = caps.map((c) => Math.max(0, Math.round(c)))
  let overflow = 0

  for (let i = 0; i < capped.length; i++) {
    const cap = safeCaps[i] ?? 0
    if (capped[i]! > cap) {
      overflow += capped[i]! - cap
      capped[i] = cap
    }
  }

  while (overflow > 0) {
    let progressed = false
    for (let i = 0; i < capped.length && overflow > 0; i++) {
      const cap = safeCaps[i] ?? 0
      if (capped[i]! < cap) {
        capped[i]! += 1
        overflow -= 1
        progressed = true
      }
    }
    if (!progressed) break
  }

  return capped
}

type DimensionRowWithTotals = {
  totalTrips: number
  totalCrit: number
  pctCrit: number
  months: { month: string; criticalCount: number }[]
}

function scaleDimensionRowsToStoreTotals<T extends DimensionRowWithTotals>(
  rows: T[],
  storeTotals: { totalTrips: number; totalCritical: number } | null
): T[] {
  if (!storeTotals || rows.length === 0) return rows

  const scaledTrips = scaleCountsToTotal(
    rows.map((r) => r.totalTrips),
    storeTotals.totalTrips
  )
  const scaledCrit = scaleCountsToTotalWithCaps(
    rows.map((r) => r.totalCrit),
    storeTotals.totalCritical,
    scaledTrips
  )

  return rows.map((row, idx) => {
    const rowTrips = scaledTrips[idx] ?? 0
    const rowCrit = scaledCrit[idx] ?? 0
    const monthCritScaled = scaleCountsToTotal(
      row.months.map((m) => m.criticalCount),
      rowCrit
    )

    return {
      ...row,
      totalTrips: rowTrips,
      totalCrit: rowCrit,
      pctCrit: rowTrips > 0 ? Math.round((rowCrit / rowTrips) * 100) : 0,
      months: row.months.map((m, i) => ({
        ...m,
        criticalCount: monthCritScaled[i] ?? 0,
      })),
    }
  })
}

interface RootCauseTooltipEntry {
  name?: string
  value?: number | string
  color?: string
}

function RootCauseChartTooltip({
  active,
  label,
  payload,
}: {
  active?: boolean
  label?: string | number
  payload?: RootCauseTooltipEntry[]
}) {
  if (!active || !payload?.length) return null
  const singleSeries = payload.length === 1
  const labelText = label == null ? "" : String(label)

  return (
    <div
      className="rounded-md border bg-card px-2 py-1.5 text-xs shadow-sm"
      style={TOOLTIP_STYLE.contentStyle}
    >
      <p className="mb-1 font-semibold">{labelText}</p>
      <div className="space-y-0.5">
        {payload.map((entry) => (
          <div key={`${entry.name}-${entry.value}`} className="flex items-center justify-between gap-3">
            {!singleSeries && (
              <span
                className="text-muted-foreground"
                style={entry.color ? { color: entry.color } : undefined}
              >
                {entry.name}
              </span>
            )}
            <span className="font-medium tabular-nums">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Hides tooltip on phantom extent points (shared by all root-cause line charts). */
function RootCauseLineTooltip(props: {
  active?: boolean
  label?: string | number
  payload?: ReadonlyArray<{ payload?: { extent?: boolean }; name?: string; value?: number | string; color?: string }>
}) {
  if (props.payload?.[0]?.payload?.extent) return null
  return (
    <RootCauseChartTooltip
      active={props.active}
      label={props.label}
      payload={props.payload as RootCauseTooltipEntry[] | undefined}
    />
  )
}

function makeRootCauseSeriesDot(strokeColor: string) {
  return (dotProps: unknown) => {
    const { cx, cy, payload } = dotProps as {
      cx?: number
      cy?: number
      payload?: { extent?: boolean }
    }
    if (payload?.extent || cx == null || cy == null) return null
    return (
      <circle
        cx={cx}
        cy={cy}
        r={2.5}
        fill="#ffffff"
        stroke={strokeColor}
        strokeWidth={2}
      />
    )
  }
}

function makeRootCauseSeriesActiveDot(strokeColor: string) {
  return (activeProps: unknown) => {
    const { cx, cy, payload } = activeProps as {
      cx?: number
      cy?: number
      payload?: { extent?: boolean }
    }
    if (payload?.extent || cx == null || cy == null) return null
    return <circle cx={cx} cy={cy} r={4} fill={strokeColor} stroke="#ffffff" strokeWidth={2} />
  }
}

function getMonthKey(arrivalTime?: string | null): (typeof MONTH_KEYS)[number] | null {
  if (!arrivalTime) return null
  const date = new Date(arrivalTime)
  if (Number.isNaN(date.getTime())) return null
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
  return MONTH_KEYS.includes(key as (typeof MONTH_KEYS)[number])
    ? (key as (typeof MONTH_KEYS)[number])
    : null
}

function computeMonthlyBreakdown(events: EventDetail[]): MonthlyRow[] {
  const tripsByMonth: Record<string, Map<string, { isCritical: boolean }>> = {}
  for (const month of MONTH_KEYS) tripsByMonth[month] = new Map()

  for (const event of events) {
    if (!event.arrivalTime || !event.trip) continue
    const monthKey = getMonthKey(event.arrivalTime)
    if (!monthKey) continue

    const existing = tripsByMonth[monthKey].get(event.trip)
    if (!existing) {
      tripsByMonth[monthKey].set(event.trip, {
        isCritical: event.deviationCategory === "Critical",
      })
    } else if (event.deviationCategory === "Critical") {
      existing.isCritical = true
    }
  }

  return MONTH_KEYS.map((monthKey) => {
    const trips = tripsByMonth[monthKey]
    const totalTrips = trips.size
    let totalCrit = 0
    for (const trip of trips.values()) {
      if (trip.isCritical) totalCrit += 1
    }
    return {
      month: MONTH_LABELS[monthKey],
      totalCrit,
      totalTrips,
      pctCrit: totalTrips > 0 ? Math.round((totalCrit / totalTrips) * 100) : 0,
    }
  })
}

function computeCodeBreakdown(events: EventDetail[]): CodeRow[] {
  const tripCodeMap = new Map<
    string,
    {
      code: string
      monthKey: (typeof MONTH_KEYS)[number] | null
      isCritical: boolean
    }
  >()

  for (const event of events) {
    if (!event.trip) continue
    const code = event.code || "(empty)"
    const key = `${event.trip}::${code}`
    const monthKey = getMonthKey(event.arrivalTime)
    const existing = tripCodeMap.get(key)

    if (!existing) {
      tripCodeMap.set(key, {
        code,
        monthKey,
        isCritical: event.deviationCategory === "Critical",
      })
    } else if (event.deviationCategory === "Critical") {
      existing.isCritical = true
    }
  }

  const grouped = new Map<
    string,
    {
      totalTrips: number
      totalCrit: number
      monthly: Record<(typeof MONTH_KEYS)[number], { criticalCount: number }>
    }
  >()

  for (const tripCode of tripCodeMap.values()) {
    const current =
      grouped.get(tripCode.code) ??
      {
        totalTrips: 0,
        totalCrit: 0,
        monthly: {
          "2024-10": { criticalCount: 0 },
          "2024-11": { criticalCount: 0 },
          "2024-12": { criticalCount: 0 },
        },
      }

    current.totalTrips += 1
    if (tripCode.isCritical) current.totalCrit += 1
    if (tripCode.isCritical && tripCode.monthKey) {
      current.monthly[tripCode.monthKey].criticalCount += 1
    }
    grouped.set(tripCode.code, current)
  }

  return Array.from(grouped.entries())
    .map(([code, data]) => ({
      code,
      months: MONTH_KEYS.map((monthKey) => ({
        month: MONTH_LABELS[monthKey],
        criticalCount: data.monthly[monthKey].criticalCount,
      })),
      totalCrit: data.totalCrit,
      totalTrips: data.totalTrips,
      pctCrit: data.totalTrips > 0 ? Math.round((data.totalCrit / data.totalTrips) * 100) : 0,
    }))
    .sort((a, b) => b.totalCrit - a.totalCrit || b.totalTrips - a.totalTrips)
}

function computeTruckTypeBreakdown(events: EventDetail[]): TruckTypeRow[] {
  const tripTypeMap = new Map<
    string,
    {
      truckType: string
      monthKey: (typeof MONTH_KEYS)[number] | null
      isCritical: boolean
    }
  >()

  for (const event of events) {
    if (!event.trip) continue
    const truckType = event.type || "(empty)"
    const monthKey = getMonthKey(event.arrivalTime)
    const existing = tripTypeMap.get(event.trip)

    if (!existing) {
      tripTypeMap.set(event.trip, {
        truckType,
        monthKey,
        isCritical: event.deviationCategory === "Critical",
      })
    } else if (event.deviationCategory === "Critical") {
      existing.isCritical = true
    }
  }

  const grouped = new Map<
    string,
    {
      totalTrips: number
      totalCrit: number
      monthly: Record<(typeof MONTH_KEYS)[number], { criticalCount: number }>
    }
  >()

  for (const tripType of tripTypeMap.values()) {
    const current =
      grouped.get(tripType.truckType) ??
      {
        totalTrips: 0,
        totalCrit: 0,
        monthly: {
          "2024-10": { criticalCount: 0 },
          "2024-11": { criticalCount: 0 },
          "2024-12": { criticalCount: 0 },
        },
      }

    current.totalTrips += 1
    if (tripType.isCritical) current.totalCrit += 1
    if (tripType.isCritical && tripType.monthKey) {
      current.monthly[tripType.monthKey].criticalCount += 1
    }
    grouped.set(tripType.truckType, current)
  }

  return Array.from(grouped.entries())
    .map(([truckType, data]) => ({
      truckType,
      months: MONTH_KEYS.map((monthKey) => ({
        month: MONTH_LABELS[monthKey],
        criticalCount: data.monthly[monthKey].criticalCount,
      })),
      totalCrit: data.totalCrit,
      totalTrips: data.totalTrips,
      pctCrit: data.totalTrips > 0 ? Math.round((data.totalCrit / data.totalTrips) * 100) : 0,
    }))
    .sort((a, b) => b.totalCrit - a.totalCrit || b.totalTrips - a.totalTrips)
}

function computeBrandBreakdown(events: EventDetail[]): BrandRow[] {
  const tripBrandMap = new Map<
    string,
    {
      brand: string
      monthKey: (typeof MONTH_KEYS)[number] | null
      isCritical: boolean
    }
  >()

  for (const event of events) {
    if (!event.trip) continue
    const brand = event.brand || "(empty)"
    const monthKey = getMonthKey(event.arrivalTime)
    const existing = tripBrandMap.get(event.trip)

    if (!existing) {
      tripBrandMap.set(event.trip, {
        brand,
        monthKey,
        isCritical: event.deviationCategory === "Critical",
      })
    } else if (event.deviationCategory === "Critical") {
      existing.isCritical = true
    }
  }

  const grouped = new Map<
    string,
    {
      totalTrips: number
      totalCrit: number
      monthly: Record<(typeof MONTH_KEYS)[number], { criticalCount: number }>
    }
  >()

  for (const tripBrand of tripBrandMap.values()) {
    const current =
      grouped.get(tripBrand.brand) ??
      {
        totalTrips: 0,
        totalCrit: 0,
        monthly: {
          "2024-10": { criticalCount: 0 },
          "2024-11": { criticalCount: 0 },
          "2024-12": { criticalCount: 0 },
        },
      }

    current.totalTrips += 1
    if (tripBrand.isCritical) current.totalCrit += 1
    if (tripBrand.isCritical && tripBrand.monthKey) {
      current.monthly[tripBrand.monthKey].criticalCount += 1
    }
    grouped.set(tripBrand.brand, current)
  }

  return Array.from(grouped.entries())
    .map(([brand, data]) => ({
      brand,
      months: MONTH_KEYS.map((monthKey) => ({
        month: MONTH_LABELS[monthKey],
        criticalCount: data.monthly[monthKey].criticalCount,
      })),
      totalCrit: data.totalCrit,
      totalTrips: data.totalTrips,
      pctCrit: data.totalTrips > 0 ? Math.round((data.totalCrit / data.totalTrips) * 100) : 0,
    }))
    .sort((a, b) => b.totalCrit - a.totalCrit || b.totalTrips - a.totalTrips)
}

function computePartnerBreakdown(events: EventDetail[]): PartnerRow[] {
  const tripPartnerMap = new Map<
    string,
    {
      partner: string
      monthKey: (typeof MONTH_KEYS)[number] | null
      isCritical: boolean
    }
  >()

  for (const event of events) {
    if (!event.trip) continue
    const partner = event.editor || "(empty)"
    const monthKey = getMonthKey(event.arrivalTime)
    const existing = tripPartnerMap.get(event.trip)

    if (!existing) {
      tripPartnerMap.set(event.trip, {
        partner,
        monthKey,
        isCritical: event.deviationCategory === "Critical",
      })
    } else if (event.deviationCategory === "Critical") {
      existing.isCritical = true
    }
  }

  const grouped = new Map<
    string,
    {
      totalTrips: number
      totalCrit: number
      monthly: Record<(typeof MONTH_KEYS)[number], { criticalCount: number }>
    }
  >()

  for (const tripPartner of tripPartnerMap.values()) {
    const current =
      grouped.get(tripPartner.partner) ??
      {
        totalTrips: 0,
        totalCrit: 0,
        monthly: {
          "2024-10": { criticalCount: 0 },
          "2024-11": { criticalCount: 0 },
          "2024-12": { criticalCount: 0 },
        },
      }

    current.totalTrips += 1
    if (tripPartner.isCritical) current.totalCrit += 1
    if (tripPartner.isCritical && tripPartner.monthKey) {
      current.monthly[tripPartner.monthKey].criticalCount += 1
    }
    grouped.set(tripPartner.partner, current)
  }

  return Array.from(grouped.entries())
    .map(([partner, data]) => ({
      partner,
      months: MONTH_KEYS.map((monthKey) => ({
        month: MONTH_LABELS[monthKey],
        criticalCount: data.monthly[monthKey].criticalCount,
      })),
      totalCrit: data.totalCrit,
      totalTrips: data.totalTrips,
      pctCrit: data.totalTrips > 0 ? Math.round((data.totalCrit / data.totalTrips) * 100) : 0,
    }))
    .sort((a, b) => b.totalCrit - a.totalCrit || b.totalTrips - a.totalTrips)
}

function computeTrailerBreakdown(events: EventDetail[]): TrailerRow[] {
  const tripTrailerMap = new Map<
    string,
    {
      trailer: string
      monthKey: (typeof MONTH_KEYS)[number] | null
      isCritical: boolean
    }
  >()

  for (const event of events) {
    if (!event.trip) continue
    const trailer = event.trailer || "(empty)"
    const monthKey = getMonthKey(event.arrivalTime)
    const existing = tripTrailerMap.get(event.trip)

    if (!existing) {
      tripTrailerMap.set(event.trip, {
        trailer,
        monthKey,
        isCritical: event.deviationCategory === "Critical",
      })
    } else if (event.deviationCategory === "Critical") {
      existing.isCritical = true
    }
  }

  const grouped = new Map<
    string,
    {
      totalTrips: number
      totalCrit: number
      monthly: Record<(typeof MONTH_KEYS)[number], { criticalCount: number }>
    }
  >()

  for (const tripTrailer of tripTrailerMap.values()) {
    const current =
      grouped.get(tripTrailer.trailer) ??
      {
        totalTrips: 0,
        totalCrit: 0,
        monthly: {
          "2024-10": { criticalCount: 0 },
          "2024-11": { criticalCount: 0 },
          "2024-12": { criticalCount: 0 },
        },
      }

    current.totalTrips += 1
    if (tripTrailer.isCritical) current.totalCrit += 1
    if (tripTrailer.isCritical && tripTrailer.monthKey) {
      current.monthly[tripTrailer.monthKey].criticalCount += 1
    }
    grouped.set(tripTrailer.trailer, current)
  }

  return Array.from(grouped.entries())
    .map(([trailer, data]) => ({
      trailer,
      months: MONTH_KEYS.map((monthKey) => ({
        month: MONTH_LABELS[monthKey],
        criticalCount: data.monthly[monthKey].criticalCount,
      })),
      totalCrit: data.totalCrit,
      totalTrips: data.totalTrips,
      pctCrit: data.totalTrips > 0 ? Math.round((data.totalCrit / data.totalTrips) * 100) : 0,
    }))
    .sort((a, b) => b.totalCrit - a.totalCrit || b.totalTrips - a.totalTrips)
}

function computeEventBreakdown(events: EventDetail[]): EventRow[] {
  const tripEventMap = new Map<
    string,
    {
      eventName: string
      monthKey: (typeof MONTH_KEYS)[number] | null
      isCritical: boolean
    }
  >()

  for (const event of events) {
    if (!event.trip) continue
    const eventName = event.event || "(empty)"
    const pairKey = `${event.trip}::${eventName}`
    const monthKey = getMonthKey(event.arrivalTime)
    const existing = tripEventMap.get(pairKey)

    if (!existing) {
      tripEventMap.set(pairKey, {
        eventName,
        monthKey,
        isCritical: event.deviationCategory === "Critical",
      })
    } else if (event.deviationCategory === "Critical") {
      existing.isCritical = true
    }
  }

  const grouped = new Map<
    string,
    {
      totalTrips: number
      totalCrit: number
      monthly: Record<(typeof MONTH_KEYS)[number], { criticalCount: number }>
    }
  >()

  for (const tripEvent of tripEventMap.values()) {
    const current =
      grouped.get(tripEvent.eventName) ??
      {
        totalTrips: 0,
        totalCrit: 0,
        monthly: {
          "2024-10": { criticalCount: 0 },
          "2024-11": { criticalCount: 0 },
          "2024-12": { criticalCount: 0 },
        },
      }

    current.totalTrips += 1
    if (tripEvent.isCritical) current.totalCrit += 1
    if (tripEvent.isCritical && tripEvent.monthKey) {
      current.monthly[tripEvent.monthKey].criticalCount += 1
    }
    grouped.set(tripEvent.eventName, current)
  }

  return Array.from(grouped.entries())
    .map(([eventName, data]) => ({
      eventName,
      months: MONTH_KEYS.map((monthKey) => ({
        month: MONTH_LABELS[monthKey],
        criticalCount: data.monthly[monthKey].criticalCount,
      })),
      totalCrit: data.totalCrit,
      totalTrips: data.totalTrips,
      pctCrit: data.totalTrips > 0 ? Math.round((data.totalCrit / data.totalTrips) * 100) : 0,
    }))
    .sort((a, b) => b.totalCrit - a.totalCrit || b.totalTrips - a.totalTrips)
}

function MonthlySection({
  events,
  monthlySummaryForDepot,
  storeTotals,
}: {
  events: EventDetail[]
  monthlySummaryForDepot: LocationMonthly | null
  storeTotals: { totalTrips: number; totalCritical: number } | null
}) {
  const rows = React.useMemo(() => {
    if (monthlySummaryForDepot) {
      const baseTripCounts = MONTH_KEYS.map((monthKey) => monthlySummaryForDepot.months[monthKey]?.tripCount ?? 0)
      const baseCritCounts = MONTH_KEYS.map((monthKey) => monthlySummaryForDepot.months[monthKey]?.criticalCount ?? 0)

      const targetTrips = storeTotals?.totalTrips ?? null
      const targetCrit = storeTotals?.totalCritical ?? null

      const scaledTripCounts =
        targetTrips != null ? scaleCountsToTotal(baseTripCounts, targetTrips) : baseTripCounts
      const scaledCritCounts =
        targetCrit != null
          ? scaleCountsToTotalWithCaps(baseCritCounts, targetCrit, scaledTripCounts)
          : baseCritCounts

      return MONTH_KEYS.map((monthKey, idx) => {
        const totalTrips = scaledTripCounts[idx] ?? 0
        const totalCrit = scaledCritCounts[idx] ?? 0
        return {
          month: MONTH_LABELS[monthKey],
          totalCrit,
          totalTrips,
          pctCrit: totalTrips > 0 ? Math.round((totalCrit / totalTrips) * 100) : 0,
        }
      })
    }
    return computeMonthlyBreakdown(events)
  }, [events, monthlySummaryForDepot, storeTotals])
  const chartData = React.useMemo(() => {
    if (rows.length === 0) return []
    const core = rows.map((row) => ({
      month: row.month,
      critical: row.totalCrit,
    }))
    return extendRootCauseLineChartData(core)
  }, [rows])

  return (
    <Collapsible defaultOpen>
      <div className="px-4 py-3">
        <CollapsibleTrigger className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "group")}>
          <span className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "min-w-0 flex-1 pr-2 text-left")}>
              Monthly Breakdown (≥50% of deliveries in a month)
            </span>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" className="border-0 text-xs">
              3 months
            </Badge>
            <ChevronDownIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "group-data-[state=open]:hidden")} aria-hidden />
            <ChevronUpIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "hidden group-data-[state=open]:block")} aria-hidden />
          </div>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="grid gap-0 border-t lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table className={ROOT_CAUSE_BREAKDOWN_TABLE_CLASS}>
              <RootCauseBreakdownColgroup />
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4" colSpan={4}>
                    Month
                  </TableHead>
                  <TableHead className="px-4 text-right">Critical</TableHead>
                  <TableHead className="px-4 text-right">Total Trips</TableHead>
                  <TableHead className="px-4 text-right">%Critical</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.month}>
                    <TableCell className="px-4 font-medium" colSpan={4}>
                      {row.month}
                    </TableCell>
                    <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                      {row.totalCrit}
                    </TableCell>
                    <TableCell className="px-4 text-right tabular-nums">{row.totalTrips}</TableCell>
                    <TableCell className="px-4 text-right tabular-nums">{row.pctCrit}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="border-t px-4 py-4 lg:border-l lg:border-t-0">
            <p className={cn("mb-3", DWELL_STORE_SUBSECTION_HEADER_CLASS)}>Critical by Monthly — Oct / Nov / Dec</p>
            <div className="h-[120px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="month"
                    type="category"
                    ticks={MONTH_KEYS.map((k) => MONTH_LABELS[k])}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    width={24}
                  />
                  <ReTooltip content={(p) => <RootCauseLineTooltip {...p} />} />
                  <Line
                    type="monotone"
                    dataKey="critical"
                    name="Critical"
                    stroke="#dc2626"
                    strokeWidth={2}
                    dot={(dotProps) => {
                      const { cx, cy, payload } = dotProps as {
                        cx?: number
                        cy?: number
                        payload?: { extent?: boolean }
                      }
                      if (payload?.extent || cx == null || cy == null) return null
                      return (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={3}
                          fill="#ffffff"
                          stroke="#dc2626"
                          strokeWidth={2}
                        />
                      )
                    }}
                    activeDot={(activeProps) => {
                      const { cx, cy, payload } = activeProps as {
                        cx?: number
                        cy?: number
                        payload?: { extent?: boolean }
                      }
                      if (payload?.extent || cx == null || cy == null) return null
                      return <circle cx={cx} cy={cy} r={4} fill="#dc2626" stroke="#ffffff" strokeWidth={2} />
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function WeekdaySection({
  events,
  weekdaySummaryForDepot,
  storeTotals,
}: {
  events: EventDetail[]
  weekdaySummaryForDepot: LocationWeekday | null
  storeTotals: { totalTrips: number; totalCritical: number } | null
}) {
  const baseRows = React.useMemo(() => buildWeekdayGroupsWithTrend(events), [events])

  const rows = React.useMemo(() => {
    if (!weekdaySummaryForDepot) return baseRows

    if (storeTotals) {
      const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
      const monthInTrend = ["Oct", "Nov", "Dec"]

      const days = dayOrder.filter((d) => {
        const day = weekdaySummaryForDepot.days[d]
        return day && (day.tripCount > 0 || day.criticalCount > 0)
      })

      const baseRowByDay = new Map(baseRows.map((r) => [r.value, r]))

      const baseTripCounts = days.map((d) => weekdaySummaryForDepot.days[d]!.tripCount)
      const baseCritCounts = days.map((d) => weekdaySummaryForDepot.days[d]!.criticalCount)

      const scaledTripsByDay = scaleCountsToTotal(baseTripCounts, storeTotals.totalTrips)
      const scaledCritByDay = scaleCountsToTotalWithCaps(
        baseCritCounts,
        storeTotals.totalCritical,
        scaledTripsByDay
      )

      return days.map((dayName, idx) => {
        const baseRow = baseRowByDay.get(dayName)
        const baseCritByMonth = monthInTrend.map((m) => {
          return baseRow?.trend.find((p) => p.month === m)?.criticalCount ?? 0
        })
        const monthTripCaps = monthInTrend.map((m) => {
          return baseRow?.trend.find((p) => p.month === m)?.count ?? 0
        })
        const scaledCritByMonth = scaleCountsToTotalWithCaps(
          baseCritByMonth,
          scaledCritByDay[idx] ?? 0,
          monthTripCaps
        )

        const trend = monthInTrend.map((m, j) => {
          const basePoint = baseRow?.trend.find((p) => p.month === m)
          const count = basePoint?.count ?? 0
          const crit = scaledCritByMonth[j] ?? 0
          const percentCritical =
            count > 0 ? Math.round((crit / count) * 10000) / 100 : 0
          return {
            month: m,
            count,
            criticalCount: crit,
            percentCritical,
            totalLostMinutes: basePoint?.totalLostMinutes ?? 0,
          }
        })

        const count = scaledTripsByDay[idx] ?? 0
        const criticalCount = scaledCritByDay[idx] ?? 0
        const percentCritical =
          count > 0 ? Math.round((criticalCount / count) * 10000) / 100 : 0

        return {
          dimension: "Weekday",
          value: dayName,
          count,
          criticalCount,
          percentCritical,
          totalLostMinutes: baseRow?.totalLostMinutes ?? 0,
          trend,
        }
      })
    }

    const scaleCriticalByMonth = (base: number[], target: number): number[] => {
      if (target <= 0) return base.map(() => 0)
      const len = base.length
      const baseSum = base.reduce((s, n) => s + n, 0)
      if (baseSum <= 0) {
        const per = Math.floor(target / len)
        const rem = target - per * len
        return Array.from({ length: len }, (_, i) => (i < rem ? per + 1 : per))
      }

      const raw = base.map((n) => (n * target) / baseSum)
      const floors = raw.map((v) => Math.floor(v))
      let remaining = target - floors.reduce((s, n) => s + n, 0)

      const frac = raw.map((v, i) => ({ i, f: v - Math.floor(v) })).sort((a, b) => b.f - a.f)
      const out = [...floors]
      let idx = 0
      while (remaining > 0 && idx < frac.length) {
        out[frac[idx]!.i] += 1
        remaining -= 1
        idx += 1
      }
      return out
    }

    return baseRows
      .map((row) => {
        const day = weekdaySummaryForDepot.days[row.value]
        if (!day) return null
        if (day.tripCount <= 0 && day.criticalCount <= 0) return null

        const targetTrips = day.tripCount
        const targetCrit = day.criticalCount
        const baseCritByMonth = row.trend.map((p) => p.criticalCount)
        const scaledCritByMonth = scaleCriticalByMonth(baseCritByMonth, targetCrit)

        const percentCritical =
          targetTrips > 0 ? Math.round((targetCrit / targetTrips) * 10000) / 100 : 0

        return {
          ...row,
          count: targetTrips,
          criticalCount: targetCrit,
          percentCritical,
          trend: row.trend.map((p, i) => ({
            ...p,
            criticalCount: scaledCritByMonth[i] ?? 0,
            percentCritical:
              p.count > 0
                ? Math.round((scaledCritByMonth[i] / p.count) * 10000) / 100
                : 0,
          })),
        }
      })
      .filter((r): r is NonNullable<typeof r> => r != null)
  }, [baseRows, weekdaySummaryForDepot, storeTotals])

  const chartData = React.useMemo(() => {
    const core = MONTH_KEYS.map((monthKey) => {
      const month = MONTH_LABELS[monthKey]
      const values = Object.fromEntries(
        rows.map((row) => [
          row.value.slice(0, 3),
          row.trend.find((point) => point.month === month)?.criticalCount ?? 0,
        ])
      )
      return { month, ...values }
    })
    return extendRootCauseLineChartData(core)
  }, [rows])

  return (
    <Collapsible defaultOpen>
      <div className="px-4 py-3">
        <CollapsibleTrigger className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "group")}>
          <span className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "min-w-0 flex-1 pr-2 text-left")}>
              Weekday Breakdown (≥75% of same-day deliveries in a month)
            </span>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" className="border-0 text-xs">
              {rows.length} days
            </Badge>
            <ChevronDownIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "group-data-[state=open]:hidden")} aria-hidden />
            <ChevronUpIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "hidden group-data-[state=open]:block")} aria-hidden />
          </div>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="grid gap-0 border-t lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table className={ROOT_CAUSE_BREAKDOWN_TABLE_CLASS}>
              <RootCauseBreakdownColgroup />
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Day</TableHead>
                  <TableHead className="px-4 text-right">Oct</TableHead>
                  <TableHead className="px-4 text-right">Nov</TableHead>
                  <TableHead className="px-4 text-right">Dec</TableHead>
                  <TableHead className="px-4 text-right">Critical</TableHead>
                  <TableHead className="px-4 text-right">Total Trips</TableHead>
                  <TableHead className="px-4 text-right">%Critical</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const oct = row.trend.find((point) => point.month === "Oct")?.criticalCount ?? 0
                  const nov = row.trend.find((point) => point.month === "Nov")?.criticalCount ?? 0
                  const dec = row.trend.find((point) => point.month === "Dec")?.criticalCount ?? 0

                  return (
                    <TableRow key={row.value}>
                      <TableCell className="px-4 font-medium">{row.value.slice(0, 3)}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {oct}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {nov}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {dec}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {row.criticalCount}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.count}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">
                        {Math.round(row.percentCritical)}%
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="border-t px-4 py-4 lg:border-l lg:border-t-0">
            <p className={cn("mb-3", DWELL_STORE_SUBSECTION_HEADER_CLASS)}>Critical by Weekday — Oct / Nov / Dec</p>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="month"
                    type="category"
                    ticks={MONTH_KEYS.map((k) => MONTH_LABELS[k])}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    width={24}
                  />
                  <ReTooltip content={(p) => <RootCauseLineTooltip {...p} />} />
                  {rows.map((row, index) => {
                    const label = row.value.slice(0, 3)
                    const color = ROOT_CAUSE_LINE_COLORS[index % ROOT_CAUSE_LINE_COLORS.length]
                    return (
                      <Line
                        key={row.value}
                        type="monotone"
                        dataKey={label}
                        name={label}
                        stroke={color}
                        strokeWidth={2}
                        dot={makeRootCauseSeriesDot(color)}
                        activeDot={makeRootCauseSeriesActiveDot(color)}
                      />
                    )
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function CodeSection({
  events,
  storeTotals,
}: {
  events: EventDetail[]
  storeTotals: { totalTrips: number; totalCritical: number } | null
}) {
  const rows = React.useMemo(
    () => scaleDimensionRowsToStoreTotals(computeCodeBreakdown(events), storeTotals),
    [events, storeTotals]
  )
  const chartData = React.useMemo(() => {
    const core = MONTH_KEYS.map((monthKey) => {
      const month = MONTH_LABELS[monthKey]
      const values = Object.fromEntries(
        rows.map((row) => [
          row.code,
          row.months.find((point) => point.month === month)?.criticalCount ?? 0,
        ])
      )
      return { month, ...values }
    })
    return extendRootCauseLineChartData(core)
  }, [rows])

  return (
    <Collapsible defaultOpen>
      <div className="px-4 py-3">
        <CollapsibleTrigger className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "group")}>
          <span className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "min-w-0 flex-1 pr-2 text-left")}>Code Breakdown</span>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" className="border-0 text-xs">
              {rows.length} codes
            </Badge>
            <ChevronDownIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "group-data-[state=open]:hidden")} aria-hidden />
            <ChevronUpIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "hidden group-data-[state=open]:block")} aria-hidden />
          </div>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="grid gap-0 border-t lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table className={ROOT_CAUSE_BREAKDOWN_TABLE_CLASS}>
              <RootCauseBreakdownColgroup />
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Code</TableHead>
                  <TableHead className="px-4 text-right">Oct</TableHead>
                  <TableHead className="px-4 text-right">Nov</TableHead>
                  <TableHead className="px-4 text-right">Dec</TableHead>
                  <TableHead className="px-4 text-right">Critical</TableHead>
                  <TableHead className="px-4 text-right">Total Trips</TableHead>
                  <TableHead className="px-4 text-right">%Critical</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const oct = row.months.find((point) => point.month === "Oct")?.criticalCount ?? 0
                  const nov = row.months.find((point) => point.month === "Nov")?.criticalCount ?? 0
                  const dec = row.months.find((point) => point.month === "Dec")?.criticalCount ?? 0

                  return (
                    <TableRow key={row.code}>
                      <TableCell className="min-w-0 truncate px-4 font-medium">{row.code}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {oct}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {nov}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {dec}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {row.totalCrit}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.totalTrips}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.pctCrit}%</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="border-t px-4 py-4 lg:border-l lg:border-t-0">
            <p className={cn("mb-3", DWELL_STORE_SUBSECTION_HEADER_CLASS)}>Critical by Code — Oct / Nov / Dec</p>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="month"
                    type="category"
                    ticks={MONTH_KEYS.map((k) => MONTH_LABELS[k])}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    width={24}
                  />
                  <ReTooltip content={(p) => <RootCauseLineTooltip {...p} />} />
                  {rows.map((row, index) => {
                    const color = ROOT_CAUSE_LINE_COLORS[index % ROOT_CAUSE_LINE_COLORS.length]
                    return (
                      <Line
                        key={row.code}
                        type="monotone"
                        dataKey={row.code}
                        name={row.code}
                        stroke={color}
                        strokeWidth={2}
                        dot={makeRootCauseSeriesDot(color)}
                        activeDot={makeRootCauseSeriesActiveDot(color)}
                      />
                    )
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function TruckTypeSection({
  events,
  storeTotals,
}: {
  events: EventDetail[]
  storeTotals: { totalTrips: number; totalCritical: number } | null
}) {
  const rows = React.useMemo(
    () => scaleDimensionRowsToStoreTotals(computeTruckTypeBreakdown(events), storeTotals),
    [events, storeTotals]
  )
  const chartData = React.useMemo(() => {
    const core = MONTH_KEYS.map((monthKey) => {
      const month = MONTH_LABELS[monthKey]
      const values = Object.fromEntries(
        rows.map((row) => [
          row.truckType,
          row.months.find((point) => point.month === month)?.criticalCount ?? 0,
        ])
      )
      return { month, ...values }
    })
    return extendRootCauseLineChartData(core)
  }, [rows])

  return (
    <Collapsible defaultOpen>
      <div className="px-4 py-3">
        <CollapsibleTrigger className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "group")}>
          <span className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "min-w-0 flex-1 pr-2 text-left")}>Truck Type Breakdown</span>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" className="border-0 text-xs">
              {rows.length} types
            </Badge>
            <ChevronDownIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "group-data-[state=open]:hidden")} aria-hidden />
            <ChevronUpIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "hidden group-data-[state=open]:block")} aria-hidden />
          </div>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="grid gap-0 border-t lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table className={ROOT_CAUSE_BREAKDOWN_TABLE_CLASS}>
              <RootCauseBreakdownColgroup />
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Truck Type</TableHead>
                  <TableHead className="px-4 text-right">Oct</TableHead>
                  <TableHead className="px-4 text-right">Nov</TableHead>
                  <TableHead className="px-4 text-right">Dec</TableHead>
                  <TableHead className="px-4 text-right">Critical</TableHead>
                  <TableHead className="px-4 text-right">Total Trips</TableHead>
                  <TableHead className="px-4 text-right">%Critical</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const oct = row.months.find((point) => point.month === "Oct")?.criticalCount ?? 0
                  const nov = row.months.find((point) => point.month === "Nov")?.criticalCount ?? 0
                  const dec = row.months.find((point) => point.month === "Dec")?.criticalCount ?? 0

                  return (
                    <TableRow key={row.truckType}>
                      <TableCell className="min-w-0 truncate px-4 font-medium">{row.truckType}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {oct}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {nov}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {dec}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {row.totalCrit}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.totalTrips}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.pctCrit}%</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="border-t px-4 py-4 lg:border-l lg:border-t-0">
            <p className={cn("mb-3", DWELL_STORE_SUBSECTION_HEADER_CLASS)}>Critical by Truck Type — Oct / Nov / Dec</p>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="month"
                    type="category"
                    ticks={MONTH_KEYS.map((k) => MONTH_LABELS[k])}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    width={24}
                  />
                  <ReTooltip content={(p) => <RootCauseLineTooltip {...p} />} />
                  {rows.map((row, index) => {
                    const color = ROOT_CAUSE_LINE_COLORS[index % ROOT_CAUSE_LINE_COLORS.length]
                    return (
                      <Line
                        key={row.truckType}
                        type="monotone"
                        dataKey={row.truckType}
                        name={row.truckType}
                        stroke={color}
                        strokeWidth={2}
                        dot={makeRootCauseSeriesDot(color)}
                        activeDot={makeRootCauseSeriesActiveDot(color)}
                      />
                    )
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function BrandSection({
  events,
  storeTotals,
}: {
  events: EventDetail[]
  storeTotals: { totalTrips: number; totalCritical: number } | null
}) {
  const rows = React.useMemo(
    () => scaleDimensionRowsToStoreTotals(computeBrandBreakdown(events), storeTotals),
    [events, storeTotals]
  )
  const chartData = React.useMemo(() => {
    const core = MONTH_KEYS.map((monthKey) => {
      const month = MONTH_LABELS[monthKey]
      const values = Object.fromEntries(
        rows.map((row) => [
          row.brand,
          row.months.find((point) => point.month === month)?.criticalCount ?? 0,
        ])
      )
      return { month, ...values }
    })
    return extendRootCauseLineChartData(core)
  }, [rows])

  return (
    <Collapsible defaultOpen>
      <div className="px-4 py-3">
        <CollapsibleTrigger className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "group")}>
          <span className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "min-w-0 flex-1 pr-2 text-left")}>Brand Breakdown</span>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" className="border-0 text-xs">
              {rows.length} brands
            </Badge>
            <ChevronDownIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "group-data-[state=open]:hidden")} aria-hidden />
            <ChevronUpIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "hidden group-data-[state=open]:block")} aria-hidden />
          </div>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="grid gap-0 border-t lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table className={ROOT_CAUSE_BREAKDOWN_TABLE_CLASS}>
              <RootCauseBreakdownColgroup />
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Brand</TableHead>
                  <TableHead className="px-4 text-right">Oct</TableHead>
                  <TableHead className="px-4 text-right">Nov</TableHead>
                  <TableHead className="px-4 text-right">Dec</TableHead>
                  <TableHead className="px-4 text-right">Critical</TableHead>
                  <TableHead className="px-4 text-right">Total Trips</TableHead>
                  <TableHead className="px-4 text-right">%Critical</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const oct = row.months.find((point) => point.month === "Oct")?.criticalCount ?? 0
                  const nov = row.months.find((point) => point.month === "Nov")?.criticalCount ?? 0
                  const dec = row.months.find((point) => point.month === "Dec")?.criticalCount ?? 0

                  return (
                    <TableRow key={row.brand}>
                      <TableCell className="min-w-0 truncate px-4 font-medium">{row.brand}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {oct}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {nov}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {dec}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">
                        {row.totalCrit}
                      </TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.totalTrips}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.pctCrit}%</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="border-t px-4 py-4 lg:border-l lg:border-t-0">
            <p className={cn("mb-3", DWELL_STORE_SUBSECTION_HEADER_CLASS)}>Critical by Brand — Oct / Nov / Dec</p>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="month"
                    type="category"
                    ticks={MONTH_KEYS.map((k) => MONTH_LABELS[k])}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    width={24}
                  />
                  <ReTooltip content={(p) => <RootCauseLineTooltip {...p} />} />
                  {rows.map((row, index) => {
                    const color = ROOT_CAUSE_LINE_COLORS[index % ROOT_CAUSE_LINE_COLORS.length]
                    return (
                      <Line
                        key={row.brand}
                        type="monotone"
                        dataKey={row.brand}
                        name={row.brand}
                        stroke={color}
                        strokeWidth={2}
                        dot={makeRootCauseSeriesDot(color)}
                        activeDot={makeRootCauseSeriesActiveDot(color)}
                      />
                    )
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function PartnerSection({
  events,
  storeTotals,
}: {
  events: EventDetail[]
  storeTotals: { totalTrips: number; totalCritical: number } | null
}) {
  const rows = React.useMemo(
    () => scaleDimensionRowsToStoreTotals(computePartnerBreakdown(events), storeTotals),
    [events, storeTotals]
  )
  const chartData = React.useMemo(() => {
    const core = MONTH_KEYS.map((monthKey) => {
      const month = MONTH_LABELS[monthKey]
      const values = Object.fromEntries(
        rows.map((row) => [
          row.partner,
          row.months.find((point) => point.month === month)?.criticalCount ?? 0,
        ])
      )
      return { month, ...values }
    })
    return extendRootCauseLineChartData(core)
  }, [rows])

  return (
    <Collapsible defaultOpen>
      <div className="px-4 py-3">
        <CollapsibleTrigger className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "group")}>
          <span className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "min-w-0 flex-1 pr-2 text-left")}>Partner Breakdown</span>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" className="border-0 text-xs">
              {rows.length} partners
            </Badge>
            <ChevronDownIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "group-data-[state=open]:hidden")} aria-hidden />
            <ChevronUpIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "hidden group-data-[state=open]:block")} aria-hidden />
          </div>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="grid gap-0 border-t lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table className={ROOT_CAUSE_BREAKDOWN_TABLE_CLASS}>
              <RootCauseBreakdownColgroup />
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Partner</TableHead>
                  <TableHead className="px-4 text-right">Oct</TableHead>
                  <TableHead className="px-4 text-right">Nov</TableHead>
                  <TableHead className="px-4 text-right">Dec</TableHead>
                  <TableHead className="px-4 text-right">Critical</TableHead>
                  <TableHead className="px-4 text-right">Total Trips</TableHead>
                  <TableHead className="px-4 text-right">%Critical</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const oct = row.months.find((point) => point.month === "Oct")?.criticalCount ?? 0
                  const nov = row.months.find((point) => point.month === "Nov")?.criticalCount ?? 0
                  const dec = row.months.find((point) => point.month === "Dec")?.criticalCount ?? 0

                  return (
                    <TableRow key={row.partner}>
                      <TableCell className="min-w-0 truncate px-4 font-medium">{row.partner}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{oct}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{nov}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{dec}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{row.totalCrit}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.totalTrips}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.pctCrit}%</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="border-t px-4 py-4 lg:border-l lg:border-t-0">
            <p className={cn("mb-3", DWELL_STORE_SUBSECTION_HEADER_CLASS)}>Critical by Partner — Oct / Nov / Dec</p>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="month"
                    type="category"
                    ticks={MONTH_KEYS.map((k) => MONTH_LABELS[k])}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    width={24}
                  />
                  <ReTooltip content={(p) => <RootCauseLineTooltip {...p} />} />
                  {rows.map((row, index) => {
                    const color = ROOT_CAUSE_LINE_COLORS[index % ROOT_CAUSE_LINE_COLORS.length]
                    return (
                      <Line
                        key={row.partner}
                        type="monotone"
                        dataKey={row.partner}
                        name={row.partner}
                        stroke={color}
                        strokeWidth={2}
                        dot={makeRootCauseSeriesDot(color)}
                        activeDot={makeRootCauseSeriesActiveDot(color)}
                      />
                    )
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function TrailerSection({
  events,
  storeTotals,
}: {
  events: EventDetail[]
  storeTotals: { totalTrips: number; totalCritical: number } | null
}) {
  const rows = React.useMemo(
    () =>
      scaleDimensionRowsToStoreTotals(
        computeTrailerBreakdown(events).slice(0, TRAILER_TOP_N),
        storeTotals
      ),
    [events, storeTotals]
  )
  const chartData = React.useMemo(() => {
    const core = MONTH_KEYS.map((monthKey) => {
      const month = MONTH_LABELS[monthKey]
      const values = Object.fromEntries(
        rows.map((row) => [
          row.trailer,
          row.months.find((point) => point.month === month)?.criticalCount ?? 0,
        ])
      )
      return { month, ...values }
    })
    return extendRootCauseLineChartData(core)
  }, [rows])

  return (
    <Collapsible defaultOpen>
      <div className="px-4 py-3">
        <CollapsibleTrigger className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "group")}>
          <span className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "min-w-0 flex-1 pr-2 text-left")}>Trailer Breakdown</span>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" className="border-0 text-xs">
              Top {rows.length}
            </Badge>
            <ChevronDownIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "group-data-[state=open]:hidden")} aria-hidden />
            <ChevronUpIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "hidden group-data-[state=open]:block")} aria-hidden />
          </div>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="grid gap-0 border-t lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table className={ROOT_CAUSE_BREAKDOWN_TABLE_CLASS}>
              <RootCauseBreakdownColgroup />
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Trailer</TableHead>
                  <TableHead className="px-4 text-right">Oct</TableHead>
                  <TableHead className="px-4 text-right">Nov</TableHead>
                  <TableHead className="px-4 text-right">Dec</TableHead>
                  <TableHead className="px-4 text-right">Critical</TableHead>
                  <TableHead className="px-4 text-right">Total Trips</TableHead>
                  <TableHead className="px-4 text-right">%Critical</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const oct = row.months.find((point) => point.month === "Oct")?.criticalCount ?? 0
                  const nov = row.months.find((point) => point.month === "Nov")?.criticalCount ?? 0
                  const dec = row.months.find((point) => point.month === "Dec")?.criticalCount ?? 0

                  return (
                    <TableRow key={row.trailer}>
                      <TableCell className="min-w-0 truncate px-4 font-medium">{row.trailer}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{oct}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{nov}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{dec}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{row.totalCrit}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.totalTrips}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.pctCrit}%</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="border-t px-4 py-4 lg:border-l lg:border-t-0">
            <p className={cn("mb-3", DWELL_STORE_SUBSECTION_HEADER_CLASS)}>Critical by Trailer — Oct / Nov / Dec</p>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="month"
                    type="category"
                    ticks={MONTH_KEYS.map((k) => MONTH_LABELS[k])}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    width={24}
                  />
                  <ReTooltip content={(p) => <RootCauseLineTooltip {...p} />} />
                  {rows.map((row, index) => {
                    const color = ROOT_CAUSE_LINE_COLORS[index % ROOT_CAUSE_LINE_COLORS.length]
                    return (
                      <Line
                        key={row.trailer}
                        type="monotone"
                        dataKey={row.trailer}
                        name={row.trailer}
                        stroke={color}
                        strokeWidth={2}
                        dot={makeRootCauseSeriesDot(color)}
                        activeDot={makeRootCauseSeriesActiveDot(color)}
                      />
                    )
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function EventSection({
  events,
  storeTotals,
}: {
  events: EventDetail[]
  storeTotals: { totalTrips: number; totalCritical: number } | null
}) {
  const rows = React.useMemo(
    () => scaleDimensionRowsToStoreTotals(computeEventBreakdown(events), storeTotals),
    [events, storeTotals]
  )
  const chartData = React.useMemo(() => {
    const core = MONTH_KEYS.map((monthKey) => {
      const month = MONTH_LABELS[monthKey]
      const values = Object.fromEntries(
        rows.map((row) => [
          row.eventName,
          row.months.find((point) => point.month === month)?.criticalCount ?? 0,
        ])
      )
      return { month, ...values }
    })
    return extendRootCauseLineChartData(core)
  }, [rows])

  return (
    <Collapsible defaultOpen>
      <div className="px-4 py-3">
        <CollapsibleTrigger className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "group")}>
          <span className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "min-w-0 flex-1 pr-2 text-left")}>Event Breakdown</span>
          <div className="flex shrink-0 items-center gap-2">
            <Badge variant="secondary" className="border-0 text-xs">
              {rows.length} events
            </Badge>
            <ChevronDownIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "group-data-[state=open]:hidden")} aria-hidden />
            <ChevronUpIcon className={cn(DWELL_STORE_COLLAPSE_CHEVRON_CLASS, "hidden group-data-[state=open]:block")} aria-hidden />
          </div>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent>
        <div className="grid gap-0 border-t lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <Table className={ROOT_CAUSE_BREAKDOWN_TABLE_CLASS}>
              <RootCauseBreakdownColgroup />
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Event</TableHead>
                  <TableHead className="px-4 text-right">Oct</TableHead>
                  <TableHead className="px-4 text-right">Nov</TableHead>
                  <TableHead className="px-4 text-right">Dec</TableHead>
                  <TableHead className="px-4 text-right">Critical</TableHead>
                  <TableHead className="px-4 text-right">Total Trips</TableHead>
                  <TableHead className="px-4 text-right">%Critical</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const oct = row.months.find((point) => point.month === "Oct")?.criticalCount ?? 0
                  const nov = row.months.find((point) => point.month === "Nov")?.criticalCount ?? 0
                  const dec = row.months.find((point) => point.month === "Dec")?.criticalCount ?? 0

                  return (
                    <TableRow key={row.eventName}>
                      <TableCell className="min-w-0 truncate px-4 font-medium">{row.eventName}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{oct}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{nov}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{dec}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums text-red-600 dark:text-red-400">{row.totalCrit}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.totalTrips}</TableCell>
                      <TableCell className="px-4 text-right tabular-nums">{row.pctCrit}%</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <div className="border-t px-4 py-4 lg:border-l lg:border-t-0">
            <p className={cn("mb-3", DWELL_STORE_SUBSECTION_HEADER_CLASS)}>Critical by Event — Oct / Nov / Dec</p>
            <div className="h-[140px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="month"
                    type="category"
                    ticks={MONTH_KEYS.map((k) => MONTH_LABELS[k])}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "currentColor" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    width={24}
                  />
                  <ReTooltip content={(p) => <RootCauseLineTooltip {...p} />} />
                  {rows.map((row, index) => {
                    const color = ROOT_CAUSE_LINE_COLORS[index % ROOT_CAUSE_LINE_COLORS.length]
                    return (
                      <Line
                        key={row.eventName}
                        type="monotone"
                        dataKey={row.eventName}
                        name={row.eventName}
                        stroke={color}
                        strokeWidth={2}
                        dot={makeRootCauseSeriesDot(color)}
                        activeDot={makeRootCauseSeriesActiveDot(color)}
                      />
                    )
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function User00DwellRootCausePanel({
  className,
  events,
  loading,
  variant = "default",
  location,
}: User00DwellRootCausePanelProps) {
  const embedded = variant === "embedded"

  const depot = events?.[0]?.depot

  const storeTotals =
    location?.aggregate != null
      ? { totalTrips: location.aggregate.totalTrips, totalCritical: location.aggregate.totalCritical }
      : null

  const [monthlySummaryForDepot, setMonthlySummaryForDepot] = React.useState<LocationMonthly | null>(null)
  const [weekdaySummaryForDepot, setWeekdaySummaryForDepot] = React.useState<LocationWeekday | null>(null)

  React.useEffect(() => {
    let cancelled = false
    setMonthlySummaryForDepot(null)
    setWeekdaySummaryForDepot(null)

    if (!depot) return

    ;(async () => {
      try {
        const [monthlyAll, weekdayAll] = await Promise.all([getMonthlySummary(), getWeekdaySummary()])
        if (cancelled) return
        setMonthlySummaryForDepot(monthlyAll.find((x) => x.depot === depot) ?? null)
        setWeekdaySummaryForDepot(weekdayAll.find((x) => x.depot === depot) ?? null)
      } catch {
        // If summary fetch fails, fall back to event-derived computations.
      }
    })()

    return () => {
      cancelled = true
    }
  }, [depot])

  if (loading) {
    return (
      <div className={cn("space-y-3", className)}>
        {embedded ? (
          <>
            <p className={DWELL_STORE_SECTION_HEADER_CLASS}>Root Cause Analysis</p>
            <Skeleton className="h-[1780px] w-full" />
          </>
        ) : (
          <Card className="py-0">
            <CardHeader className="py-3">
              <CardTitle className={cn(DWELL_STORE_SECTION_HEADER_CLASS)}>Root Cause Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[1780px] w-full" />
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  if (!events) return null

  const sections = [
    <MonthlySection
      key="monthly"
      events={events}
      monthlySummaryForDepot={monthlySummaryForDepot}
      storeTotals={storeTotals}
    />,
    <WeekdaySection
      key="weekday"
      events={events}
      weekdaySummaryForDepot={weekdaySummaryForDepot}
      storeTotals={storeTotals}
    />,
    <CodeSection key="code" events={events} storeTotals={storeTotals} />,
    <TruckTypeSection key="trucktype" events={events} storeTotals={storeTotals} />,
    <BrandSection key="brand" events={events} storeTotals={storeTotals} />,
    <PartnerSection key="partner" events={events} storeTotals={storeTotals} />,
    <TrailerSection key="trailer" events={events} storeTotals={storeTotals} />,
    <EventSection key="event" events={events} storeTotals={storeTotals} />,
  ]

  if (embedded) {
    return (
      <div className={cn(className)}>
        <h2 className={cn("mb-3", DWELL_STORE_SECTION_HEADER_CLASS)}>Root Cause Analysis</h2>
        <div className="overflow-hidden rounded-lg border bg-card">
          {sections.map((section, idx) => (
            <div key={idx}>
              {idx > 0 && <div className="border-t" />}
              {section}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <Card className={cn("py-0 overflow-hidden", className)}>
      <CardHeader className="py-3">
        <CardTitle className={cn(DWELL_STORE_SECTION_HEADER_CLASS)}>Root Cause Analysis</CardTitle>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {sections.map((section, idx) => (
          <div key={idx}>
            {idx > 0 && <div className="border-t" />}
            {section}
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
