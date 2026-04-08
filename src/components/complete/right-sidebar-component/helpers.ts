/**
 * Right Sidebar Component - Helper Functions
 * 
 * Utility functions for generating responses, forecasts, and checklist items.
 */

import { CHECKLIST_ITEMS } from "./constants"
import type { OrderCard, SamForecastPoint, UnifiedEvent } from "./types"

/**
 * Generate Ask response based on prompt and selected order
 * 
 * @param prompt - User's question or selected prompt
 * @param order - Currently selected order/SKU
 * @param computeRecommendedWithEvents - Function to compute recommended qty
 * @returns Formatted response string with markdown
 */
export function generateAskResponse(
  prompt: string,
  order: OrderCard | null,
  computeRecommendedWithEvents: (order: OrderCard) => number
): string {
  if (!order) return "No product selected. Please select a SKU from the order list."
  
  const productName = order.sku
  const qty = computeRecommendedWithEvents(order)
  
  if (prompt.includes("Why is") || prompt.includes("high")) {
    return `**${productName}** recommendation of **${qty} cases** is driven by:\n• Baseline velocity trending +12% vs prior week\n• Event lift from local basketball game (Fri night)\n• Safety stock buffer to avoid stock-outs through weekend\n• DC allocation cap allows up to ${qty + 4} cases\n\nRecommendation balances demand signal with shelf capacity. Override only if floor conditions require adjustment.`
  }
  if (prompt.includes("changed") || prompt.includes("last cycle")) {
    return `**Changes vs last cycle:**\n• Baseline demand: +8% (from 14 → 15 cases/week average)\n• Event signal: New basketball game added to calendar\n• Inventory position: 2 cases lower than last cycle\n• DC constraint: Same (no change)\n\nNet effect: +${Math.max(0, qty - 12)} cases vs last week. Walk confirms shelf space supports this lift.`
  }
  if (prompt.includes("DC constraint") || prompt.includes("risk")) {
    return `**DC Constraint Status:**\n• Max fulfillable: ${qty + 4} cases\n• Current recommendation: ${qty} cases\n• Buffer: ${4} cases available\n• Risk level: **Low** — well within cap\n\nIf you increase qty beyond ${qty + 4}, order will be flagged as short and held for operator review.`
  }
  if (prompt.includes("substitute") || prompt.includes("short")) {
    return `**Substitute options if ${productName} is short:**\n• Carrefour Spring Water 24pk (higher margin, similar velocity)\n• Valley Orchard Juice 1L (complementary, strong performance)\n• Capri-Sun Variety 12pk (Kid-friendly, event-driven lift)\n\nAll three carry similar shelf positioning and have RDC availability. Check walk notes for floor space constraints.`
  }
  
  return `**Regarding ${productName}:**\n• Recommended quantity: ${qty} cases\n• Baseline demand: stable\n• Event signals: monitored\n• RDC capacity: available\n\nFor specific guidance, try one of the suggested prompts above.`
}

/**
 * Generate 7-day forecast data for SVG chart
 * 
 * @param order - Currently selected order/SKU
 * @param samForecast - SAM forecast data lookup
 * @param computeRecommendedWithEvents - Function to compute recommended qty
 * @param getMoq - Function to get MOQ for order
 * @returns Forecast data object or null
 */
export function generateForecastData(
  order: OrderCard | null,
  samForecast: Record<string, SamForecastPoint>,
  computeRecommendedWithEvents: (order: OrderCard) => number,
  getMoq: (order: OrderCard) => number
) {
  if (!order) return null
  
  // Get base values from SAM or fallback
  const sam = samForecast[order.id]
  const base = order.recommendedBase || computeRecommendedWithEvents(order)
  const forecastBase = sam?.forecast ?? computeRecommendedWithEvents(order)
  const actualBase = sam?.actual ?? Math.max(0, Math.round(forecastBase * 0.92))
  const moq = getMoq(order)
  const safetyStockBase = sam?.safetyStock ?? Math.max(moq, Math.round(base * 0.35))
  
  // Generate 7-day series deterministically (no randomness)
  const actualSeries: number[] = []
  const forecastSeries: number[] = []
  const safetySeries: number[] = []
  
  for (let i = 0; i < 7; i++) {
    // Deterministic variation based on day index and SKU id hash
    const hash = order.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    const dayVariation = Math.sin((hash + i) * 0.5) * 0.08 // ±8% variation
    
    actualSeries.push(Math.round(actualBase * (1 + dayVariation * 0.8)))
    forecastSeries.push(Math.round(forecastBase * (1 + dayVariation)))
    safetySeries.push(safetyStockBase) // Flat line
  }
  
  return {
    actual: actualBase,
    forecast: forecastBase,
    safetyStock: safetyStockBase,
    productName: order.sku,
    actualSeries,
    forecastSeries,
    safetySeries,
  }
}

/**
 * Generate executive summary for forecast section
 * 
 * @param order - Currently selected order/SKU
 * @param forecastData - Generated forecast data
 * @param events - Array of unified events
 * @returns Summary text with recommended actions
 */
export function generateForecastExecSummary(
  order: OrderCard | null,
  forecastData: ReturnType<typeof generateForecastData>,
  events: UnifiedEvent[]
): string {
  if (!order || !forecastData) return ""
  
  const { actual, forecast, safetyStock } = forecastData
  const delta = forecast - actual
  const deltaPercent = actual > 0 ? Math.round((delta / actual) * 100) : 0
  const safetyGap = forecast - safetyStock
  const safetyGapPercent = safetyStock > 0 ? Math.round((safetyGap / safetyStock) * 100) : 0
  
  // Check if any active events affect this SKU
  const hasEventImpact = events.some(event => 
    event.affectedSkus.includes(order.id) && 
    event.dateKeys.some(dk => new Date(dk) >= new Date())
  )
  
  // Sentence 1: What is changing
  let sentence1 = ""
  if (Math.abs(deltaPercent) < 5) {
    sentence1 = `Forecast aligns closely with recent actuals (${deltaPercent >= 0 ? '+' : ''}${deltaPercent}%), suggesting stable baseline demand.`
  } else if (delta > 0) {
    sentence1 = `Forecast projects ${deltaPercent}% increase vs recent actuals, indicating elevated demand ahead.`
  } else {
    sentence1 = `Forecast shows ${Math.abs(deltaPercent)}% decline vs recent actuals, reflecting reduced demand signal.`
  }
  
  // Sentence 2: Why / context
  let sentence2 = ""
  if (hasEventImpact) {
    sentence2 = `Active event window detected for this SKU — verify promotional timing and avoid over-ordering on markdown-lifted items.`
  } else if (safetyGap < 0) {
    sentence2 = `Current forecast sits below safety stock threshold — prioritise replenishment to avoid stockouts.`
  } else if (safetyGapPercent > 50) {
    sentence2 = `Forecast comfortably exceeds safety stock, providing buffer for demand volatility.`
  } else {
    sentence2 = `No significant demand drivers detected — continue baseline ordering cadence.`
  }
  
  // Recommendations and Actions (bullet points)
  const actions: string[] = []
  
  // Action based on forecast vs actual
  if (delta > actual * 0.15) {
    actions.push("• Increase order depth to match elevated demand forecast")
    if (hasEventImpact) {
      actions.push("• Verify event window timing before committing to full lift")
    }
  } else if (delta < -actual * 0.15) {
    actions.push("• Reduce order quantity to align with declining demand signal")
    actions.push("• Monitor sell-through rate before reordering")
  } else {
    actions.push("• Maintain current ordering cadence (baseline)")
  }
  
  // Action based on safety stock
  if (safetyGap < 0) {
    actions.push("• Prioritise replenishment — current forecast below safety threshold")
  } else if (safetyGapPercent < 20) {
    actions.push("• Monitor inventory levels closely — approaching safety minimum")
  }
  
  // Action based on DC constraints
  if (order.distCap && (forecast > order.distCap * 0.85)) {
    actions.push("• Confirm DC allocation availability before finalizing order")
  }
  
  // Action based on inventory
  if (order.inventory < order.par * 0.5) {
    actions.push("• Expedite replenishment if possible — inventory below 50% of par")
  }
  
  // Limit to top 3 most relevant actions
  const topActions = actions.slice(0, 3)
  
  const summary = [sentence1, sentence2].filter(s => s.length > 0).join(" ")
  const actionText = topActions.length > 0 ? "\n\nRecommended Actions:\n" + topActions.join("\n") : ""
  
  return summary + actionText
}

/**
 * Generate checklist items for a given category
 * 
 * @param category - "Opening" | "Closing" | "Deposits" | null
 * @returns Array of checklist item strings
 */
export function generateChecklistItems(category: "Opening" | "Closing" | "Deposits" | null): string[] {
  if (!category) return []
  return CHECKLIST_ITEMS[category] || []
}

/**
 * Copy checklist to clipboard
 * 
 * @param checklist - Array of checklist items
 */
export function copyChecklistToClipboard(checklist: string[]): void {
  if (!checklist.length) return
  const text = checklist.map((item, i) => `${i + 1}. ${item}`).join('\n')
  navigator.clipboard.writeText(text)
}
