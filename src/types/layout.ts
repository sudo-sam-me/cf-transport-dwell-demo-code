/**
 * Layout System Types
 * Defines the structure for page layouts stored in .layout.json files
 */

import type { ElementType } from "react"

/**
 * LayoutItem - represents a container for components on a page
 * (Previously called "Placeholder" - renamed for clarity)
 */
export type LayoutItem = {
  // Unique identifier (system-generated)
  id: string
  
  // Human-readable name (user-editable)
  name: string
  
  // Optional description for context
  description?: string
  
  // Dimensions
  width: string | number  // e.g., "50%", "800px", 800
  height: string | number // e.g., "400px", 400
  
  // Grid position
  row: number
  col: number
  colSpan?: number  // How many columns to span (default: 1)
  
  // Component reference
  component: string | null  // e.g., "User00VendorTable" or null if empty
  
  // Component import path (from registry, for reliable loading)
  componentPath?: string  // e.g., "@/components/complete/data-table-11"
  
  // Component props override
  props?: Record<string, unknown>
  
  // Data source (for components that need data)
  dataSource?: string  // e.g., "./data/sales-data.csv"
  
  // Metadata
  createdAt: string  // ISO timestamp
  updatedAt: string  // ISO timestamp
}

/**
 * Layout configuration for a page
 */
export type PageLayout = {
  // Schema version for migration support
  version: string
  
  // Last modified timestamp
  lastModified: string
  
  // Page metadata
  pageName: string
  pageRoute: string
  
  // Grid configuration
  grid: {
    columns: number      // Total columns (e.g., 12)
    gap: string          // Gap between layout items (e.g., "1rem")
    maxWidth?: string    // Max width of content area
  }
  
  // Array of layout items
  items: LayoutItem[]
  
  // Legacy: placeholders field for backward compatibility (deprecated)
  placeholders?: LayoutItem[]
}

/**
 * LayoutItem creation input (minimal required fields)
 */
export type CreateLayoutItemInput = {
  name?: string
  description?: string
  width?: string | number
  height?: string | number
  row: number
  col: number
  colSpan?: number
}

/**
 * LayoutItem update input (partial fields)
 */
export type UpdateLayoutItemInput = Partial<Omit<LayoutItem, 'id' | 'createdAt'>>

/**
 * Component reference for picker
 */
export type ComponentReference = {
  id: string
  name: string
  displayName: string
  category: 'standard' | 'shared' | 'custom' | 'page-specific'
  path: string
  description?: string
  tags?: string[]
  icon?: ElementType
}

/**
 * Layout validation result
 */
export type LayoutValidationResult = {
  valid: boolean
  errors: LayoutValidationError[]
  warnings: LayoutValidationWarning[]
}

export type LayoutValidationError = {
  field: string
  message: string
  layoutItem?: string  // LayoutItem ID if error is specific to one
  placeholder?: string  // Legacy: Placeholder ID (deprecated, use layoutItem)
}

export type LayoutValidationWarning = {
  field: string
  message: string
  layoutItem?: string  // LayoutItem ID if error is specific to one
  placeholder?: string  // Legacy: Placeholder ID (deprecated, use layoutItem)
}

/**
 * @deprecated Use LayoutItem instead. This alias is for backward compatibility only.
 */
export type Placeholder = LayoutItem