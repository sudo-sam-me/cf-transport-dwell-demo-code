/**
 * Component List Item
 * Simple list item with hover thumbnail preview
 */

"use client"

import { useState } from "react"
import type { ComponentMetadata } from "@/types/component"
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
import { ComponentThumbnail } from "./component-thumbnail"

interface ComponentListItemProps {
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

export function ComponentListItem({ component, onClick, className }: ComponentListItemProps) {
  const [isHovered, setIsHovered] = useState(false)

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
    <div
      className={cn(
        "relative group",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        onClick={() => onClick(component)}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2.5 rounded-md",
          "text-left transition-colors",
          "hover:bg-accent hover:text-accent-foreground",
          "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
        )}
      >
        <div className={cn(
          "flex-shrink-0 rounded-md bg-muted p-1.5",
          "group-hover:bg-primary/10 transition-colors"
        )}>
          <Icon className={cn("size-4", iconColor)} />
        </div>
        
        <span className="flex-1 font-medium text-sm truncate">
          {component.displayName}
        </span>
      </button>

      {/* Hover Thumbnail Preview */}
      {isHovered && (
        <div className="absolute right-full mr-4 top-0 z-50 pointer-events-none">
          <div className="bg-popover border rounded-lg shadow-lg p-4 w-64">
            <ComponentThumbnail component={component} />
          </div>
        </div>
      )}
    </div>
  )
}

