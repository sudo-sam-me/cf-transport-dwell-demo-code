/**
 * Right Sidebar Component - Barrel Export
 *
 * Main entry point for the RightRail component package.
 * Import from this file when integrating into another project.
 */

// Main component
export { RightRail, default } from "./RightRail"

// Context and hook (optional: for page → rail data flow)
export {
  RightRailProvider,
  useRightRailContext,
} from "./context"
export { useRightRail } from "./use-right-rail"
export { useRightRailState } from "./use-right-rail-state"
export type { RightRailContextData } from "./context"

// Types
export type {
  RailSectionKey,
  DcGuardrail,
  OrderCard,
  SamForecastPoint,
  UnifiedEvent,
  TrainingVideo,
  OrderInsight,
  DraftOrderItem,
  RightRailProps,
  ConversationMessage,
  MessageActionHandler,
  MessageAction,
  MessageActionType,
} from "./types"

// Constants
export {
  CARREFOUR_BLUE,
  CARREFOUR_LIGHT_BLUE,
  CARREFOUR_RED,
  CARREFOUR_WHITE,
  RAIL_SECTIONS,
  DEFAULT_TRAINING_VIDEOS,
  CHECKLIST_ITEMS,
} from "./constants"

// Helpers
export {
  generateAskResponse,
  generateForecastData,
  generateForecastExecSummary,
  generateChecklistItems,
  copyChecklistToClipboard,
} from "./helpers"

// Section components
export {
  AskSection,
  MailSection,
  TrainingSection,
  ChecklistSection,
  ActivitySection,
  ForecastSection,
} from "./sections"
