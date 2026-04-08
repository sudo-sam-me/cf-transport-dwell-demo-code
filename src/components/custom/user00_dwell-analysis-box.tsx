"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  ChevronDownIcon,
  ChevronUpIcon,
  RefreshCwIcon,
  SparklesIcon,
} from "lucide-react"

interface User00DwellAnalysisBoxProps {
  className?: string
}

interface ExecutiveSummaryPayload {
  overviewLabel: string
  overviewParagraph: string[]
  insightLabel: string
  insightBullets: string[]
}

const FALLBACK_ANALYSIS_PARAGRAPHS = [
  "Transport dwell performance is a network-wide issue during this period, with nearly half of all trips showing a critical deviation and the rate trending slightly worse over time.",
  "The problem is structural rather than isolated, because a large share of depots were repeatedly off-target across multiple months and the issue appears consistently across most weekdays.",
  "The main pressure points are live operations, especially Live Load (LLD) and Live Unload (LOD), which account for most of the major deviations.",
]

const FALLBACK_ANALYSIS_TEXT = FALLBACK_ANALYSIS_PARAGRAPHS.join("\n\n")

/** Short delay after load before the pill badge appears. */
const BADGE_APPEAR_DELAY_MS = 900
/** Badge shows “Analyzing data” for 7s. */
const ANALYZING_PHASE_MS = 7000
/** Then a 6s pause (still “Analyzing data”, muted) before “Analysis complete”. */
const PAUSE_PHASE_MS = 6000
const TYPE_INTERVAL_MS = 18

type AnalysisStatus = "hidden" | "analyzing" | "paused" | "complete"

export function User00DwellAnalysisBox({
  className,
}: User00DwellAnalysisBoxProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [isVisible, setIsVisible] = React.useState(false)
  const [status, setStatus] = React.useState<AnalysisStatus>("hidden")
  const [execSummary, setExecSummary] = React.useState<ExecutiveSummaryPayload | null>(null)
  const [analysisText, setAnalysisText] = React.useState<string>(FALLBACK_ANALYSIS_TEXT)
  const [analysisTextReady, setAnalysisTextReady] = React.useState(false)
  const [typingStarted, setTypingStarted] = React.useState(false)
  const [typedLength, setTypedLength] = React.useState(0)
  const [hasExpandedOnce, setHasExpandedOnce] = React.useState(false)
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const timersRef = React.useRef<number[]>([])

  const clearTimers = React.useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer))
    timersRef.current = []
  }, [])

  const runAnalysisRefresh = React.useCallback(async () => {
    clearTimers()
    setIsOpen(false)
    setTypingStarted(false)
    setTypedLength(0)
    setAnalysisTextReady(false)
    setExecSummary(null)
    setAnalysisText(FALLBACK_ANALYSIS_TEXT)
    setIsRefreshing(true)
    setStatus("hidden")

    timersRef.current.push(
      window.setTimeout(() => setStatus("analyzing"), BADGE_APPEAR_DELAY_MS)
    )
    timersRef.current.push(
      window.setTimeout(
        () => setStatus("paused"),
        BADGE_APPEAR_DELAY_MS + ANALYZING_PHASE_MS
      )
    )
    timersRef.current.push(
      window.setTimeout(
        () => setStatus("complete"),
        BADGE_APPEAR_DELAY_MS + ANALYZING_PHASE_MS + PAUSE_PHASE_MS
      )
    )

    try {
      const res = await fetch(`/data/executive-summary-metrics.json?cb=${Date.now()}`, {
        cache: "no-store",
      })
      const json = (await res.json()) as ExecutiveSummaryPayload
      if (
        json?.overviewParagraph?.length === 4 &&
        json?.insightBullets?.length === 5
      ) {
        setExecSummary(json)
      } else {
        setExecSummary(null)
      }
    } catch {
      setExecSummary(null)
    } finally {
      setAnalysisTextReady(true)
      setIsRefreshing(false)
    }
  }, [clearTimers])

  React.useEffect(() => {
    const visibleTimer = window.setTimeout(() => setIsVisible(true), 120)
    runAnalysisRefresh()
    return () => {
      window.clearTimeout(visibleTimer)
      clearTimers()
    }
  }, [clearTimers, runAnalysisRefresh])

  React.useEffect(() => {
    if (execSummary) return
    if (status !== "complete" || !analysisTextReady || !isOpen || typingStarted) return
    setTypingStarted(true)
  }, [status, analysisTextReady, isOpen, typingStarted, execSummary])

  React.useEffect(() => {
    if (execSummary) return
    if (!typingStarted) return
    if (typedLength >= analysisText.length) return

    const typeTimer = window.setInterval(() => {
      setTypedLength((current) => {
        const next = current + 1
        if (next >= analysisText.length) {
          window.clearInterval(typeTimer)
          return analysisText.length
        }
        return next
      })
    }, TYPE_INTERVAL_MS)

    return () => window.clearInterval(typeTimer)
  }, [typingStarted, typedLength, analysisText, execSummary])

  const handleOpenChange = (open: boolean) => {
    if (open && status !== "complete") return
    setIsOpen(open)
    if (open) {
      setHasExpandedOnce(true)
      if (!execSummary && !typingStarted) {
        setTypingStarted(true)
      }
    }
  }

  const displayedText = analysisText.slice(0, typedLength)
  const displayedParagraphs = displayedText ? displayedText.split("\n\n") : []
  const isTypingComplete = typingStarted && typedLength >= analysisText.length

  return (
    <Collapsible open={isOpen} onOpenChange={handleOpenChange}>
      <Card
        className={cn(
          "gap-0 overflow-hidden border-primary/15 bg-gradient-to-br from-card via-card to-primary/5 py-0 shadow-sm transition-all duration-700",
          isVisible
            ? "translate-y-0 opacity-100"
            : "translate-y-4 opacity-0",
          className
        )}
      >
        <CardHeader className="flex flex-row flex-wrap items-stretch gap-0 p-0 px-0">
          <CollapsibleTrigger asChild className="min-h-11 flex-1 min-w-0 sm:min-h-12">
            <button
              type="button"
              className={cn(
                "flex min-h-11 w-full min-w-0 items-center justify-between gap-2 px-4 py-2 text-left transition-colors sm:min-h-12 sm:px-5 sm:py-2.5",
                "hover:bg-primary/5"
              )}
            >
              <div className="flex min-h-0 min-w-0 flex-1 items-center">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <CardTitle className="text-base font-semibold leading-none sm:text-lg shrink-0">
                    BluePilot
                    <span className="text-[0.55em] font-normal align-super leading-none">
                      ™
                    </span>{" "}
                    Transportation
                  </CardTitle>
                  {status !== "hidden" && (
                    <div
                      className={cn(
                        "inline-flex max-w-full items-center gap-1 rounded-full border border-primary/20 bg-primary/8 px-2 py-0.5 text-xs font-medium text-primary",
                        status === "paused" && "opacity-70",
                        status === "complete" &&
                          !isOpen &&
                          !hasExpandedOnce &&
                          "animate-pulse"
                      )}
                    >
                      <SparklesIcon className="size-3 shrink-0" aria-hidden />
                      <span className="truncate">
                        {status === "complete"
                          ? "Analysis complete"
                          : "Analyzing data"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="shrink-0 text-muted-foreground">
                {isOpen ? (
                  <ChevronUpIcon className="size-4" aria-hidden />
                ) : (
                  <ChevronDownIcon className="size-4" aria-hidden />
                )}
              </div>
            </button>
          </CollapsibleTrigger>
          <div className="flex min-h-11 shrink-0 items-center border-border/60 border-t sm:min-h-12 sm:border-t-0 sm:border-l">
            <button
              type="button"
              onClick={() => {
                void runAnalysisRefresh()
              }}
              disabled={isRefreshing}
              className={cn(
                "inline-flex h-full min-h-11 w-full items-center justify-center px-4 py-2 transition-colors sm:min-h-12 sm:px-4",
                "hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
              )}
              aria-label="Refresh BluePilot analysis"
              title="Refresh analysis"
            >
              <RefreshCwIcon
                className={cn("size-4", isRefreshing && "animate-spin")}
                aria-hidden
              />
            </button>
          </div>
        </CardHeader>
        <CollapsibleContent className="data-[state=open]:animate-in data-[state=open]:slide-in-from-top-2 data-[state=open]:fade-in-0 data-[state=open]:duration-300">
          <CardContent className="space-y-3 px-4 pb-4 pt-1.5 sm:px-5">
            {execSummary && status === "complete" ? (
              <div className="space-y-6 text-sm leading-relaxed text-foreground/90 sm:text-[15px]">
                <section className="space-y-2">
                  <p className="font-semibold text-foreground">
                    {execSummary.overviewLabel}
                  </p>
                  <div className="mt-3 space-y-3 pl-0 sm:pl-1">
                    {execSummary.overviewParagraph.map((sentence, i) => (
                      <p key={i}>{sentence}</p>
                    ))}
                  </div>
                </section>
                <section className="space-y-2">
                  <p className="font-semibold text-foreground">
                    {execSummary.insightLabel}
                  </p>
                  <ul className="mt-3 list-disc space-y-2 pl-5 sm:pl-6 marker:text-primary">
                    {execSummary.insightBullets.map((bullet, i) => (
                      <li key={i} className="leading-relaxed">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            ) : (
              <div className="space-y-3">
                {displayedParagraphs.map((paragraph, index) => (
                  <p
                    key={`${index}-${paragraph.length}`}
                    className="text-sm leading-7 text-foreground/90 sm:text-[15px]"
                  >
                    {paragraph}
                    {index === displayedParagraphs.length - 1 && !isTypingComplete && (
                      <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-primary align-[-2px]" />
                    )}
                  </p>
                ))}
                {typingStarted && displayedParagraphs.length === 0 && (
                  <p className="text-sm leading-7 text-foreground/90 sm:text-[15px]">
                    <span className="inline-block h-4 w-0.5 animate-pulse bg-primary align-[-2px]" />
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
