/**
 * Ask Section
 * 
 * AI-powered Q&A section for the RightRail.
 * Provides quick prompts and free-form question input.
 * Features typewriter effect for answers and follow-up prompts.
 */

"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sparkles, CheckCircle2, XCircle, Loader2, Mail, Zap, Check, Pencil } from "lucide-react"
import type {
  ConversationMessage,
  MessageActionHandler,
  MessageAction,
  MessageActionType,
} from "../types"

interface AskSectionProps {
  // Input state
  askInput: string
  setAskInput: (value: string) => void
  // Conversation history (new)
  conversationHistory?: ConversationMessage[]
  onAddMessage?: (role: "user" | "assistant", content: string, actions?: ConversationMessage["actions"], question?: string) => string
  onUpdateMessage?: (messageId: string, updates: Partial<ConversationMessage>) => void
  onMarkMessageTyping?: (messageId: string, isTyping: boolean) => void
  onMessageAction?: MessageActionHandler
  // Legacy props (for backward compatibility)
  askResponse?: string
  setAskResponse?: (value: string) => void
  askResponseRevealed?: number
  generateAskResponse: (prompt: string) => string
  // Custom quick prompts (optional - defaults to standard prompts)
  quickPrompts?: string[]
}

// Typewriter effect hook
function useTypewriter(text: string, speed: number = 20) {
  const [displayedText, setDisplayedText] = React.useState("")
  const [isComplete, setIsComplete] = React.useState(false)

  React.useEffect(() => {
    if (!text) {
      setDisplayedText("")
      setIsComplete(false)
      return
    }

    setDisplayedText("")
    setIsComplete(false)
    let currentIndex = 0

    const interval = setInterval(() => {
      if (currentIndex < text.length) {
        setDisplayedText(text.slice(0, currentIndex + 1))
        currentIndex++
      } else {
        setIsComplete(true)
        clearInterval(interval)
      }
    }, speed)

    return () => clearInterval(interval)
  }, [text, speed])

  return { displayedText, isComplete }
}

// User Message Component
const UserMessage = React.memo(function UserMessage({
  message,
  canEdit = false,
  onEdit,
}: {
  message: ConversationMessage
  canEdit?: boolean
  onEdit?: (message: ConversationMessage) => void
}) {
  const formatTime = React.useCallback((date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }, [])

  return (
    <div className="flex justify-end mb-3">
      <div className="max-w-[85%] sm:max-w-[80%] rounded-lg bg-primary text-primary-foreground px-3 py-2.5 shadow-sm">
        <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </p>
        {message.timestamp && (
          <p className="text-[10px] sm:text-xs mt-1.5 text-primary-foreground/70">
            {formatTime(message.timestamp)}
          </p>
        )}
        {canEdit && onEdit && (
          <div className="mt-1.5 flex justify-end">
            <button
              type="button"
              onClick={() => onEdit(message)}
              className="inline-flex items-center gap-1 text-[10px] sm:text-xs text-primary-foreground/80 hover:text-primary-foreground underline underline-offset-2"
              aria-label="Edit previous prompt"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </button>
          </div>
        )}
      </div>
    </div>
  )
})

// Action Button Component
const ActionButton = React.memo(function ActionButton({
  action,
  messageId,
  onActionClick,
  onUpdateStatus,
}: {
  action: MessageAction
  messageId: string
  onActionClick?: MessageActionHandler
  onUpdateStatus?: (messageId: string, actionId: string, status: MessageAction["status"]) => void
}) {
  const [localStatus, setLocalStatus] = React.useState<MessageAction["status"]>(action.status)
  
  // Sync with prop changes
  React.useEffect(() => {
    setLocalStatus(action.status)
  }, [action.status])

  const handleClick = async () => {
    if (action.disabled || localStatus === "loading" || localStatus === "completed") {
      return
    }

    // Update to loading state
    const newStatus: MessageAction["status"] = "loading"
    setLocalStatus(newStatus)
    if (onUpdateStatus) {
      onUpdateStatus(messageId, action.id, newStatus)
    }

    try {
      // Call action handler - pass action.action in metadata so handler can read it
      if (onActionClick) {
        const metadataWithAction = {
          ...action.metadata,
          action: action.action, // Include action.action in metadata for handler to read
        }
        await onActionClick(messageId, action.id, action.type, metadataWithAction)
      }

      // Check if this is a notification action that should skip "completed" state
      // Check action.action directly (not metadata) since that's where the value is stored
      const isNotificationAction = action.type === "custom" && 
                                   (action.action === "notify_supervisor_yes" || 
                                    action.action === "notify_supervisor_no")
      
      // Skip "completed" state for notification actions (buttons are removed instead)
      if (!isNotificationAction) {
        // Update to completed state
        const completedStatus: MessageAction["status"] = "completed"
        setLocalStatus(completedStatus)
        if (onUpdateStatus) {
          onUpdateStatus(messageId, action.id, completedStatus)
        }
      }
    } catch (error) {
      // Update to failed state
      const failedStatus: MessageAction["status"] = "failed"
      setLocalStatus(failedStatus)
      if (onUpdateStatus) {
        onUpdateStatus(messageId, action.id, failedStatus)
      }
      
      // Log error for debugging
      console.error("Action execution failed:", error)
    }
  }

  const getButtonIcon = () => {
    if (localStatus === "loading") {
      return <Loader2 className="h-3 w-3 animate-spin" />
    }
    if (localStatus === "completed") {
      return <CheckCircle2 className="h-3 w-3" />
    }
    if (localStatus === "failed") {
      return <XCircle className="h-3 w-3" />
    }
    
    // Default icons based on action type
    if (action.type === "email") {
      return <Mail className="h-3 w-3" />
    }
    if (action.type === "automate") {
      return <Zap className="h-3 w-3" />
    }
    if (action.type === "acknowledge") {
      return <Check className="h-3 w-3" />
    }
    return null
  }

  const getButtonVariant = (): "default" | "outline" | "secondary" => {
    if (localStatus === "completed") {
      return "secondary"
    }
    if (localStatus === "failed") {
      return "outline"
    }
    return "default"
  }

  const isDisabled = action.disabled || localStatus === "loading" || localStatus === "completed"

  return (
    <Button
      size="sm"
      variant={getButtonVariant()}
      className={`text-xs sm:text-sm h-7 sm:h-8 px-2.5 sm:px-3 gap-1.5 transition-all duration-200 ${
        localStatus === "completed" 
          ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30 border border-green-200 dark:border-green-800" 
          : localStatus === "failed"
          ? "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 border border-red-200 dark:border-red-800"
          : "hover:scale-[1.02] active:scale-[0.98]"
      }`}
      onClick={handleClick}
      disabled={isDisabled}
      aria-label={`${action.label} - ${localStatus === "loading" ? "Processing" : localStatus === "completed" ? "Completed" : localStatus === "failed" ? "Failed" : "Ready"}`}
    >
      {getButtonIcon()}
      <span className="whitespace-nowrap">
        {localStatus === "loading" 
          ? "Processing..." 
          : localStatus === "completed"
          ? "Done"
          : localStatus === "failed"
          ? "Retry"
          : action.label}
      </span>
    </Button>
  )
})

// Notification Prompt Component
const NotificationPrompt = React.memo(function NotificationPrompt({
  messageId,
  onNotify,
  onDismiss,
}: {
  messageId: string
  onNotify: () => void
  onDismiss: () => void
}) {
  return (
    <div className="pt-3 border-t border-primary/20 dark:border-primary/30 mt-3">
      <p className="text-xs sm:text-sm text-muted-foreground mb-2.5 font-medium">
        Would you like to notify the shift supervisor(s)?
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          className="text-xs sm:text-sm h-7 sm:h-8 px-3 sm:px-4 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          onClick={onNotify}
          aria-label="Yes, notify shift supervisor"
        >
          Yes, Notify
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="text-xs sm:text-sm h-7 sm:h-8 px-3 sm:px-4 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          onClick={onDismiss}
          aria-label="No, dismiss notification prompt"
        >
          No, Thanks
        </Button>
      </div>
    </div>
  )
})

// Assistant Message Component with Typewriter
function AssistantMessage({ 
  message, 
  isTyping,
  onTypingComplete,
  onMessageAction,
  onUpdateActionStatus,
  onShowNotificationPrompt,
  onDismissNotificationPrompt,
}: { 
  message: ConversationMessage
  isTyping?: boolean
  onTypingComplete?: () => void
  onMessageAction?: MessageActionHandler
  onUpdateActionStatus?: (messageId: string, actionId: string, status: MessageAction["status"]) => void
  onShowNotificationPrompt?: (messageId: string) => void
  onDismissNotificationPrompt?: (messageId: string) => void
}) {
  // Only use typewriter if message is actively typing
  const typewriterResult = useTypewriter(
    isTyping ? message.content : "", 
    15
  )
  
  // If not typing, show full content immediately
  const displayedText = isTyping ? typewriterResult.displayedText : message.content
  const isComplete = isTyping ? typewriterResult.isComplete : true

  React.useEffect(() => {
    if (isComplete && isTyping && onTypingComplete) {
      onTypingComplete()
    }
  }, [isComplete, isTyping, onTypingComplete])

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const displayText = isTyping ? displayedText : message.content
  const showCursor = isTyping && !isComplete

  // Only show action buttons when message is complete (not typing)
  const showActions = !isTyping && message.actions && message.actions.length > 0
  
  // Check if message should show notification prompt
  const shouldShowNotificationPrompt = React.useMemo(() => {
    if (isTyping) return false
    const lowerContent = message.content.toLowerCase()
    return lowerContent.includes("operator") || 
           lowerContent.includes("audit activity") ||
           lowerContent.includes("ats")
  }, [message.content, isTyping])

  // Track notification prompt state per message
  const [showNotificationPrompt, setShowNotificationPrompt] = React.useState(false)

  // Show notification prompt when message completes typing
  React.useEffect(() => {
    if (!isTyping && shouldShowNotificationPrompt && !message.acknowledged) {
      setShowNotificationPrompt(true)
      if (onShowNotificationPrompt) {
        onShowNotificationPrompt(message.id)
      }
    }
  }, [isTyping, shouldShowNotificationPrompt, message.acknowledged, message.id, onShowNotificationPrompt])

  const handleNotifyClick = () => {
    setShowNotificationPrompt(false)
    // Trigger the email action if it exists
    const emailAction = message.actions?.find(a => a.type === "email")
    if (emailAction && onMessageAction) {
      onMessageAction(message.id, emailAction.id, emailAction.type, emailAction.metadata)
    }
  }

  const handleDismissPrompt = () => {
    setShowNotificationPrompt(false)
    if (onDismissNotificationPrompt) {
      onDismissNotificationPrompt(message.id)
    }
  }

  return (
    <div className="flex justify-start mb-3">
      <div className="max-w-[85%] sm:max-w-[80%] rounded-lg border bg-primary/5 dark:bg-primary/10 border-primary/20 dark:border-primary/30 p-3 shadow-sm">
        <div className="flex items-center gap-2 pb-2.5 border-b border-primary/20 dark:border-primary/30">
          <Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-primary flex-shrink-0" />
          <p className="text-xs sm:text-sm font-semibold text-foreground">BluePilot</p>
        </div>
        <div className="space-y-2 pt-2">
          <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words">
            {displayText}
            {showCursor && <span className="animate-pulse inline-block w-0.5 h-4 align-middle ml-0.5 bg-primary">|</span>}
          </p>
        </div>

        {/* Action buttons */}
        {showActions && message.actions && (
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-primary/20 dark:border-primary/30">
            {message.actions.map((action) => (
              <ActionButton
                key={action.id}
                action={action}
                messageId={message.id}
                onActionClick={onMessageAction}
                onUpdateStatus={onUpdateActionStatus}
              />
            ))}
          </div>
        )}

        {message.timestamp && (
          <p className="text-[10px] sm:text-xs mt-2.5 text-muted-foreground">
            {formatTime(message.timestamp)}
          </p>
        )}
      </div>
    </div>
  )
}

export function AskSection({
  askInput,
  setAskInput,
  conversationHistory = [],
  onAddMessage,
  onUpdateMessage,
  onMarkMessageTyping,
  onMessageAction,
  // Legacy props
  askResponse = "",
  setAskResponse,
  askResponseRevealed = 0,
  generateAskResponse,
  quickPrompts,
}: AskSectionProps) {
  const conversationRef = React.useRef<HTMLDivElement>(null)
  const askResponseRef = React.useRef<HTMLDivElement>(null)
  const [showNotificationPrompt, setShowNotificationPrompt] = React.useState(false)
  const [showConfirmation, setShowConfirmation] = React.useState(false)
  const [lastQuestion, setLastQuestion] = React.useState("")
  const [lastAnswer, setLastAnswer] = React.useState("")
  const [editingMessageId, setEditingMessageId] = React.useState<string | null>(null)
  const [editingPrompt, setEditingPrompt] = React.useState("")
  
  // Auto-scroll state management
  const [shouldAutoScroll, setShouldAutoScroll] = React.useState(true)
  const [userScrollPosition, setUserScrollPosition] = React.useState(0)
  
  // Performance: Memoize conversation history to prevent unnecessary re-renders
  const memoizedConversationHistory = React.useMemo(() => conversationHistory, [conversationHistory])
  
  // Performance: Limit conversation history display (keep last 50 messages)
  const displayedConversationHistory = React.useMemo(() => {
    const maxMessages = 50
    if (memoizedConversationHistory.length <= maxMessages) {
      return memoizedConversationHistory
    }
    return memoizedConversationHistory.slice(-maxMessages)
  }, [memoizedConversationHistory])

  // Determine if using new conversation-based approach
  const useConversationMode = conversationHistory.length > 0 || !!onAddMessage
  const latestUserMessageId = React.useMemo(() => {
    for (let i = conversationHistory.length - 1; i >= 0; i--) {
      if (conversationHistory[i]?.role === "user") {
        return conversationHistory[i].id
      }
    }
    return null
  }, [conversationHistory])

  const buildDwellContextActions = React.useCallback((prompt: string, response: string): MessageAction[] => {
    const lowerPrompt = prompt.toLowerCase()
    const lowerResponse = response.toLowerCase()
    const isGenericDocsIntent =
      lowerPrompt.includes("what is") ||
      lowerPrompt.includes("define") ||
      lowerPrompt.includes("meaning") ||
      lowerPrompt.includes("gist") ||
      lowerPrompt.includes("summary") ||
      lowerPrompt.includes("business requirement") ||
      lowerPrompt.includes("documentation") ||
      lowerPrompt.includes("export_description") ||
      lowerPrompt.includes("brand") ||
      lowerPrompt.includes("code") ||
      lowerPrompt.includes("event") ||
      lowerPrompt.includes("type")

    if (isGenericDocsIntent) {
      return [
        {
          id: `s1-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: "Ask: BRD Gist",
          type: "custom",
          action: "ask_suggested_prompt",
          status: "pending",
          metadata: { prompt: "What is the gist of the Business Requirement?" },
        },
        {
          id: `s2-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: "Ask: Implementation Coverage",
          type: "custom",
          action: "ask_suggested_prompt",
          status: "pending",
          metadata: { prompt: "How much of the Business Requirement features are implemented so far?" },
        },
        {
          id: `s3-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label: "Ask: Explain CMI",
          type: "custom",
          action: "ask_suggested_prompt",
          status: "pending",
          metadata: { prompt: "What is CMI under Brand?" },
        },
      ]
    }

    const includesInterventionIntent =
      lowerPrompt.includes("intervention") ||
      lowerPrompt.includes("action") ||
      lowerPrompt.includes("fix") ||
      lowerResponse.includes("intervention")
    const includeOpsNotify =
      lowerPrompt.includes("critical") ||
      lowerPrompt.includes("wall of shame") ||
      lowerPrompt.includes("structural deviations top 10") ||
      lowerPrompt.includes("deviation") ||
      lowerPrompt.includes("risk") ||
      lowerResponse.includes("critical") ||
      lowerResponse.includes("deviation") ||
      lowerResponse.includes("high risk")
    const includeRca =
      lowerPrompt.includes("rca") ||
      lowerPrompt.includes("root cause") ||
      lowerPrompt.includes("weekday") ||
      lowerPrompt.includes("monthly") ||
      lowerResponse.includes("root cause")

    const actions: MessageAction[] = []

    // Put the most context-relevant next step first.
    if (includeOpsNotify) {
      actions.push({
        id: `notify-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: "Escalate to Ops Lead",
        type: "custom",
        action: "notify_ops_lead",
        status: "pending",
      })
    }

    actions.push({
      id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: includeRca ? "Open RCA Breakdown" : includesInterventionIntent ? "Draft Intervention Plan" : "Create Action Plan",
      type: "custom",
      action: includeRca ? "open_rca_panel" : "create_intervention_plan",
      status: "pending",
    })

    actions.push({
      id: `ack-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: "Acknowledge Insight",
      type: "acknowledge",
      action: "acknowledge_insight",
      status: "pending",
    })

    return actions
  }, [])

  // Use typewriter effect for the response (legacy mode)
  const { displayedText, isComplete } = useTypewriter(askResponse, 15)

  // Check if answer should trigger notification prompt
  React.useEffect(() => {
    if (isComplete && askResponse) {
      // Check if the response indicates operational escalation.
      const lower = askResponse.toLowerCase()
      const shouldShowPrompt =
        lower.includes("critical") ||
        lower.includes("deviation") ||
        lower.includes("wall of shame") ||
        lower.includes("structural deviations top 10")
      if (shouldShowPrompt) {
        setShowNotificationPrompt(true)
      }
    }
  }, [isComplete, askResponse])

  const handlePromptSelect = (prompt: string) => {
    if (!prompt) return
    setLastQuestion(prompt)
    
    if (useConversationMode && onAddMessage) {
      // New conversation mode
      onAddMessage("user", prompt)
      const response = generateAskResponse(prompt)
      const assistantActions = buildDwellContextActions(prompt, response)
      const assistantMessageId = onAddMessage("assistant", response, assistantActions, prompt)
      setLastAnswer(response)
      setAskInput("")
      setShowNotificationPrompt(false)
      
      // Enable auto-scroll when new message is added
      setShouldAutoScroll(true)
      
      // Mark typing as complete after typewriter effect
      if (onMarkMessageTyping) {
        const typingDuration = response.length * 15 // Approximate typing time
        setTimeout(() => {
          onMarkMessageTyping(assistantMessageId, false)
        }, typingDuration)
      }
    } else {
      // Legacy mode
      const response = generateAskResponse(prompt)
      if (setAskResponse) {
        setAskResponse(response)
      }
      setLastAnswer(response)
      setAskInput("")
      setShowNotificationPrompt(false)
    }
  }

  const handleAskSubmit = () => {
    if (!askInput.trim()) return
    setLastQuestion(askInput)
    
    if (useConversationMode && onAddMessage) {
      // New conversation mode
      onAddMessage("user", askInput)
      const response = generateAskResponse(askInput)
      const assistantActions = buildDwellContextActions(askInput, response)
      const assistantMessageId = onAddMessage("assistant", response, assistantActions, askInput)
      setLastAnswer(response)
      setAskInput("")
      setShowNotificationPrompt(false)
      
      // Enable auto-scroll when new message is added
      setShouldAutoScroll(true)
      
      // Mark typing as complete after typewriter effect
      if (onMarkMessageTyping) {
        const typingDuration = response.length * 15 // Approximate typing time
        setTimeout(() => {
          onMarkMessageTyping(assistantMessageId, false)
        }, typingDuration)
      }
    } else {
      // Legacy mode
      const response = generateAskResponse(askInput)
      if (setAskResponse) {
        setAskResponse(response)
      }
      setLastAnswer(response)
      setAskInput("")
      setShowNotificationPrompt(false)
    }
  }

  const handleEditPromptStart = React.useCallback((message: ConversationMessage) => {
    setEditingMessageId(message.id)
    setEditingPrompt(message.content)
  }, [])

  const handleEditPromptSubmit = React.useCallback(() => {
    if (!editingMessageId || !onUpdateMessage || !onMarkMessageTyping) return
    const nextPrompt = editingPrompt.trim()
    if (!nextPrompt) return

    const editedIdx = conversationHistory.findIndex((m) => m.id === editingMessageId)
    if (editedIdx < 0) return

    onUpdateMessage(editingMessageId, { content: nextPrompt, timestamp: new Date() })

    const followingAssistant = conversationHistory
      .slice(editedIdx + 1)
      .find((m) => m.role === "assistant")
    if (followingAssistant) {
      const regenerated = generateAskResponse(nextPrompt)
      const regeneratedActions = buildDwellContextActions(nextPrompt, regenerated)
      onUpdateMessage(followingAssistant.id, {
        content: regenerated,
        actions: regeneratedActions,
        isTyping: true,
        timestamp: new Date(),
      })
      const typingDuration = regenerated.length * 15
      window.setTimeout(() => {
        onMarkMessageTyping(followingAssistant.id, false)
      }, typingDuration)
    }

    setLastQuestion(nextPrompt)
    setEditingMessageId(null)
    setEditingPrompt("")
    setShouldAutoScroll(true)
  }, [
    buildDwellContextActions,
    conversationHistory,
    editingMessageId,
    editingPrompt,
    generateAskResponse,
    onMarkMessageTyping,
    onUpdateMessage,
  ])

  const handleNotifySupervisor = () => {
    setShowNotificationPrompt(false)
    setShowConfirmation(true)
  }

  const handleConfirmNotification = () => {
    setShowConfirmation(false)
    // Here you would typically send the notification
    // For now, we'll just close the dialog
  }

  // Auto-scroll logic for conversation mode
  const scrollToBottom = React.useCallback((smooth = false) => {
    if (conversationRef.current) {
      const container = conversationRef.current
      if (smooth) {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: 'smooth'
        })
      } else {
        container.scrollTop = container.scrollHeight
      }
    }
  }, [])

  // Detect if user is near bottom of scroll (within 50px)
  const isNearBottom = React.useCallback(() => {
    if (!conversationRef.current) return true
    const container = conversationRef.current
    const threshold = 50
    return container.scrollHeight - container.scrollTop - container.clientHeight < threshold
  }, [])

  // Handle scroll events to detect user interaction (debounced for performance)
  const handleScroll = React.useCallback(() => {
    if (!conversationRef.current) return
    const container = conversationRef.current
    setUserScrollPosition(container.scrollTop)
    
    // Update shouldAutoScroll based on scroll position
    if (isNearBottom()) {
      setShouldAutoScroll(true)
    } else {
      setShouldAutoScroll(false)
    }
  }, [isNearBottom])
  
  // Debounce scroll handler for better performance
  const debouncedHandleScroll = React.useMemo(() => {
    let timeoutId: NodeJS.Timeout | null = null
    return () => {
      if (timeoutId) clearTimeout(timeoutId)
      timeoutId = setTimeout(() => {
        handleScroll()
      }, 100) // Debounce by 100ms
    }
  }, [handleScroll])

  // Auto-scroll when new messages are added (if user is near bottom) - optimized
  React.useEffect(() => {
    if (useConversationMode && shouldAutoScroll && displayedConversationHistory.length > 0) {
      // Use requestAnimationFrame for smoother scrolling
      requestAnimationFrame(() => {
        scrollToBottom(false)
      })
    }
  }, [displayedConversationHistory.length, shouldAutoScroll, useConversationMode, scrollToBottom])

  // Auto-scroll during typewriter effect (if user is near bottom) - optimized
  React.useEffect(() => {
    if (useConversationMode && shouldAutoScroll) {
      const latestMessage = displayedConversationHistory[displayedConversationHistory.length - 1]
      if (latestMessage && latestMessage.isTyping) {
        // Throttle scroll updates during typing
        const scrollInterval = setInterval(() => {
          if (conversationRef.current && isNearBottom()) {
            scrollToBottom(false)
          }
        }, 100) // Update every 100ms during typing
        
        return () => clearInterval(scrollInterval)
      }
    }
  }, [displayedConversationHistory, shouldAutoScroll, useConversationMode, scrollToBottom, isNearBottom])

  // Legacy auto-scroll for single response mode
  React.useEffect(() => {
    if (!useConversationMode && askResponseRef.current && displayedText) {
      askResponseRef.current.scrollTop = askResponseRef.current.scrollHeight
    }
  }, [displayedText, useConversationMode])

  // Default quick prompts (used if custom prompts not provided)
  const defaultPrompts = [
    "Which depot has the highest critical deviation rate and why?",
    "What is the top root-cause pattern by weekday and month for this depot?",
    "What immediate interventions should reduce critical dwell events next week?"
  ]
  
  const prompts = quickPrompts || defaultPrompts

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full space-y-3">
      {/* Scrollable content wrapper - matches MailSection pattern */}
      <div 
        ref={useConversationMode ? conversationRef : askResponseRef}
        onScroll={useConversationMode ? debouncedHandleScroll : undefined}
        className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden scroll-smooth min-h-0 [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar]:block [&::-webkit-scrollbar-thumb]:bg-primary/40 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-transparent [&::-webkit-scrollbar-thumb]:bg-clip-padding [&::-webkit-scrollbar-thumb]:hover:bg-primary/60 [&::-webkit-scrollbar-track]:bg-primary/5 [&::-webkit-scrollbar-track]:rounded-full"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(0, 0, 0, 0.4) rgba(0, 0, 0, 0.1)' }}
      >
        {/* Conversation History Display (New Mode) */}
        {useConversationMode && conversationHistory.length > 0 && (
          <div className="rounded-lg border bg-primary/5 dark:bg-primary/10 border-primary/20 dark:border-primary/30 pt-3 sm:pt-4 px-3 sm:px-4 pb-0 mb-3 sm:mb-4">
            <div className="space-y-1 pb-4 sm:pb-6">
              {displayedConversationHistory.map((message) => {
                if (message.role === "user") {
                  return (
                    <UserMessage
                      key={message.id}
                      message={message}
                      canEdit={message.id === latestUserMessageId}
                      onEdit={handleEditPromptStart}
                    />
                  )
                } else {
                  return (
                    <AssistantMessage
                      key={message.id}
                      message={message}
                      isTyping={message.isTyping}
                      onTypingComplete={() => {
                        if (onMarkMessageTyping) {
                          onMarkMessageTyping(message.id, false)
                        }
                      }}
                      onMessageAction={onMessageAction}
                      onUpdateActionStatus={(messageId, actionId, status) => {
                        // Update action status in message
                        if (onUpdateMessage) {
                          onUpdateMessage(messageId, {
                            actions: message.actions?.map(a =>
                              a.id === actionId ? { ...a, status } : a
                            )
                          })
                        }
                      }}
                      onShowNotificationPrompt={(messageId) => {
                        // Track that notification prompt was shown
                        console.log("Notification prompt shown for message:", messageId)
                      }}
                      onDismissNotificationPrompt={(messageId) => {
                        // Track that notification prompt was dismissed
                        console.log("Notification prompt dismissed for message:", messageId)
                      }}
                    />
                  )
                }
              })}
            </div>
          </div>
        )}

        {/* Legacy Response Display */}
        {!useConversationMode && askResponse && (
          <div className="rounded-lg border bg-primary/5 border-primary/20 p-3 mb-3 sm:mb-4 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-primary/20">
              <Sparkles className="h-4 w-4 text-primary" />
              <p className="text-xs font-semibold text-foreground">BluePilot</p>
            </div>
            <div className="space-y-2">
              <p className="text-xs leading-relaxed whitespace-pre-wrap">
                {displayedText}
                {!isComplete && <span className="animate-pulse">|</span>}
              </p>
            </div>

            {/* Follow-up questions */}
            {isComplete && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-primary/20">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() => handlePromptSelect("Is this a people problem or a process problem?")}
                >
                  People or Process?
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() => handlePromptSelect("Is there evidence of ghost picking at this location?")}
                >
                  Ghost Picking?
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom composer area (Cursor-style): quick prompts + ask input */}
      <div className="space-y-3 flex-shrink-0 border-t pt-3 bg-background">
        <div className="space-y-2">
          <label className="text-xs font-medium">Quick Prompts</label>
          <select
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            value=""
            onChange={(e) => handlePromptSelect(e.target.value)}
          >
            <option value="">Select a prompt...</option>
            {prompts.map((prompt) => (
              <option key={prompt} value={prompt}>{prompt}</option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium">Ask BluePilot™ AI</label>
          <div className="flex gap-2 items-end">
            <Textarea
              placeholder="What would you like to know about this location?"
              value={askInput}
              onChange={(e) => setAskInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && askInput.trim()) {
                  e.preventDefault()
                  handleAskSubmit()
                }
              }}
              className="flex-1 text-xs sm:text-sm resize min-h-[60px] sm:min-h-[64px] max-h-[200px] rounded-md"
              rows={2}
              style={{ resize: 'both' }}
              aria-label="Ask AI question input"
            />
            <Button
              size="sm"
              onClick={handleAskSubmit}
              className="h-[36px] sm:h-[40px] px-3 sm:px-4 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              disabled={!askInput.trim()}
              aria-label="Submit question"
            >
              Ask
            </Button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Confirm Notification</DialogTitle>
            <DialogDescription>
              Review the summary before sending notification to shift supervisor(s).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <p className="text-sm font-medium mb-1">Question:</p>
              <p className="text-sm text-muted-foreground">{lastQuestion}</p>
            </div>
            <div>
              <p className="text-sm font-medium mb-1">Summary:</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{lastAnswer}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmation(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmNotification}>
              Send Notification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(editingMessageId)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingMessageId(null)
            setEditingPrompt("")
          }
        }}
      >
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Edit Previous Prompt</DialogTitle>
            <DialogDescription>
              Update your latest prompt and regenerate the response.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Textarea
              value={editingPrompt}
              onChange={(e) => setEditingPrompt(e.target.value)}
              className="min-h-[120px]"
              placeholder="Edit your question..."
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditingMessageId(null)
                setEditingPrompt("")
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleEditPromptSubmit} disabled={!editingPrompt.trim()}>
              Save & Regenerate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AskSection
