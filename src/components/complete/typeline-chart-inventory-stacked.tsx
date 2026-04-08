"use client"

import * as React from "react"
import { useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, ReferenceLine, ReferenceArea } from "recharts"
import { LineChart as LineChartIcon, Eye, EyeOff } from "lucide-react"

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

/** Top chart: actuals null after Nov (day 305); forecast mirrors actuals in blue area, then +10% per month in grey */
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

/** Bottom chart: actuals null after Nov (day 305) so solid lines end at beginning of November; at 305 use forecast so solid meets dotted */
type ShippedDataPointForChart = Omit<ShippedDataPoint, 'visitors' | 'mobile'> & {
  visitors: number | null
  mobile: number | null
}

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

// Data for bottom chart (Shipped) - values within low 20's to maximum 149
// Includes forecast series starting in September
const shippedData = [
  { dayOfYear: 1, month: "Jan", visitors: 28, mobile: 32, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 32, month: "Feb", visitors: 45, mobile: 52, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 60, month: "Mar", visitors: 38, mobile: 42, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 91, month: "Apr", visitors: 55, mobile: 68, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 121, month: "May", visitors: 42, mobile: 35, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 152, month: "Jun", visitors: 48, mobile: 58, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 182, month: "Jul", visitors: 62, mobile: 78, visitorsForecast: null, mobileForecast: null },
  { dayOfYear: 213, month: "Aug", visitors: 72, mobile: 89, visitorsForecast: null, mobileForecast: null },
  // Forecast begins in September and loosely follows the actual trend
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
}

const UnifiedChartTooltip = ({
  active,
  payload,
  label,
  topData,
  bottomData,
  topVisibility,
  bottomVisibility,
}: InventoryTooltipProps) => {
  if (!active || !payload || payload.length === 0 || !label) return null

  const dayOfYear = Number(label)
  const topPoint = topData.find((d) => d.dayOfYear === dayOfYear)
  const bottomPoint = bottomData.find((d) => d.dayOfYear === dayOfYear)

  const lineConfigMap = Object.fromEntries(lineConfigs.map((cfg) => [cfg.key, cfg]))
  const bottomConfigMap = Object.fromEntries(shippedLineConfigs.map((cfg) => [cfg.key, cfg]))

  const topConfigMapWithForecast = { ...lineConfigMap, ...Object.fromEntries(topForecastLineConfigs.map((c) => [c.key, c])) }
  const visibleTopRows: Array<{ dataKey: string; value: number; label: string; color: string }> = []
  if (topPoint) {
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
  if (bottomPoint) {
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

/** Top chart: solid lines end at beginning of November (day 305); actuals null after */
const TOP_SOLID_END_DAY = 305

/** Bottom chart: solid lines end at beginning of November; at 305 use forecast so solid meets dotted */
const BOTTOM_SOLID_END_DAY = 305

const TypeLineChartInventoryStacked = () => {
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

  /** Top chart: solid ends at Nov; dotted mirrors actuals in blue area (through day 305), then +10% at end Nov (335) and +10% at end Dec (365) */
  const topChartData = useMemo((): InventoryDataPointForChart[] => {
    const nov = data.find((d) => d.dayOfYear === 305)!
    const endNovForecast = { v: Math.round(nov.visitors * 1.1), m: Math.round(nov.mobile * 1.1), t: Math.round(nov.tablet * 1.1) }
    const endDecForecast = { v: Math.round(endNovForecast.v * 1.1), m: Math.round(endNovForecast.m * 1.1), t: Math.round(endNovForecast.t * 1.1) }
    const mapped = data.map((p): InventoryDataPointForChart => {
      const actualsNull = p.dayOfYear > TOP_SOLID_END_DAY
      const base = actualsNull ? { ...p, visitors: null, mobile: null, tablet: null } : { ...p }
      if (p.dayOfYear < 244) return { ...base, visitorsForecast: null, mobileForecast: null, tabletForecast: null }
      if (p.dayOfYear <= 305) return { ...base, visitorsForecast: p.visitors, mobileForecast: p.mobile, tabletForecast: p.tablet }
      if (p.dayOfYear === 335) return { ...base, visitorsForecast: endNovForecast.v, mobileForecast: endNovForecast.m, tabletForecast: endNovForecast.t }
      return { ...base, visitorsForecast: null, mobileForecast: null, tabletForecast: null }
    })
    mapped.push({
      dayOfYear: 365,
      month: "Dec",
      visitors: null,
      mobile: null,
      tablet: null,
      visitorsForecast: endDecForecast.v,
      mobileForecast: endDecForecast.m,
      tabletForecast: endDecForecast.t,
    })
    return mapped
  }, [])

  const bottomChartData = useMemo((): ShippedDataPointForChart[] => {
    const mapped = shippedData.map((p) => {
      if (p.dayOfYear > BOTTOM_SOLID_END_DAY) return { ...p, visitors: null, mobile: null }
      if (p.dayOfYear === BOTTOM_SOLID_END_DAY)
        return {
          ...p,
          visitors: p.visitorsForecast ?? p.visitors,
          mobile: p.mobileForecast ?? p.mobile,
        }
      return p
    })
    // Extend dotted forecast lines to end of Dec (day 365)
    const lastPoint = shippedData[shippedData.length - 1]
    if (lastPoint && lastPoint.dayOfYear < 365) {
      mapped.push({
        dayOfYear: 365,
        month: "Dec",
        visitors: null,
        mobile: null,
        visitorsForecast: lastPoint.visitorsForecast ?? 125,
        mobileForecast: lastPoint.mobileForecast ?? 145,
      })
    }
    return mapped
  }, [])
  
  const toggleLine = (key: string) => {
    setVisibleLines(prev => ({
      ...prev,
      [key]: !prev[key as keyof typeof prev]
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
          <CardTitle className="text-base font-semibold">Line Chart - Multiple</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">January - December 2024</CardDescription>
        </div>
        
        <div className="w-full min-w-0 relative" style={{ gap: '12px', display: 'flex', flexDirection: 'column' }}>

          {/* Top Chart */}
          <div className="h-[400px] w-full min-w-0 relative">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={topChartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                {/* Vertical bands for time periods - full chart height */}
                <ReferenceArea 
                  x1={244} 
                  x2={304.5} 
                  fill="#3b82f6" 
                  fillOpacity={0.1}
                  stroke="none"
                />
                <ReferenceArea 
                  x1={304.5} 
                  x2={365} 
                  fill="#64748b" 
                  fillOpacity={0.15}
                  stroke="none"
                />
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                {/* Monthly reference lines */}
                {monthStartDays.map((day) => (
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
                  domain={[1, 365]}
                  ticks={[]}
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
                    isAnimationActive={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Bottom Chart */}
          <div className="h-[400px] w-full min-w-0 relative" style={{ marginTop: '-32px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bottomChartData} margin={{ top: 5, right: 20, left: 20, bottom: 40 }}>
                {/* Vertical bands for time periods - full chart height */}
                <ReferenceArea 
                  x1={244} 
                  x2={304.5} 
                  fill="#3b82f6" 
                  fillOpacity={0.1}
                  stroke="none"
                />
                <ReferenceArea 
                  x1={304.5} 
                  x2={365} 
                  fill="#64748b" 
                  fillOpacity={0.15}
                  stroke="none"
                />
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                {/* Monthly reference lines */}
                {monthStartDays.map((day) => (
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
                  domain={[1, 365]}
                  ticks={monthStartDays}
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
          
          {/* Custom Legend */}
          <div className="flex flex-col gap-2">
            {/* Actual legend */}
            <div className="flex items-center gap-4">
              <p className="text-sm font-medium text-foreground">Actual</p>
              {lineConfigs.map((config) => (
                <div
                  key={config.key}
                  className="flex items-center gap-2 cursor-pointer"
                  onClick={() => toggleLine(config.key)}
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
              {/* Additional legend items for shipped and ordered (actual) */}
              <div 
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => toggleShippedLine('visitors')}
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
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => toggleShippedLine('mobile')}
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

            {/* Forecast legend */}
            <div className="flex items-center gap-4">
              <p className="text-sm font-medium text-foreground">Forecast</p>
              {topForecastLineConfigs.map((config) => (
                <div
                  key={config.key}
                  className="flex items-center gap-2 cursor-pointer"
                  onClick={() => toggleLine(config.key)}
                >
                  <div
                    className="w-3 h-3 rounded-full border border-dashed"
                    style={{ borderColor: config.color }}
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
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => toggleShippedLine('visitorsForecast')}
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
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => toggleShippedLine('mobileForecast')}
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
        </div>
      </CardContent>
    </Card>
  )
}

export default TypeLineChartInventoryStacked

