"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import type { EventDetail, LocationSummary } from "@/types/dwell"
import { formatDwellHoursFromMinutes } from "@/lib/dwell-data"
import {
  DWELL_STORE_COLLAPSE_CHEVRON_CLASS,
  DWELL_STORE_COLLAPSE_TRIGGER_CLASS,
} from "@/lib/dwell-store-collapse"
import { DWELL_STORE_SECTION_HEADER_CLASS, DWELL_STORE_SUBSECTION_HEADER_CLASS } from "@/lib/dwell-store-typography"
import { AlertTriangleIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react"

const MONTHS = ["2024-10", "2024-11", "2024-12"] as const
const MONTH_LABELS: Record<string, string> = {
  "2024-10": "Oct",
  "2024-11": "Nov",
  "2024-12": "Dec",
}

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

/** Monday-first display order (Sun omitted — no deliveries on Sundays) */
const WEEKDAYS_MON_FIRST = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const

const WEEKDAY_SHORT: Record<string, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
}

export interface MonthlyPlanActual {
  month: string
  planned: number
  actual: number
  gap: number
  lostMinutes: number
}

export interface PlanActualTotals {
  totalPlanned: number
  totalActual: number
  totalGap: number
  monthly: MonthlyPlanActual[]
}

type MonthBucket = { planned: number; actual: number }

function buildPlanActualTotals(
  monthBuckets: Record<string, MonthBucket>
): PlanActualTotals | null {
  let totalPlanned = 0
  let totalActual = 0
  let hasData = false

  const monthly: MonthlyPlanActual[] = MONTHS.map((m) => {
    const b = monthBuckets[m]
    const planned = b.planned
    const actual = b.actual
    const lostMinutes = actual - planned
    const gap = planned > 0 ? Math.round(actual / planned) : 0

    if (planned > 0 || actual > 0) {
      hasData = true
    }

    totalPlanned += planned
    totalActual += actual

    return { month: MONTH_LABELS[m], planned, actual, gap, lostMinutes }
  })

  if (!hasData) return null

  const totalGap = totalPlanned > 0 ? Math.round(totalActual / totalPlanned) : 0
  return { totalPlanned, totalActual, totalGap, monthly }
}

export function computePlanActualByMonth(events: EventDetail[]): PlanActualTotals | null {
  const positiveEvents = events.filter((e) => e.deviation > 0)
  if (positiveEvents.length === 0) return null

  const monthBuckets: Record<string, MonthBucket> = {}
  for (const m of MONTHS) {
    monthBuckets[m] = { planned: 0, actual: 0 }
  }

  for (const e of positiveEvents) {
    if (!e.arrivalTime) continue
    const date = new Date(e.arrivalTime)
    if (isNaN(date.getTime())) continue
    const y = date.getFullYear()
    const mo = String(date.getMonth() + 1).padStart(2, "0")
    const month = `${y}-${mo}`
    if (monthBuckets[month]) {
      monthBuckets[month].planned += e.actStandard
      monthBuckets[month].actual += e.actReal
    }
  }

  return buildPlanActualTotals(monthBuckets)
}

export function computePlanActualFromLocation(
  location: LocationSummary
): PlanActualTotals | null {
  const monthBuckets: Record<string, MonthBucket> = {}

  for (const m of MONTHS) {
    const monthData = location.months[m] as
      | ((typeof location.months)[string] & {
          totalPlanned?: number
          totalActual?: number
        })
      | undefined

    monthBuckets[m] = {
      planned: monthData?.totalPlanned ?? 0,
      actual: monthData?.totalActual ?? 0,
    }
  }

  return buildPlanActualTotals(monthBuckets)
}

export interface WeekdayPlanActual {
  weekday: string
  shortLabel: string
  planned: number
  actual: number
  gap: number
  lostMinutes: number
}

export interface MonthWeekdayOverruns {
  monthLabel: string
  monthKey: (typeof MONTHS)[number]
  weekdays: WeekdayPlanActual[]
}

/**
 * Planned / actual dwell (minutes) by weekday within each month — requires event rows
 * with arrival times (same rules as monthly overrun: deviation &gt; 0 only).
 */
export function computePlanActualByWeekdayWithinMonth(
  events: EventDetail[]
): MonthWeekdayOverruns[] | null {
  const positiveEvents = events.filter((e) => e.deviation > 0)
  if (positiveEvents.length === 0) return null

  const buckets: Record<
    string,
    Record<string, { planned: number; actual: number }>
  > = {}

  for (const m of MONTHS) {
    buckets[m] = {}
    for (const d of WEEKDAYS_MON_FIRST) {
      buckets[m][d] = { planned: 0, actual: 0 }
    }
  }

  for (const e of positiveEvents) {
    if (!e.arrivalTime) continue
    const date = new Date(e.arrivalTime)
    if (isNaN(date.getTime())) continue
    const y = date.getFullYear()
    const mo = String(date.getMonth() + 1).padStart(2, "0")
    const monthKey = `${y}-${mo}` as (typeof MONTHS)[number]
    if (!buckets[monthKey]) continue
    const wd = WEEKDAY_NAMES[date.getDay()]
    if (!buckets[monthKey][wd]) continue
    buckets[monthKey][wd].planned += e.actStandard
    buckets[monthKey][wd].actual += e.actReal
  }

  const result: MonthWeekdayOverruns[] = MONTHS.map((monthKey) => {
    const weekdays: WeekdayPlanActual[] = WEEKDAYS_MON_FIRST.map((wd) => {
      const b = buckets[monthKey][wd]
      const planned = b.planned
      const actual = b.actual
      const lostMinutes = actual - planned
      const gap = planned > 0 ? Math.round(actual / planned) : 0
      return {
        weekday: wd,
        shortLabel: WEEKDAY_SHORT[wd] ?? wd.slice(0, 3),
        planned,
        actual,
        gap,
        lostMinutes,
      }
    })
    return {
      monthLabel: MONTH_LABELS[monthKey],
      monthKey,
      weekdays,
    }
  })

  const hasAny = result.some((block) =>
    block.weekdays.some((w) => w.planned > 0 || w.actual > 0)
  )
  return hasAny ? result : null
}

interface User00DwellOverrunByMonthProps {
  className?: string
  location?: LocationSummary | null
  events: EventDetail[] | null
  loading?: boolean
  variant?: "default" | "overlay"
}

export function User00DwellOverrunByMonth({
  className,
  location,
  events,
  loading,
  variant = "default",
}: User00DwellOverrunByMonthProps) {
  const [monthSectionOpen, setMonthSectionOpen] = React.useState(true)
  const [weekdaySectionOpen, setWeekdaySectionOpen] = React.useState(true)

  const planActual = React.useMemo(
    () => (location ? computePlanActualFromLocation(location) : events ? computePlanActualByMonth(events) : null),
    [location, events]
  )

  const weekdayWithinMonth = React.useMemo(
    () => (events && events.length > 0 ? computePlanActualByWeekdayWithinMonth(events) : null),
    [events]
  )

  const pad = variant === "overlay" ? "px-0 py-0" : ""

  if (loading && !planActual) {
    return (
      <div
        className={cn(
          "rounded-lg border bg-muted/30 animate-pulse",
          variant === "overlay" ? "h-[140px]" : "mt-4 h-[140px]",
          className
        )}
      />
    )
  }

  if (!planActual) return null

  return (
    <div className={cn(pad, className)}>
      <div className="mb-1">
        <button
          type="button"
          className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS)}
          onClick={() => setMonthSectionOpen((o) => !o)}
          aria-expanded={monthSectionOpen}
          aria-controls="dwell-overrun-by-month-content"
          aria-label={
            monthSectionOpen
              ? "Collapse Dwell Time Overrun by Month"
              : "Expand Dwell Time Overrun by Month"
          }
          id="dwell-overrun-by-month-heading"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <AlertTriangleIcon className="size-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden />
            <span className={cn(DWELL_STORE_SECTION_HEADER_CLASS, "min-w-0 text-left")}>
              Dwell Time Overrun by Month
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Badge className="bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-0 text-xs font-bold shrink-0">
              Avg {planActual.totalGap}x overrun
            </Badge>
            {monthSectionOpen ? (
              <ChevronUpIcon className={DWELL_STORE_COLLAPSE_CHEVRON_CLASS} aria-hidden />
            ) : (
              <ChevronDownIcon className={DWELL_STORE_COLLAPSE_CHEVRON_CLASS} aria-hidden />
            )}
          </div>
        </button>
      </div>
      {monthSectionOpen && (
        <div
          id="dwell-overrun-by-month-content"
          role="region"
          aria-labelledby="dwell-overrun-by-month-heading"
          className="grid grid-cols-3 gap-3"
        >
          {planActual.monthly.map((m) => (
            <div
              key={m.month}
              className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50/30 dark:bg-red-950/10 p-3"
            >
              <div className="flex items-center justify-between mb-2 gap-1">
                <p className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS)}>{m.month}</p>
                <Badge className="bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-0 text-xs font-bold px-1.5 py-0 shrink-0">
                  {m.gap}x
                </Badge>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Planned (h)</p>
                  <p className="text-sm font-bold tabular-nums">
                    {formatDwellHoursFromMinutes(m.planned)}
                  </p>
                </div>
                <div className="text-right min-w-0">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Actual (h)</p>
                  <p className="text-sm font-bold tabular-nums text-red-600 dark:text-red-400">
                    {formatDwellHoursFromMinutes(m.actual)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {weekdayWithinMonth && weekdayWithinMonth.length > 0 && (
        <div className="mt-6 pt-4 border-t border-red-200/60 dark:border-red-900/40">
          <button
            type="button"
            className={cn(DWELL_STORE_COLLAPSE_TRIGGER_CLASS, "mb-3")}
            onClick={() => setWeekdaySectionOpen((o) => !o)}
            aria-expanded={weekdaySectionOpen}
            aria-controls="dwell-overrun-by-weekday-content"
            aria-label={
              weekdaySectionOpen
                ? "Collapse Dwell Time Overruns by Weekday"
                : "Expand Dwell Time Overruns by Weekday"
            }
            id="dwell-overrun-by-weekday-heading"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <AlertTriangleIcon className="size-4 shrink-0 text-amber-600 dark:text-amber-500" aria-hidden />
              <span className={cn(DWELL_STORE_SECTION_HEADER_CLASS, "min-w-0 text-left")}>
                Dwell Time Overruns by Weekday (within month)
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {weekdaySectionOpen ? (
                <ChevronUpIcon className={DWELL_STORE_COLLAPSE_CHEVRON_CLASS} aria-hidden />
              ) : (
                <ChevronDownIcon className={DWELL_STORE_COLLAPSE_CHEVRON_CLASS} aria-hidden />
              )}
            </div>
          </button>
          {weekdaySectionOpen && (
            <div
              id="dwell-overrun-by-weekday-content"
              role="region"
              aria-labelledby="dwell-overrun-by-weekday-heading"
              className="space-y-4"
            >
              {weekdayWithinMonth.map((block) => (
                <div key={block.monthKey}>
                  <p className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "mb-2")}>
                    {block.monthLabel} 2024
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {block.weekdays.map((w) => {
                      const hasData = w.planned > 0 || w.actual > 0
                      return (
                        <div
                          key={w.weekday}
                          className={cn(
                            "rounded-lg border p-2 text-left",
                            hasData
                              ? "border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15"
                              : "border-border/60 bg-muted/20 opacity-60"
                          )}
                        >
                          <p className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "mb-1.5")}>
                            {w.shortLabel}
                          </p>
                          <div className="space-y-0.5">
                            <div>
                              <p className="text-[9px] text-muted-foreground uppercase tracking-wide">
                                Planned (h)
                              </p>
                              <p className="text-xs font-semibold tabular-nums leading-tight">
                                {formatDwellHoursFromMinutes(w.planned)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[9px] text-muted-foreground uppercase tracking-wide">
                                Actual (h)
                              </p>
                              <p className="text-xs font-semibold tabular-nums text-red-600 dark:text-red-400 leading-tight">
                                {formatDwellHoursFromMinutes(w.actual)}
                              </p>
                            </div>
                            {hasData && w.gap > 0 && (
                              <Badge className="mt-1 bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100 border-0 text-[10px] px-1 py-0 h-5">
                                {w.gap}x
                              </Badge>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
