/**
 * Right Sidebar Component - Types
 * 
 * These types define the core data structures used by the RightRail component.
 */

// Rail section navigation
export type RailSectionKey = "ask" | "mail" | null

// DC (Distribution Center) Guardrail constraints
export type DcGuardrail = {
  dcStatus: "ok" | "partial" | "blocked"
  maxFulfillableQty: number
  constraintType: "allocation_cap" | "lead_time" | "vendor_fill_rate" | "transport_delay"
  nextAvailableDate?: string
  suggestedAction: string
}

// Order card data structure
export type OrderCard = {
  id: string
  sku: string
  skuCode: string
  location: string
  par: number
  recommendedBase: number
  inventory: number
  orderQty: number
  status?: "pending" | "confirmed"
  distCap: number
  signals: string[]
  goldenPathStep: number
  imageUrl: string
  similarSkus?: string[]
  dcGuardrail?: DcGuardrail
  moqUnits?: number
  packDescription?: string
  orderMultipleRequired?: boolean
  allowAboveMoqVariable?: boolean
}

// SAM (Store Activity Model) Forecast data point
export type SamForecastPoint = {
  actual: number
  forecast: number
  safetyStock: number
  asOf: string
}

// Unified event type (for calendar/demand signals)
export type UnifiedEvent = {
  id: string
  title: string
  windowLabel: string
  dateKeys: string[]  // ISO yyyy-mm-dd format
  kind: "event" | "weather"
  sourceUrl?: string
  summary: string
  affectedSkus: string[]
}

// Training video data
export type TrainingVideo = {
  id: string
  title: string
  description: string
  duration: string
  url: string      // Embed URL
  watchUrl: string // External link
}

// Order insight notification
export type OrderInsight = {
  unread: boolean
  title: string
  detail: string
  meta: string
}

// Draft order item
export type DraftOrderItem = {
  product: OrderCard
  quantity: number
}

// Message action button types
export type MessageActionType = "acknowledge" | "email" | "automate" | "custom"

export type MessageActionStatus = "pending" | "loading" | "completed" | "failed"

export interface MessageAction {
  id: string
  label: string
  type: MessageActionType
  action: string // e.g., "send_email", "notify_supervisor", "generate_po"
  status: MessageActionStatus
  metadata?: Record<string, unknown> // Additional data for the action
  disabled?: boolean
}

// Conversation message structure
export interface ConversationMessage {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
  isTyping?: boolean // For typewriter effect
  actions?: MessageAction[] // Action buttons for assistant messages
  acknowledged?: boolean // For acknowledgment tracking
}

// Action handler callback types
export type MessageActionHandler = (
  messageId: string,
  actionId: string,
  actionType: MessageActionType,
  metadata?: Record<string, unknown>
) => void | Promise<void>

export type AcknowledgeHandler = (messageId: string) => void

export type EmailHandler = (
  messageId: string,
  emailData: {
    question: string
    answer: string
    recipients?: string[]
    subject?: string
  }
) => void | Promise<void>

export type AutomateHandler = (
  messageId: string,
  automationType: string,
  automationData: Record<string, unknown>
) => void | Promise<void>

// RightRail component props
export interface RightRailProps {
  expanded: boolean
  onToggle: () => void
  activeSection: RailSectionKey | null
  onSectionChange: (k: RailSectionKey) => void
  ask: React.ReactNode
  mail?: React.ReactNode
  onContentHeightChange?: (height: number) => void // Callback for content height changes
}
