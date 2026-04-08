"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip"
import {
  MapPinIcon,
  AlertTriangleIcon,
  AlertOctagonIcon,
  ClockIcon,
  PercentIcon,
  RouteIcon,
  InfoIcon,
} from "lucide-react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts"
import type { LocationSummary } from "@/types/dwell"
import { DEMO_DWELL_EVENT_CODE } from "@/lib/demo-terminology"

const MONTHS = ["2024-10", "2024-11", "2024-12"] as const
const MONTH_LABELS: Record<string, string> = {
  "2024-10": "Oct",
  "2024-11": "Nov",
  "2024-12": "Dec",
}

interface User00DwellKpiStripProps {
  className?: string
  locations: LocationSummary[]
}

interface TrendPoint {
  month: string
  value: number
}

interface TripMetrics {
  uniqueTripsQuarter: number
  lulTripsQuarter?: number
  lodTripsQuarter?: number
}

/** Match root-cause charts: line to plot edge; dots only on Oct–Dec. */
const KPI_SPARKLINE_EXTENT_L = "__monthExtentL"
const KPI_SPARKLINE_EXTENT_R = "__monthExtentR"

type SparklinePoint = TrendPoint & { extent?: boolean }

function extendKpiSparklineData(core: TrendPoint[]): SparklinePoint[] {
  if (core.length === 0) return []
  const first = core[0]!
  const last = core[core.length - 1]!
  return [
    { month: KPI_SPARKLINE_EXTENT_L, value: first.value, extent: true },
    ...core.map((p) => ({ ...p, extent: false })),
    { month: KPI_SPARKLINE_EXTENT_R, value: last.value, extent: true },
  ]
}

function buildTrend(
  locations: LocationSummary[],
  extractor: (loc: LocationSummary, month: string) => number
): TrendPoint[] {
  return MONTHS.map((m) => ({
    month: MONTH_LABELS[m],
    value: Math.round(
      locations.reduce((sum, loc) => sum + extractor(loc, m), 0)
    ),
  }))
}

function buildRateTrend(
  locations: LocationSummary[],
  numerator: (loc: LocationSummary, month: string) => number,
  denominator: (loc: LocationSummary, month: string) => number
): TrendPoint[] {
  return MONTHS.map((m) => {
    const num = locations.reduce((sum, loc) => sum + numerator(loc, m), 0)
    const den = locations.reduce((sum, loc) => sum + denominator(loc, m), 0)
    const value = den > 0 ? Math.round((num / den) * 10000) / 100 : 0
    return { month: MONTH_LABELS[m], value }
  })
}

function Sparkline({
  data,
  color,
  formatter,
}: {
  data: TrendPoint[]
  color: string
  formatter?: (v: number) => string
}) {
  const fmt = formatter ?? ((v: number) => v.toLocaleString())
  const chartData = React.useMemo(() => extendKpiSparklineData(data), [data])
  const maxVal = Math.max(...data.map((d) => d.value))
  const yMax = Math.ceil(maxVal * 1.4) || 1

  const tooltipStyle = {
    fontSize: 11,
    padding: "4px 8px",
    borderRadius: 6,
    background: "var(--card)",
    border: "1px solid var(--border)",
  } as const

  return (
    <ResponsiveContainer width="100%" height={72}>
      <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 2, left: 0 }}>
        <XAxis
          dataKey="month"
          type="category"
          ticks={MONTHS.map((m) => MONTH_LABELS[m])}
          tick={{ fontSize: 9, fill: "var(--muted-foreground)" }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={{ stroke: "var(--border)", transform: "translate(0, -2)" }}
        />
        <YAxis
          tick={{ fontSize: 8, fill: "var(--muted-foreground)" }}
          axisLine={{ stroke: "var(--border)" }}
          tickLine={false}
          width={28}
          domain={[0, yMax]}
          allowDecimals={false}
        />
        <RechartsTooltip
          content={(tooltipProps) => {
            const p = tooltipProps as {
              active?: boolean
              label?: string
              payload?: ReadonlyArray<{ value?: number; payload?: SparklinePoint }>
            }
            if (p.payload?.[0]?.payload?.extent) return null
            if (!p.active || !p.payload?.length) return null
            const v = p.payload[0]?.value
            if (v === undefined) return null
            return (
              <div className="rounded-md border bg-card px-2 py-1.5 text-xs shadow-sm" style={tooltipStyle}>
                <p className="mb-1 font-semibold" style={{ fontSize: 10, fontWeight: 600 }}>
                  {p.label}
                </p>
                <span className="font-medium tabular-nums">{fmt(v)}</span>
              </div>
            )
          }}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={(dotProps) => {
            const { cx, cy, payload } = dotProps as {
              cx?: number
              cy?: number
              payload?: SparklinePoint
            }
            if (payload?.extent || cx == null || cy == null) return null
            return (
              <circle cx={cx} cy={cy} r={3} fill="#ffffff" stroke={color} strokeWidth={2} />
            )
          }}
          activeDot={(activeProps) => {
            const { cx, cy, payload } = activeProps as {
              cx?: number
              cy?: number
              payload?: SparklinePoint
            }
            if (payload?.extent || cx == null || cy == null) return null
            return <circle cx={cx} cy={cy} r={4} fill={color} stroke="#ffffff" strokeWidth={2} />
          }}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function User00DwellKpiStrip({
  className,
  locations,
}: User00DwellKpiStripProps) {
  const [tripMetrics, setTripMetrics] = React.useState<TripMetrics | null>(null)

  React.useEffect(() => {
    fetch(`/data/trip-metrics.json?cb=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data: TripMetrics) => {
        const dwellTrips =
          typeof data?.lulTripsQuarter === "number"
            ? data.lulTripsQuarter
            : typeof data?.lodTripsQuarter === "number"
              ? data.lodTripsQuarter
              : undefined
        if (typeof data?.uniqueTripsQuarter === "number" && dwellTrips !== undefined) {
          setTripMetrics({
            uniqueTripsQuarter: data.uniqueTripsQuarter,
            lulTripsQuarter: dwellTrips,
          })
        }
      })
      .catch(() => {
        setTripMetrics(null)
      })
  }, [])

  const totalsFromDeviationRollups = React.useMemo(() => {
    return locations.reduce(
      (acc, loc) => {
        for (const m of MONTHS) {
          const month = loc.months[m]
          if (!month) continue
          acc.trips += month.tripCount ?? 0
          acc.critical += month.criticalCount ?? 0
          acc.lostMinutes += month.lostMinutes ?? 0
        }
        return acc
      },
      { trips: 0, critical: 0, lostMinutes: 0 }
    )
  }, [locations])

  const totalLocations = locations.length
  const totalTrips =
    tripMetrics?.lulTripsQuarter ?? tripMetrics?.lodTripsQuarter ?? totalsFromDeviationRollups.trips
  const totalUniqueTripsQuarter = tripMetrics?.uniqueTripsQuarter ?? totalsFromDeviationRollups.trips
  const totalCritical = totalsFromDeviationRollups.critical
  const networkCriticalRate = totalTrips > 0 ? (totalCritical / totalTrips) * 100 : 0
  const totalLostMinutes = totalsFromDeviationRollups.lostMinutes
  const totalLostHours = totalLostMinutes / 60
  const avgOverrunMinutesPerTrip = totalTrips > 0 ? totalLostMinutes / totalTrips : 0

  const structuralTrend = React.useMemo(
    () =>
      buildTrend(locations, (loc, m) =>
        loc.months[m]?.structuralDeviation ? 1 : 0
      ),
    [locations]
  )

  // Correctness: count unique stores flagged structurally in the period (not store-month occurrences).
  const totalStructural = locations.filter((loc) => loc.aggregate.isStructural).length

  const criticalTrend = React.useMemo(
    () =>
      buildTrend(locations, (loc, m) => loc.months[m]?.criticalCount ?? 0),
    [locations]
  )

  const tripsTrend = React.useMemo(
    () =>
      buildTrend(locations, (loc, m) => loc.months[m]?.tripCount ?? 0),
    [locations]
  )

  const criticalRateTrend = React.useMemo(
    () =>
      buildRateTrend(
        locations,
        (loc, m) => loc.months[m]?.criticalCount ?? 0,
        (loc, m) => loc.months[m]?.tripCount ?? 0
      ),
    [locations]
  )

  const lostHoursTrend = React.useMemo(
    () =>
      buildTrend(
        locations,
        (loc, m) => (loc.months[m]?.lostMinutes ?? 0) / 60
      ),
    [locations]
  )

  const avgOverrunTrend = React.useMemo(
    () =>
      buildRateTrend(
        locations,
        (loc, m) => loc.months[m]?.lostMinutes ?? 0,
        (loc, m) => loc.months[m]?.tripCount ?? 0
      ),
    [locations]
  )

  const kpis = [
    {
      label: "Stores Analyzed",
      value: totalLocations.toLocaleString(),
      icon: MapPinIcon,
      accent: "text-foreground",
      tooltip:
        "Total stores in the time frame.",
      trend: null,
      color: "",
    },
    {
      label: "Unique Trips (Q4)",
      value: totalUniqueTripsQuarter.toLocaleString(),
      icon: RouteIcon,
      accent: "text-blue-600 dark:text-blue-400",
      tooltip:
        "Distinct Trip IDs across the quarter from Deviation Summary.",
      trend: tripsTrend,
      color: "#2563eb",
    },
    {
      label: `${DEMO_DWELL_EVENT_CODE} Trips (Q4)`,
      value: totalTrips.toLocaleString(),
      icon: RouteIcon,
      accent: "text-cyan-600 dark:text-cyan-400",
      tooltip: `Distinct Trip IDs with Event = ${DEMO_DWELL_EVENT_CODE}. Dwell metrics are based on this set.`,
      trend: tripsTrend,
      color: "#0891b2",
    },
    {
      label: "Problem Stores",
      value: totalStructural.toLocaleString(),
      icon: AlertTriangleIcon,
      accent: "text-red-600 dark:text-red-400",
      tooltip:
        "Unique stores flagged as structural in the period.",
      trend: structuralTrend,
      color: "#dc2626",
    },
    {
      label: "Critical Events",
      value: totalCritical.toLocaleString(),
      icon: AlertOctagonIcon,
      accent: "text-orange-600 dark:text-orange-400",
      tooltip:
        "Individual deliveries exceeding planned time by more than 15 min, counted across time frame.",
      trend: criticalTrend,
      color: "#ea580c",
    },
    {
      label: "Critical Rate",
      value: `${networkCriticalRate.toFixed(2)}%`,
      icon: PercentIcon,
      accent: "text-fuchsia-600 dark:text-fuchsia-400",
      tooltip:
        "Network critical rate = Critical Events / Total Trips.",
      trend: criticalRateTrend,
      color: "#c026d3",
      formatter: (v: number) => `${v.toFixed(2)}%`,
    },
    {
      label: "Excess Dwell Hours",
      value: Math.round(totalLostHours).toLocaleString() + "h",
      icon: ClockIcon,
      accent: "text-amber-600 dark:text-amber-400",
      tooltip:
        "Hours where actual time exceeded planned time, summed across all locations and months in time frame.",
      trend: lostHoursTrend,
      color: "#d97706",
      formatter: (v: number) => v.toLocaleString() + "h",
    },
    {
      label: "Avg Overrun / Trip",
      value: `${avgOverrunMinutesPerTrip.toFixed(1)}m`,
      icon: ClockIcon,
      accent: "text-emerald-600 dark:text-emerald-400",
      tooltip:
        "Average excess dwell minutes per trip = Total Lost Minutes / Total Trips.",
      trend: avgOverrunTrend,
      color: "#059669",
      formatter: (v: number) => `${v.toFixed(1)}m`,
    },
  ]

  return (
    <div
      className={cn(
        "grid gap-3 sm:gap-4",
        /* 8 KPIs: 2 cols → 4 rows; sm 3 cols → 3 rows (3+3+2); lg+ 4 cols → 2 rows (4+4) */
        "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
        className
      )}
    >
      {kpis.map((kpi) => (
        <Card key={kpi.label} className="py-4">
          <CardContent className="px-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                <kpi.icon className={cn("size-5", kpi.accent)} />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "text-2xl font-bold tabular-nums",
                    kpi.accent
                  )}
                >
                  {kpi.value}
                </p>
                <div className="flex items-center gap-1">
                  <p className="text-xs text-muted-foreground truncate">
                    {kpi.label}
                  </p>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <InfoIcon className="size-3 shrink-0 text-muted-foreground/50 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="max-w-[250px]">
                      {kpi.tooltip}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            </div>
            {kpi.trend && (
              <div className="mt-3">
                <Sparkline
                  data={kpi.trend}
                  color={kpi.color}
                  formatter={(kpi as { formatter?: (v: number) => string }).formatter}
                />
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
