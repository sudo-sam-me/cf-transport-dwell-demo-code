"use client"

import * as React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"

export default function ActivityDialog({ trigger }: { trigger: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Recent Activity</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span>Uploaded “Q4-report.pdf”</span>
            <span className="text-muted-foreground">2m</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span>Shared folder “Invoices”</span>
            <span className="text-muted-foreground">1h</span>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span>Deleted “old-notes.txt”</span>
            <span className="text-muted-foreground">Yesterday</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
