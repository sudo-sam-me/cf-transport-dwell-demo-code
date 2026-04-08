/**
 * Generic Data Point Interface
 * Minimal interface for demand forecast data - no page-specific dependencies
 */
export interface DemandDataPoint {
  /** Date in any format (Date object or ISO string) */
  date: Date | string
  /** Demand value in units */
  demand: number
}

/**
 * Extended Forecast Data Point Interface
 * Internal representation with actual/forecast separation based on period logic
 */
export interface ExtendedForecastDataPoint extends DemandDataPoint {
  /**
   * Actual demand value (historical/actual data)
   * Present for dates in 'historical' and 'overlap' periods
   */
  actualDemand?: number
  
  /**
   * Forecast demand value (predicted data)
   * Present for dates in 'overlap' and 'forecast-only' periods
   */
  forecastDemand?: number
  
  /**
   * Safety stock level (constant across all dates)
   * Used for horizontal reference line
   */
  safetyStock?: number
  
  /**
   * Timestamp for X-axis mapping (calculated from date)
   */
  timestamp?: number
}

/**
 * Period type for date classification
 */
export type PeriodType = 'historical' | 'overlap' | 'forecast-only'

/**
 * Period boundaries detected from data
 */
export interface PeriodBoundaries {
  /** Start of overlap period (historical -> overlap transition) */
  splitPoint: Date
  /** End of overlap period (overlap -> forecast-only transition) */
  transitionPoint: Date
}

/**
 * Forecast calculation configuration
 */
export interface ForecastConfig {
  /** Multiplier range for forecast calculation (default: 0.92-0.98) */
  multiplierRange?: {
    min: number
    max: number
  }
  /** Date-specific forecast values (overrides multiplier calculation) */
  dateOverrides?: {
    [dateString: string]: number  // Format: "YYYY-MM-DD" or "MM-DD"
  }
}
