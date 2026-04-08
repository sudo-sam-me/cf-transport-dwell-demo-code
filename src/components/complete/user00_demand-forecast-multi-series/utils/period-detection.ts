/**
 * Period Detection Utility
 * Auto-detects period boundaries from data and classifies dates into periods
 */

import type { PeriodType, PeriodBoundaries, DemandDataPoint } from "../types"

/**
 * Auto-detect period boundaries from data
 * Uses statistical analysis to find natural breakpoints
 * 
 * @param data - Array of demand data points
 * @returns Detected period boundaries or null if detection fails
 * 
 * Detection Strategy:
 * 1. Analyze date distribution to find natural breakpoints
 * 2. Look for statistical shifts (variance changes, trend breaks)
 * 3. Fallback: Use 1/3 and 2/3 of date range
 */
export function autoDetectPeriodBoundaries(
  data: DemandDataPoint[]
): PeriodBoundaries | null {
  if (!data || data.length < 3) {
    return null
  }

  // Sort data by date
  const sortedData = [...data].sort((a, b) => {
    const dateA = typeof a.date === "string" ? new Date(a.date) : a.date
    const dateB = typeof b.date === "string" ? new Date(b.date) : b.date
    return dateA.getTime() - dateB.getTime()
  })

  const dates = sortedData.map((point) => {
    const date = typeof point.date === "string" ? new Date(point.date) : point.date
    return date.getTime()
  })

  if (dates.length === 0) {
    return null
  }

  const firstDate = new Date(dates[0])
  const lastDate = new Date(dates[dates.length - 1])
  const dateRange = dates[dates.length - 1] - dates[0]

  // Strategy 1: Look for variance changes (statistical breakpoints)
  const varianceWindows = []
  const windowSize = Math.max(2, Math.floor(sortedData.length / 4))
  
  for (let i = 0; i < sortedData.length - windowSize; i += windowSize) {
    const window = sortedData.slice(i, i + windowSize)
    const values = window.map((p) => p.demand)
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length
    
    varianceWindows.push({
      index: i,
      variance,
      mean,
      date: new Date(dates[i]),
    })
  }

  // Find significant variance changes
  let splitIndex = Math.floor(sortedData.length / 3)
  let transitionIndex = Math.floor((sortedData.length * 2) / 3)

  if (varianceWindows.length >= 3) {
    // Find largest variance change
    let maxVarianceChange = 0
    for (let i = 1; i < varianceWindows.length; i++) {
      const change = Math.abs(varianceWindows[i].variance - varianceWindows[i - 1].variance)
      if (change > maxVarianceChange) {
        maxVarianceChange = change
        splitIndex = varianceWindows[i].index
      }
    }

    // Find second largest variance change after split
    maxVarianceChange = 0
    for (let i = splitIndex / windowSize + 1; i < varianceWindows.length; i++) {
      const change = Math.abs(varianceWindows[i].variance - varianceWindows[i - 1].variance)
      if (change > maxVarianceChange) {
        maxVarianceChange = change
        transitionIndex = varianceWindows[i].index
      }
    }
  }

  // Ensure indices are within bounds and split < transition
  splitIndex = Math.max(1, Math.min(splitIndex, sortedData.length - 2))
  transitionIndex = Math.max(splitIndex + 1, Math.min(transitionIndex, sortedData.length - 1))

  const splitDate = new Date(dates[splitIndex])
  const transitionDate = new Date(dates[transitionIndex])

  // Normalize to start of day
  const splitPoint = new Date(splitDate.getFullYear(), splitDate.getMonth(), splitDate.getDate())
  const transitionPoint = new Date(
    transitionDate.getFullYear(),
    transitionDate.getMonth(),
    transitionDate.getDate()
  )

  return {
    splitPoint,
    transitionPoint,
  }
}

/**
 * Get the period type for a given date based on detected boundaries
 * 
 * @param date - Date to classify
 * @param boundaries - Period boundaries (from auto-detection or manual override)
 * @returns Period type: 'historical', 'overlap', or 'forecast-only'
 * 
 * Periods:
 * - historical: Before split point
 * - overlap: Split point to transition point (inclusive)
 * - forecast-only: After transition point
 */
export function getPeriodForDate(
  date: Date | string,
  boundaries: PeriodBoundaries
): PeriodType {
  const dateObj = typeof date === "string" ? new Date(date) : date
  
  // Normalize dates to start of day for comparison
  const normalizedDate = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())
  const normalizedSplit = new Date(
    boundaries.splitPoint.getFullYear(),
    boundaries.splitPoint.getMonth(),
    boundaries.splitPoint.getDate()
  )
  const normalizedTransition = new Date(
    boundaries.transitionPoint.getFullYear(),
    boundaries.transitionPoint.getMonth(),
    boundaries.transitionPoint.getDate()
  )
  
  // Historical period: before split point
  if (normalizedDate < normalizedSplit) {
    return 'historical'
  }
  
  // Forecast-only period: after transition point
  if (normalizedDate > normalizedTransition) {
    return 'forecast-only'
  }
  
  // Overlap period: between split and transition (inclusive)
  return 'overlap'
}

/**
 * Check if a date is exactly on a boundary
 * 
 * @param date - Date to check
 * @param boundaries - Period boundaries
 * @returns Object with flags for each boundary
 */
export function isBoundaryDate(
  date: Date | string,
  boundaries: PeriodBoundaries
): {
  isSplitPoint: boolean
  isTransitionPoint: boolean
} {
  const dateObj = typeof date === "string" ? new Date(date) : date
  const normalizedDate = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())
  const normalizedSplit = new Date(
    boundaries.splitPoint.getFullYear(),
    boundaries.splitPoint.getMonth(),
    boundaries.splitPoint.getDate()
  )
  const normalizedTransition = new Date(
    boundaries.transitionPoint.getFullYear(),
    boundaries.transitionPoint.getMonth(),
    boundaries.transitionPoint.getDate()
  )
  
  return {
    isSplitPoint: normalizedDate.getTime() === normalizedSplit.getTime(),
    isTransitionPoint: normalizedDate.getTime() === normalizedTransition.getTime(),
  }
}
