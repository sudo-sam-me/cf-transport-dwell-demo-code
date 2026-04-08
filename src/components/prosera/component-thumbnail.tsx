/**
 * Component Thumbnail
 * Renders a small preview of a component for hover display
 */

"use client"

import { useEffect, useState } from "react"
import type { ComponentMetadata } from "@/types/component"
import { Skeleton } from "@/components/ui/skeleton"

interface ComponentThumbnailProps {
  component: ComponentMetadata
}

export function ComponentThumbnail({ component }: ComponentThumbnailProps) {
  const [preview, setPreview] = useState<React.ReactNode>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // For MVP, show a placeholder
    // In the future, this could render an actual component preview
    setLoading(false)
    setPreview(
      <div className="space-y-2">
        <div className="text-xs font-semibold text-foreground">
          {component.displayName}
        </div>
        <div className="text-xs text-muted-foreground">
          {component.description || component.name}
        </div>
        <div className="flex flex-wrap gap-1 mt-2">
          {component.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-3 p-4 border rounded bg-muted/30 text-center text-xs text-muted-foreground">
          Preview coming soon
        </div>
      </div>
    )
  }, [component])

  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-20 w-full" />
      </div>
    )
  }

  return <div>{preview}</div>
}


