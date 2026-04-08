/**
 * Component Card
 * Individual component card/thumbnail for the component picker
 */

"use client"

import type { ComponentMetadata } from "@/types/component"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { 
  Package, 
  Box, 
  FileCode, 
  Layout,
  Palette,
  BarChart3,
  Settings
} from "lucide-react"

interface ComponentCardProps {
  component: ComponentMetadata
  onClick: (component: ComponentMetadata) => void
  className?: string
}

const categoryIcons = {
  ui: Palette,
  studio: BarChart3,
  prosera: Settings,
} as const

const categoryColors = {
  ui: "text-blue-500",
  studio: "text-purple-500",
  prosera: "text-green-500",
} as const

export function ComponentCard({ component, onClick, className }: ComponentCardProps) {
  const Icon = component.subcategory 
    ? categoryIcons[component.subcategory] || Package
    : component.category === 'custom' 
      ? FileCode 
      : component.category === 'shared'
        ? Box
        : Layout

  const iconColor = component.subcategory
    ? categoryColors[component.subcategory] || "text-muted-foreground"
    : "text-muted-foreground"

  return (
    <Card
      className={cn(
        "cursor-pointer transition-all hover:shadow-md hover:border-primary",
        "group",
        className
      )}
      onClick={() => onClick(component)}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className={cn(
            "flex-shrink-0 rounded-md bg-muted p-2",
            "group-hover:bg-primary/10 transition-colors"
          )}>
            <Icon className={cn("size-5", iconColor)} />
          </div>
          
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
              {component.displayName}
            </h3>
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
              {component.name}
            </p>
            
            {component.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {component.tags.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
                {component.tags.length > 3 && (
                  <span className="text-xs px-1.5 py-0.5 text-muted-foreground">
                    +{component.tags.length - 3}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


