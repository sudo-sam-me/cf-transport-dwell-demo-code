/**
 * Forecast Section
 * 
 * SKU demand forecasting with 7-day trend SVG chart for the RightRail.
 */

"use client"

import * as React from "react"
import type { OrderCard } from "../types"

interface ForecastData {
  actual: number
  forecast: number
  safetyStock: number
  productName: string
  actualSeries: number[]
  forecastSeries: number[]
  safetySeries: number[]
}

interface ForecastSectionProps {
  activeOrder: OrderCard | null
  forecastData: ForecastData | null
  execSummary: string
  execSummaryChars: number
  asOf?: string
}

export function ForecastSection({
  activeOrder,
  forecastData,
  execSummary,
  execSummaryChars,
  asOf,
}: ForecastSectionProps) {
  // Empty state
  if (!forecastData) {
    return (
      <div className="rounded-lg border bg-muted/40 p-4 text-center">
        <p className="text-xs text-muted-foreground">Select a SKU to view forecast</p>
      </div>
    )
  }

  const { actual, forecast, safetyStock, productName, actualSeries, forecastSeries, safetySeries } = forecastData
  const delta = forecast - actual
  const safetyGap = forecast - safetyStock
  const revealedSummary = execSummary.slice(0, execSummaryChars)

  // SVG line chart dimensions
  const width = 240
  const height = 110
  const padding = { top: 10, right: 30, bottom: 20, left: 10 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom

  // Scale data to chart dimensions
  const allValues = [...actualSeries, ...forecastSeries, ...safetySeries]
  const minVal = Math.min(...allValues) * 0.9
  const maxVal = Math.max(...allValues) * 1.1
  const range = maxVal - minVal || 1

  const scaleX = (index: number) => padding.left + (index / 6) * chartWidth
  const scaleY = (value: number) => padding.top + chartHeight - ((value - minVal) / range) * chartHeight

  // Generate path strings
  const createPath = (series: number[]) => 
    series.map((val, i) => `${i === 0 ? 'M' : 'L'} ${scaleX(i)} ${scaleY(val)}`).join(' ')

  const actualPath = createPath(actualSeries)
  const forecastPath = createPath(forecastSeries)
  const safetyPath = createPath(safetySeries)

  return (
    <div className="space-y-3">
      {/* Exec Summary */}
      {execSummary && execSummary.length > 0 && (
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Exec Summary</p>
          <div className="text-sm text-foreground leading-relaxed whitespace-pre-line">
            {revealedSummary}
          </div>
        </div>
      )}
      
      {/* Viewing SKU Card */}
      <div className="rounded-lg border bg-background p-3">
        <div className="mb-2">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Viewing</p>
        </div>
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-sm font-semibold">{productName}</p>
            <p className="text-[10px] text-muted-foreground">{activeOrder?.skuCode || "—"}</p>
          </div>
          {asOf && (
            <p className="text-[10px] text-muted-foreground">As of {asOf}</p>
          )}
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <p className="text-xs text-muted-foreground">Actual</p>
            <p className="text-lg font-semibold">{actual}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Forecast</p>
            <p className="text-lg font-semibold">{forecast}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Safety</p>
            <p className="text-lg font-semibold">{safetyStock}</p>
          </div>
        </div>
      </div>

      {/* 7-Day Trend Chart */}
      <div className="rounded-lg border bg-muted/40 p-3">
        <p className="text-xs font-medium mb-2">7-Day Trend</p>
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
          {/* Grid lines */}
          {[0, 1, 2, 3, 4].map((i) => {
            const y = padding.top + (i / 4) * chartHeight
            return (
              <line
                key={i}
                x1={padding.left}
                y1={y}
                x2={width - padding.right}
                y2={y}
                stroke="#e5e7eb"
                strokeWidth="1"
              />
            )
          })}

          {/* Safety line (dashed, gray) */}
          <path
            d={safetyPath}
            fill="none"
            stroke="#9ca3af"
            strokeWidth="1.5"
            strokeDasharray="3,3"
          />

          {/* Actual line (dark) */}
          <path
            d={actualPath}
            fill="none"
            stroke="#374151"
            strokeWidth="2"
          />

          {/* Forecast line (brand color) */}
          <path
            d={forecastPath}
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="2.5"
          />

          {/* End markers */}
          {[
            { series: actualSeries, color: "#374151" },
            { series: forecastSeries, color: "hsl(var(--primary))" },
          ].map(({ series, color }, idx) => {
            const lastVal = series[6]
            return (
              <circle
                key={idx}
                cx={scaleX(6)}
                cy={scaleY(lastVal)}
                r="3"
                fill={color}
              />
            )
          })}

          {/* Delta label */}
          <text
            x={width - padding.right + 5}
            y={scaleY(forecastSeries[6]) - 2}
            fontSize="10"
            fill={delta > 0 ? "hsl(var(--primary))" : "#6b7280"}
            fontWeight="600"
          >
            Δ {delta > 0 ? '+' : ''}{delta}
          </text>

          {/* Safety gap indicator */}
          {safetyGap < 5 && (
            <text
              x={width - padding.right + 5}
              y={scaleY(safetySeries[6]) + 10}
              fontSize="9"
              fill="#ef4444"
              fontWeight="500"
            >
              ⚠ {safetyGap < 0 ? 'Below' : 'Near'} safety
            </text>
          )}
        </svg>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-2 text-[10px]">
          <div className="flex items-center gap-1">
            <div className="w-3 h-0.5 bg-[#374151]" />
            <span className="text-muted-foreground">Actual</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-0.5 bg-primary" />
            <span className="text-muted-foreground">Forecast</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-0.5 border-t border-dashed border-[#9ca3af]" />
            <span className="text-muted-foreground">Safety</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ForecastSection
