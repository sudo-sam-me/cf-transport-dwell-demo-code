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

type DataPoint = { dayOfYear: number; month: string; visitors: number; mobile: number; tablet: number }
type DataPointWithForecast = DataPoint & { visitorsForecast: number | null; mobileForecast: number | null; tabletForecast: number | null }
type DataPointForChart = Omit<DataPoint, 'visitors' | 'mobile' | 'tablet'> & { visitors: number | null; mobile: number | null; tablet: number | null; visitorsForecast: number | null; mobileForecast: number | null; tabletForecast: number | null }

const data: DataPoint[] = [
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

const inventoryDataWithForecast: DataPointWithForecast[] = [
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

const lineConfigs = [
  { key: 'visitors', name: 'Visitors', color: '#2563eb' },
  { key: 'mobile', name: 'Mobile', color: '#10b981' },
  { key: 'tablet', name: 'Tablet', color: '#f59e0b' }
]
const forecastLineConfigs = [
  { key: 'visitorsForecast', name: 'Visitors', color: '#2563eb' },
  { key: 'mobileForecast', name: 'Mobile', color: '#10b981' },
  { key: 'tabletForecast', name: 'Tablet', color: '#f59e0b' }
]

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

type Visibility = { visitors: boolean; mobile: boolean; tablet: boolean; visitorsForecast: boolean; mobileForecast: boolean; tabletForecast: boolean }

type SingleTooltipBase = {
  active?: boolean
  payload?: Array<{ dataKey?: string | number; value?: number | string; name?: string; color?: string }>
  label?: string | number
}

const SingleChartTooltip = ({
  active,
  payload,
  label,
  chartData,
  visibleLines,
}: SingleTooltipBase & {
  chartData: DataPointForChart[]
  visibleLines: Visibility
}) => {
  if (!active || !payload || payload.length === 0 || !label) return null
  const dayOfYear = Number(label)
  const point = chartData.find((d) => d.dayOfYear === dayOfYear)
  if (!point) return null
  const configMap = { ...Object.fromEntries(lineConfigs.map((c) => [c.key, c])), ...Object.fromEntries(forecastLineConfigs.map((c) => [c.key, c])) }
  const actualKeys = ['visitors', 'mobile', 'tablet']
  const forecastKeys = ['visitorsForecast', 'mobileForecast', 'tabletForecast']
  const actualRows: Array<{ dataKey: string; value: number; label: string; color: string; rowKey?: string }> = []
  if (visibleLines.visitors && point.visitors != null) actualRows.push({ dataKey: 'visitors', value: point.visitors, label: configMap.visitors.name, color: configMap.visitors.color, rowKey: 'actual-visitors' })
  if (visibleLines.mobile && point.mobile != null) actualRows.push({ dataKey: 'mobile', value: point.mobile, label: configMap.mobile.name, color: configMap.mobile.color, rowKey: 'actual-mobile' })
  if (visibleLines.tablet && point.tablet != null) actualRows.push({ dataKey: 'tablet', value: point.tablet, label: configMap.tablet.name, color: configMap.tablet.color, rowKey: 'actual-tablet' })
  const forecastRows: Array<{ dataKey: string; value: number; label: string; color: string; rowKey?: string }> = []
  if (visibleLines.visitorsForecast && point.visitorsForecast != null) forecastRows.push({ dataKey: 'visitorsForecast', value: point.visitorsForecast, label: configMap.visitorsForecast.name, color: configMap.visitorsForecast.color, rowKey: 'forecast-visitors' })
  if (visibleLines.mobileForecast && point.mobileForecast != null) forecastRows.push({ dataKey: 'mobileForecast', value: point.mobileForecast, label: configMap.mobileForecast.name, color: configMap.mobileForecast.color, rowKey: 'forecast-mobile' })
  if (visibleLines.tabletForecast && point.tabletForecast != null) forecastRows.push({ dataKey: 'tabletForecast', value: point.tabletForecast, label: configMap.tabletForecast.name, color: configMap.tabletForecast.color, rowKey: 'forecast-tablet' })
  if (actualRows.length === 0 && forecastRows.length === 0) return null
  const monthIndex = monthStartDays.indexOf(dayOfYear)
  const monthName = monthIndex !== -1 ? monthFullNames[monthIndex] : ''
  const labelText = monthName ? `${monthName} 2024` : ''
  return (
    <div
      className="rounded-lg border border-border shadow-lg"
      style={{
        backgroundColor: 'oklch(1.00 0 0)',
        padding: '0.75rem',
        margin: '0.5rem',
        boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
      }}
    >
      <p style={{ color: 'oklch(0.35 0 0)', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>{labelText}</p>
      {actualRows.length > 0 && (
        <>
          <p className="text-xs font-bold text-foreground mb-1">Actual</p>
          <div className="space-y-1 pb-2">{renderTooltipRows(actualRows)}</div>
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

const TypeLineChartInventorySingle = () => {
  const [visibleLines, setVisibleLines] = React.useState<Visibility>({
    visitors: true,
    mobile: true,
    tablet: true,
    visitorsForecast: true,
    mobileForecast: true,
    tabletForecast: true,
  })

  const toggleLine = (key: string) => {
    setVisibleLines((prev) => ({ ...prev, [key]: !prev[key as keyof Visibility] }))
  }

  /** Solid end at November (305) at same level as dotted; null actuals after so dotted only in grey; dotted to end of Dec (365) */
  const chartData = useMemo((): DataPointForChart[] => {
    const mapped = inventoryDataWithForecast.map((p) => {
      if (p.dayOfYear > 305) return { ...p, visitors: null, mobile: null, tablet: null }
      if (p.dayOfYear === 305)
        return {
          ...p,
          visitors: p.visitorsForecast ?? p.visitors,
          mobile: p.mobileForecast ?? p.mobile,
          tablet: p.tabletForecast ?? p.tablet,
        }
      return p
    })
    const lastPoint = inventoryDataWithForecast[inventoryDataWithForecast.length - 1]
    if (lastPoint && lastPoint.dayOfYear < 365) {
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
  }, [])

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
        
        <div className="w-full min-w-0 space-y-4">
          <div className="h-[500px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: 20, bottom: 40 }}>
                {/* Vertical bands for time periods */}
                <ReferenceArea 
                  x1={244} 
                  x2={304.5} 
                  y1={0} 
                  y2={500} 
                  fill="#3b82f6" 
                  fillOpacity={0.1}
                  stroke="none"
                />
                <ReferenceArea 
                  x1={304.5} 
                  x2={365} 
                  y1={0} 
                  y2={500} 
                  fill="#64748b" 
                  fillOpacity={0.15}
                  stroke="none"
                />
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                {/* Weekly reference lines (thin, light) - Hidden */}
                {/* {weeklyLines.map((day) => (
                  <ReferenceLine 
                    key={`week-line-${day}`}
                    x={day} 
                    stroke="#94a3b8" 
                    strokeDasharray="2 3"
                    strokeWidth={0.5}
                    opacity={0.6}
                    ifOverflow="visible"
                  />
                ))} */}
                {/* Monthly reference lines (thicker, more visible) */}
                {monthStartDays.map((day) => (
                  <ReferenceLine 
                    key={`month-line-${day}`}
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
                  domain={[0, 500]}
                  label={{ value: 'Closing Inventory', angle: -90, position: 'insideLeft', style: { fill: 'var(--foreground)' } }}
                />
                <Tooltip
                  content={
                    <SingleChartTooltip chartData={chartData} visibleLines={visibleLines} />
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
                  <Line type="monotone" dataKey="visitorsForecast" stroke="#2563eb" strokeWidth={2} strokeDasharray="4 4" dot={false} name="Visitors" isAnimationActive={false} />
                )}
                {visibleLines.mobileForecast && (
                  <Line type="monotone" dataKey="mobileForecast" stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" dot={false} name="Mobile" isAnimationActive={false} />
                )}
                {visibleLines.tabletForecast && (
                  <Line type="monotone" dataKey="tabletForecast" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 4" dot={false} name="Tablet" isAnimationActive={false} />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
          
          {/* Custom Legend */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-4">
              <p className="text-sm font-medium text-foreground">Actual</p>
              {lineConfigs.map((config) => (
                <div key={config.key} className="flex items-center gap-2 cursor-pointer" onClick={() => toggleLine(config.key)}>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: config.color }} />
                  <span className="text-sm text-foreground">{config.name}</span>
                  {visibleLines[config.key as keyof Visibility] ? <Eye className="size-4 text-muted-foreground" /> : <EyeOff className="size-4 text-muted-foreground" />}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4">
              <p className="text-sm font-medium text-foreground">Forecast</p>
              {forecastLineConfigs.map((config) => (
                <div key={config.key} className="flex items-center gap-2 cursor-pointer" onClick={() => toggleLine(config.key)}>
                  <div className="w-3 h-3 rounded-full border border-dashed" style={{ borderColor: config.color }} />
                  <span className="text-sm text-foreground">{config.name}</span>
                  {visibleLines[config.key as keyof Visibility] ? <Eye className="size-4 text-muted-foreground" /> : <EyeOff className="size-4 text-muted-foreground" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default TypeLineChartInventorySingle

