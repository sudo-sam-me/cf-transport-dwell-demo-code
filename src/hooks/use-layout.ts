/**
 * Layout Hook
 * React hook for managing page layout state
 */

import { useState, useEffect, useCallback } from "react"
import type { PageLayout, LayoutItem, CreateLayoutItemInput, UpdateLayoutItemInput } from "@/types/layout"
import { readLayout, writeLayout } from "@/lib/layout-io"
import { createDefaultLayoutItem } from "@/lib/layout-schema"

export function useLayout(pageRoute: string) {
  const [layout, setLayout] = useState<PageLayout | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load layout on mount
  useEffect(() => {
    async function loadLayout() {
      setLoading(true)
      setError(null)
      
      try {
        const data = await readLayout(pageRoute)
        setLayout(data)
      } catch (err) {
        setError('Failed to load layout')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    loadLayout()
  }, [pageRoute])

  // Save layout to disk
  const saveLayout = useCallback(async (updatedLayout: PageLayout) => {
    try {
      const success = await writeLayout(pageRoute, updatedLayout)
      if (success) {
        setLayout(updatedLayout)
        return true
      }
      return false
    } catch (err) {
      console.error('Failed to save layout:', err)
      return false
    }
  }, [pageRoute])

  // Add layout item (internal use only - not exposed in public API)
  const addLayoutItem = useCallback(async (input?: CreateLayoutItemInput) => {
    if (!layout) return false

    const items = layout.items || layout.placeholders || []
    const newRow = input?.row ?? (items.length > 0 
      ? Math.max(...items.map(p => p.row)) + 1 
      : 1)
    
    const newCol = input?.col ?? 1

    const newItem = createDefaultLayoutItem(newRow, newCol)
    
    // Apply any custom input
    if (input) {
      if (input.name) newItem.name = input.name
      if (input.description) newItem.description = input.description
      if (input.width) newItem.width = input.width
      if (input.height) newItem.height = input.height
      if (input.colSpan) newItem.colSpan = input.colSpan
    }

    const updatedLayout = {
      ...layout,
      items: [...items, newItem]
    }

    return await saveLayout(updatedLayout)
  }, [layout, saveLayout])
  
  // Legacy: addPlaceholder (deprecated, kept for backward compatibility)
  const addPlaceholder = addLayoutItem

  // Update layout item (internal use only - not exposed in public API)
  const updateLayoutItem = useCallback(async (id: string, updates: UpdateLayoutItemInput) => {
    if (!layout) return false

    const items = layout.items || layout.placeholders || []
    const updatedItems = items.map(item =>
      item.id === id
        ? { ...item, ...updates, updatedAt: new Date().toISOString() }
        : item
    )

    const updatedLayout = {
      ...layout,
      items: updatedItems
    }

    return await saveLayout(updatedLayout)
  }, [layout, saveLayout])
  
  // Legacy: updatePlaceholder (deprecated, kept for backward compatibility)
  const updatePlaceholder = updateLayoutItem

  // Delete layout item (internal use only - not exposed in public API)
  const deleteLayoutItem = useCallback(async (id: string) => {
    if (!layout) return false

    const items = layout.items || layout.placeholders || []
    const updatedItems = items.filter(p => p.id !== id)

    const updatedLayout = {
      ...layout,
      items: updatedItems
    }

    return await saveLayout(updatedLayout)
  }, [layout, saveLayout])
  
  // Legacy: deletePlaceholder (deprecated, kept for backward compatibility)
  const deletePlaceholder = deleteLayoutItem

  // Get layout item by ID
  const getLayoutItem = useCallback((id: string): LayoutItem | undefined => {
    const items = layout?.items || layout?.placeholders || []
    return items.find(p => p.id === id)
  }, [layout])
  
  // Legacy: getPlaceholder (deprecated, kept for backward compatibility)
  const getPlaceholder = getLayoutItem
  
  // Split layout item into 2 columns (add column) (internal use only)
  const splitLayoutItem = useCallback(async (id: string) => {
    if (!layout) return false

    const items = layout.items || layout.placeholders || []
    const item = items.find(p => p.id === id)
    if (!item) return false

    // Get all items in the same row, sorted by col
    const itemsInRow = items
      .filter(p => p.row === item.row)
      .sort((a, b) => a.col - b.col)
    
    // Maximum column limit: 6 columns per row
    const MAX_COLUMNS = 6
    if (itemsInRow.length >= MAX_COLUMNS) {
      console.warn(`Maximum column limit (${MAX_COLUMNS}) reached for this row`)
      return false
    }
    
    // Find the index of the item being split
    const splitIndex = itemsInRow.findIndex(p => p.id === id)
    if (splitIndex === -1) return false

    // Remove the original item
    const remainingItems = items.filter(p => p.id !== id)

    // Parse original height or use default
    const originalHeight = typeof item.height === 'string' 
      ? parseInt(item.height) 
      : item.height

    // Ensure minimum height of 400px
    const newHeight = Math.max(originalHeight || 400, 400)
    const now = new Date().toISOString()

    // Extract base name (remove any existing " - Column X" suffixes to avoid name bloat)
    const baseName = item.name.replace(/\s*-\s*Column\s+\d+$/i, '').trim() || item.name
    
    // Truncate base name if needed to ensure final names fit within 50 char limit
    const maxBaseLength = 35 // Leave room for " - Column X" suffix
    const truncatedBaseName = baseName.length > maxBaseLength 
      ? baseName.substring(0, maxBaseLength).trim()
      : baseName

    // Create first item (keeps original content)
    const firstItem = {
      ...item,
      name: `${truncatedBaseName} - Column 1`.substring(0, 50), // Ensure max 50 chars
      width: '100%',
      height: `${newHeight}px`,
      updatedAt: now, // Update timestamp
    }

    // Create second item (empty) - insert after the first one
    const secondItem = createDefaultLayoutItem(item.row, item.col)
    secondItem.name = `${truncatedBaseName} - Column 2`.substring(0, 50) // Ensure max 50 chars
    secondItem.width = '100%'
    secondItem.height = `${newHeight}px`
    secondItem.col = item.col + 1 // Place it right after the first

    // Get other items in the same row (excluding the one being split), sorted by col
    const otherItemsInRow = remainingItems
      .filter(p => p.row === item.row)
      .sort((a, b) => a.col - b.col)

    // Create array with all items in the row, using original col values for sorting
    // The two new items will be inserted at the split point
    const allItemsInRow: Array<{ item: typeof firstItem | typeof secondItem | typeof otherItemsInRow[0], sortCol: number }> = []
    
    // Add items before the split point
    otherItemsInRow.forEach(p => {
      if (p.col < item.col) {
        allItemsInRow.push({ item: p, sortCol: p.col })
      }
    })
    
    // Add the two new items at the split point
    allItemsInRow.push({ item: firstItem, sortCol: item.col })
    allItemsInRow.push({ item: secondItem, sortCol: item.col + 1 })
    
    // Add items after the split point (shifted)
    otherItemsInRow.forEach(p => {
      if (p.col > item.col) {
        allItemsInRow.push({ item: p, sortCol: p.col + 1 })
      }
    })
    
    // Sort by sortCol to maintain proper order
    allItemsInRow.sort((a, b) => a.sortCol - b.sortCol)

    // Normalize all col values to be sequential (1, 2, 3, 4, 5, ...)
    // This ensures equal width distribution in the grid regardless of where column was added
    const normalizedItems = allItemsInRow.map((entry, index) => {
      return {
        ...entry.item,
        col: index + 1, // Sequential: 1, 2, 3, 4, 5...
        width: '100%',
        height: `${newHeight}px`,
        updatedAt: now, // Update timestamp for consistency
      }
    })

    // Combine all items: others from different rows + normalized from same row
    const updatedLayout = {
      ...layout,
      items: [
        ...remainingItems.filter(p => p.row !== item.row),
        ...normalizedItems,
      ]
    }

    // Debug: Log validation errors if save fails
    const result = await saveLayout(updatedLayout)
    if (!result) {
      const finalItems = updatedLayout.items || []
      console.error('Failed to save layout after split. Layout structure:', {
        totalItems: finalItems.length,
        itemsInRow: finalItems.filter(p => p.row === item.row).length,
        firstItem: {
          id: firstItem.id,
          name: firstItem.name,
          nameLength: firstItem.name.length,
          row: firstItem.row,
          col: firstItem.col,
          hasUpdatedAt: !!firstItem.updatedAt,
        },
        secondItem: {
          id: secondItem.id,
          name: secondItem.name,
          nameLength: secondItem.name.length,
          row: secondItem.row,
          col: secondItem.col,
          hasCreatedAt: !!secondItem.createdAt,
          hasUpdatedAt: !!secondItem.updatedAt,
        }
      })
    }
    
    return result
  }, [layout, saveLayout])
  
  // Legacy: splitPlaceholder (deprecated, kept for backward compatibility)
  const splitPlaceholder = splitLayoutItem
  
  // Insert component into layout item
  const insertComponent = useCallback(async (
    itemId: string,
    componentName: string,
    componentPath?: string,
    props?: Record<string, unknown>
  ) => {
    if (!layout) return false

    const items = layout.items || layout.placeholders || []
    const updatedItems = items.map(item =>
      item.id === itemId
        ? {
            ...item,
            component: componentName,
            componentPath: componentPath,
            props: props || {},
            updatedAt: new Date().toISOString()
          }
        : item
    )

    const updatedLayout = {
      ...layout,
      items: updatedItems
    }

    return await saveLayout(updatedLayout)
  }, [layout, saveLayout])

  // Remove component from layout item
  const removeComponent = useCallback(async (itemId: string) => {
    if (!layout) return false

    const items = layout.items || layout.placeholders || []
    const updatedItems = items.map(item =>
      item.id === itemId
        ? {
            ...item,
            component: null,
            props: undefined,
            componentPath: undefined,
            updatedAt: new Date().toISOString()
          }
        : item
    )

    const updatedLayout = {
      ...layout,
      items: updatedItems
    }

    return await saveLayout(updatedLayout)
  }, [layout, saveLayout])

  // Update component path (used when promoting to library)
  const updateComponentPath = useCallback(async (
    itemId: string,
    newComponentName: string,
    newComponentPath: string
  ) => {
    if (!layout) return false

    const items = layout.items || layout.placeholders || []
    const updatedItems = items.map(item =>
      item.id === itemId
        ? {
            ...item,
            component: newComponentName,
            componentPath: newComponentPath,
            updatedAt: new Date().toISOString()
          }
        : item
    )

    const updatedLayout = {
      ...layout,
      items: updatedItems
    }

    return await saveLayout(updatedLayout)
  }, [layout, saveLayout])

  // Get layout items (prefer items, fallback to placeholders for backward compatibility)
  const layoutItems = layout?.items || layout?.placeholders || []

  return {
    layout,
    loading,
    error,
    layoutItems, // Primary: use layoutItems
    // Current functions
    insertComponent,
    removeComponent,
    updateComponentPath,
    saveLayout,
    // Legacy exports (deprecated - kept for backward compatibility only)
    // These should not be used in new code. Use layoutItems and ComponentRenderer instead.
    placeholders: layoutItems, // @deprecated Use layoutItems instead
    addPlaceholder, // @deprecated Internal use only - not for public API
    updatePlaceholder, // @deprecated Internal use only - not for public API
    deletePlaceholder, // @deprecated Internal use only - not for public API
    splitPlaceholder, // @deprecated Internal use only - not for public API
    getPlaceholder, // @deprecated Internal use only - not for public API
  }
}