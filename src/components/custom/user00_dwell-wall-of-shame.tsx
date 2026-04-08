"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip"
import { SearchIcon, ChevronUpIcon, ChevronDownIcon, InfoIcon } from "lucide-react"
import type { LocationSummary, EventDetail } from "@/types/dwell"
import {
  formatDwellHoursFromMinutes,
} from "@/lib/dwell-data"
import { demoDepotDisplay } from "@/lib/demo-terminology"
import { DWELL_STORE_SECTION_HEADER_CLASS } from "@/lib/dwell-store-typography"
import { User00DwellOverrunByMonth } from "@/components/custom/user00_dwell-overrun-by-month"
import { User00DwellRootCausePanel } from "@/components/custom/user00_dwell-root-cause-panel"
import { User00DwellEventTable } from "@/components/custom/user00_dwell-event-table"
import { User00DwellActionPanel } from "@/components/custom/user00_dwell-action-panel"

interface User00DwellWallOfShameProps {
  className?: string
  locations: LocationSummary[]
  selectedDepot: string | null
  onSelectLocation: (depot: string) => void
  /** Events for the currently selected depot (from parent fetch). */
  events: EventDetail[] | null
  eventsLoading?: boolean
}

type SortKey = "rank" | "totalTrips" | "totalCritical" | "totalPlanned" | "totalActual" | "totalLostHours"
type SortDir = "asc" | "desc"

function cleanDeviationContext(input: string | undefined | null): string {
  const raw = (input ?? "").trim()
  if (!raw || raw === "None") return "None"
  // Render context text exactly as stored from Wall of Shame CSV.
  // (The CSV contains markdown-ish `**strong**` markers; since we don't render markdown,
  // we keep them as literal characters to match the source content.)
  return raw
}

function getMonthKeyFromArrivalTime(arrivalTime: string): "2024-10" | "2024-11" | "2024-12" | null {
  if (!arrivalTime) return null
  const d = new Date(arrivalTime)
  if (isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const key = `${y}-${m}`
  if (key === "2024-10" || key === "2024-11" || key === "2024-12") return key
  return null
}

const WEEKDAY_NAMES: string[] = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

function getWeekdayFromArrivalTime(arrivalTime: string): string | null {
  if (!arrivalTime) return null
  const d = new Date(arrivalTime)
  if (isNaN(d.getTime())) return null
  return WEEKDAY_NAMES[d.getDay()] ?? null
}

function buildDeviationContextExecutiveSummary(
  depot: string,
  events: EventDetail[]
): string {
  const q4Label = "Q4 2024 (Oct–Dec 2024)"

  const sumMinutesByKey = (keyFn: (e: EventDetail) => string) => {
    const excessiveByKey = new Map<string, number>()
    const criticalByKey = new Map<string, number>()

    for (const ev of events) {
      const minutes = ev.deviation > 0 ? ev.deviation : 0
      const key = (keyFn(ev) || "").trim() || "Unknown"
      if (ev.deviationCategory === "Critical") {
        criticalByKey.set(key, (criticalByKey.get(key) ?? 0) + minutes)
      } else {
        excessiveByKey.set(key, (excessiveByKey.get(key) ?? 0) + minutes)
      }
    }

    const totalMinutesByKey = new Map<string, number>()
    for (const [k, v] of excessiveByKey.entries()) totalMinutesByKey.set(k, v)
    for (const [k, v] of criticalByKey.entries()) {
      totalMinutesByKey.set(k, (totalMinutesByKey.get(k) ?? 0) + v)
    }

    const ranked = [...totalMinutesByKey.entries()].sort((a, b) => b[1] - a[1])
    const top = ranked[0]
    const topKey = top?.[0] ?? "Unknown"
    return {
      key: topKey,
      excessiveMinutes: excessiveByKey.get(topKey) ?? 0,
      criticalMinutes: criticalByKey.get(topKey) ?? 0,
    }
  }

  const topType = sumMinutesByKey((e) => e.type)
  const topCode = sumMinutesByKey((e) => e.code)

  const typeKeysByMonth = (["2024-10", "2024-11", "2024-12"] as const).map((m) => {
    const monthEvents = events.filter((e) => getMonthKeyFromArrivalTime(e.arrivalTime) === m)
    const agg = new Map<string, number>()
    for (const ev of monthEvents) {
      const minutes = ev.deviation > 0 ? ev.deviation : 0
      const k = (ev.type || "").trim() || "Unknown"
      agg.set(k, (agg.get(k) ?? 0) + minutes)
    }
    const top = [...agg.entries()].sort((a, b) => b[1] - a[1])[0]
    return top?.[0] ?? "Unknown"
  })

  const codeKeysByMonth = (["2024-10", "2024-11", "2024-12"] as const).map((m) => {
    const monthEvents = events.filter((e) => getMonthKeyFromArrivalTime(e.arrivalTime) === m)
    const agg = new Map<string, number>()
    for (const ev of monthEvents) {
      const minutes = ev.deviation > 0 ? ev.deviation : 0
      const k = (ev.code || "").trim() || "Unknown"
      agg.set(k, (agg.get(k) ?? 0) + minutes)
    }
    const top = [...agg.entries()].sort((a, b) => b[1] - a[1])[0]
    return top?.[0] ?? "Unknown"
  })

  const typeConsistent = new Set(typeKeysByMonth).size === 1
  const codeConsistent = new Set(codeKeysByMonth).size === 1

  const dominantTrendKey = typeConsistent
    ? `Type ${typeKeysByMonth[0]}`
    : codeConsistent
    ? `Code ${codeKeysByMonth[0]}`
    : `Type ${typeKeysByMonth[0]} then Code ${codeKeysByMonth[0]}`

  const weekdayMinutes = new Map<string, number>()
  for (const ev of events) {
    const wd = getWeekdayFromArrivalTime(ev.arrivalTime)
    if (!wd) continue
    const minutes = ev.deviation > 0 ? ev.deviation : 0
    weekdayMinutes.set(wd, (weekdayMinutes.get(wd) ?? 0) + minutes)
  }
  const rankedWeekdays = [...weekdayMinutes.entries()].sort((a, b) => b[1] - a[1])
  const day1 = rankedWeekdays[0]?.[0] ?? "Tuesday"
  const day2 = rankedWeekdays[1]?.[0] ?? "Thursday"

  const corrKeyFn = (e: EventDetail) => (e.code || "").trim() || "Unknown"
  const codeOnTopDays = new Map<string, number>()
  for (const ev of events) {
    const wd = getWeekdayFromArrivalTime(ev.arrivalTime)
    if (!wd) continue
    if (wd !== day1 && wd !== day2) continue
    const minutes = ev.deviation > 0 ? ev.deviation : 0
    const k = corrKeyFn(ev)
    codeOnTopDays.set(k, (codeOnTopDays.get(k) ?? 0) + minutes)
  }
  const dominantCorrelationCode = [...codeOnTopDays.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? topCode.key

  const storeLabel = demoDepotDisplay(depot)
  const sentence1 = `The time frame analyzed is ${q4Label} for store ${storeLabel}.`
  const sentence2 = `Top drivers are Type ${topType.key} (${Math.round(topType.excessiveMinutes)} excessive and ${Math.round(topType.criticalMinutes)} critical minutes) and Code ${topCode.key} (${Math.round(topCode.excessiveMinutes)} excessive and ${Math.round(topCode.criticalMinutes)} critical minutes).`
  const sentence3 = `Over the past three months, this store shows a stable pattern where ${dominantTrendKey} leads month over month.`
  const sentence4 = `The strongest correlation is on ${day1} and ${day2}, where Code ${dominantCorrelationCode} dominates dwell deviation minutes across types.`
  const sentence5 = `Recommended action: target Type ${topType.key} and Code ${topCode.key} with focused corrective controls on ${day1} and ${day2} to reduce excessive and critical dwell minutes for ${storeLabel}.`

  return [sentence1, sentence2, sentence3, sentence4, sentence5].join(" ")
}

function getProblemTypeLabel(loc: LocationSummary): string | null {
  const ctx = loc.aggregate.deviationContext || ""

  // Problem Type should match what is encoded in Wall of Shame CSV's
  // "Deviation Context" string.
  const hasMonthly = /Monthly\\s*Critical\\s*Rate\\s*>=\\s*50%/i.test(ctx)
  const hasWeekday = /Max\\s*Weekday\\s*Critical\\s*Rate\\s*>=\\s*75%/i.test(ctx)

  if (hasMonthly && hasWeekday) return "Monthly/Weekday"
  if (hasMonthly) return "Monthly"
  if (hasWeekday) return "Weekday"

  // Fallback for depots without Wall-of-Shame `Deviation Context` markers:
  // infer from precomputed rollups:
  // - Monthly pattern: >= 50% critical in a month
  // - Weekday pattern: any weekday reaching >= 75% critical (encoded as
  //   `weekdayCriticalTrips` on the month rollups).
  const monthRollups = Object.values(loc.months)
  const inferredHasMonthly = monthRollups.some(
    (m) => (m.tripCount ?? 0) > 0 && (m.percentCritical ?? 0) >= 50
  )
  const inferredHasWeekday = monthRollups.some(
    (m) => (m.weekdayCriticalTrips ?? 0) > 0
  )

  if (inferredHasMonthly && inferredHasWeekday) return "Monthly/Weekday"
  if (inferredHasMonthly) return "Monthly"
  if (inferredHasWeekday) return "Weekday"
  return null
}

/**
 * Rank column wide enough for label + sort icon on one row; six middle columns share
 * remaining space equally; fixed width for Excess Dwell Hours label.
 */
const WOS_ROW_GRID =
  "grid w-full min-w-0 grid-cols-[96px_repeat(6,minmax(0,1fr))_160px] items-center gap-x-0"

export function User00DwellWallOfShame({
  className,
  locations,
  selectedDepot,
  onSelectLocation,
  events,
  eventsLoading,
}: User00DwellWallOfShameProps) {
  const [search, setSearch] = React.useState("")
  const [sortKey, setSortKey] = React.useState<SortKey>("rank")
  const [sortDir, setSortDir] = React.useState<SortDir>("asc")
  const [visibleCount, setVisibleCount] = React.useState(10)
  /** Row depot whose overrun panel is expanded (slides over rows below). */
  const [overrunOverlayDepot, setOverrunOverlayDepot] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!selectedDepot) setOverrunOverlayDepot(null)
  }, [selectedDepot])

  /** Same definition as KPI strip “Problem Stores”: unique depots with `isStructural`. */
  const structuralStoreCount = React.useMemo(
    () => locations.filter((loc) => loc.aggregate.isStructural).length,
    [locations]
  )

  function handleRowActivate(loc: LocationSummary) {
    const depot = loc.depot
    if (overrunOverlayDepot === depot) {
      setOverrunOverlayDepot(null)
    } else {
      setOverrunOverlayDepot(depot)
    }
    onSelectLocation(depot)
  }

  const filtered = React.useMemo(() => {
    let list = locations
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter((l) => {
        const src = l.depot.toLowerCase()
        const demo = demoDepotDisplay(l.depot).toLowerCase()
        return src.includes(q) || demo.includes(q)
      })
    }
    if (sortKey !== "rank") {
      list = [...list].sort((a, b) => {
        const aVal = a.aggregate[sortKey] as number
        const bVal = b.aggregate[sortKey] as number
        return sortDir === "asc" ? aVal - bVal : bVal - aVal
      })
    } else {
      if (sortDir === "desc") list = [...list].reverse()
    }
    return list
  }, [locations, search, sortKey, sortDir])

  const visible = filtered.slice(0, visibleCount)

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir(key === "rank" ? "asc" : "desc")
    }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return null
    return sortDir === "asc" ? (
      <ChevronUpIcon className="size-3 shrink-0" aria-hidden />
    ) : (
      <ChevronDownIcon className="size-3 shrink-0" aria-hidden />
    )
  }

  return (
    <Card className={cn("py-4", className)}>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className={cn(DWELL_STORE_SECTION_HEADER_CLASS)}>
            Structural Deviations Top 10
            <span className="ml-1 text-sm font-normal text-muted-foreground">
              ({structuralStoreCount} stores)
            </span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <div className="relative">
              <SearchIcon className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search store..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 w-48 pl-8 text-sm"
              />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        {/* Expansion is in-flow (no inner scroll) — page scroll only */}
        <div className="px-6">
          <div
            role="table"
            aria-label="Structural deviations top 10 stores"
            className="w-full min-w-0"
          >
            <div
              role="row"
              className={cn(
                WOS_ROW_GRID,
                "border-b border-border text-sm font-medium text-foreground h-10"
              )}
            >
              <div
                role="columnheader"
                className="cursor-pointer select-none pl-4 pr-2 text-left"
                onClick={() => toggleSort("rank")}
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  Rank
                  <SortIcon col="rank" />
                </span>
              </div>
              <div role="columnheader" className="min-w-0 px-2 text-left">
                Store
              </div>
              <div
                role="columnheader"
                className="min-w-0 cursor-pointer select-none px-2 text-left"
                onClick={() => toggleSort("totalTrips")}
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  Trips
                  <SortIcon col="totalTrips" />
                </span>
              </div>
              <div
                role="columnheader"
                className="min-w-0 cursor-pointer select-none px-2 text-left"
                onClick={() => toggleSort("totalCritical")}
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  Critical Events
                  <SortIcon col="totalCritical" />
                </span>
              </div>
              <div role="columnheader" className="min-w-0 px-2 text-left">
                <span className="inline-flex items-center gap-1">
                  Problem Type
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <InfoIcon className="size-3 text-muted-foreground/50 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[260px]">
                      <p className="font-medium mb-1">Recurring delay pattern type</p>
                      <p>
                        <span className="font-medium">Monthly:</span> ≥50% of deliveries in a month
                      </p>
                      <p>
                        <span className="font-medium">Weekday:</span> ≥75% of same-weekday deliveries in a month
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </span>
              </div>
              <div
                role="columnheader"
                className="min-w-0 cursor-pointer select-none px-2 text-left"
                onClick={() => toggleSort("totalPlanned")}
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  Planned (h)
                  <SortIcon col="totalPlanned" />
                </span>
              </div>
              <div
                role="columnheader"
                className="min-w-0 cursor-pointer select-none px-2 text-left"
                onClick={() => toggleSort("totalActual")}
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  Actual (h)
                  <SortIcon col="totalActual" />
                </span>
              </div>
              <div
                role="columnheader"
                className="min-w-0 cursor-pointer select-none pl-2 pr-4 text-left"
                onClick={() => toggleSort("totalLostHours")}
              >
                <span className="inline-flex w-full min-w-0 items-center justify-start gap-1 whitespace-nowrap">
                  Excess (h)
                  <SortIcon col="totalLostHours" />
                </span>
              </div>
            </div>
            {visible.map((loc, idx) => {
              const isSelected = loc.depot === selectedDepot
              const problemTypeLabel = getProblemTypeLabel(loc)
              const overlayOpen = overrunOverlayDepot === loc.depot
              const eventsForRow =
                selectedDepot === loc.depot ? events : null
              const loadingForRow =
                Boolean(eventsLoading && selectedDepot === loc.depot)

              return (
                <div key={loc.depot} className="border-b border-border">
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={overlayOpen}
                    aria-label={`Select store ${demoDepotDisplay(loc.depot)}`}
                    className={cn(
                      WOS_ROW_GRID,
                      "cursor-pointer text-sm transition-colors py-2",
                      idx % 2 === 1 && "bg-muted/50",
                      isSelected && "ring-2 ring-primary ring-inset bg-primary/5"
                    )}
                    onClick={() => handleRowActivate(loc)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        handleRowActivate(loc)
                      }
                    }}
                  >
                    <div role="cell" className="pl-4 pr-2 text-left font-mono tabular-nums">
                      {loc.rank}
                    </div>
                    <div role="cell" className="min-w-0 px-2 text-left font-medium">
                      {demoDepotDisplay(loc.depot)}
                    </div>
                    <div role="cell" className="min-w-0 px-2 text-left tabular-nums">
                      {loc.aggregate.totalTrips}
                    </div>
                    <div role="cell" className="min-w-0 px-2 text-left tabular-nums font-medium">
                      {loc.aggregate.totalCritical}
                    </div>
                    <div role="cell" className="min-w-0 px-2 text-left">
                      {problemTypeLabel ? (
                        <Badge className="bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-0 text-xs">
                          {problemTypeLabel}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>
                    <div role="cell" className="min-w-0 px-2 text-left tabular-nums">
                      {formatDwellHoursFromMinutes(loc.aggregate.totalPlanned)}
                    </div>
                    <div role="cell" className="min-w-0 px-2 text-left tabular-nums">
                      {formatDwellHoursFromMinutes(loc.aggregate.totalActual)}
                    </div>
                    <div role="cell" className="min-w-0 pl-2 pr-4 text-left tabular-nums">
                      {formatDwellHoursFromMinutes(loc.aggregate.totalLostMinutes)}
                    </div>
                  </div>
                  {overlayOpen && (
                    <div
                      className={cn(
                        "w-full border-x border-b border-border bg-card shadow-xl",
                        "rounded-b-lg px-4 pt-3 pb-10 sm:pb-12",
                        "animate-in fade-in-0 slide-in-from-top-2 duration-300"
                      )}
                      role="region"
                      aria-label={`Store drill-down for ${demoDepotDisplay(loc.depot)}`}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => e.stopPropagation()}
                    >
                      <div className="space-y-4">
                        <div className="rounded-lg bg-muted/40 border border-border px-4 py-3">
                          <div className={cn(DWELL_STORE_SECTION_HEADER_CLASS)}>
                            Trends, Insights, and Recommendations
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground leading-relaxed">
                            {eventsForRow && eventsForRow.length > 0
                              ? buildDeviationContextExecutiveSummary(loc.depot, eventsForRow)
                              : cleanDeviationContext(loc.aggregate.deviationContext)}
                          </div>
                        </div>
                        <User00DwellOverrunByMonth
                          variant="overlay"
                          location={loc}
                          events={eventsForRow}
                          loading={loadingForRow}
                        />
                        <div className="border-t border-border pt-4">
                          <User00DwellRootCausePanel
                            variant="embedded"
                            events={eventsForRow}
                            location={loc}
                            loading={loadingForRow}
                          />
                        </div>
                        <div className="border-t border-border pt-4">
                          <User00DwellEventTable
                            className="shadow-none border-0 bg-transparent"
                            events={eventsForRow}
                            loading={loadingForRow}
                          />
                        </div>
                        <div className="border-t border-border pt-4">
                          <User00DwellActionPanel
                            className="shadow-none border-0 bg-transparent"
                            depot={loc.depot}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
