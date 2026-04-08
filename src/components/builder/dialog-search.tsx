"use client"

import * as React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

function flattenElements(node: React.ReactNode): React.ReactElement[] {
  const out: React.ReactElement[] = []

  React.Children.forEach(node, (child) => {
    if (!child) return

    // If it's a Fragment, recurse into its children
    if (React.isValidElement(child) && child.type === React.Fragment) {
      const { children } = child.props as { children?: React.ReactNode }
      out.push(...flattenElements(children))
      return
    }

    // Normal element => keep it
    if (React.isValidElement(child)) out.push(child)
  })

  return out
}

export default function SearchDialog({ trigger }: { trigger: React.ReactNode }) {
  const triggers = flattenElements(trigger)

  return (
    <Dialog>
      {triggers.map((t, i) => (
        <DialogTrigger key={i} asChild>
          {t}
        </DialogTrigger>
      ))}

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Search</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Input placeholder="Type to search…" autoFocus />
          <p className="text-muted-foreground text-sm">
            Demo stub. Replace with full shadcn/studio search later.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
