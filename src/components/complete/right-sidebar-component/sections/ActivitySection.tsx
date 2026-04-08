/**
 * Activity Section
 * 
 * Recent system activity log for the RightRail.
 */

"use client"

import * as React from "react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"

interface ActivitySectionProps {
  activityLog: string[]
}

export function ActivitySection({ activityLog }: ActivitySectionProps) {
  return (
    <Card className="border">
      <CardHeader className="space-y-1">
        <CardTitle className="text-base">Activity Log</CardTitle>
        <CardDescription>Recent system decisions (last 3).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {activityLog.length === 0 ? (
          <p className="text-xs text-muted-foreground">No recent activity.</p>
        ) : (
          <ul className="space-y-2">
            {activityLog.map((item, idx) => (
              <li 
                key={`${item}-${idx}`} 
                className="rounded-md border border-border/70 bg-muted/40 px-3 py-2 text-xs"
              >
                {item}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export default ActivitySection
