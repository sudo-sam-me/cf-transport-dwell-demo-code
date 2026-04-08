/** Dwell / transport deviation domain types (aligned with public JSON under /data). */

export type DeviationCategory =
  | "Critical"
  | "High"
  | "Medium"
  | "Slightly Above"
  | "On Track"

export interface MonthRollup {
  month: string
  tripCount: number
  criticalCount: number
  percentCritical: number
  highCount: number
  percentHigh: number
  mediumCount: number
  percentMedium: number
  slightlyAboveCount: number
  percentSlightlyAbove: number
  onTrackCount: number
  percentOnTrack: number
  structuralDeviation: boolean
  reasonContext: string
  lostMinutes: number
  avgDeviation: number
  totalPlanned: number
  totalActual: number
  weekdayCriticalTrips?: number
}

export interface LocationAggregate {
  totalTrips: number
  totalCritical: number
  totalHigh: number
  totalMedium: number
  totalSlightlyAbove: number
  totalOnTrack: number
  percentCritical: number
  isStructural: boolean
  structuralMonths: number
  weekdayStructural: boolean
  totalPlanned: number
  totalActual: number
  totalLostMinutes: number
  totalLostHours: number
  avgDeviation: number
  dominantCategory: string
  reasonContext: string
  /** Deviation context coming from `Wall of shame - Sam.csv` */
  deviationContext: string
  locationFile: string
}

export interface LocationSummary {
  depot: string
  months: Record<string, MonthRollup>
  aggregate: LocationAggregate
  rank: number
}

export interface DayRollup {
  day: string
  tripCount: number
  criticalCount: number
  percentCritical: number
  highCount: number
  percentHigh: number
  mediumCount: number
  percentMedium: number
  slightlyAboveCount: number
  percentSlightlyAbove: number
  onTrackCount: number
  percentOnTrack: number
  structuralDeviation: boolean
  reasonContext: string
}

export interface LocationWeekday {
  depot: string
  days: Record<string, DayRollup>
}

export interface LocationMonthly {
  depot: string
  months: Record<string, MonthRollup>
}

export interface EventDetail {
  move: string
  trip: string
  order: string
  sequence: number
  event: string
  client: string
  code: string
  pieces: number
  unit: string
  depot: string
  brand: string
  truck: string
  editor: string
  type: string
  trailer: string
  lbr: number
  arrivalTime: string
  departureTime: string
  km: number
  kmReal: number
  condStandard: number
  condReal: number
  actStandard: number
  actReal: number
  deviation: number
  deviationCategory: DeviationCategory
}

export interface RootCauseGroup {
  dimension: string
  value: string
  count: number
  criticalCount: number
  percentCritical: number
  totalLostMinutes: number
}

export interface MonthlyTrendPoint {
  month: string
  count: number
  criticalCount: number
  percentCritical: number
  totalLostMinutes: number
}

export interface RootCauseGroupWithTrend extends RootCauseGroup {
  trend: MonthlyTrendPoint[]
}

export interface ActionLog {
  id: string
  depot: string
  actorType: "Operations Manager" | "Store Manager"
  decision: "Accept" | "Reject" | "Modify"
  rootCause: "Store" | "Planning" | "Volume" | "Transport" | ""
  actionTaken: string
  comment: string
  status: "Open" | "Closed"
  timestamp: string
}

export interface ReferenceTables {
  events: { code: string; meaningEN: string }[]
  types: { code: string; descriptionEN: string }[]
  brands: { code: string; description: string }[]
  codes: { code: string; meaningEN: string }[]
  units: { code: string; descriptionEN: string }[]
  editors: { code: string; description: string }[]
}
