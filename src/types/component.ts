/**
 * Component Registry Types
 * Defines types for component discovery, metadata, and picker
 */

/**
 * Component category types
 */
export type ComponentCategory = 'builder' | 'complete' | 'shared' | 'custom' | 'page-specific'

/**
 * Component subcategory (for standard library)
 */
export type ComponentSubcategory = 'ui' | 'studio' | 'prosera'

/**
 * Component metadata extracted from filesystem
 */
export type ComponentMetadata = {
  // Unique identifier (kebab-case from file path)
  id: string
  
  // Component name (from export)
  name: string
  
  // Display name (human-readable)
  displayName: string
  
  // Category
  category: ComponentCategory
  
  // Subcategory (for standard library components)
  subcategory?: ComponentSubcategory
  
  // Import path (e.g., "@/components/ui/button")
  path: string
  
  // File path relative to src
  filePath: string
  
  // Optional description
  description?: string
  
  // Searchable tags
  tags: string[]
  
  // Component props schema (optional, for future use)
  props?: Record<string, {
    type: string
    default?: unknown
    required?: boolean
  }>
  
  // Aspect ratio hint (optional)
  aspectRatio?: string
  
  // Thumbnail path (optional, for future use)
  thumbnail?: string
}

/**
 * Component registry response
 */
export type ComponentRegistry = {
  components: ComponentMetadata[]
  categories: {
    builder: number
    complete: number
    shared: number
    custom: number
    'page-specific': number
  }
  subcategories: {
    ui: number
    studio: number
    prosera: number
  }
}

/**
 * Component picker filter state
 */
export type ComponentPickerFilter = {
  searchQuery: string
  category: ComponentCategory | 'all'
  subcategory?: ComponentSubcategory | 'all'
}

