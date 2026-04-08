/**
 * Component Registry
 * Scans filesystem and catalogs available components
 */

import type { ComponentMetadata, ComponentRegistry } from "@/types/component"
import { readdir, stat } from "fs/promises"
import { join, relative, basename, extname } from "path"
import { existsSync } from "fs"

/**
 * Component directory mappings
 * Only new structure: builder and complete
 */
const COMPONENT_DIRECTORIES = {
  builder: join(process.cwd(), 'src', 'components', 'builder'),
  complete: join(process.cwd(), 'src', 'components', 'complete'),
  prosera: join(process.cwd(), 'src', 'components', 'prosera'), // Infrastructure - excluded from registry
  shared: join(process.cwd(), 'src', 'components', 'shared'),
  'page-specific': join(process.cwd(), 'src', 'app'),
} as const

/**
 * Extract component name from file path
 */
function extractComponentName(filePath: string, fileName: string): string {
  // Remove extension
  const nameWithoutExt = basename(fileName, extname(fileName))
  
  // Convert kebab-case to PascalCase
  // e.g., "user00_stats-card" -> "User00StatsCard"
  const pascalCase = nameWithoutExt
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  
  return pascalCase
}

/**
 * Generate component ID from file path
 */
function generateComponentId(filePath: string, category: string, subcategory?: string): string {
  // Get relative path from src
  const relativePath = relative(join(process.cwd(), 'src'), filePath)
  
  // Remove extension and convert to kebab-case
  const id = relativePath
    .replace(/\.tsx?$/, '')
    .replace(/\//g, '-')
    .toLowerCase()
  
  return id
}

/**
 * Generate display name from component name
 */
function generateDisplayName(componentName: string): string {
  // Remove user00_ prefix if present
  const withoutPrefix = componentName.replace(/^User00/, '')
  
  // Add spaces before capital letters
  const withSpaces = withoutPrefix.replace(/([A-Z])/g, ' $1').trim()
  
  // If empty after removing prefix, use original
  return withSpaces || componentName
}

/**
 * Extract tags from file path and name
 */
function extractTags(filePath: string, componentName: string): string[] {
  const tags: string[] = []
  
  // Add component name words
  const words = componentName
    .replace(/([A-Z])/g, ' $1')
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 2)
  
  tags.push(...words)
  
  // Add path segments
  const pathParts = filePath.split(/[/\\]/)
  pathParts.forEach(part => {
    if (part && part !== 'src' && part !== 'components' && !part.includes('.')) {
      tags.push(part.toLowerCase())
    }
  })
  
  return [...new Set(tags)] // Remove duplicates
}

/**
 * Determine category and subcategory from file path
 */
function categorizeComponent(filePath: string): {
  category: 'builder' | 'complete' | 'shared' | 'custom' | 'page-specific'
  subcategory?: 'ui' | 'studio' | 'prosera'
} {
  const normalizedPath = filePath.replace(/\\/g, '/')
  
  // Exclude prosera infrastructure components
  if (normalizedPath.includes('/components/prosera/')) {
    return { category: 'custom', subcategory: 'prosera' } // Marked but will be filtered out
  }
  
  // New structure: builder and complete only
  if (normalizedPath.includes('/components/builder/')) {
    return { category: 'builder' }
  }
  if (normalizedPath.includes('/components/complete/')) {
    return { category: 'complete' }
  }
  
  // Check shared
  if (normalizedPath.includes('/components/shared/')) {
    return { category: 'shared' }
  }
  
  // Check page-specific (in app directory)
  if (normalizedPath.includes('/app/') && normalizedPath.includes('/components/')) {
    return { category: 'page-specific' }
  }
  
  // Default to custom
  return { category: 'custom' }
}

/**
 * Generate import path from file path
 */
function generateImportPath(filePath: string): string {
  const relativePath = relative(join(process.cwd(), 'src'), filePath)
  const withoutExt = relativePath.replace(/\.tsx?$/, '')
  
  // Convert to @/ alias format
  return `@/${withoutExt}`
}

/**
 * Recursively scan directory for .tsx files
 */
async function scanDirectory(dirPath: string): Promise<string[]> {
  const files: string[] = []
  
  if (!existsSync(dirPath)) {
    return files
  }
  
  try {
    const entries = await readdir(dirPath, { withFileTypes: true })
    
    for (const entry of entries) {
      const fullPath = join(dirPath, entry.name)
      
      if (entry.isDirectory()) {
        // Skip node_modules, .next, etc.
        if (entry.name.startsWith('.') || entry.name === 'node_modules') {
          continue
        }
        const subFiles = await scanDirectory(fullPath)
        files.push(...subFiles)
      } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
        // Skip test files, types, utils
        if (
          entry.name.includes('.test.') ||
          entry.name.includes('.spec.') ||
          entry.name.includes('.stories.') ||
          entry.name === 'types.ts' ||
          entry.name === 'utils.ts' ||
          entry.name === 'README.md'
        ) {
          continue
        }
        files.push(fullPath)
      }
    }
  } catch (error) {
    console.error(`Error scanning directory ${dirPath}:`, error)
  }
  
  return files
}

/**
 * Process a component file and extract metadata
 * Only processes files that actually exist
 */
function processComponentFile(filePath: string): ComponentMetadata | null {
  try {
    // Verify file exists before processing
    if (!existsSync(filePath)) {
      console.warn(`Component file does not exist: ${filePath}`)
      return null
    }

    const fileName = basename(filePath)
    const { category, subcategory } = categorizeComponent(filePath)
    const componentName = extractComponentName(filePath, fileName)
    const id = generateComponentId(filePath, category, subcategory)
    const displayName = generateDisplayName(componentName)
    const tags = extractTags(filePath, componentName)
    const path = generateImportPath(filePath)
    
    return {
      id,
      name: componentName,
      displayName,
      category,
      subcategory,
      path,
      filePath: relative(join(process.cwd(), 'src'), filePath),
      tags,
      description: undefined, // Could be extracted from JSDoc comments in future
      props: undefined, // Could be extracted from TypeScript types in future
    }
  } catch (error) {
    console.error(`Error processing component file ${filePath}:`, error)
    return null
  }
}

/**
 * Scan all component directories and build registry
 * New structure: builder and complete directories only
 */
export async function buildComponentRegistry(): Promise<ComponentRegistry> {
  const components: ComponentMetadata[] = []
  
  // Scan new structure: complete components (for page picker)
  if (existsSync(COMPONENT_DIRECTORIES.complete)) {
    const files = await scanDirectory(COMPONENT_DIRECTORIES.complete)
    for (const file of files) {
      const metadata = processComponentFile(file)
      if (metadata) {
        components.push(metadata)
      }
    }
  }
  
  // Scan new structure: builder components (for component builder tool)
  if (existsSync(COMPONENT_DIRECTORIES.builder)) {
    const files = await scanDirectory(COMPONENT_DIRECTORIES.builder)
    for (const file of files) {
      const metadata = processComponentFile(file)
      if (metadata) {
        components.push(metadata)
      }
    }
  }
  
  // Filter out prosera infrastructure components
  const filteredComponents = components.filter(c => 
    !c.filePath.includes('/components/prosera/')
  )
  
  // Calculate category counts
  const categories = {
    builder: filteredComponents.filter(c => c.category === 'builder').length,
    complete: filteredComponents.filter(c => c.category === 'complete').length,
    shared: filteredComponents.filter(c => c.category === 'shared').length,
    custom: filteredComponents.filter(c => c.category === 'custom').length,
    'page-specific': filteredComponents.filter(c => c.category === 'page-specific').length,
  }
  
  // Calculate subcategory counts
  const subcategories = {
    ui: filteredComponents.filter(c => c.subcategory === 'ui').length,
    studio: filteredComponents.filter(c => c.subcategory === 'studio').length,
    prosera: 0, // Always 0 since we filter them out
  }
  
  return {
    components: filteredComponents,
    categories,
    subcategories,
  }
}

/**
 * Filter components by search query and category
 */
export function filterComponents(
  components: ComponentMetadata[],
  searchQuery: string,
  category?: 'builder' | 'complete' | 'shared' | 'custom' | 'page-specific' | 'all',
  subcategory?: 'ui' | 'studio' | 'prosera' | 'all'
): ComponentMetadata[] {
  let filtered = [...components]
  
  // Filter by category
  if (category && category !== 'all') {
    filtered = filtered.filter(c => c.category === category)
  }
  
  // Filter by subcategory
  if (subcategory && subcategory !== 'all') {
    filtered = filtered.filter(c => c.subcategory === subcategory)
  }
  
  // Filter by search query
  if (searchQuery.trim()) {
    const query = searchQuery.toLowerCase().trim()
    filtered = filtered.filter(component => {
      // Search in name, displayName, tags
      const searchableText = [
        component.name.toLowerCase(),
        component.displayName.toLowerCase(),
        ...component.tags.map(t => t.toLowerCase()),
        component.path.toLowerCase(),
      ].join(' ')
      
      return searchableText.includes(query)
    })
  }
  
  return filtered
}

