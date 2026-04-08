/**
 * Component Reference List
 * Displays all available components for copying into Cursor prompts
 */

"use client"

import { useState } from "react"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Copy, FileCode, Check, ChevronDown, ChevronRight, Maximize2, Minimize2 } from "lucide-react"
import { useComponents } from "@/hooks/use-components"
import { cn } from "@/lib/utils"
import type { ComponentMetadata } from "@/types/component"

interface ComponentReferenceListProps {
  isOpen: boolean
  onClose: () => void
}

export function ComponentReferenceList({ isOpen, onClose }: ComponentReferenceListProps) {
  const { allComponents, loading } = useComponents()
  
  // Get all components (not filtered) for the reference list
  const components = allComponents || []
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    complete: true, // Complete expanded by default
    builder: false, // Builder collapsed by default
    'builder-ui': false,
    'builder-studio': false,
    'builder-other': false,
  })

  const handleCopyComponent = async (component: ComponentMetadata) => {
    // Copy component name and path (two lines: name on first line, path on second line)
    try {
      const textToCopy = `${component.name}\n${component.path}`
      await navigator.clipboard.writeText(textToCopy)
      setCopiedId(component.id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  // Organize components: Complete vs Builder
  const completeComponents = components.filter(c => c.category === 'complete')
  const builderComponents = components.filter(c => c.category === 'builder')
  
  // Group builder components by subcategory
  const builderBySubcategory = builderComponents.reduce((acc, component) => {
    const subcategory = component.subcategory || 'other'
    const key = `builder-${subcategory}`
    if (!acc[key]) {
      acc[key] = []
    }
    acc[key].push(component)
    return acc
  }, {} as Record<string, ComponentMetadata[]>)

  // Toggle all sections
  const toggleAllSections = (expand: boolean) => {
    setExpandedSections({
      complete: expand,
      builder: expand,
      'builder-ui': expand,
      'builder-studio': expand,
      'builder-other': expand,
    })
  }

  // Toggle individual section
  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  const allExpanded = expandedSections.complete && expandedSections.builder && 
                      expandedSections['builder-ui'] && expandedSections['builder-studio'] && 
                      expandedSections['builder-other']

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-hidden flex flex-col">
        <SheetHeader>
          <SheetTitle>Component Reference List</SheetTitle>
          <SheetDescription>
            Copy component information to use in Cursor prompts. Click on any component to copy its details.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 flex flex-col gap-4 mt-6 min-h-0">
          <div className="flex items-center justify-between px-4">
            <p className="text-sm text-muted-foreground">
              {loading ? 'Loading...' : `${components.length} components available`}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggleAllSections(!allExpanded)}
              disabled={loading}
              className="gap-2"
            >
              {allExpanded ? (
                <>
                  <Minimize2 className="h-4 w-4" />
                  Collapse All
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4" />
                  Show All
                </>
              )}
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto pr-4 pl-4 min-h-0">
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <p className="text-sm text-muted-foreground">Loading components...</p>
              </div>
            ) : components.length === 0 ? (
              <div className="flex items-center justify-center p-8">
                <p className="text-sm text-muted-foreground">No components available</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Complete Section */}
                <Collapsible
                  open={expandedSections.complete}
                  onOpenChange={() => toggleSection('complete')}
                >
                  <CollapsibleTrigger className="flex items-center gap-2 w-full text-left">
                    {expandedSections.complete ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                    <h3 className="text-lg font-semibold">
                      Complete ({completeComponents.length})
                    </h3>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-3">
                    <div className="space-y-2">
                      {completeComponents.map((component) => (
                        <ComponentCard
                          key={component.id}
                          component={component}
                          copiedId={copiedId}
                          onCopy={handleCopyComponent}
                        />
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Builder Section */}
                <Collapsible
                  open={expandedSections.builder}
                  onOpenChange={() => toggleSection('builder')}
                >
                  <CollapsibleTrigger className="flex items-center gap-2 w-full text-left">
                    {expandedSections.builder ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                    <h3 className="text-lg font-semibold">
                      Builder ({builderComponents.length})
                    </h3>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-3 space-y-4">
                    {/* UI Components */}
                    {builderBySubcategory['builder-ui'] && builderBySubcategory['builder-ui'].length > 0 && (
                      <Collapsible
                        open={expandedSections['builder-ui']}
                        onOpenChange={() => toggleSection('builder-ui')}
                      >
                        <CollapsibleTrigger className="flex items-center gap-2 w-full text-left pl-4">
                          {expandedSections['builder-ui'] ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                          <h4 className="text-base font-medium">
                            UI Components ({builderBySubcategory['builder-ui'].length})
                          </h4>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-2 pl-4">
                          <div className="space-y-2">
                            {builderBySubcategory['builder-ui'].map((component) => (
                              <ComponentCard
                                key={component.id}
                                component={component}
                                copiedId={copiedId}
                                onCopy={handleCopyComponent}
                              />
                            ))}
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    )}

                    {/* Studio Components */}
                    {builderBySubcategory['builder-studio'] && builderBySubcategory['builder-studio'].length > 0 && (
                      <Collapsible
                        open={expandedSections['builder-studio']}
                        onOpenChange={() => toggleSection('builder-studio')}
                      >
                        <CollapsibleTrigger className="flex items-center gap-2 w-full text-left pl-4">
                          {expandedSections['builder-studio'] ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                          <h4 className="text-base font-medium">
                            Studio Components ({builderBySubcategory['builder-studio'].length})
                          </h4>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-2 pl-4">
                          <div className="space-y-2">
                            {builderBySubcategory['builder-studio'].map((component) => (
                              <ComponentCard
                                key={component.id}
                                component={component}
                                copiedId={copiedId}
                                onCopy={handleCopyComponent}
                              />
                            ))}
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    )}

                    {/* Other Builder Components */}
                    {builderBySubcategory['builder-other'] && builderBySubcategory['builder-other'].length > 0 && (
                      <Collapsible
                        open={expandedSections['builder-other']}
                        onOpenChange={() => toggleSection('builder-other')}
                      >
                        <CollapsibleTrigger className="flex items-center gap-2 w-full text-left pl-4">
                          {expandedSections['builder-other'] ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                          <h4 className="text-base font-medium">
                            Other ({builderBySubcategory['builder-other'].length})
                          </h4>
                        </CollapsibleTrigger>
                        <CollapsibleContent className="mt-2 pl-4">
                          <div className="space-y-2">
                            {builderBySubcategory['builder-other'].map((component) => (
                              <ComponentCard
                                key={component.id}
                                component={component}
                                copiedId={copiedId}
                                onCopy={handleCopyComponent}
                              />
                            ))}
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

// Component Card - Reusable component card for displaying component info
function ComponentCard({
  component,
  copiedId,
  onCopy,
}: {
  component: ComponentMetadata
  copiedId: string | null
  onCopy: (component: ComponentMetadata) => void
}) {
  return (
    <div
      className={cn(
        "group relative p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors cursor-pointer",
        "flex items-start justify-between gap-4"
      )}
      onClick={() => onCopy(component)}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <FileCode className="h-4 w-4 text-muted-foreground" />
          <h4 className="font-medium text-sm">{component.displayName}</h4>
        </div>
        <p className="text-xs text-muted-foreground font-mono mb-1">
          {component.name}
        </p>
        <p className="text-xs text-muted-foreground font-mono mb-2">
          {component.path}
        </p>
        {component.description && (
          <p className="text-xs text-muted-foreground mb-2">
            {component.description}
          </p>
        )}
        {component.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {component.tags.slice(0, 5).map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="shrink-0"
        onClick={(e) => {
          e.stopPropagation()
          onCopy(component)
        }}
      >
        {copiedId === component.id ? (
          <Check className="h-4 w-4 text-green-600" />
        ) : (
          <Copy className="h-4 w-4" />
        )}
      </Button>
    </div>
  )
}

