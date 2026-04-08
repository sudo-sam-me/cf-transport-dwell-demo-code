/**
 * Layout I/O Functions
 * Read and write .layout.json files
 */

import type { PageLayout } from "@/types/layout"
import { validateLayout } from "@/lib/layout-schema"

/**
 * Read layout from API
 * Client-side function to fetch layout for a page
 */
export async function readLayout(pageRoute: string): Promise<PageLayout | null> {
  try {
    const response = await fetch(`/api/layout/read?route=${encodeURIComponent(pageRoute)}`)
    
    if (!response.ok) {
      if (response.status === 404) {
        // Layout file doesn't exist yet
        return null
      }
      throw new Error(`Failed to read layout: ${response.statusText}`)
    }
    
    const data = await response.json()
    
    // Migrate old format (placeholders) to new format (items) if needed
    if (data.placeholders && !data.items) {
      data.items = data.placeholders
      // Don't delete placeholders field yet - keep for backward compatibility during transition
    }
    
    // Ensure items array exists (fallback to empty array)
    if (!data.items) {
      data.items = []
    }
    
    // Validate the layout
    const validation = validateLayout(data)
    if (!validation.valid) {
      console.error('Layout validation errors:', validation.errors)
      throw new Error('Invalid layout file')
    }
    
    return data as PageLayout
  } catch (error) {
    console.error('Error reading layout:', error)
    return null
  }
}

/**
 * Write layout to API
 * Client-side function to save layout for a page
 */
export async function writeLayout(pageRoute: string, layout: PageLayout): Promise<boolean> {
  try {
    // Validate before sending
    const validation = validateLayout(layout)
    if (!validation.valid) {
      console.error('Cannot save invalid layout:', validation.errors)
      return false
    }
    
    // Update lastModified timestamp
    layout.lastModified = new Date().toISOString()
    
    const response = await fetch('/api/layout/write', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        route: pageRoute,
        layout
      })
    })
    
    if (!response.ok) {
      throw new Error(`Failed to write layout: ${response.statusText}`)
    }
    
    return true
  } catch (error) {
    console.error('Error writing layout:', error)
    return false
  }
}