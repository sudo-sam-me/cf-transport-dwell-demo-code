/**
 * RightRail Component
 * 
 * A collapsible right sidebar with tool sections:
 * - Ask: AI-powered Q&A about inventory and orders
 * 
 * Supports two states:
 * - Collapsed: Slim icon bar (56px wide)
 * - Expanded: Full panel with section content
 */

"use client"

import * as React from "react"

// UI Components (adjust imports to match your project structure)
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

// Icons from Lucide React
import {
  PanelRightOpen,
  PanelRightClose,
  SlidersHorizontal,
  MessageSquare,
  Mail,
} from "lucide-react"

// Types and constants
import type { RailSectionKey, RightRailProps } from "./types"
import { CARREFOUR_WHITE, RAIL_SECTIONS } from "./constants"

// Icon mapping for dynamic section icons
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  MessageSquare,
  Mail,
}

interface RightRailInternalProps extends RightRailProps {
  // Additional internal props that may be passed from parent
}

export function RightRail({
  expanded,
  onToggle,
  activeSection,
  onSectionChange,
  ask,
  mail,
  onContentHeightChange,
}: RightRailInternalProps) {
  const content = activeSection === "ask" ? ask : activeSection === "mail" ? mail : null
  
  // Resize state
  const [width, setWidth] = React.useState(380)
  const [height, setHeight] = React.useState(350) // Initial height matches minHeight
  const [isResizing, setIsResizing] = React.useState(false)
  const [resizeType, setResizeType] = React.useState<'width' | 'height' | null>(null)
  const [userHasManuallyResized, setUserHasManuallyResized] = React.useState(false)
  const startPosRef = React.useRef({ x: 0, y: 0, width: 0, height: 0 })
  const contentAreaRef = React.useRef<HTMLDivElement>(null)
  
  // Track manual resize to prevent auto-adjustment from overriding user preference
  const handleResizeStart = React.useCallback((type: 'width' | 'height', e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsResizing(true)
    setResizeType(type)
    if (type === 'height') {
      setUserHasManuallyResized(true)
    }
    startPosRef.current = {
      x: e.clientX,
      y: e.clientY,
      width,
      height,
    }
  }, [width, height])

  // Handle resize during drag
  React.useEffect(() => {
    if (!isResizing || !resizeType) return

    const handleMouseMove = (e: MouseEvent) => {
      if (resizeType === 'width') {
        // Resize from left edge - width changes based on mouse X movement
        const deltaX = startPosRef.current.x - e.clientX // Inverted because we're dragging left edge
        const newWidth = Math.max(300, Math.min(800, startPosRef.current.width + deltaX))
        setWidth(newWidth)
      } else if (resizeType === 'height') {
        // Resize from bottom edge - height changes based on mouse Y movement
        const deltaY = e.clientY - startPosRef.current.y
        const newHeight = Math.max(300, Math.min(800, startPosRef.current.height + deltaY))
        setHeight(newHeight)
      }
    }

    const handleMouseUp = () => {
      setIsResizing(false)
      setResizeType(null)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isResizing, resizeType])

  // Auto-adjust height based on content changes using scrollbar detection
  React.useEffect(() => {
    if (!contentAreaRef.current || userHasManuallyResized || !expanded || !activeSection) return

    const contentArea = contentAreaRef.current
    
    // Function to calculate and update height using scrollbar detection
    const updateHeight = () => {
      if (userHasManuallyResized) return
      
      // Find the scrollable content div (the conversation history area)
      const scrollableContent = contentArea.querySelector('div[class*="overflow-y-auto"]') as HTMLElement
      
      if (!scrollableContent) return
      
      // Check if scrollbar exists (content is overflowing)
      const hasScrollbar = scrollableContent.scrollHeight > scrollableContent.clientHeight
      
      if (!hasScrollbar) {
        // No scrollbar - content fits perfectly, no adjustment needed
        return
      }
      
      // Scrollbar exists - calculate how much height to add
      const overflow = scrollableContent.scrollHeight - scrollableContent.clientHeight
      const buffer = 10 // Small buffer to prevent edge cases
      const heightToAdd = overflow + buffer
      
      // Calculate new height using functional update to avoid stale closure
      const minHeight = 300
      const maxHeight = 800
      
      setHeight((currentHeight) => {
        const newHeight = Math.min(maxHeight, currentHeight + heightToAdd)
        
        // Only update if we can actually increase height and it's significantly different
        if (newHeight > currentHeight && Math.abs(newHeight - currentHeight) > 5) {
          // Re-check after a brief delay to ensure scrollbar is gone
          // This handles cases where we need multiple adjustments
          requestAnimationFrame(() => {
            setTimeout(() => {
              // Re-query to get fresh reference after DOM update
              const updatedScrollableContent = contentArea.querySelector('div[class*="overflow-y-auto"]') as HTMLElement
              if (!updatedScrollableContent) return
              
              const stillHasScrollbar = updatedScrollableContent.scrollHeight > updatedScrollableContent.clientHeight
              if (stillHasScrollbar && newHeight < maxHeight) {
                // Still has scrollbar and we haven't hit max - adjust again
                const remainingOverflow = updatedScrollableContent.scrollHeight - updatedScrollableContent.clientHeight
                const additionalHeight = Math.min(maxHeight, newHeight + remainingOverflow + buffer)
                if (additionalHeight > newHeight && Math.abs(additionalHeight - newHeight) > 5) {
                  setHeight(additionalHeight)
                }
              }
            }, 50)
          })
          
          return newHeight
        }
        
        return currentHeight // No change needed
      })
    }

    // Debounce updateHeight to avoid excessive calls during rapid changes (e.g., typewriter effect)
    let updateTimeout: NodeJS.Timeout | null = null
    const debouncedUpdateHeight = () => {
      if (updateTimeout) clearTimeout(updateTimeout)
      updateTimeout = setTimeout(() => {
        requestAnimationFrame(updateHeight)
      }, 150) // Debounce by 150ms to batch rapid changes
    }

    // Observe the content area for size changes
    const resizeObserver = new ResizeObserver(() => {
      debouncedUpdateHeight()
    })

    // Also use MutationObserver to catch DOM changes (when new messages are added)
    const mutationObserver = new MutationObserver(() => {
      debouncedUpdateHeight()
    })

    // Observe the content area and find scrollable content to observe
    resizeObserver.observe(contentArea)
    
    const scrollableContent = contentArea.querySelector('div[class*="overflow-y-auto"]') as HTMLElement
    if (scrollableContent) {
      resizeObserver.observe(scrollableContent)
    }
    
    // Watch for child additions/removals and attribute changes in the entire subtree
    mutationObserver.observe(contentArea, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class']
    })

    // Initial height calculation with a small delay to ensure DOM is ready
    const timeoutId = setTimeout(() => {
      requestAnimationFrame(updateHeight)
    }, 200)

    return () => {
      resizeObserver.disconnect()
      mutationObserver.disconnect()
      clearTimeout(timeoutId)
      if (updateTimeout) clearTimeout(updateTimeout)
    }
  }, [expanded, activeSection, userHasManuallyResized])

  // Reset manual resize flag when section changes or sidebar collapses
  React.useEffect(() => {
    if (!expanded || !activeSection) {
      setUserHasManuallyResized(false)
    }
  }, [expanded, activeSection])

  return (
    <div className="fixed top-20 right-0 z-[100]">
      {/* Collapsed State */}
      <div
        className={`flex w-14 flex-col items-center gap-2 rounded-xl border border-primary/30 bg-primary py-3 shadow-sm transition-all duration-300 ease-in-out mr-4 ${
          !expanded 
            ? "opacity-100 translate-x-0 pointer-events-auto relative" 
            : "opacity-0 translate-x-full pointer-events-none absolute right-4"
        }`}
        style={{ backgroundColor: 'var(--color-primary)' }}
      >
          {/* Expand button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 text-white/80 hover:text-white hover:bg-white/10"
            onClick={onToggle}
            aria-label="Expand tools"
          >
            <PanelRightOpen className="h-5 w-5" />
          </Button>

          <div className="h-px w-8" style={{ backgroundColor: "rgba(255,255,255,0.2)" }} />

          <TooltipProvider>
            {/* Section navigation buttons */}
            {RAIL_SECTIONS.map((it) => (
              <Tooltip key={it.key}>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-10 w-10 ${
                      activeSection === it.key 
                        ? "bg-white text-primary" 
                        : "text-white hover:bg-white hover:text-primary"
                    }`}
                    onClick={() => {
                      // If sidebar is collapsed, expand it first
                      if (!expanded) {
                        onToggle()
                      }
                      // Then set the active section
                      onSectionChange(it.key)
                    }}
                    aria-label={it.label}
                  >
                    {React.createElement(iconMap[it.icon] || MessageSquare, { className: "h-5 w-5" })}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left" className="text-xs">
                  {it.label}
                </TooltipContent>
              </Tooltip>
            ))}
          </TooltipProvider>
        </div>

      {/* Expanded State */}
      <div
        className={`rounded-2xl border border-primary/30 bg-background shadow-lg flex flex-col overflow-hidden ${
          expanded 
            ? "opacity-100 translate-x-0 pointer-events-auto relative mr-4" 
            : "opacity-0 translate-x-full pointer-events-none absolute right-4 top-0"
        } ${isResizing ? '' : 'transition-all duration-300 ease-in-out'}`}
        style={{ 
          zIndex: 100,
          width: `${width}px`,
          height: `${height}px`,
          minHeight: '300px',
          maxHeight: '800px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Left edge resize handle */}
        <div
          className="absolute left-0 top-0 bottom-0 w-1 hover:w-1.5 cursor-ew-resize hover:bg-primary/60 z-20 transition-all"
          onMouseDown={(e) => handleResizeStart('width', e)}
          style={{ cursor: 'ew-resize' }}
          title="Drag to resize width"
        />

        {/* Bottom edge resize handle */}
        <div
          className="absolute bottom-0 left-0 right-0 h-1 hover:h-1.5 cursor-ns-resize hover:bg-primary/60 z-20 transition-all rounded-bl-2xl rounded-br-2xl"
          onMouseDown={(e) => handleResizeStart('height', e)}
          style={{ cursor: 'ns-resize' }}
          title="Drag to resize height"
        />

        {/* Header */}
        <div 
          className="flex items-center justify-between gap-2 px-3 py-2.5 bg-primary flex-shrink-0"
        >
          <div className="flex items-center gap-2">
            <span style={{ color: CARREFOUR_WHITE }}>
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <p className="text-sm font-semibold text-white">Tools</p>
          </div>
          <div className="flex items-center gap-1">
            {/* Collapse button */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white/80 hover:text-white hover:bg-white/10"
              onClick={onToggle}
              aria-label="Collapse tools"
            >
              <PanelRightClose className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content area */}
        <div 
          ref={contentAreaRef}
          className="flex flex-col min-h-0 flex-1 px-3 pt-3 pb-4 overflow-y-hidden"
        >
          {/* Section selector buttons - always visible */}
          <div className="grid gap-2 flex-shrink-0 mb-2">
            {RAIL_SECTIONS.map((it) => {
              const active = activeSection === it.key
              return (
                <button
                  key={it.key}
                  type="button"
                  onClick={() => onSectionChange(it.key)}
                  className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    active
                      ? "bg-primary border-primary font-semibold text-primary-foreground"
                      : "border-border/60 bg-white hover:bg-muted/30 text-muted-foreground"
                  }`}
                >
                  <span className={active ? "text-primary-foreground" : ""}>
                    {React.createElement(iconMap[it.icon] || MessageSquare, { className: "h-4 w-4" })}
                  </span>
                  {it.label}
                </button>
              )
            })}
          </div>

          {/* Active section content - shown when a section is selected */}
          {activeSection && <div className="flex-1 min-h-0">{content}</div>}
        </div>
      </div>
    </div>
  )
}

export default RightRail
