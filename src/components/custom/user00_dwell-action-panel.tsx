"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PlusIcon, CheckCircleIcon } from "lucide-react"
import type { ActionLog } from "@/types/dwell"
import {
  getActionLogsForLocation,
  saveActionLog,
} from "@/lib/dwell-data"
import { DWELL_STORE_SECTION_HEADER_CLASS } from "@/lib/dwell-store-typography"

interface User00DwellActionPanelProps {
  className?: string
  depot: string
}

export function User00DwellActionPanel({
  className,
  depot,
}: User00DwellActionPanelProps) {
  const [showForm, setShowForm] = React.useState(false)
  const [logs, setLogs] = React.useState<ActionLog[]>([])

  const [actorType, setActorType] = React.useState<"Operations Manager" | "Store Manager">("Operations Manager")
  const [decision, setDecision] = React.useState<"Accept" | "Reject" | "Modify">("Accept")
  const [rootCause, setRootCause] = React.useState<"Store" | "Planning" | "Volume" | "Transport" | "">("")
  const [actionTaken, setActionTaken] = React.useState("")
  const [comment, setComment] = React.useState("")

  React.useEffect(() => {
    setLogs(getActionLogsForLocation(depot))
    setShowForm(false)
  }, [depot])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const newLog: ActionLog = {
      id: crypto.randomUUID(),
      depot,
      actorType,
      decision,
      rootCause,
      actionTaken,
      comment,
      status: "Open",
      timestamp: new Date().toISOString(),
    }
    saveActionLog(newLog)
    setLogs(getActionLogsForLocation(depot))
    resetForm()
  }

  function resetForm() {
    setShowForm(false)
    setActionTaken("")
    setComment("")
    setRootCause("")
  }

  return (
    <Card className={cn("py-4", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className={cn(DWELL_STORE_SECTION_HEADER_CLASS)}>
            Actions & Responses
            {logs.length > 0 && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {logs.length} logged
              </span>
            )}
          </CardTitle>
          {!showForm && (
            <Button size="sm" className="h-8" onClick={() => setShowForm(true)}>
              <PlusIcon className="mr-1 size-3" />
              Log Action
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {showForm && (
          <form onSubmit={handleSubmit} className="mb-4 rounded-lg border p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Actor</Label>
                <Select
                  value={actorType}
                  onValueChange={(v) => setActorType(v as typeof actorType)}
                >
                  <SelectTrigger className="mt-1 h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Operations Manager">
                      Operations Manager
                    </SelectItem>
                    <SelectItem value="Store Manager">Store Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Decision</Label>
                <Select
                  value={decision}
                  onValueChange={(v) => setDecision(v as typeof decision)}
                >
                  <SelectTrigger className="mt-1 h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Accept">Accept</SelectItem>
                    <SelectItem value="Reject">Reject</SelectItem>
                    <SelectItem value="Modify">Modify</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Root Cause</Label>
                <Select
                  value={rootCause}
                  onValueChange={(v) => setRootCause(v as typeof rootCause)}
                >
                  <SelectTrigger className="mt-1 h-9 text-sm">
                    <SelectValue placeholder="Select..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Store">Store</SelectItem>
                    <SelectItem value="Planning">Planning</SelectItem>
                    <SelectItem value="Volume">Volume</SelectItem>
                    <SelectItem value="Transport">Transport</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Action Taken</Label>
                <Input
                  className="mt-1 h-9 text-sm"
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value)}
                  placeholder="Describe action..."
                />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">Comment</Label>
                <Input
                  className="mt-1 h-9 text-sm"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Additional notes..."
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button type="submit" size="sm">
                Save
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetForm}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {logs.length === 0 && !showForm && (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No actions logged for this store yet.
          </p>
        )}

        {logs.length > 0 && (
          <div className="space-y-3">
            {logs.map((log, idx) => (
              <React.Fragment key={log.id}>
                {idx > 0 && <Separator />}
                <div className="flex items-start gap-3">
                  <CheckCircleIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {log.actorType}
                      </Badge>
                      <Badge
                        className={cn(
                          "border-0 text-xs",
                          log.decision === "Accept" &&
                            "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
                          log.decision === "Reject" &&
                            "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300",
                          log.decision === "Modify" &&
                            "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                        )}
                      >
                        {log.decision}
                      </Badge>
                      {log.rootCause && (
                        <Badge variant="secondary" className="text-xs border-0">
                          {log.rootCause}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {log.actionTaken && (
                      <p className="mt-1 text-sm">{log.actionTaken}</p>
                    )}
                    {log.comment && (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {log.comment}
                      </p>
                    )}
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
