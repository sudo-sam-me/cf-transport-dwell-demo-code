/**
 * User00 Demand Forecast Multi-Series Component
 * 
 * A reusable demand forecast chart component with auto-detected period boundaries
 * and configurable forecast calculation.
 * 
 * Exports the main component and related types/utilities
 */

export { User00DemandForecastMultiSeries } from "./user00_demand-forecast-multi-series"
export type {
  DemandDataPoint,
  ExtendedForecastDataPoint,
  PeriodType,
  PeriodBoundaries,
  ForecastConfig,
} from "./types"
export {
  autoDetectPeriodBoundaries,
  getPeriodForDate,
  isBoundaryDate,
} from "./utils/period-detection"
export {
  calculateForecastFromActual,
  calculateForecastFromActualConsistent,
} from "./utils/forecast-calculation"
export {
  transformToMultiSeriesData,
  validateTransformedData,
} from "./utils/data-transformation"
export { DemandForecastLegend } from "./components/legend"
export type { SeriesVisibility } from "./components/legend"
