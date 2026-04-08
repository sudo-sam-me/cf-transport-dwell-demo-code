"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import type { EventDetail, DeviationCategory } from "@/types/dwell"
import { CATEGORY_COLORS, CATEGORY_ORDER } from "@/lib/dwell-data"
import { DWELL_STORE_SECTION_HEADER_CLASS } from "@/lib/dwell-store-typography"

interface User00DwellEventTableProps {
  className?: string
  events: EventDetail[] | null
  loading?: boolean
}

export function User00DwellEventTable({
  className,
  events,
  loading,
}: User00DwellEventTableProps) {
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all")
  const [visibleCount, setVisibleCount] = React.useState(10)

  React.useEffect(() => {
    setVisibleCount(10)
    setCategoryFilter("all")
  }, [events])

  if (loading) {
    return (
      <Card className={cn("py-4", className)}>
        <CardHeader className="pb-3">
          <CardTitle className={cn(DWELL_STORE_SECTION_HEADER_CLASS)}>Event Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!events) return null

  const filtered =
    categoryFilter === "all"
      ? events
      : events.filter((e) => e.deviationCategory === categoryFilter)

  const visible = filtered.slice(0, visibleCount)

  return (
    <Card className={cn("py-4", className)}>
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className={cn(DWELL_STORE_SECTION_HEADER_CLASS)}>
            Event Details
            <span className="ml-2 text-sm font-normal text-muted-foreground">
              {filtered.length} events
            </span>
          </CardTitle>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-8 w-44 text-sm">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORY_ORDER.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">Trip</TableHead>
                <TableHead className="px-4">Event</TableHead>
                <TableHead className="px-4">Code</TableHead>
                <TableHead className="px-4">Brand</TableHead>
                <TableHead className="px-4">Truck/Type</TableHead>
                <TableHead className="px-4">Arrival</TableHead>
                <TableHead className="px-4 text-right">Standard</TableHead>
                <TableHead className="px-4 text-right">Actual</TableHead>
                <TableHead className="px-4 text-right">Deviation</TableHead>
                <TableHead className="px-4">Category</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((evt, idx) => (
                <TableRow
                  key={`${evt.trip}-${evt.sequence}-${idx}`}
                  className={cn(
                    CATEGORY_COLORS[evt.deviationCategory as DeviationCategory]
                      ?.bg || ""
                  )}
                >
                  <TableCell className="px-4 font-mono text-xs">
                    {evt.trip}
                  </TableCell>
                  <TableCell className="px-4 text-xs">{evt.event}</TableCell>
                  <TableCell className="px-4 text-xs">{evt.code}</TableCell>
                  <TableCell className="px-4 text-xs">{evt.brand}</TableCell>
                  <TableCell className="px-4 text-xs">
                    {evt.truck}/{evt.type}
                  </TableCell>
                  <TableCell className="px-4 text-xs whitespace-nowrap">
                    {evt.arrivalTime}
                  </TableCell>
                  <TableCell className="px-4 text-right tabular-nums text-xs">
                    {evt.actStandard || "—"}
                  </TableCell>
                  <TableCell className="px-4 text-right tabular-nums text-xs">
                    {evt.actReal || "—"}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "px-4 text-right tabular-nums text-xs font-medium",
                      evt.deviation > 0 ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"
                    )}
                  >
                    {evt.deviation > 0 ? "+" : ""}
                    {evt.deviation}m
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge
                      className={cn(
                        "border-0 text-xs",
                        CATEGORY_COLORS[
                          evt.deviationCategory as DeviationCategory
                        ]?.badge || ""
                      )}
                    >
                      {evt.deviationCategory}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {visibleCount < filtered.length && (
          <div className="mt-3 flex justify-center px-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setVisibleCount((c) => c + 10)}
            >
              Show more ({filtered.length - visibleCount} remaining)
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
