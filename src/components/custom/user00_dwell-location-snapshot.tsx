"use client"

import { cn } from "@/lib/utils"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { DeviationCategory, LocationSummary } from "@/types/dwell"
import {
  CATEGORY_COLORS,
  formatMinutes,
  formatPercent,
} from "@/lib/dwell-data"
import { demoDepotDisplay } from "@/lib/demo-terminology"
import { DWELL_STORE_SECTION_HEADER_CLASS, DWELL_STORE_SUBSECTION_HEADER_CLASS } from "@/lib/dwell-store-typography"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts"

const MONTHS = ["2024-10", "2024-11", "2024-12"] as const
const MONTH_LABELS: Record<string, string> = {
  "2024-10": "Oct",
  "2024-11": "Nov",
  "2024-12": "Dec",
}

interface SparklinePoint {
  month: string
  value: number
}

function MiniSparkline({
  data,
  color,
  label,
  formatter,
}: {
  data: SparklinePoint[]
  color: string
  label: string
  formatter?: (v: number) => string
}) {
  const fmt = formatter ?? ((v: number) => v.toLocaleString())

  return (
    <div className="flex flex-col items-center">
      <p className={cn(DWELL_STORE_SUBSECTION_HEADER_CLASS, "mb-1 text-center leading-tight")}>
        {label}
      </p>
      <div className="w-full h-[52px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 8 }}>
            <XAxis
              dataKey="month"
              tick={{ fontSize: 8, fill: "var(--muted-foreground)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis hide domain={["dataMin - 1", "dataMax + 1"]} />
            <RechartsTooltip
              contentStyle={{
                fontSize: 11,
                padding: "4px 8px",
                borderRadius: 6,
                background: "var(--card)",
                border: "1px solid var(--border)",
              }}
              formatter={(value) => [fmt(typeof value === "number" ? value : 0)]}
              separator=""
              labelStyle={{ fontSize: 10, fontWeight: 600 }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              dot={{ r: 3, fill: color }}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

interface User00DwellLocationSnapshotProps {
  className?: string
  location: LocationSummary
}

export function User00DwellLocationSnapshot({
  className,
  location,
}: User00DwellLocationSnapshotProps) {
  const agg = location.aggregate

  const monthlyCritical50: SparklinePoint[] = MONTHS.map((m) => {
    const md = location.months[m]
    return {
      month: MONTH_LABELS[m],
      value: md && md.percentCritical >= 50 ? md.criticalCount : 0,
    }
  })

  const weekdayCritical75: SparklinePoint[] = MONTHS.map((m) => {
    const md = location.months[m]
    return {
      month: MONTH_LABELS[m],
      value: md?.weekdayCriticalTrips ?? 0,
    }
  })

  const hoursLost: SparklinePoint[] = MONTHS.map((m) => {
    const md = location.months[m]
    return {
      month: MONTH_LABELS[m],
      value: md ? Math.round((md.lostMinutes / 60) * 10) / 10 : 0,
    }
  })

  const avgDeviation: SparklinePoint[] = MONTHS.map((m) => {
    const md = location.months[m]
    return {
      month: MONTH_LABELS[m],
      value: md?.avgDeviation ?? 0,
    }
  })

  return (
    <Card className={cn("py-4", className)}>
      <CardContent className="px-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-lg bg-muted font-bold text-lg">
              #{location.rank}
            </div>
            <div>
              <h3 className={cn(DWELL_STORE_SECTION_HEADER_CLASS)}>
                {demoDepotDisplay(location.depot)}
              </h3>
              <div className="mt-1 flex items-center gap-2">
                {agg.isStructural ? (
                  <Badge className="bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300 border-0 text-xs">
                    Structural
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs border-0">
                    Non-Structural
                  </Badge>
                )}
                <Badge
                  className={cn(
                    "border-0 text-xs",
                    CATEGORY_COLORS[agg.dominantCategory as DeviationCategory].badge
                  )}
                >
                  {agg.dominantCategory}
                </Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3 lg:grid-cols-5 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Total Trips</p>
              <p className="font-semibold tabular-nums">{agg.totalTrips}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Critical Trips</p>
              <p className="font-semibold tabular-nums text-red-600 dark:text-red-400">
                {agg.totalCritical}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">% Critical</p>
              <p className="font-semibold tabular-nums">
                {formatPercent(agg.percentCritical)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Lost Time</p>
              <p className="font-semibold tabular-nums">
                {formatMinutes(agg.totalLostMinutes)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Avg Deviation</p>
              <p className="font-semibold tabular-nums">
                {agg.avgDeviation.toFixed(1)}m
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniSparkline
            data={monthlyCritical50}
            color="#dc2626"
            label="Monthly Critical (≥50%)"
            formatter={(v) => `${v} trips`}
          />
          <MiniSparkline
            data={weekdayCritical75}
            color="#ea580c"
            label="Weekday Critical (≥75%)"
            formatter={(v) => `${v} trips`}
          />
          <MiniSparkline
            data={hoursLost}
            color="#d97706"
            label="Hours Lost"
            formatter={(v) => `${v}h`}
          />
          <MiniSparkline
            data={avgDeviation}
            color="#2563eb"
            label="Avg Deviation"
            formatter={(v) => `${v}m`}
          />
        </div>
      </CardContent>
    </Card>
  )
}
