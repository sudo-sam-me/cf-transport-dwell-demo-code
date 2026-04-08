/**
 * Component Picker
 * Sliding sidebar interface for browsing and selecting components
 */

"use client"

import { useState, useEffect } from "react"
import type { ComponentMetadata } from "@/types/component"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ComponentListItem } from "./component-list-item"
import { useComponents } from "@/hooks/use-components"
import { Search, X, Package, Box, FileCode, Layout } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ComponentCategory, ComponentSubcategory } from "@/types/component"

interface ComponentPickerProps {
  isOpen: boolean
  onClose: () => void
  onSelectComponent: (component: ComponentMetadata) => void
  selectedPlaceholderId: string | null
}

export function ComponentPicker({
  isOpen,
  onClose,
  onSelectComponent,
  selectedPlaceholderId,
}: ComponentPickerProps) {
  const { components, loading, error, filter, setFilter, registry } = useComponents()
  const [localSearch, setLocalSearch] = useState("")

  // Sync local search with filter
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setFilter({
        ...filter,
        searchQuery: localSearch,
      })
    }, 300) // Debounce search

    return () => clearTimeout(timeoutId)
  }, [localSearch, filter, setFilter])

  const handleSelectComponent = (component: ComponentMetadata) => {
    onSelectComponent(component)
    onClose()
    // Reset search after selection
    setLocalSearch("")
  }

  const handleCategoryChange = (category: ComponentCategory | 'all') => {
    setFilter({
      ...filter,
      category,
      subcategory: 'all', // Reset subcategory when changing category
    })
  }

  const handleSubcategoryChange = (subcategory: ComponentSubcategory | 'all') => {
    setFilter({
      ...filter,
      subcategory,
    })
  }

  // Calculate counts for filtered components only (all should be 'complete' category for page picker)
  const completeCount = components.filter(c => c.category === 'complete').length
  const totalCount = components.length

  const categories = [
    { id: 'all' as const, label: 'All', icon: Package, count: totalCount },
    { id: 'complete' as const, label: 'Complete', icon: Box, count: completeCount },
  ]

  // No subcategories needed since we're only showing specific directories
  const subcategories: Array<{ id: ComponentSubcategory | 'all'; label: string; count: number }> = []

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Add Component</SheetTitle>
          <SheetDescription>
            Browse and select a component to add to this placeholder
          </SheetDescription>
        </SheetHeader>

        <div className="px-4 mt-6 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search components..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              className="pl-9"
            />
            {localSearch && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 size-7"
                onClick={() => setLocalSearch("")}
              >
                <X className="size-4" />
              </Button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => {
              const Icon = category.icon
              return (
                <Button
                  key={category.id}
                  variant={filter.category === category.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleCategoryChange(category.id)}
                  className="text-xs"
                >
                  <Icon className="size-3 mr-1.5" />
                  {category.label} ({category.count})
                </Button>
              )
            })}
          </div>

          {/* Subcategory Tabs (only for standard) */}
          {subcategories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {subcategories.map((subcategory) => (
                <Button
                  key={subcategory.id}
                  variant={filter.subcategory === subcategory.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleSubcategoryChange(subcategory.id)}
                  className="text-xs"
                >
                  {subcategory.label} ({subcategory.count})
                </Button>
              ))}
            </div>
          )}

          {/* Component List */}
          <div className="space-y-1">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <p className="text-sm text-muted-foreground">Loading components...</p>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center py-12">
                <p className="text-sm text-destructive">Error: {error}</p>
              </div>
            ) : components.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <p className="text-sm text-muted-foreground">
                  {localSearch ? "No components found matching your search." : "No components available in this category."}
                </p>
              </div>
            ) : (
              components.map((component) => (
                <ComponentListItem
                  key={component.id}
                  component={component}
                  onClick={handleSelectComponent}
                />
              ))
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

