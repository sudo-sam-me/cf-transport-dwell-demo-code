/**
 * Layout Spacing Configuration
 * Global spacing values for component layout
 */

export type SpacingConfig = {
  componentToTitle: string  // Spacing from page title to first component (e.g., "mt-6" or "24px")
  componentToFooter: string  // Spacing from last component to footer (e.g., "mb-8" or "32px")
  betweenComponents: string // Spacing between component rows (e.g., "space-y-4" or "16px")
  betweenColumns: string    // Spacing between columns in same row (e.g., "gap-4" or "16px")
}

export const DEFAULT_SPACING_CONFIG: SpacingConfig = {
  componentToTitle: "mt-6",      // 24px
  componentToFooter: "mb-8",     // 32px
  betweenComponents: "space-y-6", // 24px (matches current hardcoded usage)
  betweenColumns: "gap-4",       // 16px
}

/**
 * Load spacing config from file system
 */
export async function loadSpacingConfig(): Promise<SpacingConfig> {
  try {
    const response = await fetch('/api/layout-spacing/read')
    if (!response.ok) {
      return DEFAULT_SPACING_CONFIG
    }
    const data = await response.json()
    if (data.success && data.config) {
      return data.config
    }
    return DEFAULT_SPACING_CONFIG
  } catch (error) {
    console.error('Error loading spacing config:', error)
    return DEFAULT_SPACING_CONFIG
  }
}


