"use client"

/**
 * Line Chart - Multiple (Pan & Zoom)
 *
 * Two stacked line charts sharing one X-axis viewport (useXAxisViewport + XAxisPanZoomControls).
 * Pan/zoom docs: see x-chart-pan-zoom/README.md.
 *
 * Viewport/data rule: chart data must stay within [viewMin, viewMax]. Do not add points outside
 * the viewport (e.g. a December point when zoomed to November)—otherwise the chart will not zoom.
 * See topChartData/bottomChartData: we only add the day-365 point when xAxis.viewMax >= 365.
 */

import * as React from "react"
import { useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, ReferenceLine, ReferenceArea } from "recharts"
import { LineChart as LineChartIcon, Eye, EyeOff } from "lucide-react"
import { useXAxisViewport } from "@/components/builder/x-chart-pan-zoom/XAxisViewport"
import { XAxisPanZoomControls } from "@/components/builder/x-chart-pan-zoom/XAxisPanZoomControls"
import { cn } from "@/lib/utils"

// Day-of-year for 1st of each month (non-leap year)
const monthStartDays = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335]
const monthAbbreviations = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const monthFullNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

type InventoryDataPoint = {
  dayOfYear: number
  month: string
  visitors: number
  mobile: number
  tablet: number
}

/** Top chart with forecast; actuals null in grey area */
type InventoryDataPointWithForecast = InventoryDataPoint & {
  visitorsForecast: number | null
  mobileForecast: number | null
  tabletForecast: number | null
}
type InventoryDataPointForChart = Omit<InventoryDataPoint, 'visitors' | 'mobile' | 'tablet'> & {
  visitors: number | null
  mobile: number | null
  tablet: number | null
  visitorsForecast: number | null
  mobileForecast: number | null
  tabletForecast: number | null
}

type ShippedDataPoint = {
  dayOfYear: number
  month: string
  visitors: number
  mobile: number
  visitorsForecast: number | null
  mobileForecast: number | null
}

/** Bottom chart data with visitors/mobile null in grey area (dayOfYear > 304.5) so solid lines stop there */
type ShippedDataPointForChart = Omit<ShippedDataPoint, 'visitors' | 'mobile'> & { visitors: number | null; mobile: number | null }

const data: InventoryDataPoint[] = [
  { dayOfYear: 1, month: "Jan", visitors: 186, mobile: 120, tablet: 95 },
  { dayOfYear: 32, month: "Feb", visitors: 305, mobile: 280, tablet: 220 },
  { dayOfYear: 60, month: "Mar", visitors: 237, mobile: 195, tablet: 180 },
  { dayOfYear: 91, month: "Apr", visitors: 273, mobile: 320, tablet: 250 },
  { dayOfYear: 121, month: "May", visitors: 209, mobile: 150, tablet: 140 },
  { dayOfYear: 152, month: "Jun", visitors: 214, mobile: 240, tablet: 200 },
  { dayOfYear: 182, month: "Jul", visitors: 285, mobile: 380, tablet: 320 },
  { dayOfYear: 213, month: "Aug", visitors: 320, mobile: 420, tablet: 380 },
  { dayOfYear: 244, month: "Sep", visitors: 275, mobile: 350, tablet: 300 },
  { dayOfYear: 274, month: "Oct", visitors: 340, mobile: 450, tablet: 400 },
  { dayOfYear: 305, month: "Nov", visitors: 290, mobile: 380, tablet: 340 },
  { dayOfYear: 335, month: "Dec", visitors: 365, mobile: 480, tablet: 420 }
]

/** Top chart data with forecast (mirror actual in blue area, continue to end of Dec) */
const inventoryDataWithForecast: InventoryDataPointWithForecast[] = [
  { ...data[0], visitorsForecast: null, mobileForecast: null, tabletForecast: null },
  { ...data[1], visitorsForecast: null, mobileForecast: null, tabletForecast: null },
  { ...data[2], visitorsForecast: null, mobileForecast: null, tabletForecast: null },
  { ...data[3], visitorsForecast: null, mobileForecast: null, tabletForecast: null },
  { ...data[4], visitorsForecast: null, mobileForecast: null, tabletForecast: null },
  { ...data[5], visitorsForecast: null, mobileForecast: null, tabletForecast: null },
  { ...data[6], visitorsForecast: null, mobileForecast: null, tabletForecast: null },
  { ...data[7], visitorsForecast: null, mobileForecast: null, tabletForecast: null },
  { dayOfYear: 244, month: "Sep", visitors: 275, mobile: 350, tablet: 300, visitorsForecast: 276, mobileForecast: 352, tabletForecast: 302 },
  { dayOfYear: 274, month: "Oct", visitors: 340, mobile: 450, tablet: 400, visitorsForecast: 342, mobileForecast: 452, tabletForecast: 402 },
  { dayOfYear: 305, month: "Nov", visitors: 290, mobile: 380, tablet: 340, visitorsForecast: 292, mobileForecast: 382, tabletForecast: 342 },
  { dayOfYear: 335, month: "Dec", visitors: 365, mobile: 480, tablet: 420, visitorsForecast: 368, mobileForecast: 485, tabletForecast: 425 },
]

const shippedData: ShippedDataPoint[] = [
  { dayOfYear: 1, month: "Jan", visitors: 28, mobile: 32, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 32, month: "Feb", visitors: 45, mobile: 52, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 60, month: "Mar", visitors: 38, mobile: 42, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 91, month: "Apr", visitors: 55, mobile: 68, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 121, month: "May", visitors: 42, mobile: 35, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 152, month: "Jun", visitors: 48, mobile: 58, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 182, month: "Jul", visitors: 62, mobile: 78, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 213, month: "Aug", visitors: 72, mobile: 89, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 244, month: "Sep", visitors: 68, mobile: 82, visitorsForecast: 70, mobileForecast: 90 },
  { dayOfYear: 274, month: "Oct", visitors: 95, mobile: 118, visitorsForecast: 105, mobileForecast: 130 },
  { dayOfYear: 305, month: "Nov", visitors: 88, mobile: 105, visitorsForecast: 96, mobileForecast: 120 },
  { dayOfYear: 335, month: "Dec", visitors: 112, mobile: 139, visitorsForecast: 125, mobileForecast: 145 }
]

const lineConfigs = [
  { key: "visitors", name: "Visitors", color: "#2563eb" },
  { key: "mobile", name: "Mobile", color: "#10b981" },
  { key: "tablet", name: "Tablet", color: "#f59e0b" },
]
const topForecastLineConfigs = [
  { key: "visitorsForecast", name: "Visitors", color: "#2563eb" },
  { key: "mobileForecast", name: "Mobile", color: "#10b981" },
  { key: "tabletForecast", name: "Tablet", color: "#f59e0b" },
]

const shippedLineConfigs = [
  { key: "visitors", name: "Shipped", color: "#ef4444" },
  { key: "mobile", name: "Ordered", color: "#10b981" },
  { key: "visitorsForecast", name: "Shipped", color: "#ef4444" },
  { key: "mobileForecast", name: "Ordered", color: "#10b981" },
]

type TopVisibility = {
  visitors: boolean
  mobile: boolean
  tablet: boolean
  visitorsForecast: boolean
  mobileForecast: boolean
  tabletForecast: boolean
}

type BottomVisibility = {
  visitors: boolean
  mobile: boolean
  visitorsForecast: boolean
  mobileForecast: boolean
}

const renderTooltipRows = (
  items: Array<{ dataKey: string; value: number; label: string; color: string; rowKey?: string }>
) =>
  items.map((item) => (
    <div
      key={item.rowKey ?? item.dataKey}
      className="flex gap-1.5 items-center text-sm text-muted-foreground"
    >
      <span style={{ color: item.color }}>●</span>
      <p className="text-sm text-muted-foreground font-normal">
        {item.label}: {item.value}
      </p>
    </div>
  ))

interface InventoryTooltipProps {
  active?: boolean
  payload?: Array<{ dataKey?: string | number; value?: number | string; name?: string; color?: string }>
  label?: string | number
  topData: InventoryDataPointForChart[]
  bottomData: ShippedDataPointForChart[]
  topVisibility: TopVisibility
  bottomVisibility: BottomVisibility
  showTopChart: boolean
  showBottomChart: boolean
}

const UnifiedChartTooltip = ({
  active,
  payload,
  label,
  topData,
  bottomData,
  topVisibility,
  bottomVisibility,
  showTopChart,
  showBottomChart,
}: InventoryTooltipProps) => {
  if (!active || !payload || payload.length === 0 || !label) return null

  const dayOfYear = Number(label)
  const topPoint = topData.find((d) => d.dayOfYear === dayOfYear)
  const bottomPoint = bottomData.find((d) => d.dayOfYear === dayOfYear)

  const lineConfigMap = Object.fromEntries(lineConfigs.map((cfg) => [cfg.key, cfg]))
  const bottomConfigMap = Object.fromEntries(shippedLineConfigs.map((cfg) => [cfg.key, cfg]))

  const topConfigMapWithForecast = { ...lineConfigMap, ...Object.fromEntries(topForecastLineConfigs.map((c) => [c.key, c])) }
  const visibleTopRows: Array<{ dataKey: string; value: number; label: string; color: string }> = []
  if (showTopChart && topPoint) {
    if (topVisibility.visitors && topPoint.visitors != null)
      visibleTopRows.push({
        dataKey: "visitors",
        value: topPoint.visitors,
        label: lineConfigMap.visitors.name,
        color: lineConfigMap.visitors.color,
      })
    if (topVisibility.mobile && topPoint.mobile != null)
      visibleTopRows.push({
        dataKey: "mobile",
        value: topPoint.mobile,
        label: lineConfigMap.mobile.name,
        color: lineConfigMap.mobile.color,
      })
    if (topVisibility.tablet && topPoint.tablet != null)
      visibleTopRows.push({
        dataKey: "tablet",
        value: topPoint.tablet,
        label: lineConfigMap.tablet.name,
        color: lineConfigMap.tablet.color,
      })
    if (topVisibility.visitorsForecast && topPoint.visitorsForecast != null)
      visibleTopRows.push({
        dataKey: "visitorsForecast",
        value: topPoint.visitorsForecast,
        label: topConfigMapWithForecast.visitorsForecast.name,
        color: topConfigMapWithForecast.visitorsForecast.color,
      })
    if (topVisibility.mobileForecast && topPoint.mobileForecast != null)
      visibleTopRows.push({
        dataKey: "mobileForecast",
        value: topPoint.mobileForecast,
        label: topConfigMapWithForecast.mobileForecast.name,
        color: topConfigMapWithForecast.mobileForecast.color,
      })
    if (topVisibility.tabletForecast && topPoint.tabletForecast != null)
      visibleTopRows.push({
        dataKey: "tabletForecast",
        value: topPoint.tabletForecast,
        label: topConfigMapWithForecast.tabletForecast.name,
        color: topConfigMapWithForecast.tabletForecast.color,
      })
  }

  const visibleBottomRows: Array<{ dataKey: string; value: number; label: string; color: string }> = []
  if (showBottomChart && bottomPoint) {
    if (bottomVisibility.visitors && bottomPoint.visitors != null)
      visibleBottomRows.push({
        dataKey: "visitors",
        value: bottomPoint.visitors,
        label: bottomConfigMap.visitors.name,
        color: bottomConfigMap.visitors.color,
      })
    if (bottomVisibility.mobile && bottomPoint.mobile != null)
      visibleBottomRows.push({
        dataKey: "mobile",
        value: bottomPoint.mobile,
        label: bottomConfigMap.mobile.name,
        color: bottomConfigMap.mobile.color,
      })
    if (bottomVisibility.visitorsForecast && bottomPoint.visitorsForecast != null)
      visibleBottomRows.push({
        dataKey: "visitorsForecast",
        value: bottomPoint.visitorsForecast,
        label: bottomConfigMap.visitorsForecast.name,
        color: bottomConfigMap.visitorsForecast.color,
      })
    if (bottomVisibility.mobileForecast && bottomPoint.mobileForecast != null)
      visibleBottomRows.push({
        dataKey: "mobileForecast",
        value: bottomPoint.mobileForecast,
        label: bottomConfigMap.mobileForecast.name,
        color: bottomConfigMap.mobileForecast.color,
      })
  }

  const actualKeys = ['visitors', 'mobile', 'tablet']
  const forecastKeys = ['visitorsForecast', 'mobileForecast', 'tabletForecast']
  const actualRows = [
    ...visibleTopRows.filter((r) => actualKeys.includes(r.dataKey)).map((r) => ({ ...r, rowKey: `top-actual-${r.dataKey}` })),
    ...visibleBottomRows.filter((r) => actualKeys.includes(r.dataKey)).map((r) => ({ ...r, rowKey: `bottom-actual-${r.dataKey}` })),
  ]
  const forecastRows = [
    ...visibleTopRows.filter((r) => forecastKeys.includes(r.dataKey)).map((r) => ({ ...r, rowKey: `top-forecast-${r.dataKey}` })),
    ...visibleBottomRows.filter((r) => forecastKeys.includes(r.dataKey)).map((r) => ({ ...r, rowKey: `bottom-forecast-${r.dataKey}` })),
  ]

  if (actualRows.length === 0 && forecastRows.length === 0) return null

  const monthIndex = monthStartDays.indexOf(dayOfYear)
  const monthName = monthIndex !== -1 ? monthFullNames[monthIndex] : ""
  const labelText = monthName ? `${monthName} 2024` : ""

  return (
    <div
      className="rounded-lg border border-border shadow-lg"
      style={{
        backgroundColor: "oklch(1.00 0 0)",
        padding: "0.75rem",
        margin: "0.5rem",
        boxShadow: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
      }}
    >
      <p
        style={{
          color: "oklch(0.35 0 0)",
          fontSize: "0.875rem",
          fontWeight: 500,
          marginBottom: "0.5rem",
        }}
      >
        {labelText}
      </p>
      {actualRows.length > 0 && (
        <>
          <p className="text-xs font-bold text-foreground mb-1">Actual</p>
          <div className="space-y-1 pb-2">
            {renderTooltipRows(actualRows)}
          </div>
        </>
      )}
      {actualRows.length > 0 && forecastRows.length > 0 && <div className="my-1 border-t border-border" />}
      {forecastRows.length > 0 && (
        <>
          <p className="text-xs font-bold text-foreground mb-1">Forecast</p>
          <div className="space-y-1">{renderTooltipRows(forecastRows)}</div>
        </>
      )}
    </div>
  )
}

const TypeLineChartInventoryStackedPanzoom = () => {
  const xAxis = useXAxisViewport({
    axisType: 'numeric',
    worldMin: 1,
    worldMax: 365,
    worldWidth: 364,
    maxZoom: 500,
    targetTickCount: 8,
    initialToFullRange: true,
    isEnabled: true
  })

  const [showTopChart, setShowTopChart] = React.useState(true)
  const [showBottomChart, setShowBottomChart] = React.useState(true)

  const [visibleLines, setVisibleLines] = React.useState<TopVisibility>({
    visitors: true,
    mobile: true,
    tablet: true,
    visitorsForecast: true,
    mobileForecast: true,
    tabletForecast: true,
  })

  const [visibleShippedLines, setVisibleShippedLines] = React.useState<BottomVisibility>({
    visitors: true,
    mobile: true,
    visitorsForecast: true,
    mobileForecast: true,
  })

  const filteredInventoryData = useMemo(() => {
    return inventoryDataWithForecast.filter(
      (point) => point.dayOfYear >= xAxis.viewMin && point.dayOfYear <= xAxis.viewMax
    )
  }, [xAxis.viewMin, xAxis.viewMax])

  /** Top chart: solid end at November (305) at same level as dotted; null actuals after so dotted only in grey; dotted to end of Dec (365) */
  const topChartData = useMemo((): InventoryDataPointForChart[] => {
    const mapped = filteredInventoryData.map((p) => {
      if (p.dayOfYear > 305)
        return { ...p, visitors: null, mobile: null, tablet: null }
      if (p.dayOfYear === 305)
        return {
          ...p,
          visitors: p.visitorsForecast ?? p.visitors,
          mobile: p.mobileForecast ?? p.mobile,
          tablet: p.tabletForecast ?? p.tablet,
        }
      return p
    })
    const lastPoint = filteredInventoryData[filteredInventoryData.length - 1]
    // Only add Dec (365) point when December is in view. Adding it when viewMax < 365 would
    // extend data past the viewport; the chart would scale to fit that point and zoom would not work.
    if (lastPoint && lastPoint.dayOfYear < 365 && xAxis.viewMax >= 365) {
      mapped.push({
        dayOfYear: 365,
        month: 'Dec',
        visitors: null,
        mobile: null,
        tablet: null,
        visitorsForecast: lastPoint.visitorsForecast ?? 368,
        mobileForecast: lastPoint.mobileForecast ?? 485,
        tabletForecast: lastPoint.tabletForecast ?? 425,
      })
    }
    return mapped
  }, [filteredInventoryData, xAxis.viewMax])

  const filteredShippedData = useMemo(() => {
    return shippedData.filter(
      (point) => point.dayOfYear >= xAxis.viewMin && point.dayOfYear <= xAxis.viewMax
    )
  }, [xAxis.viewMin, xAxis.viewMax])

  /** Bottom chart: solid Shipped/Ordered end at November (day 305) at same level as dotted forecast; null after so dotted only in grey; dotted forecast extended to end of Dec (365) */
  const bottomChartData = useMemo((): ShippedDataPointForChart[] => {
    const mapped = filteredShippedData.map((p) => {
      if (p.dayOfYear > 305) return { ...p, visitors: null, mobile: null }
      if (p.dayOfYear === 305)
        return {
          ...p,
          visitors: p.visitorsForecast ?? p.visitors,
          mobile: p.mobileForecast ?? p.mobile,
        }
      return p
    })
    const lastPoint = filteredShippedData[filteredShippedData.length - 1]
    // Only add Dec (365) point when December is in view. See topChartData comment above.
    if (lastPoint && lastPoint.dayOfYear < 365 && xAxis.viewMax >= 365) {
      mapped.push({
        dayOfYear: 365,
        month: 'Dec',
        visitors: null,
        mobile: null,
        visitorsForecast: lastPoint.visitorsForecast ?? 125,
        mobileForecast: lastPoint.mobileForecast ?? 145,
      })
    }
    return mapped
  }, [filteredShippedData, xAxis.viewMax])

  const visibleMonthLines = useMemo(() => {
    return monthStartDays.filter(
      (day) => day >= xAxis.viewMin && day <= xAxis.viewMax
    )
  }, [xAxis.viewMin, xAxis.viewMax])

  const visibleMonthTicks = useMemo(() => {
    return monthStartDays.filter(
      (day) => day >= xAxis.viewMin && day <= xAxis.viewMax
    )
  }, [xAxis.viewMin, xAxis.viewMax])

  const blueBandStart = 244
  const blueBandEnd = 304.5
  const greyBandStart = 304.5
  const greyBandEnd = 365

  const showBlueBand = useMemo(() => {
    return blueBandEnd >= xAxis.viewMin && blueBandStart <= xAxis.viewMax
  }, [xAxis.viewMin, xAxis.viewMax])

  const showGreyBand = useMemo(() => {
    return greyBandEnd >= xAxis.viewMin && greyBandStart <= xAxis.viewMax
  }, [xAxis.viewMin, xAxis.viewMax])

  const toggleLine = (key: string) => {
    setVisibleLines((prev) => ({
      ...prev,
      [key]: !prev[key as keyof TopVisibility],
    }))
  }

  const toggleShippedLine = (key: string) => {
    setVisibleShippedLines(prev => ({
      ...prev,
      [key]: !prev[key as keyof typeof prev]
    }))
  }

  return (
    <Card className="w-full rounded-xl border">
      <CardHeader className="flex flex-row items-center gap-3 pb-2">
        <LineChartIcon className="size-3.5 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Line Chart</p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-col gap-2">
          <CardTitle className="text-base font-semibold">Line Chart - Multiple (Pan & Zoom)</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">January - December 2024</CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Label htmlFor="chart-top" className="text-sm font-medium">Closing Inventory</Label>
            <Switch
              id="chart-top"
              checked={showTopChart}
              onCheckedChange={(checked) => {
                if (checked || showBottomChart) setShowTopChart(!!checked)
              }}
              disabled={!showBottomChart}
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="chart-bottom" className="text-sm font-medium">Shipped</Label>
            <Switch
              id="chart-bottom"
              checked={showBottomChart}
              onCheckedChange={(checked) => {
                if (checked || showTopChart) setShowBottomChart(!!checked)
              }}
              disabled={!showTopChart}
            />
          </div>
        </div>

        {/* Band legend: Historical, BluePilot™ vs Actual, BluePilot™ Forecast */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-4 shrink-0 rounded border border-black bg-white"
            />
            <span className="text-sm text-foreground">Historical</span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-4 shrink-0 rounded"
              style={{ backgroundColor: '#3b82f6', opacity: 0.4 }}
            />
            <span className="text-sm text-foreground">BluePilot™ vs Actual</span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="h-3 w-4 shrink-0 rounded"
              style={{ backgroundColor: '#64748b', opacity: 0.5 }}
            />
            <span className="text-sm text-foreground">BluePilot™ Forecast</span>
          </div>
        </div>

        <div className="w-full min-w-0 relative" style={{ gap: '12px', display: 'flex', flexDirection: 'column' }}>

          {/* Top Chart */}
          {showTopChart && (
          <div className="h-[400px] w-full min-w-0 relative">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={topChartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                {showBlueBand && (
                  <ReferenceArea
                    x1={Math.max(blueBandStart, xAxis.viewMin)}
                    x2={Math.min(blueBandEnd, xAxis.viewMax)}
                    fill="#3b82f6"
                    fillOpacity={0.1}
                    stroke="none"
                  />
                )}
                {showGreyBand && (
                  <ReferenceArea
                    x1={Math.max(greyBandStart, xAxis.viewMin)}
                    x2={Math.min(greyBandEnd, xAxis.viewMax)}
                    fill="#64748b"
                    fillOpacity={0.15}
                    stroke="none"
                  />
                )}
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                {visibleMonthLines.map((day) => (
                  <ReferenceLine
                    key={`top-month-line-${day}`}
                    x={day}
                    stroke="#64748b"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    opacity={0.7}
                    ifOverflow="visible"
                  />
                ))}
                <XAxis
                  dataKey="dayOfYear"
                  type="number"
                  domain={xAxis.domain}
                  ticks={visibleMonthTicks}
                  axisLine={false}
                  tickLine={false}
                  stroke="hsl(var(--border))"
                  allowDuplicatedCategory={false}
                />
                <YAxis
                  axisLine={true}
                  tickLine={true}
                  tick={{ fontSize: 12, fill: 'var(--foreground)' }}
                  stroke="hsl(var(--border))"
                  width={50}
                  domain={[0, 500]}
                  label={{ value: 'Closing Inventory', angle: -90, position: 'insideLeft', style: { fill: 'var(--foreground)' } }}
                />
                <Tooltip
                  content={
                    <UnifiedChartTooltip
                      topData={topChartData}
                      bottomData={bottomChartData}
                      topVisibility={visibleLines}
                      bottomVisibility={visibleShippedLines}
                      showTopChart={showTopChart}
                      showBottomChart={showBottomChart}
                    />
                  }
                />
                {visibleLines.visitors && (
                  <Line
                    type="monotone"
                    dataKey="visitors"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ fill: '#2563eb', r: 3 }}
                    activeDot={{ r: 5, fill: '#2563eb', stroke: '#fff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                )}
                {visibleLines.mobile && (
                  <Line
                    type="monotone"
                    dataKey="mobile"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ fill: '#10b981', r: 3 }}
                    activeDot={{ r: 5, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                )}
                {visibleLines.tablet && (
                  <Line
                    type="monotone"
                    dataKey="tablet"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ fill: '#f59e0b', r: 3 }}
                    activeDot={{ r: 5, fill: '#f59e0b', stroke: '#fff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                )}
                {visibleLines.visitorsForecast && (
                  <Line
                    type="monotone"
                    dataKey="visitorsForecast"
                    stroke="#2563eb"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    name="Visitors"
                    isAnimationActive={false}
                  />
                )}
                {visibleLines.mobileForecast && (
                  <Line
                    type="monotone"
                    dataKey="mobileForecast"
                    stroke="#10b981"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    name="Mobile"
                    isAnimationActive={false}
                  />
                )}
                {visibleLines.tabletForecast && (
                  <Line
                    type="monotone"
                    dataKey="tabletForecast"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    name="Tablet"
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
          )}

          {/* Bottom Chart */}
          {showBottomChart && (
          <div className="h-[400px] w-full min-w-0 relative" style={{ marginTop: showTopChart ? '-32px' : 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bottomChartData} margin={{ top: 5, right: 20, left: 20, bottom: 40 }}>
                {showBlueBand && (
                  <ReferenceArea
                    x1={Math.max(blueBandStart, xAxis.viewMin)}
                    x2={Math.min(blueBandEnd, xAxis.viewMax)}
                    fill="#3b82f6"
                    fillOpacity={0.1}
                    stroke="none"
                  />
                )}
                {showGreyBand && (
                  <ReferenceArea
                    x1={Math.max(greyBandStart, xAxis.viewMin)}
                    x2={Math.min(greyBandEnd, xAxis.viewMax)}
                    fill="#64748b"
                    fillOpacity={0.15}
                    stroke="none"
                  />
                )}
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                {visibleMonthLines.map((day) => (
                  <ReferenceLine
                    key={`bottom-month-line-${day}`}
                    x={day}
                    stroke="#64748b"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    opacity={0.7}
                    ifOverflow="visible"
                  />
                ))}
                <XAxis
                  dataKey="dayOfYear"
                  type="number"
                  domain={xAxis.domain}
                  ticks={visibleMonthTicks}
                  tickFormatter={(day) => {
                    const monthIndex = monthStartDays.indexOf(day)
                    return monthIndex !== -1 ? monthAbbreviations[monthIndex] : ''
                  }}
                  axisLine={true}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'var(--foreground)', dx: 1, textAnchor: 'start' }}
                  stroke="hsl(var(--border))"
                  allowDuplicatedCategory={false}
                  label={{ value: 'Month', position: 'insideBottom', offset: -5, style: { fill: 'var(--foreground)', fontSize: '0.875rem' } }}
                />
                <YAxis
                  axisLine={true}
                  tickLine={true}
                  tick={{ fontSize: 12, fill: 'var(--foreground)' }}
                  stroke="hsl(var(--border))"
                  width={50}
                  domain={[0, 300]}
                  label={{ value: 'Shipped', angle: -90, position: 'insideLeft', style: { fill: 'var(--foreground)' } }}
                />
                <Tooltip
                  content={
                    <UnifiedChartTooltip
                      topData={topChartData}
                      bottomData={bottomChartData}
                      topVisibility={visibleLines}
                      bottomVisibility={visibleShippedLines}
                      showTopChart={showTopChart}
                      showBottomChart={showBottomChart}
                    />
                  }
                />
                {visibleShippedLines.visitors && (
                  <Line
                    type="monotone"
                    dataKey="visitors"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ fill: '#ef4444', r: 3 }}
                    activeDot={{ r: 5, fill: '#ef4444', stroke: '#fff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                )}
                {visibleShippedLines.mobile && (
                  <Line
                    type="monotone"
                    dataKey="mobile"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ fill: '#10b981', r: 3 }}
                    activeDot={{ r: 5, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                )}
                {visibleShippedLines.visitorsForecast && (
                  <Line
                    type="monotone"
                    dataKey="visitorsForecast"
                    stroke="#ef4444"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    name="Shipped"
                    isAnimationActive={false}
                  />
                )}
                {visibleShippedLines.mobileForecast && (
                  <Line
                    type="monotone"
                    dataKey="mobileForecast"
                    stroke="#10b981"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={false}
                    name="Ordered"
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
          )}

          {/* Custom Legend */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
              <p className="text-sm font-medium text-foreground">Actual</p>
              {lineConfigs.map((config) => (
                <div
                  key={config.key}
                  className={cn(
                    "flex items-center gap-2",
                    showTopChart ? "cursor-pointer" : "opacity-50 pointer-events-none cursor-default"
                  )}
                  onClick={showTopChart ? () => toggleLine(config.key) : undefined}
                >
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: config.color }}
                  />
                  <span className="text-sm text-foreground">{config.name}</span>
                  {visibleLines[config.key as keyof typeof visibleLines] ? (
                    <Eye className="size-4 text-muted-foreground" />
                  ) : (
                    <EyeOff className="size-4 text-muted-foreground" />
                  )}
                </div>
              ))}
              <div
                className={cn(
                  "flex items-center gap-2",
                  showBottomChart ? "cursor-pointer" : "opacity-50 pointer-events-none cursor-default"
                )}
                onClick={showBottomChart ? () => toggleShippedLine('visitors') : undefined}
              >
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: '#ef4444' }}
                />
                <span className="text-sm text-foreground">Shipped</span>
                {visibleShippedLines.visitors ? (
                  <Eye className="size-4 text-muted-foreground" />
                ) : (
                  <EyeOff className="size-4 text-muted-foreground" />
                )}
              </div>
              <div
                className={cn(
                  "flex items-center gap-2",
                  showBottomChart ? "cursor-pointer" : "opacity-50 pointer-events-none cursor-default"
                )}
                onClick={showBottomChart ? () => toggleShippedLine('mobile') : undefined}
              >
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: '#10b981' }}
                />
                <span className="text-sm text-foreground">Ordered</span>
                {visibleShippedLines.mobile ? (
                  <Eye className="size-4 text-muted-foreground" />
                ) : (
                  <EyeOff className="size-4 text-muted-foreground" />
                )}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <p className="text-sm font-medium text-foreground">Forecast</p>
              {topForecastLineConfigs.map((config) => (
                <div
                  key={config.key}
                  className={cn(
                    "flex items-center gap-2",
                    showTopChart ? "cursor-pointer" : "opacity-50 pointer-events-none cursor-default"
                  )}
                  onClick={showTopChart ? () => toggleLine(config.key) : undefined}
                >
                  <div
                    className="w-3 h-3 rounded-full border border-dashed"
                    style={{ borderColor: config.color }}
                  />
                  <span className="text-sm text-foreground">{config.name}</span>
                  {visibleLines[config.key as keyof TopVisibility] ? (
                    <Eye className="size-4 text-muted-foreground" />
                  ) : (
                    <EyeOff className="size-4 text-muted-foreground" />
                  )}
                </div>
              ))}
              <div
                className={cn(
                  "flex items-center gap-2",
                  showBottomChart ? "cursor-pointer" : "opacity-50 pointer-events-none cursor-default"
                )}
                onClick={showBottomChart ? () => toggleShippedLine('visitorsForecast') : undefined}
              >
                <div
                  className="w-3 h-3 rounded-full border border-dashed"
                  style={{ borderColor: '#ef4444' }}
                />
                <span className="text-sm text-foreground">Shipped</span>
                {visibleShippedLines.visitorsForecast ? (
                  <Eye className="size-4 text-muted-foreground" />
                ) : (
                  <EyeOff className="size-4 text-muted-foreground" />
                )}
              </div>
              <div
                className={cn(
                  "flex items-center gap-2",
                  showBottomChart ? "cursor-pointer" : "opacity-50 pointer-events-none cursor-default"
                )}
                onClick={showBottomChart ? () => toggleShippedLine('mobileForecast') : undefined}
              >
                <div
                  className="w-3 h-3 rounded-full border border-dashed"
                  style={{ borderColor: '#10b981' }}
                />
                <span className="text-sm text-foreground">Ordered</span>
                {visibleShippedLines.mobileForecast ? (
                  <Eye className="size-4 text-muted-foreground" />
                ) : (
                  <EyeOff className="size-4 text-muted-foreground" />
                )}
              </div>
            </div>
          </div>

          {/* Pan-Zoom Controls (below legend) */}
          <XAxisPanZoomControls {...xAxis.controls} />
        </div>
      </CardContent>
    </Card>
  )
}

export default TypeLineChartInventoryStackedPanzoom
