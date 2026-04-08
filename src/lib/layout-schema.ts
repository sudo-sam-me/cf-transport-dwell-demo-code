/**
 * Layout Schema Validation
 * Validates .layout.json files against the schema
 */

import type { 
  PageLayout, 
  LayoutItem, 
  LayoutValidationResult,
  LayoutValidationError,
  LayoutValidationWarning
} from "@/types/layout"

/**
 * Default layout configuration for new pages
 */
export const DEFAULT_LAYOUT: PageLayout = {
  version: "1.0",
  lastModified: new Date().toISOString(),
  pageName: "New Page",
  pageRoute: "/new-page",
  grid: {
    columns: 12,
    gap: "1rem",
    maxWidth: "1280px"
  },
  items: []
}

/**
 * Create a new empty layout item with defaults
 */
export function createDefaultLayoutItem(row: number, col: number): LayoutItem {
  const id = `layout-item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const now = new Date().toISOString()
  
  return {
    id,
    name: `Empty Section ${row}`,
    description: undefined,
    width: "100%",
    height: "500px",
    row,
    col,
    colSpan: 1,
    component: null,
    props: {},
    dataSource: undefined,
    createdAt: now,
    updatedAt: now
  }
}

/**
 * Validate a layout configuration
 */
type LayoutCandidate = Partial<PageLayout> & { items?: unknown; placeholders?: unknown }

export function validateLayout(layout: unknown): LayoutValidationResult {
  const errors: LayoutValidationError[] = []
  const warnings: LayoutValidationWarning[] = []
  if (!layout || typeof layout !== "object") {
    errors.push({ field: "layout", message: "Layout must be an object" })
    return {
      valid: errors.length === 0,
      errors,
      warnings,
    }
  }

  const layoutObj = layout as LayoutCandidate

  if (!layoutObj.version) {
    errors.push({ field: "version", message: "Version is required" })
  }

  if (!layoutObj.lastModified) {
    errors.push({
      field: "lastModified",
      message: "Last modified timestamp is required",
    })
  }

  if (!layoutObj.pageName) {
    errors.push({ field: "pageName", message: "Page name is required" })
  }

  if (!layoutObj.pageRoute) {
    errors.push({ field: "pageRoute", message: "Page route is required" })
  }

  if (!layoutObj.grid) {
    errors.push({ field: "grid", message: "Grid configuration is required" })
  } else {
    if (
      typeof layoutObj.grid.columns !== "number" ||
      layoutObj.grid.columns < 1
    ) {
      errors.push({
        field: "grid.columns",
        message: "Grid columns must be a positive number",
      })
    }

    if (!layoutObj.grid.gap) {
      errors.push({ field: "grid.gap", message: "Grid gap is required" })
    }
  }

  // Support both items (new) and placeholders (legacy) for backward compatibility
  const itemsArray = layoutObj.items || layoutObj.placeholders
  
  if (!Array.isArray(itemsArray)) {
    errors.push({
      field: "items",
      message: "Layout items must be an array",
    })
  } else {
    itemsArray.forEach((item, index) => {
      const itemErrors = validateLayoutItem(item)
      const candidate = item as Partial<LayoutItem>
      errors.push(
        ...itemErrors.map((err) => ({
          ...err,
          layoutItem: candidate.id || `index-${index}`,
          placeholder: candidate.id || `index-${index}`, // Legacy support
        }))
      )

      const duplicates = itemsArray.filter((p) => {
        const current = p as Partial<LayoutItem>
        return current.id && candidate.id && current.id === candidate.id
      })

      if (duplicates.length > 1 && candidate.id) {
        errors.push({
          field: "id",
          message: `Duplicate layout item ID: ${candidate.id}`,
          layoutItem: candidate.id,
          placeholder: candidate.id, // Legacy support
        })
      }

      if (
        candidate.name &&
        /^(Empty Section|Section|Placeholder)\s*\d*$/i.test(candidate.name)
      ) {
        warnings.push({
          field: "name",
          message: "Consider using a more descriptive name",
          layoutItem: candidate.id,
          placeholder: candidate.id, // Legacy support
        })
      }
    })
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  }
}

/**
 * Validate a single layout item
 */
function validateLayoutItem(item: unknown): LayoutValidationError[] {
  const errors: LayoutValidationError[] = []
  if (!item || typeof item !== "object") {
    errors.push({
      field: "item",
      message: "Layout item must be an object",
    })
    return errors
  }

  const candidate = item as Partial<LayoutItem>

  if (!candidate.id) {
    errors.push({ field: "id", message: "Layout item ID is required" })
  }

  if (!candidate.name) {
    errors.push({ field: "name", message: "Layout item name is required" })
  } else if (candidate.name.length > 50) {
    errors.push({
      field: "name",
      message: "Layout item name must be 50 characters or less",
    })
  }

  if (candidate.description && candidate.description.length > 200) {
    errors.push({
      field: "description",
      message: "Description must be 200 characters or less",
    })
  }

  if (candidate.width === undefined || candidate.width === null) {
    errors.push({ field: "width", message: "Width is required" })
  }

  if (candidate.height === undefined || candidate.height === null) {
    errors.push({ field: "height", message: "Height is required" })
  }

  if (typeof candidate.row !== "number" || candidate.row < 1) {
    errors.push({ field: "row", message: "Row must be a positive number" })
  }

  if (typeof candidate.col !== "number" || candidate.col < 1) {
    errors.push({ field: "col", message: "Column must be a positive number" })
  }

  if (!candidate.createdAt) {
    errors.push({
      field: "createdAt",
      message: "Created timestamp is required",
    })
  }

  if (!candidate.updatedAt) {
    errors.push({
      field: "updatedAt",
      message: "Updated timestamp is required",
    })
  }
  
  return errors
}

/**
 * Generate a descriptive layout item name from component name
 */
export function generateLayoutItemName(componentName: string | null, location?: string): string {
  if (!componentName) {
    return location ? `Empty Section (${location})` : 'Empty Section'
  }
  
  // Remove "User00" prefix and convert PascalCase to spaces
  const readableName = componentName
    .replace(/^User00/, '')
    .replace(/([A-Z])/g, ' $1')
    .trim()
  
  if (location) {
    return `${location} ${readableName}`
  }
  
  return readableName
}

/**
 * Check if a layout item name is generic/non-descriptive
 */
export function isGenericLayoutItemName(name: string): boolean {
  return /^(Empty Section|Section|Placeholder|Container|Box|Area)\s*\d*$/i.test(name)
}