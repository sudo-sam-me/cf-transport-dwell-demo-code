"use client"

import * as React from "react"
import { CalendarIcon, DownloadIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const YEARS = ["2023", "2024", "2025"] as const

const QUARTERS = [
  { value: "Q1", label: "Q1", range: "Jan – Mar" },
  { value: "Q2", label: "Q2", range: "Apr – Jun" },
  { value: "Q3", label: "Q3", range: "Jul – Sep" },
  { value: "Q4", label: "Q4", range: "Oct – Dec" },
] as const

interface User00DwellHeaderProps {
  className?: string
}

export function User00DwellHeader({ className }: User00DwellHeaderProps) {
  const [year, setYear] = React.useState<string>("2024")
  const [quarter, setQuarter] = React.useState<string>("Q4")
  const [downloadStatus, setDownloadStatus] = React.useState<string | null>(null)

  React.useEffect(() => {
    setDownloadStatus(null)
  }, [year, quarter])

  React.useEffect(() => {
    if (!downloadStatus) return
    const id = window.setTimeout(() => {
      setDownloadStatus(null)
    }, 2000)
    return () => window.clearTimeout(id)
  }, [downloadStatus])

  function handleDownloadClick() {
    setDownloadStatus("Downloaded Completed")
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6",
        className
      )}
    >
      <div className="min-w-0 space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Store Delivery Dwell Time</h1>
        <p className="text-sm text-muted-foreground">Insights and Recommendations</p>
      </div>
      <div
        className={cn(
          "flex flex-wrap items-center gap-x-3 gap-y-2 self-end sm:self-auto sm:pt-0.5",
          "rounded-md border border-border bg-muted/40 px-3 py-2"
        )}
        aria-label="Report time period and export"
      >
        <CalendarIcon className="size-4 shrink-0 text-muted-foreground max-sm:hidden" aria-hidden />
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">Year</span>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger size="sm" className="h-8 w-[88px]" aria-label="Select year">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">Quarter</span>
          <Select value={quarter} onValueChange={setQuarter}>
            <SelectTrigger size="sm" className="h-8 min-w-[148px]" aria-label="Select quarter">
              <SelectValue placeholder="Quarter" />
            </SelectTrigger>
            <SelectContent>
              {QUARTERS.map((q) => (
                <SelectItem key={q.value} value={q.value}>
                  {q.label} ({q.range})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="h-8 gap-1.5"
            onClick={handleDownloadClick}
          >
            <DownloadIcon className="size-3.5 shrink-0" aria-hidden />
            Download
          </Button>
          {downloadStatus ? (
            <span
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap"
              role="status"
              aria-live="polite"
            >
              {downloadStatus}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}
