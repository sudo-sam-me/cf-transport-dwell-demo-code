"use client"

import * as React from "react"
import type { ConversationMessage, MessageActionHandler } from "./types"

/**
 * RightRail Context Data
 *
 * Optional context so pages can push data into the RightRail (e.g. Ask/Mail section
 * content, auto-expand after import). The frame/layout reads this and passes props
 * into AskSection/MailSection. If you don't use context, pass section content as
 * props directly to RightRail.
 */
export interface RightRailContextData {
  // Import/Data status
  importComplete?: boolean
  selectedLocation?: string
  adjustments?: unknown[]
  audits?: unknown[]

  // Ask Section Configuration
  askInput?: string
  setAskInput?: (value: string) => void
  conversationHistory?: ConversationMessage[]
  onAddMessage?: (
    role: "user" | "assistant",
    content: string,
    actions?: ConversationMessage["actions"],
    question?: string
  ) => string
  onUpdateMessage?: (messageId: string, updates: Partial<ConversationMessage>) => void
  onMarkMessageTyping?: (messageId: string, isTyping: boolean) => void
  onMessageAction?: MessageActionHandler
  generateAskResponse?: (prompt: string) => string
  quickPrompts?: string[]

  // Mail Section Configuration
  mailTo?: string
  mailSubject?: string
  mailBody?: string
  emailTemplate?: {
    to: string
    subject: string
    body: string
  }
  onSendEmail?: (email: { to: string; subject: string; body: string }) => Promise<void>

  // Auto-expand behavior
  autoExpand?: boolean
  defaultSection?: "ask" | "mail" | null
}

interface RightRailContextValue {
  context: RightRailContextData | null
  setContext: (context: RightRailContextData | null) => void
}

const RightRailContext = React.createContext<RightRailContextValue | null>(null)

export function RightRailProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [context, setContext] = React.useState<RightRailContextData | null>(null)

  return (
    <RightRailContext.Provider value={{ context, setContext }}>
      {children}
    </RightRailContext.Provider>
  )
}

export function useRightRailContext() {
  const ctx = React.useContext(RightRailContext)
  if (!ctx) {
    throw new Error("useRightRailContext must be used within RightRailProvider")
  }
  return ctx
}
