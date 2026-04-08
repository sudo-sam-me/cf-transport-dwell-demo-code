"use client"

import React from "react"
import { useMemo } from "react"
import { LineChart as LineChartIcon, ChevronDown, ChevronUp } from "lucide-react"
import { DemandForecastLegend, type SeriesVisibility } from "./components/legend"
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
} from "recharts"
import { useXAxisViewport } from "@/components/builder/x-chart-pan-zoom/XAxisViewport"
import { XAxisPanZoomControls } from "@/components/builder/x-chart-pan-zoom/XAxisPanZoomControls"
import { cn } from "@/lib/utils"
import type { DemandDataPoint, ExtendedForecastDataPoint, PeriodBoundaries, ForecastConfig } from "./types"
import { autoDetectPeriodBoundaries, getPeriodForDate } from "./utils/period-detection"
import { transformToMultiSeriesData } from "./utils/data-transformation"

interface User00DemandForecastMultiSeriesProps {
  /**
   * Demand data array for the chart
   * Each point represents demand at a specific date
   * Format: { date: Date | string, demand: number }
   */
  data: DemandDataPoint[]
  /**
   * Whether the graph is open/visible
   */
  isOpen?: boolean
  /**
   * Callback when toggle state changes
   */
  onToggle?: (isOpen: boolean) => void
  /**
   * Chart title
   */
  title?: string
  /**
   * Chart description
   */
  description?: string
  /**
   * Safety stock level (in units) - shown as horizontal reference line
   */
  safetyStock?: number | null
  /**
   * Forecast calculation configuration
   * Controls how forecast values are calculated from actual demand
   */
  forecastConfig?: ForecastConfig
  /**
   * Optional period boundary overrides
   * If not provided, boundaries will be auto-detected from data
   */
  periodBoundaries?: {
    splitPoint?: Date | string
    transitionPoint?: Date | string
  }
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * Demand Forecast Multi-Series Graph Component
 * 
 * A reusable component that displays a collapsible line chart showing demand forecast over time
 * with actual vs forecast visualization. Period boundaries are auto-detected from data.
 * 
 * Features:
 * - Auto-detection of period boundaries (historical, overlap, forecast-only)
 * - Interactive legend to show/hide series
 * - Pan-zoom functionality
 * - Safety stock reference line
 * - Configurable forecast calculation
 * 
 * Periods (auto-detected):
 * - Historical: Before split point (only actual demand)
 * - Overlap: Split point to transition point (both actual and forecast)
 * - Forecast-only: After transition point (only forecast)
 */
export function User00DemandForecastMultiSeries({
  data = [],
  isOpen = false,
  onToggle,
  title = "Demand Forecast",
  description,
  safetyStock = null,
  forecastConfig,
  periodBoundaries: manualBoundaries,
  className,
}: User00DemandForecastMultiSeriesProps) {
  const [internalOpen, setInternalOpen] = React.useState(isOpen)
  
  // Legend state management
  const [visibleSeries, setVisibleSeries] = React.useState<SeriesVisibility>({
    actual: true,
    forecast: true,
    safetyStock: true,
  })

  // Sync internal state with prop
  React.useEffect(() => {
    setInternalOpen(isOpen)
  }, [isOpen])

  const handleToggle = (open: boolean) => {
    setInternalOpen(open)
    if (onToggle) {
      onToggle(open)
    }
  }
  
  // Toggle series visibility
  const toggleSeries = (series: 'actual' | 'forecast' | 'safetyStock') => {
    setVisibleSeries((prev) => ({
      ...prev,
      [series]: !prev[series],
    }))
  }

  // Auto-detect period boundaries from data
  const detectedBoundaries = useMemo(() => {
    if (data.length === 0) return null
    return autoDetectPeriodBoundaries(data)
  }, [data])

  // Use manual boundaries if provided, otherwise use auto-detected
  const periodBoundaries: PeriodBoundaries | null = useMemo(() => {
    if (manualBoundaries?.splitPoint && manualBoundaries?.transitionPoint) {
      const splitPoint = typeof manualBoundaries.splitPoint === "string" 
        ? new Date(manualBoundaries.splitPoint) 
        : manualBoundaries.splitPoint
      const transitionPoint = typeof manualBoundaries.transitionPoint === "string"
        ? new Date(manualBoundaries.transitionPoint)
        : manualBoundaries.transitionPoint
      
      return {
        splitPoint: new Date(splitPoint.getFullYear(), splitPoint.getMonth(), splitPoint.getDate()),
        transitionPoint: new Date(transitionPoint.getFullYear(), transitionPoint.getMonth(), transitionPoint.getDate()),
      }
    }
    return detectedBoundaries
  }, [manualBoundaries, detectedBoundaries])

  // Transform data to multi-series format with actual/forecast separation
  const transformedData = useMemo(() => {
    if (!data || data.length === 0 || !periodBoundaries) {
      return []
    }
    
    // Validate input data structure
    const validData = data.filter((point) => {
      if (!point || typeof point.demand !== 'number' || isNaN(point.demand)) {
        console.warn('[DemandForecastMultiSeries] Invalid data point:', point)
        return false
      }
      return true
    })
    
    if (validData.length === 0) {
      console.warn('[DemandForecastMultiSeries] No valid data points after filtering')
      return []
    }
    
    // Transform to extended format with actualDemand and forecastDemand
    return transformToMultiSeriesData(validData, periodBoundaries, safetyStock, forecastConfig)
  }, [data, periodBoundaries, safetyStock, forecastConfig])

  // Calculate date range for viewport
  const dateRange = useMemo(() => {
    if (transformedData.length === 0) {
      return null
    }
    const timestamps = transformedData.map((d) => d.timestamp || 0)
    const min = Math.min(...timestamps)
    const max = Math.max(...timestamps)
    const width = max - min || 1
    return { min, max, width }
  }, [transformedData])

  // Initialize pan-zoom viewport for date axis
  const xAxis = useXAxisViewport({
    axisType: "date",
    worldMin: dateRange?.min ?? Date.now(),
    worldMax: dateRange?.max ?? Date.now() + (8 * 7 * 24 * 60 * 60 * 1000),
    worldWidth: dateRange?.width ?? (8 * 7 * 24 * 60 * 60 * 1000),
    maxZoom: 500,
    targetTickCount: 8,
    initialToFullRange: true,
    isEnabled: dateRange !== null,
    timezone: "local",
  })

  // Filter data to only show points within the viewport
  const filteredData = useMemo(() => {
    if (dateRange === null || transformedData.length === 0) {
      return transformedData
    }
    return transformedData.filter(
      (point) => (point.timestamp || 0) >= xAxis.viewMin && (point.timestamp || 0) <= xAxis.viewMax
    )
  }, [transformedData, xAxis.viewMin, xAxis.viewMax, dateRange])

  // Calculate Y-axis domain based on filtered data
  const maxDemand = useMemo(() => {
    if (filteredData.length === 0) return 0
    const allDemandValues = filteredData.flatMap((d) => {
      const values: number[] = []
      if (d.actualDemand !== undefined) values.push(d.actualDemand)
      if (d.forecastDemand !== undefined) values.push(d.forecastDemand)
      if (values.length === 0 && d.demand) values.push(d.demand)
      return values
    })
    const maxValue = Math.max(...allDemandValues, 0)
    const safetyStockValue = (safetyStock && visibleSeries.safetyStock) ? safetyStock : 0
    return Math.max(maxValue, safetyStockValue)
  }, [filteredData, safetyStock, visibleSeries.safetyStock])
  const yAxisMax = maxDemand > 0 ? Math.ceil(maxDemand * 1.1) : 100

  // Calculate period boundaries for shaded areas
  const periodBoundaryTimestamps = useMemo(() => {
    if (!periodBoundaries || transformedData.length === 0) return null
    
    const dates = transformedData.map((d) => d.timestamp || 0).sort((a, b) => a - b)
    if (dates.length === 0) return null
    
    const overlapStart = periodBoundaries.splitPoint.getTime()
    const overlapEnd = periodBoundaries.transitionPoint.getTime()
    const forecastOnlyEnd = dates[dates.length - 1]
    
    return {
      overlapStart,
      overlapEnd,
      forecastOnlyEnd,
    }
  }, [periodBoundaries, transformedData])

  // Calculate week boundary timestamps for vertical reference lines
  // Use actual dates from data points to show vertical lines at each data point
  const weekBoundaries = useMemo(() => {
    if (dateRange === null || transformedData.length === 0) return []
    // Get all unique timestamps from transformed data (one per date)
    const timestamps = transformedData.map((d) => d.timestamp || 0)
    const uniqueTimestamps = Array.from(new Set(timestamps)).sort((a, b) => a - b)
    return uniqueTimestamps
  }, [transformedData, dateRange])

  // Filter week boundaries to only show those within viewport
  const visibleWeekLines = useMemo(() => {
    return weekBoundaries.filter(
      (timestamp) => timestamp >= xAxis.viewMin && timestamp <= xAxis.viewMax
    )
  }, [weekBoundaries, xAxis.viewMin, xAxis.viewMax])

  return (
    <Collapsible
      open={internalOpen}
      onOpenChange={handleToggle}
      className={cn("w-full", className)}
    >
      <CollapsibleTrigger asChild>
        <Button
          variant="outline"
          className="w-full justify-between h-auto py-3 px-4 hover:bg-accent"
          aria-label={internalOpen ? "Hide demand forecast" : "Show demand forecast"}
        >
          <div className="flex items-center gap-3">
            <LineChartIcon className="size-4 text-muted-foreground" />
            <div className="text-left">
              <div className="text-sm font-semibold">{title}</div>
              {description && (
                <div className="text-xs text-muted-foreground">{description}</div>
              )}
            </div>
          </div>
          {internalOpen ? (
            <ChevronUp className="size-4 text-muted-foreground transition-transform" />
          ) : (
            <ChevronDown className="size-4 text-muted-foreground transition-transform" />
          )}
        </Button>
      </CollapsibleTrigger>

      <CollapsibleContent className="mt-4">
        <Card>
          <CardContent className="space-y-6 pt-6">
            {/* Handle empty/invalid data states */}
            {transformedData.length === 0 ? (
              <div className="flex items-center justify-center h-[500px] text-muted-foreground">
                <div className="text-center space-y-2">
                  <p className="text-sm font-medium">No forecast data available</p>
                  <p className="text-xs text-muted-foreground">
                    {data.length === 0 
                      ? "Waiting for data to load..."
                      : periodBoundaries === null
                      ? "Unable to detect period boundaries from data"
                      : "Data validation failed. Please check the data format."}
                  </p>
                </div>
              </div>
            ) : filteredData.length === 0 ? (
              <div className="flex items-center justify-center h-[500px] text-muted-foreground">
                <div className="text-center space-y-2">
                  <p className="text-sm font-medium">No data in current viewport</p>
                  <p className="text-xs text-muted-foreground">
                    Try zooming out or adjusting the date range
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Chart container */}
                <div className="h-[500px] w-full min-w-0 rounded-md border border-border/50 bg-background/50 p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={filteredData}
                      margin={{ top: 10, right: 20, left: 10, bottom: 50 }}
                    >
                      {/* Period-based shaded areas */}
                      {/* Blue area: Overlap period - Actual vs Forecast */}
                      {periodBoundaryTimestamps && (
                        <ReferenceArea
                          x1={Math.max(periodBoundaryTimestamps.overlapStart, xAxis.viewMin)}
                          x2={Math.min(periodBoundaryTimestamps.overlapEnd, xAxis.viewMax)}
                          y1={0}
                          y2={yAxisMax}
                          fill="#3b82f6"
                          fillOpacity={0.2}
                          stroke="none"
                          ifOverflow="visible"
                        />
                      )}
                      {/* Grey area: Forecast-only period */}
                      {periodBoundaryTimestamps && (
                        <ReferenceArea
                          x1={Math.max(periodBoundaryTimestamps.overlapEnd, xAxis.viewMin)}
                          x2={Math.min(periodBoundaryTimestamps.forecastOnlyEnd, xAxis.viewMax)}
                          y1={0}
                          y2={yAxisMax}
                          fill="#64748b"
                          fillOpacity={0.2}
                          stroke="none"
                          ifOverflow="visible"
                        />
                      )}
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="hsl(var(--border))"
                        vertical={false}
                        horizontal={true}
                      />
                      {/* Weekly reference lines - only show if within viewport */}
                      {visibleWeekLines.map((timestamp) => (
                        <ReferenceLine
                          key={`week-line-${timestamp}`}
                          x={timestamp}
                          stroke="#64748b"
                          strokeDasharray="4 4"
                          strokeWidth={1.5}
                          opacity={0.7}
                          ifOverflow="visible"
                        />
                      ))}
                      <XAxis
                        dataKey="timestamp"
                        type="number"
                        domain={xAxis.domain}
                        ticks={weekBoundaries.filter(ts => ts >= xAxis.viewMin && ts <= xAxis.viewMax)}
                        tickFormatter={xAxis.tickFormatter}
                        axisLine={true}
                        tickLine={false}
                        tick={(props: any) => {
                          const tickValue = props.payload?.value ?? props.payload
                          const isFirstTick = props.index === 0
                          const isLastTick = props.index === (props.ticks?.length - 1 || 0)
                          // Align dates with vertical lines:
                          // - First tick (Jan 15): left-aligned (vertical line to the right)
                          // - Middle ticks (Jan 22 to Feb 26): right-aligned (vertical line to the left)
                          // - Last tick (Mar 4): left-aligned (vertical line to the right), with padding to prevent overflow
                          return (
                            <text
                              x={props.x}
                              y={props.y}
                              fontSize={12}
                              fill="hsl(var(--foreground))"
                              dx={isLastTick ? 2 : 0}
                              textAnchor={isFirstTick || isLastTick ? "start" : "end"}
                            >
                              {xAxis.tickFormatter != null ? xAxis.tickFormatter(tickValue) : String(tickValue)}
                            </text>
                          )
                        }}
                        stroke="hsl(var(--border))"
                        allowDuplicatedCategory={false}
                        label={{
                          value: "Date",
                          position: "insideBottom",
                          offset: -5,
                          style: { fill: "hsl(var(--foreground))", fontSize: "0.875rem" },
                        }}
                      />
                      <YAxis
                        axisLine={true}
                        tickLine={true}
                        tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }}
                        stroke="hsl(var(--border))"
                        width={80}
                        domain={[0, yAxisMax]}
                        label={{
                          value: "Weekly Demand (units)",
                          angle: -90,
                          position: "left",
                          offset: -10,
                          style: { fill: "hsl(var(--foreground))", fontSize: "0.875rem", textAnchor: "middle" },
                        }}
                        tickFormatter={(value: number) => {
                          return value.toLocaleString()
                        }}
                      />
                      {/* Tooltip with period detection */}
                      <Tooltip
                        content={({ active, payload, label }: any) => {
                          if (!active || !payload || !payload.length || !periodBoundaries) return null
                          
                          const timestamp = label
                          let date = new Date(timestamp)
                          
                          // Ensure date is in correct year (convert from 2024 if needed)
                          if (date.getFullYear() === 2024) {
                            date = new Date(2026, date.getMonth(), date.getDate())
                          }
                          
                          const dateStr = new Intl.DateTimeFormat("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }).format(date)
                          
                          // Determine period for this date
                          const period = getPeriodForDate(date, periodBoundaries)
                          let periodLabel = "Historical:"
                          if (period === 'overlap') {
                            periodLabel = "Actual vs Forecast:"
                          } else if (period === 'forecast-only') {
                            periodLabel = "Forecast Only:"
                          }
                          
                          // Get actual and forecast values from payload
                          const actualItem = payload.find((p: any) => p.dataKey === "actualDemand" || p.name === "Actual")
                          const forecastItem = payload.find((p: any) => p.dataKey === "forecastDemand" || p.name === "Forecast")
                          const actualValue = actualItem?.value
                          const forecastValue = forecastItem?.value
                          
                          return (
                            <div
                              className="bg-card border border-border rounded-lg p-3 shadow-lg"
                              style={{
                                boxShadow:
                                  "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
                              }}
                            >
                              <div className="text-foreground text-sm font-semibold mb-2">
                                {dateStr}
                              </div>
                              <div className="text-foreground text-xs font-medium mb-3 text-muted-foreground">
                                {periodLabel}
                              </div>
                              <div className="space-y-1.5">
                                {actualValue !== undefined && (
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-[#2563eb]" />
                                    <span className="text-xs text-foreground">
                                      Actual: <span className="font-semibold">{Math.round(actualValue).toLocaleString()}</span> units
                                    </span>
                                  </div>
                                )}
                                {forecastValue !== undefined && (
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-[#64748b]" />
                                    <span className="text-xs text-foreground">
                                      Forecast: <span className="font-semibold">{Math.round(forecastValue).toLocaleString()}</span> units
                                    </span>
                                  </div>
                                )}
                                {safetyStock !== null && safetyStock > 0 && (
                                  <div className="flex items-center gap-2 pt-1 border-t border-border">
                                    <div className="w-2 h-2 rounded-full bg-[#ef4444]" />
                                    <span className="text-xs text-[#ef4444] font-medium">
                                      Safety Stock: <span className="font-semibold">{safetyStock.toLocaleString()}</span> units
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        }}
                      />
                      {/* Period-based line rendering */}
                      {/* Actual Demand Line (solid, blue) - Historical and Overlap periods */}
                      {visibleSeries.actual && (
                        <Line
                          type="linear"
                          dataKey="actualDemand"
                          name="Actual"
                          stroke="#2563eb"
                          strokeWidth={2.5}
                          dot={false}
                          activeDot={{
                            r: 6,
                            fill: "#2563eb",
                            stroke: "#fff",
                            strokeWidth: 2,
                          }}
                          isAnimationActive={false}
                          connectNulls={true}
                          strokeOpacity={1}
                        />
                      )}
                      {/* Forecast Demand Line (dotted, grey) - Overlap and Forecast-only periods */}
                      {visibleSeries.forecast && (
                        <Line
                          type="linear"
                          dataKey="forecastDemand"
                          name="Forecast"
                          stroke="#64748b"
                          strokeWidth={3}
                          strokeDasharray="12 8"
                          dot={false}
                          activeDot={{
                            r: 7,
                            fill: "#64748b",
                            stroke: "#fff",
                            strokeWidth: 2.5,
                          }}
                          isAnimationActive={false}
                          connectNulls={true}
                          strokeOpacity={1}
                          z={10}
                        />
                      )}
                      {/* Safety Stock reference line */}
                      {safetyStock != null && safetyStock > 0 && visibleSeries.safetyStock && transformedData.length > 0 && (
                        <ReferenceLine
                          y={safetyStock}
                          stroke="#ef4444"
                          strokeDasharray="6 4"
                          strokeWidth={2}
                          opacity={0.8}
                          label={{
                            value: "Safety Stock",
                            position: "top",
                            offset: 10,
                            fill: "#ef4444",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                          }}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Pan-Zoom Controls */}
                {transformedData.length > 0 && dateRange !== null && (
                  <div className="pt-2">
                    <XAxisPanZoomControls {...xAxis.controls} />
                  </div>
                )}
                
                {/* Interactive Legend */}
                <DemandForecastLegend
                  visibleSeries={visibleSeries}
                  onToggleSeries={toggleSeries}
                />
              </>
            )}
          </CardContent>
        </Card>
      </CollapsibleContent>
    </Collapsible>
  )
}
