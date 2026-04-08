/**
 * Layout Generator
 * Creates default .layout.json for pages
 */

import type { PageLayout } from "@/types/layout"
import { DEFAULT_LAYOUT, createDefaultLayoutItem } from "@/lib/layout-schema"

/**
 * Generate default layout for a page (no starter items - items are created when components are added)
 */
export function generateDefaultLayout(
  pageName: string,
  pageRoute: string
): PageLayout {
  const layout: PageLayout = {
    ...DEFAULT_LAYOUT,
    pageName,
    pageRoute,
    lastModified: new Date().toISOString(),
    items: [] // Start with empty items array - items are created when components are assigned
  }
  
  return layout
}

/**
 * Check if a page has a layout file
 */
export async function hasLayout(pageRoute: string): Promise<boolean> {
  try {
    const response = await fetch(`/api/layout/read?route=${encodeURIComponent(pageRoute)}`)
    return response.ok
  } catch {
    return false
  }
}

/**
 * Initialize layout for a page if it doesn't exist
 */
export async function initializeLayoutIfNeeded(
  pageName: string,
  pageRoute: string
): Promise<PageLayout | null> {
  const exists = await hasLayout(pageRoute)
  
  if (exists) {
    // Layout already exists, don't overwrite
    return null
  }
  
  // Generate and save default layout
  const layout = generateDefaultLayout(pageName, pageRoute)
  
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
    console.error('Failed to initialize layout')
    return null
  }
  
  return layout
}