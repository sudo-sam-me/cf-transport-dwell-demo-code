/**
 * Right Sidebar Component - Constants
 * 
 * Brand colors and configuration constants.
 */

// Brand Colors (Carrefour)
export const CARREFOUR_BLUE = "#004F9A"
export const CARREFOUR_LIGHT_BLUE = "#0072CE"
export const CARREFOUR_RED = "#E60000"
export const CARREFOUR_WHITE = "#FFFFFF"

// Rail section configuration
export const RAIL_SECTIONS = [
  { key: "ask" as const, label: "Ask", icon: "MessageSquare" },
  { key: "mail" as const, label: "Mail", icon: "Mail" },
]

// Example training videos data
export const DEFAULT_TRAINING_VIDEOS = [
  {
    id: "receiving",
    title: "Receiving",
    description: "Verify delivery accuracy and temp compliance.",
    duration: "3:42",
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    watchUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    id: "stocking",
    title: "Stocking",
    description: "FIFO rotation and shelf label accuracy.",
    duration: "4:15",
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    watchUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  {
    id: "ordering",
    title: "Ordering",
    description: "Review recommended quantities and adjust for walk observations.",
    duration: "5:28",
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
    watchUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
]

// Checklist items by category
export const CHECKLIST_ITEMS = {
  Opening: [
    "Unlock front entrance and turn on exterior signage",
    "Disable alarm system and verify security panel is green",
    "Turn on all interior lights (sales floor + back office)",
    "Boot up POS terminals and verify network connectivity",
    "Count cash drawer and verify opening float ($200)",
    "Walk cooler and verify temperatures (dairy 38-40°F, freezer 0-10°F)",
    "Check front-end displays for stock-outs and fill priority items",
    "Verify restroom supplies (paper towels, soap, toilet paper)",
    "Review today's delivery schedule and prep receiving area",
    "Check voicemail and email for urgent vendor messages",
    "Walk sales floor for safety hazards (spills, trip hazards)",
    "Turn on background music and set volume to standard level",
    "Verify all emergency exits are clear and accessible",
    "Review yesterday's close notes for carryover tasks",
  ],
  Closing: [
    "Count cash drawer and verify closing total against POS report",
    "Prepare bank deposit and secure in safe",
    "Turn off all POS terminals and verify proper shutdown",
    "Walk cooler/freezer and record closing temperatures",
    "Check all doors and windows are locked (front, back, emergency)",
    "Turn off sales floor lights (leave security lights on)",
    "Set alarm system and verify panel shows armed status",
    "Walk parking for caddies and safety hazards",
    "Verify dumpster/receiving area is secure",
    "Complete closing checklist form and file in office",
    "Turn off background music and non-essential equipment",
    "Lock manager office and secure keys",
    "Final walk-through to verify no customers remain",
    "Exit through front door and verify it locks behind you",
  ],
  Deposits: [
    "Count all cash, checks, and credit card receipts separately",
    "Verify cash count matches POS Z-report total",
    "Complete deposit slip with date, store number, and breakdown",
    "Place cash and checks in tamper-evident bank bag",
    "Seal bag and record bag number on deposit log",
    "Verify credit card batch was closed successfully in POS",
    "Print POS end-of-day report and attach to deposit paperwork",
    "Secure deposit bag in safe if not immediately transported",
    "Update deposit log with totals and initials",
    "If transporting, verify armored car pickup time and confirm handoff",
    "File copies of all deposit paperwork in office binder",
    "Notify manager of any variances over $10",
  ],
}
