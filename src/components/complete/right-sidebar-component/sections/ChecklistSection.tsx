/**
 * Checklist Section
 * 
 * Store checklists (Opening/Closing/Deposits) for the RightRail.
 */

"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { copyChecklistToClipboard } from "../helpers"

type ChecklistCategory = "Opening" | "Closing" | "Deposits"

interface ChecklistSectionProps {
  selectedChecklist: ChecklistCategory | null
  setSelectedChecklist: (cat: ChecklistCategory | null) => void
  checklist: string[]
  checklistRevealed: number
}

export function ChecklistSection({
  selectedChecklist,
  setSelectedChecklist,
  checklist,
  checklistRevealed,
}: ChecklistSectionProps) {
  const checklistRef = React.useRef<HTMLDivElement>(null)
  const categories: ChecklistCategory[] = ["Opening", "Closing", "Deposits"]

  return (
    <div className="space-y-3">
      {/* Category buttons */}
      <div className="flex gap-2">
        {categories.map((cat) => (
          <Button
            key={cat}
            variant={selectedChecklist === cat ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedChecklist(selectedChecklist === cat ? null : cat)}
            className="flex-1"
          >
            {cat}
          </Button>
        ))}
      </div>

      {/* Checklist items */}
      {selectedChecklist && checklist.length > 0 && (
        <div ref={checklistRef} className="space-y-2">
          <div className="rounded-lg border bg-background p-3">
            <ul className="space-y-2">
              {checklist.slice(0, checklistRevealed).map((item, i) => (
                <li key={i} className="text-xs flex gap-2">
                  <span className="text-muted-foreground">{i + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            className="w-full" 
            onClick={() => copyChecklistToClipboard(checklist)}
          >
            Copy Checklist
          </Button>
        </div>
      )}

      {/* Empty state */}
      {!selectedChecklist && (
        <div className="rounded-lg border bg-muted/40 p-4 text-center">
          <p className="text-xs text-muted-foreground">Select a checklist category above</p>
        </div>
      )}
    </div>
  )
}

export default ChecklistSection
