/**
 * Mail Section
 * 
 * Email composition section for the RightRail.
 * Supports auto-fill with typewriter effect and countdown timer for auto-send.
 */

"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, Send, X, CheckCircle2 } from "lucide-react"

interface MailSectionProps {
  // Email content
  to?: string
  subject?: string
  body?: string
  // Auto-fill with typewriter
  autoFill?: boolean
  onAutoFillComplete?: () => void
  // Countdown timer
  showCountdown?: boolean
  countdownSeconds?: number
  onSend?: (email: { to: string; subject: string; body: string }) => Promise<void>
  onCancel?: () => void
  // Pre-filled email template
  emailTemplate?: {
    to: string
    subject: string
    body: string
  }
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

export function MailSection({
  to: initialTo = "",
  subject: initialSubject = "",
  body: initialBody = "",
  autoFill = false,
  onAutoFillComplete,
  showCountdown = false,
  countdownSeconds = 5,
  onSend,
  onCancel,
  emailTemplate,
}: MailSectionProps) {
  const [to, setTo] = React.useState(initialTo)
  const [subject, setSubject] = React.useState(initialSubject)
  const [body, setBody] = React.useState(initialBody)
  const [countdown, setCountdown] = React.useState(countdownSeconds)
  const [isSending, setIsSending] = React.useState(false)
  const [isSent, setIsSent] = React.useState(false)
  const [wasManuallySent, setWasManuallySent] = React.useState(false)
  const [countdownActive, setCountdownActive] = React.useState(false)

  // Use template if provided
  const emailTo = emailTemplate?.to || to
  const emailSubject = emailTemplate?.subject || subject
  const emailBody = emailTemplate?.body || body

  // Typewriter effect for body text
  const bodyTypewriter = useTypewriter(
    autoFill && emailBody ? emailBody : "",
    15
  )

  // Typewriter effect for subject
  const subjectTypewriter = useTypewriter(
    autoFill && emailSubject ? emailSubject : "",
    20
  )

  // Typewriter effect for to
  const toTypewriter = useTypewriter(
    autoFill && emailTo ? emailTo : "",
    30
  )

  // Update state when typewriter completes
  React.useEffect(() => {
    if (autoFill) {
      if (toTypewriter.isComplete && emailTo) {
        setTo(emailTo)
      }
      if (subjectTypewriter.isComplete && emailSubject) {
        setSubject(emailSubject)
      }
      if (bodyTypewriter.isComplete && emailBody) {
        setBody(emailBody)
        // Start countdown after all typewriters complete
        if (toTypewriter.isComplete && subjectTypewriter.isComplete && bodyTypewriter.isComplete) {
          if (onAutoFillComplete) {
            onAutoFillComplete()
          }
          // Start countdown if enabled and not manually sent
          if (showCountdown && !wasManuallySent && !isSent) {
            setCountdown(countdownSeconds)
            setCountdownActive(true)
          }
        }
      }
    } else {
      // If not auto-filling, set values immediately
      if (emailTo) setTo(emailTo)
      if (emailSubject) setSubject(emailSubject)
      if (emailBody) setBody(emailBody)
    }
  }, [
    autoFill,
    toTypewriter.isComplete,
    subjectTypewriter.isComplete,
    bodyTypewriter.isComplete,
    emailTo,
    emailSubject,
    emailBody,
    onAutoFillComplete,
    showCountdown,
    wasManuallySent,
    isSent,
    countdownSeconds,
  ])

  // Countdown timer
  React.useEffect(() => {
    if (!countdownActive || wasManuallySent || isSent) return

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [countdownActive, wasManuallySent, isSent])

  const handleSend = React.useCallback(async () => {
    if (isSending || isSent) return

    setIsSending(true)
    setCountdownActive(false)

    try {
      if (onSend) {
        await onSend({
          to: emailTo || to,
          subject: emailSubject || subject,
          body: emailBody || body,
        })
      }
      setIsSent(true)
    } catch (error) {
      console.error("Failed to send email:", error)
    } finally {
      setIsSending(false)
    }
  }, [isSending, isSent, onSend, emailTo, to, emailSubject, subject, emailBody, body])

  // Auto-send when countdown reaches 0
  React.useEffect(() => {
    if (countdown === 0 && countdownActive && !wasManuallySent && !isSent && !isSending) {
      handleSend()
    }
  }, [countdown, countdownActive, wasManuallySent, isSent, isSending, handleSend])

  const handleCancel = () => {
    setCountdownActive(false)
    if (onCancel) {
      onCancel()
    }
  }

  const handleManualSend = () => {
    setWasManuallySent(true)
    setCountdownActive(false)
    handleSend()
  }

  // Display values (use typewriter during auto-fill, otherwise use state)
  const displayTo = autoFill && !toTypewriter.isComplete ? toTypewriter.displayedText : (emailTo || to)
  const displaySubject = autoFill && !subjectTypewriter.isComplete ? subjectTypewriter.displayedText : (emailSubject || subject)
  const displayBody = autoFill && !bodyTypewriter.isComplete ? bodyTypewriter.displayedText : (emailBody || body)

  if (isSent) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center space-y-4">
        <CheckCircle2 className="h-12 w-12 text-green-500" />
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Email Sent</h3>
          <p className="text-sm text-muted-foreground">
            Your email has been successfully sent to {displayTo || "the recipient"}.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col space-y-4 h-full">
      <div className="flex items-center gap-2 pb-2 border-b">
        <Mail className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">Compose Email</h3>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto thin-scrollbar">
        <div className="space-y-2">
          <Label htmlFor="email-to" className="text-xs">
            To
          </Label>
          <Input
            id="email-to"
            type="email"
            placeholder="recipient@example.com"
            value={displayTo}
            onChange={(e) => {
              setTo(e.target.value)
              setWasManuallySent(true)
              setCountdownActive(false)
            }}
            className="text-sm"
          />
          {autoFill && !toTypewriter.isComplete && (
            <span className="animate-pulse inline-block w-0.5 h-4 align-middle ml-1 bg-primary">|</span>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email-subject" className="text-xs">
            Subject
          </Label>
          <Input
            id="email-subject"
            type="text"
            placeholder="Email subject"
            value={displaySubject}
            onChange={(e) => {
              setSubject(e.target.value)
              setWasManuallySent(true)
              setCountdownActive(false)
            }}
            className="text-sm"
          />
          {autoFill && !subjectTypewriter.isComplete && (
            <span className="animate-pulse inline-block w-0.5 h-4 align-middle ml-1 bg-primary">|</span>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="email-body" className="text-xs">
            Message
          </Label>
          <Textarea
            id="email-body"
            placeholder="Type your message here..."
            value={displayBody}
            onChange={(e) => {
              setBody(e.target.value)
              setWasManuallySent(true)
              setCountdownActive(false)
            }}
            className="min-h-[200px] text-sm resize-none"
          />
          {autoFill && !bodyTypewriter.isComplete && (
            <span className="animate-pulse inline-block w-0.5 h-4 align-middle ml-1 bg-primary">|</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2 border-t">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCancel}
          disabled={isSending || isSent}
          className="flex-1"
        >
          <X className="h-4 w-4 mr-2" />
          Cancel
        </Button>
        <Button
          size="sm"
          onClick={handleManualSend}
          disabled={isSending || isSent || !displayTo || !displaySubject || !displayBody}
          className="flex-1"
        >
          <Send className="h-4 w-4 mr-2" />
          Send
          {countdownActive && countdown > 0 && !wasManuallySent && !isSending && (
            <span className="ml-2 font-mono animate-pulse">({countdown})</span>
          )}
        </Button>
      </div>
    </div>
  )
}
