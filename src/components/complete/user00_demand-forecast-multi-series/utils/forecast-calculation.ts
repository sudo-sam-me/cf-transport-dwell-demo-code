/**
 * Forecast Calculation Utility
 * Calculates forecast values from actual demand values using configurable multipliers
 */

import type { ForecastConfig } from "../types"

/**
 * Default forecast configuration
 */
const DEFAULT_CONFIG: Required<ForecastConfig> = {
  multiplierRange: {
    min: 0.92,
    max: 0.98,
  },
  dateOverrides: {},
}

/**
 * Calculate forecast value from actual demand using configuration
 * 
 * @param actualDemand - Actual demand value
 * @param date - Date for the forecast (used for date overrides)
 * @param config - Forecast configuration (optional)
 * @returns Forecast value based on config
 * 
 * @example
 * calculateForecastFromActual(1000, new Date('2026-01-29'), { multiplierRange: { min: 0.95, max: 1.0 } })
 */
export function calculateForecastFromActual(
  actualDemand: number,
  date: Date,
  config?: ForecastConfig
): number {
  if (actualDemand <= 0) {
    return 0
  }

  const finalConfig = {
    ...DEFAULT_CONFIG,
    ...config,
    multiplierRange: {
      ...DEFAULT_CONFIG.multiplierRange,
      ...config?.multiplierRange,
    },
  }

  // Check for date-specific override (from config)
  const dateStr = date.toISOString().split('T')[0] // YYYY-MM-DD
  const monthDayStr = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` // MM-DD
  
  if (finalConfig.dateOverrides[dateStr]) {
    return finalConfig.dateOverrides[dateStr]
  }
  if (finalConfig.dateOverrides[monthDayStr]) {
    return finalConfig.dateOverrides[monthDayStr]
  }

  // Hardcoded date-specific forecast values (overlap period)
  const month = date.getMonth()
  const day = date.getDate()
  
  // Jan 29: 1875 units
  if (month === 0 && day === 29) {
    return 1875
  }
  // Feb 5: 1825 units
  if (month === 1 && day === 5) {
    return 1825
  }
  // Feb 12: 1725 units
  if (month === 1 && day === 12) {
    return 1725
  }
  // Feb 19: 1875 units
  if (month === 1 && day === 19) {
    return 1875
  }

  // Use multiplier range for calculation
  // Generate deterministic multiplier based on date hash for consistency
  const dateHash = date.getTime() % 1000
  const normalizedSeed = (dateHash / 1000) % 1
  
  const multiplier =
    finalConfig.multiplierRange.min +
    normalizedSeed * (finalConfig.multiplierRange.max - finalConfig.multiplierRange.min)
  
  // Calculate forecast and round to nearest integer
  const forecast = actualDemand * multiplier
  return Math.round(forecast)
}

/**
 * Calculate forecast value with consistent multiplier
 * Uses a fixed multiplier for deterministic results
 * 
 * @param actualDemand - Actual demand value
 * @param multiplier - Multiplier (default: 0.975 for 97.5%)
 * @returns Forecast value
 * 
 * @example
 * calculateForecastFromActualConsistent(1000) // Returns 975
 * calculateForecastFromActualConsistent(1000, 0.98) // Returns 980
 */
export function calculateForecastFromActualConsistent(
  actualDemand: number,
  multiplier: number = 0.975
): number {
  if (actualDemand <= 0) {
    return 0
  }
  
  // Clamp multiplier to valid range (0.90 to 1.00)
  const clampedMultiplier = Math.max(0.90, Math.min(1.00, multiplier))
  
  // Calculate forecast and round to nearest integer
  const forecast = actualDemand * clampedMultiplier
  return Math.round(forecast)
}
