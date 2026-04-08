/**
 * Component Renderer
 * Dynamically renders components based on component name from placeholder
 * First tries to load from local page components, then falls back to dynamic imports
 */

"use client"

import { useEffect, useState, type ReactElement } from "react"
import type { LayoutItem } from "@/types/layout"
import { Button } from "@/components/ui/button"
import { usePageComponentsContext } from "./page-components-context"

interface ComponentRendererProps {
  placeholder: LayoutItem  // Keep prop name as "placeholder" for backward compatibility
  className?: string
  onRemoveComponent?: (itemId: string) => Promise<boolean>
}

// Component cache to avoid re-importing
const componentCache = new Map<string, React.ComponentType<any>>()

/**
 * Dynamically import and render a component
 * Uses the path from registry if available, otherwise falls back to path guessing
 */
async function loadComponent(componentName: string, componentPath?: string): Promise<React.ComponentType<any> | null> {
  // Check cache first (use path as key if available, otherwise name)
  const cacheKey = componentPath || componentName
  if (componentCache.has(cacheKey)) {
    return componentCache.get(cacheKey)!
  }

  try {
    // Convert component name to kebab-case for file path matching
    const kebabCase = componentName
      .replace(/([A-Z])/g, '-$1')
      .toLowerCase()
      .replace(/^-/, '')
      .replace(/^user00-/, 'user00_') // Handle user00_ prefix

    // If componentPath is provided, extract the exact file name to use
    let exactFileName: string | null = null
    let category: string | null = null
    if (componentPath) {
      const pathParts = componentPath.split('/')
      exactFileName = pathParts[pathParts.length - 1]
      // Extract category from path
      if (componentPath.includes('/complete/')) {
        category = 'complete'
      } else if (componentPath.includes('/builder/')) {
        category = 'builder'
      } else if (componentPath.includes('/ui/')) {
        category = 'ui'
      } else if (componentPath.includes('/shadcn-studio/blocks/')) {
        category = 'shadcn-studio/blocks'
      } else if (componentPath.includes('/shadcn-studio/button-group/')) {
        category = 'shadcn-studio/button-group'
      } else if (componentPath.includes('/shadcn-studio/data-table/')) {
        category = 'shadcn-studio/data-table'
      } else if (componentPath.includes('/shadcn-studio/date-picker/')) {
        category = 'shadcn-studio/date-picker'
      } else if (componentPath.includes('/custom/')) {
        category = 'custom'
      } else if (componentPath.includes('/prosera/')) {
        category = 'prosera'
      } else if (componentPath.includes('/shadcn-studio/')) {
        category = 'shadcn-studio/blocks'
      }
      console.log(`ComponentPath: ${componentPath}, fileName: ${exactFileName}, category: ${category}, kebabCase: ${kebabCase}`)
    }

    // Build all possible paths - we need to use the exact fileName from componentPath
    // when available, but we still need static string literals for Next.js
    // Since we can't use template literals with variables, we'll try a different approach:
    // Use the componentPath directly if it's a known pattern, otherwise fall back to kebabCase
    
    // For now, let's try importing using the exact path pattern when componentPath is provided
    // We'll use a helper that maps known file names to static paths
    const getStaticPath = (cat: string | null, fileName: string): string | null => {
      if (!cat) return null
      
      // Return static string literals based on category
      // Only new structure: complete and builder
      switch (cat) {
        case 'complete':
          return `@/components/complete/${fileName}` as const
        case 'builder':
          return `@/components/builder/${fileName}` as const
        default:
          return null
      }
    }

    // Build ordered paths - prioritize exact path from componentPath
    const orderedPaths: string[] = []
    
    // If we have exact fileName and category, try that path first
    if (exactFileName && category) {
      const exactPath = getStaticPath(category, exactFileName)
      if (exactPath) {
        orderedPaths.push(exactPath)
      }
    }
    
    // Add all other possible paths using kebabCase (fallback)
    // Only new structure: complete and builder
    const fileNameToUse = exactFileName || kebabCase
    orderedPaths.push(
      `@/components/complete/${fileNameToUse}`,
      `@/components/builder/${fileNameToUse}`,
    )
    
    // Remove duplicates while preserving order
    const uniquePaths = Array.from(new Set(orderedPaths))

    // Try each path with static import
    const attemptedPaths: string[] = []
    const errors: string[] = []
    
    // Special handling for known complete components - try direct import first
    if (category === 'complete' && exactFileName === 'cta-vendor-recommendation') {
      try {
        const module = await import('@/components/complete/cta-vendor-recommendation')
        const Component = module.default
        if (Component && typeof Component === 'function') {
          componentCache.set(cacheKey, Component)
          console.log(`✅ Successfully loaded component "${componentName}" from direct import`)
          return Component
        }
      } catch (e: any) {
        console.warn(`Direct import failed, trying other paths:`, e?.message)
      }
    }
    
    if (category === 'complete' && exactFileName === 'service-level-table-stats') {
      try {
        const module = await import('@/components/complete/service-level-table-stats')
        const Component = module.default
        if (Component && typeof Component === 'function') {
          componentCache.set(cacheKey, Component)
          console.log(`✅ Successfully loaded component "${componentName}" from direct import`)
          return Component
        }
      } catch (e: any) {
        console.warn(`Direct import failed, trying other paths:`, e?.message)
      }
    }
    
    for (const path of uniquePaths) {
      attemptedPaths.push(path)
      try {
        // Use dynamic import with static string (Next.js can analyze this)
        const module = await import(/* @vite-ignore */ path)
        // Try different export patterns
        const Component = 
          module.default || 
          module[componentName] || 
          module[componentName.replace(/^User00/, '')] ||
          Object.values(module).find((exp: any) => typeof exp === 'function') as React.ComponentType<any>
        
        if (Component && typeof Component === 'function') {
          componentCache.set(cacheKey, Component)
          console.log(`✅ Successfully loaded component "${componentName}" from path: ${path}`)
          return Component
        } else {
          errors.push(`${path}: Module loaded but no valid component export found`)
        }
      } catch (e: any) {
        // Log the error for debugging
        const errorMsg = e?.message || String(e)
        errors.push(`${path}: ${errorMsg}`)
        // Continue to next path
        continue
      }
    }

    console.warn(`❌ Component "${componentName}" not found. ComponentPath: ${componentPath || 'none'}, KebabCase: ${kebabCase}`)
    console.warn(`Attempted paths (${attemptedPaths.length}):`, attemptedPaths)
    if (errors.length > 0) {
      console.warn(`Import errors:`, errors)
    }
    return null
  } catch (error) {
    console.error(`Error loading component "${componentName}":`, error)
    return null
  }
}

/**
 * Component Renderer
 * Renders a component dynamically based on placeholder.component
 */
export function ComponentRenderer({ placeholder, className, onRemoveComponent }: ComponentRendererProps) {
  const [Component, setComponent] = useState<React.ComponentType<any> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const pageComponentsContext = usePageComponentsContext()

  useEffect(() => {
    if (!placeholder.component) {
      setComponent(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    // First, try to get component from local page components
    if (pageComponentsContext) {
      const localComponent = pageComponentsContext.components.get(placeholder.component)
      if (localComponent) {
        setComponent(() => localComponent)
        setLoading(false)
        return
      }
    }

    // Fall back to dynamic loading
    loadComponent(placeholder.component, placeholder.componentPath)
      .then((LoadedComponent) => {
        if (LoadedComponent) {
          setComponent(() => LoadedComponent)
        } else {
          setError(`Component "${placeholder.component}" not found`)
        }
      })
      .catch((err) => {
        console.error('Error loading component:', err)
        setError(`Failed to load component "${placeholder.component}"`)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [placeholder.component, placeholder.componentPath, pageComponentsContext])

  if (loading) {
    return (
      <div className={`flex items-center justify-center p-8 ${className || ''}`}>
        <p className="text-sm text-muted-foreground">Loading component...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`flex flex-col items-center justify-center p-8 space-y-4 ${className || ''}`}>
        <div className="text-center space-y-2">
          <p className="text-sm text-destructive font-medium">{error}</p>
          <p className="text-xs text-muted-foreground">
            Component: {placeholder.component}
          </p>
        </div>
        {onRemoveComponent && (
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await onRemoveComponent(placeholder.id)
            }}
            className="mt-2"
          >
            Remove Component
          </Button>
        )}
      </div>
    )
  }

  if (!Component) {
    return null
  }

  // Render component with props from placeholder
  try {
    return (
      <div className={className || ''}>
        <Component {...(placeholder.props || {})} />
      </div>
    )
  } catch (renderError) {
    console.error('Error rendering component:', renderError)
    return (
      <div className={`flex flex-col items-center justify-center p-8 space-y-4 ${className || ''}`}>
        <div className="text-center space-y-2">
          <p className="text-sm text-destructive font-medium">Error rendering component</p>
          <p className="text-xs text-muted-foreground">
            {renderError instanceof Error ? renderError.message : 'Unknown error'}
          </p>
        </div>
        {onRemoveComponent && (
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await onRemoveComponent(placeholder.id)
            }}
            className="mt-2"
          >
            Remove Component
          </Button>
        )}
      </div>
    )
  }
}

