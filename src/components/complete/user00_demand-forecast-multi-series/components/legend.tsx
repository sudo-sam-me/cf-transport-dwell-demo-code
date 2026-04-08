/**
 * Legend Component for Demand Forecast Multi-Series
 * Interactive legend to show/hide Actual, Forecast, and Safety Stock series
 */

import React from "react"
import { Eye, EyeOff } from "lucide-react"

export interface SeriesVisibility {
  actual: boolean
  forecast: boolean
  safetyStock: boolean
}

interface DemandForecastLegendProps {
  /**
   * Current visibility state for each series
   */
  visibleSeries: SeriesVisibility
  /**
   * Callback when a series visibility is toggled
   */
  onToggleSeries: (series: 'actual' | 'forecast' | 'safetyStock') => void
}

/**
 * Series configuration for legend items
 */
const seriesConfigs = [
  {
    key: 'actual' as const,
    name: 'Actual',
    color: '#2563eb', // Blue - solid line
  },
  {
    key: 'forecast' as const,
    name: 'Forecast',
    color: '#64748b', // Grey - dotted line
  },
  {
    key: 'safetyStock' as const,
    name: 'Safety Stock',
    color: '#ef4444', // Red - horizontal reference line
  },
]

/**
 * Legend component for demand forecast multi-series chart
 * Allows users to toggle visibility of Actual, Forecast, and Safety Stock series
 */
export function DemandForecastLegend({
  visibleSeries,
  onToggleSeries,
}: DemandForecastLegendProps) {
  return (
    <div className="flex flex-wrap items-center gap-4 p-4 rounded-lg border bg-card">
      <p className="text-sm font-semibold text-foreground">Legend</p>
      <div className="flex flex-wrap items-center gap-4">
        {seriesConfigs.map((config) => (
          <div
            key={config.key}
            className="flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-80 active:opacity-60"
            onClick={() => onToggleSeries(config.key)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onToggleSeries(config.key)
              }
            }}
            aria-label={`Toggle ${config.name} visibility`}
          >
            <div
              className="w-3 h-3 rounded-full border border-border/50 shadow-sm"
              style={{ backgroundColor: config.color }}
            />
            <span className="text-sm text-foreground font-medium">{config.name}</span>
            {visibleSeries[config.key] ? (
              <Eye className="size-4 text-muted-foreground transition-colors" />
            ) : (
              <EyeOff className="size-4 text-muted-foreground/50 transition-colors" />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
