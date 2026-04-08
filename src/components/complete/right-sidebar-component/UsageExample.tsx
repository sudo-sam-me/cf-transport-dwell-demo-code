/**
 * Usage Example
 * 
 * This file demonstrates how to integrate the RightRail component
 * into a parent component. Copy and adapt as needed.
 */

"use client"

import * as React from "react"

// Import the RightRail and section components
import { RightRail } from "./RightRail"
import { AskSection } from "./sections/AskSection"
import { TrainingSection } from "./sections/TrainingSection"
import { ChecklistSection } from "./sections/ChecklistSection"
import { ActivitySection } from "./sections/ActivitySection"
import { ForecastSection } from "./sections/ForecastSection"
import { MailSection } from "./sections/MailSection"

// Import helpers and constants
import {
  generateAskResponse as generateAskResponseHelper,
  generateForecastData,
  generateForecastExecSummary,
  generateChecklistItems,
} from "./helpers"
import { DEFAULT_TRAINING_VIDEOS } from "./constants"
import type { RailSectionKey, OrderCard, UnifiedEvent } from "./types"

// Example SAM forecast data (replace with your actual data source)
const SAM_FORECAST_BY_SKU: Record<string, { actual: number; forecast: number; safetyStock: number; asOf: string }> = {
  "sku-001": { actual: 32, forecast: 42, safetyStock: 14, asOf: "14 Jan" },
  "sku-002": { actual: 28, forecast: 36, safetyStock: 12, asOf: "14 Jan" },
}

// Example events (replace with your actual data source)
const IO_EVENTS: UnifiedEvent[] = []

export function RightRailExample() {
  // ========================================
  // STATE MANAGEMENT
  // ========================================
  
  // Rail state
  const [eventRailExpanded, setEventRailExpanded] = React.useState(true)
  const [eventRailTab, setEventRailTab] = React.useState<RailSectionKey>("ask")
  const [insightOpen, setInsightOpen] = React.useState(false)

  // Currently selected order (would come from parent/context in real usage)
  const [rightRailActiveOrder, setRightRailActiveOrder] = React.useState<OrderCard | null>(null)

  // Ask section state
  const [askInput, setAskInput] = React.useState("")
  const [askResponse, setAskResponse] = React.useState("")
  const [askResponseRevealed, setAskResponseRevealed] = React.useState(0)

  // Training section state
  const [openTrainingVideo, setOpenTrainingVideo] = React.useState<string | null>(null)

  // Checklist section state
  const [selectedChecklist, setSelectedChecklist] = React.useState<"Opening" | "Closing" | "Deposits" | null>(null)
  const [checklist, setChecklist] = React.useState<string[]>([])
  const [checklistRevealed, setChecklistRevealed] = React.useState(0)

  // Activity log state
  const [activityLog, setActivityLog] = React.useState<string[]>([
    "Accepted MAES PILS 6x33cl (18 cases)",
    "Overridden HEINEKEN 24x25cl: +4 cases for weekend",
    "DC constraint applied to CRISTAL 6x33cl",
  ])

  // Draft order state
  const [draftOrderItems, setDraftOrderItems] = React.useState<Array<{ product: any; quantity: number }>>([])
  const [draftOrderOpen, setDraftOrderOpen] = React.useState(false)

  // Forecast exec summary state
  const [forecastExecSummaryChars, setForecastExecSummaryChars] = React.useState(0)

  // Order insight state
  const [orderInsight] = React.useState({
    unread: true,
    title: "Weekend demand spike expected",
    detail: "Local event on Saturday may increase beverage sales by 15-20%.",
    meta: "Based on calendar events",
  })

  // ========================================
  // HELPER FUNCTIONS (wire up to your data)
  // ========================================

  // Example: compute recommended quantity (replace with your logic)
  const computeRecommendedWithEvents = React.useCallback((order: OrderCard) => {
    return order.recommendedBase || 12
  }, [])

  // Example: get MOQ (replace with your logic)
  const getMoq = React.useCallback((order: OrderCard) => {
    return order.moqUnits || 6
  }, [])

  // Generate ask response wrapper
  const generateAskResponse = React.useCallback((prompt: string) => {
    return generateAskResponseHelper(prompt, rightRailActiveOrder, computeRecommendedWithEvents)
  }, [rightRailActiveOrder, computeRecommendedWithEvents])

  // ========================================
  // EFFECTS
  // ========================================

  // Reveal effect for Ask response
  React.useEffect(() => {
    if (!askResponse) {
      setAskResponseRevealed(0)
      return
    }
    const lines = askResponse.split('\n')
    let idx = 0
    const timer = setInterval(() => {
      idx++
      setAskResponseRevealed(idx)
      if (idx >= lines.length) clearInterval(timer)
    }, 180)
    return () => clearInterval(timer)
  }, [askResponse])

  // Reveal effect for Checklist
  React.useEffect(() => {
    const items = generateChecklistItems(selectedChecklist)
    setChecklist(items)
    setChecklistRevealed(0)
    if (!selectedChecklist || items.length === 0) return

    let idx = 0
    const timer = setInterval(() => {
      idx++
      setChecklistRevealed(idx)
      if (idx >= items.length) clearInterval(timer)
    }, 120)
    return () => clearInterval(timer)
  }, [selectedChecklist])

  // Reveal effect for Forecast exec summary
  React.useEffect(() => {
    const forecastData = generateForecastData(rightRailActiveOrder, SAM_FORECAST_BY_SKU, computeRecommendedWithEvents, getMoq)
    const summary = generateForecastExecSummary(rightRailActiveOrder, forecastData, IO_EVENTS)
    
    setForecastExecSummaryChars(0)
    if (!summary || summary.length === 0) return

    const timers: number[] = []
    for (let i = 0; i <= summary.length; i++) {
      timers.push(window.setTimeout(() => setForecastExecSummaryChars(i), i * 15))
    }
    return () => timers.forEach(t => window.clearTimeout(t))
  }, [rightRailActiveOrder?.id, computeRecommendedWithEvents, getMoq])

  // ========================================
  // RENDER CONTENT SECTIONS
  // ========================================

  const forecastData = generateForecastData(rightRailActiveOrder, SAM_FORECAST_BY_SKU, computeRecommendedWithEvents, getMoq)
  const execSummary = generateForecastExecSummary(rightRailActiveOrder, forecastData, IO_EVENTS)
  const sam = rightRailActiveOrder ? SAM_FORECAST_BY_SKU[rightRailActiveOrder.id] : undefined

  const askSection = (
    <AskSection
      askInput={askInput}
      setAskInput={setAskInput}
      askResponse={askResponse}
      setAskResponse={setAskResponse}
      askResponseRevealed={askResponseRevealed}
      generateAskResponse={generateAskResponse}
    />
  )

  const trainingSection = (
    <TrainingSection
      trainingVideos={DEFAULT_TRAINING_VIDEOS}
      openTrainingVideo={openTrainingVideo}
      setOpenTrainingVideo={setOpenTrainingVideo}
    />
  )

  const checklistSection = (
    <ChecklistSection
      selectedChecklist={selectedChecklist}
      setSelectedChecklist={setSelectedChecklist}
      checklist={checklist}
      checklistRevealed={checklistRevealed}
    />
  )

  const activityPanel = <ActivitySection activityLog={activityLog} />

  const forecastSection = (
    <ForecastSection
      activeOrder={rightRailActiveOrder}
      forecastData={forecastData}
      execSummary={execSummary}
      execSummaryChars={forecastExecSummaryChars}
      asOf={sam?.asOf}
    />
  )

  // ========================================
  // RENDER
  // ========================================

  return (
    <aside
      className={`space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto ${
        eventRailExpanded ? "" : "justify-self-end"
      }`}
      aria-label="Context rail"
    >
      <div className={eventRailExpanded ? "" : "w-14"}>
        <RightRail
          expanded={eventRailExpanded}
          onToggle={() => setEventRailExpanded(!eventRailExpanded)}
          activeSection={eventRailTab}
          onSectionChange={setEventRailTab}
          ask={
            <div className="space-y-6">
              {askSection}
              {trainingSection}
              {activityPanel}
              {forecastSection}
              {checklistSection}
            </div>
          }
          mail={<MailSection />}
        />
      </div>
    </aside>
  )
}

export default RightRailExample
