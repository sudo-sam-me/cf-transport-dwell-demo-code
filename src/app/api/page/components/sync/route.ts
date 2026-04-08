/**
 * API Route: Sync Page Components
 * POST /api/page/components/sync
 * Copies components from builder/complete to page directory, scans local components,
 * and updates page.tsx imports
 */

import { NextRequest, NextResponse } from "next/server"
import { readFile, writeFile, mkdir, readdir, access, copyFile } from "fs/promises"
import { join, dirname, basename, extname } from "path"
import { existsSync } from "fs"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

/**
 * Convert component name to kebab-case with page prefix
 */
function generatePageComponentName(pageRoute: string, originalComponentName: string): string {
  // Extract page name from route (e.g., "/vendor-sku" -> "vendor-sku")
  const pageName = pageRoute === "/" ? "home" : pageRoute.slice(1).replace(/\//g, "-")
  
  // Convert component name to kebab-case
  const kebabCase = originalComponentName
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .replace(/^-/, '')
  
  return `${pageName}-${kebabCase}`
}

/**
 * Convert component name to PascalCase with page prefix
 */
function generatePageComponentExportName(pageRoute: string, originalComponentName: string): string {
  const pageName = pageRoute === "/" ? "Home" : pageRoute.slice(1)
    .split('/')
    .map(part => part.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(''))
    .join('')
  
  // Convert original component name to PascalCase
  const componentPascal = originalComponentName
    .replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
    .replace(/^./, (letter) => letter.toUpperCase())
  
  return `${pageName}${componentPascal}`
}

/**
 * Extract component export name from file content
 */
function extractComponentExportName(content: string): string | null {
  // Try to find default export
  const defaultExportMatch = content.match(/export\s+default\s+(\w+)/)
  if (defaultExportMatch) {
    return defaultExportMatch[1]
  }
  
  // Try to find named export function
  const namedExportMatch = content.match(/export\s+(?:function|const)\s+(\w+)/)
  if (namedExportMatch) {
    return namedExportMatch[1]
  }
  
  return null
}

/**
 * Rename component export in file content
 */
function renameComponentExport(content: string, oldName: string, newName: string): string {
  // Replace export default ComponentName
  content = content.replace(
    new RegExp(`export\\s+default\\s+${oldName}\\b`, 'g'),
    `export default ${newName}`
  )
  
  // Replace export function ComponentName or export const ComponentName
  content = content.replace(
    new RegExp(`export\\s+(?:function|const)\\s+${oldName}\\b`, 'g'),
    `export const ${newName}`
  )
  
  // Replace const ComponentName = ... (for default exports)
  content = content.replace(
    new RegExp(`const\\s+${oldName}\\s*=\\s*\\(`, 'g'),
    `const ${newName} = (`
  )
  
  return content
}

/**
 * Copy component from source to page directory with renaming
 */
async function copyComponentToPage(
  sourcePath: string,
  targetDir: string,
  pageRoute: string,
  originalComponentName: string
): Promise<{ fileName: string; exportName: string }> {
  // Read source file
  const sourceContent = await readFile(sourcePath, 'utf-8')
  
  // Generate new names
  const newFileName = `${generatePageComponentName(pageRoute, originalComponentName)}.tsx`
  const newExportName = generatePageComponentExportName(pageRoute, originalComponentName)
  
  // Extract original export name
  const originalExportName = extractComponentExportName(sourceContent)
  
  // Rename component export if found
  let modifiedContent = sourceContent
  if (originalExportName) {
    modifiedContent = renameComponentExport(sourceContent, originalExportName, newExportName)
  }
  
  // Ensure target directory exists
  await mkdir(targetDir, { recursive: true })
  
  // Write to target
  const targetPath = join(targetDir, newFileName)
  await writeFile(targetPath, modifiedContent, 'utf-8')
  
  return {
    fileName: newFileName,
    exportName: newExportName
  }
}

/**
 * Scan page components directory for component files
 */
async function scanPageComponents(componentsDir: string): Promise<Array<{ fileName: string; exportName: string }>> {
  if (!existsSync(componentsDir)) {
    return []
  }
  
  const components: Array<{ fileName: string; exportName: string }> = []
  
  try {
    const files = await readdir(componentsDir)
    
    for (const file of files) {
      if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        const filePath = join(componentsDir, file)
        const content = await readFile(filePath, 'utf-8')
        const exportName = extractComponentExportName(content)
        
        if (exportName) {
          components.push({
            fileName: file,
            exportName
          })
        }
      }
    }
  } catch (error) {
    console.error(`Error scanning components directory ${componentsDir}:`, getErrorMessage(error))
  }
  
  return components
}

/**
 * Update page.tsx imports to include all local components and create component mapping
 * Returns true if the file was actually modified, false otherwise
 */
async function updatePageImports(
  pageFilePath: string,
  components: Array<{ fileName: string; exportName: string; originalName?: string }>,
  layoutItems: Array<{ component: string }>
): Promise<boolean> {
  // Read current page content
  const originalContent = await readFile(pageFilePath, 'utf-8')
  const lines = originalContent.split('\n')
  
  // Check for comment markers (new approach)
  const startMarker = '// AUTO-GENERATED: IMPORTS START - DO NOT MODIFY'
  const endMarker = '// AUTO-GENERATED: IMPORTS END - DO NOT MODIFY'
  
  let startMarkerIndex = -1
  let endMarkerIndex = -1
  
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(startMarker)) {
      startMarkerIndex = i
    }
    if (lines[i].includes(endMarker)) {
      endMarkerIndex = i
    }
  }
  
  // Generate new import statements for local components
  const newImports = components.map(comp => {
    const importPath = `./components/${comp.fileName.replace(/\.tsx?$/, '')}`
    return `import { ${comp.exportName} } from "${importPath}"`
  })
  
  // Create component mapping: original name -> renamed component
  let componentMapCode = ''
  if (components.length > 0) {
    const mappingEntries: string[] = []
    
    // Create mapping from layout items to renamed components
    for (const item of layoutItems) {
      const component = components.find(c => {
        // Match by checking if the export name contains the component name
        const kebabCase = item.component.replace(/([A-Z])/g, '-$1').toLowerCase()
        return c.fileName.includes(kebabCase)
      })
      
      if (component) {
        mappingEntries.push(`["${item.component}", ${component.exportName}]`)
      }
    }
    
    if (mappingEntries.length > 0) {
      componentMapCode = `\n  // Component mapping: original name -> local component\n  const pageComponents = new Map<string, React.ComponentType<any>>([\n    ${mappingEntries.join(',\n    ')}\n  ])\n`
    }
  }
  
  // Find where to insert component map (right after usePageComponents hook call)
  let insertMapIndex = -1
  const usePageComponentsPattern = /usePageComponents\(\s*\)/
  for (let i = 0; i < lines.length; i++) {
    if (usePageComponentsPattern.test(lines[i])) {
      insertMapIndex = i + 1
      break
    }
  }
  
  // If we couldn't find usePageComponents, insert after useLayout
  if (insertMapIndex === -1) {
    const useLayoutPattern = /const\s+{\s*[\s\S]*?}\s*=\s*useLayout\(/
    for (let i = 0; i < lines.length; i++) {
      if (useLayoutPattern.test(lines[i])) {
        // Find the end of useLayout destructuring
        for (let j = i + 1; j < lines.length; j++) {
          if (lines[j].trim() && !lines[j].trim().startsWith('//') && !lines[j].includes('useLayout')) {
            insertMapIndex = j
            break
          }
        }
        break
      }
    }
  }
  
  let updatedContent: string
  
  if (startMarkerIndex !== -1 && endMarkerIndex !== -1 && startMarkerIndex < endMarkerIndex) {
    // Use marker-based approach (new pages)
    // Extract existing imports between markers (excluding the markers themselves)
    const existingImportsSection = lines.slice(startMarkerIndex + 1, endMarkerIndex)
    
    // Parse complete import statements (handling both single-line and multi-line)
    const preservedImports: string[] = []
    let currentImport: string[] = []
    let braceCount = 0
    let inImport = false
    
    for (let i = 0; i < existingImportsSection.length; i++) {
      const line = existingImportsSection[i]
      const trimmed = line.trim()
      
      // Check if this line starts a new import
      if (trimmed.startsWith('import ')) {
        // If we were building an import, save it first
        if (currentImport.length > 0) {
          const importBlock = currentImport.join('\n')
          // Only preserve if it's not a local component import
          if (!importBlock.includes('./components/')) {
            preservedImports.push(importBlock)
          }
          currentImport = []
        }
        
        // Start new import
        currentImport = [line]
        inImport = true
        braceCount = 0
        
        // Count braces in this line
        for (const char of line) {
          if (char === '{') braceCount++
          if (char === '}') braceCount--
        }
        
        // Check if import is complete on this line
        if (trimmed.includes(' from ') && braceCount === 0) {
          // Single-line import complete
          const importBlock = currentImport.join('\n')
          if (!importBlock.includes('./components/')) {
            preservedImports.push(importBlock)
          }
          currentImport = []
          inImport = false
        }
      } else if (inImport) {
        // Continue building multi-line import
        currentImport.push(line)
        
        // Count braces to track when import block closes
        for (const char of line) {
          if (char === '{') braceCount++
          if (char === '}') braceCount--
        }
        
        // Check if import is complete (has 'from' and all braces are closed)
        if (line.includes(' from ') && braceCount === 0) {
          const importBlock = currentImport.join('\n')
          if (!importBlock.includes('./components/')) {
            preservedImports.push(importBlock)
          }
          currentImport = []
          inImport = false
        }
      } else {
        // Not in an import - preserve empty lines and other content
        // (though there shouldn't be non-import content between markers)
        if (trimmed === '' && currentImport.length === 0) {
          preservedImports.push('')
        } else if (currentImport.length > 0) {
          // This shouldn't happen, but if we have content while building import, add it
          currentImport.push(line)
        }
      }
    }
    
    // Handle any remaining import being built
    if (currentImport.length > 0) {
      const importBlock = currentImport.join('\n')
      if (!importBlock.includes('./components/')) {
        preservedImports.push(importBlock)
      }
    }
    
    // Combine preserved imports with new component imports
    const allImports = [...preservedImports, ...newImports]
    
    // Reconstruct: before markers + start marker + imports + end marker + after markers
    const beforeMarkers = lines.slice(0, startMarkerIndex + 1).join('\n')
    const endMarkerLine = lines[endMarkerIndex]
    const afterMarkers = lines.slice(endMarkerIndex + 1).join('\n')
    
    // Build imports section with proper formatting (preserve structure)
    const importsSection = allImports.length > 0 ? allImports.join('\n') : ''
    
    // Insert component map after end marker if needed
    if (componentMapCode && insertMapIndex !== -1 && insertMapIndex > endMarkerIndex) {
      // Component map goes after the end marker
      updatedContent = [
        beforeMarkers,
        importsSection,
        endMarkerLine,
        componentMapCode,
        afterMarkers
      ].filter(Boolean).join('\n')
    } else {
      updatedContent = [
        beforeMarkers,
        importsSection,
        endMarkerLine,
        afterMarkers
      ].filter(Boolean).join('\n')
    }
  } else {
    // Fallback to old approach (backward compatibility for pages without markers)
    // Find the last import statement
    const importRegex = /^import\s+.*$/gm
    const imports = originalContent.match(importRegex) || []
    
    // Remove existing local component imports
    const filteredImports = imports.filter(imp => !imp.includes('./components/'))
    
    // Combine existing imports with new component imports
    const allImports = [...filteredImports, ...newImports]
    
    // Find where imports end (first non-import, non-empty line)
    let lastImportIndex = -1
    
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith('import ')) {
        lastImportIndex = i
      } else if (lines[i].trim() !== '' && lastImportIndex !== -1) {
        break
      }
    }
    
    // If still not found, insert after last import
    if (insertMapIndex === -1) {
      insertMapIndex = lastImportIndex + 1
    }
    
    // Reconstruct page content (old logic)
    const beforeImports = lines.slice(0, lastImportIndex + 1 - imports.length).join('\n')
    const afterImports = lines.slice(lastImportIndex + 1, insertMapIndex).join('\n')
    const afterMap = lines.slice(insertMapIndex).join('\n')
    
    updatedContent = [
      beforeImports,
      ...allImports,
      afterImports,
      componentMapCode,
      afterMap
    ].join('\n')
  }
  
  // Compare original content with updated content to detect actual changes
  // Normalize line endings for comparison
  const normalizedOriginal = originalContent.replace(/\r\n/g, '\n').trim()
  const normalizedUpdated = updatedContent.replace(/\r\n/g, '\n').trim()
  
  const fileModified = normalizedOriginal !== normalizedUpdated
  
  // Only write if content actually changed
  if (fileModified) {
    await writeFile(pageFilePath, updatedContent, 'utf-8')
  }
  
  return fileModified
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pageRoute } = body
    
    if (!pageRoute) {
      return NextResponse.json(
        { success: false, error: "Missing pageRoute parameter" },
        { status: 400 }
      )
    }
    
    // Validate route format
    if (!pageRoute.startsWith("/")) {
      return NextResponse.json(
        { success: false, error: "pageRoute must start with /" },
        { status: 400 }
      )
    }
    
    // Don't process settings pages
    if (pageRoute.startsWith("/settings/")) {
      return NextResponse.json(
        { success: false, error: "Settings pages don't use component system" },
        { status: 400 }
      )
    }
    
    // Convert route to file paths
    const routePath = pageRoute === "/" ? "" : pageRoute.slice(1)
    const pageDir = join(process.cwd(), "src", "app", routePath)
    const pageFilePath = join(pageDir, "page.tsx")
    const layoutFilePath = join(pageDir, ".layout.json")
    const componentsDir = join(pageDir, "components")
    
    // Check if page exists
    try {
      await access(pageFilePath)
    } catch (error: unknown) {
      if (isErrnoException(error) && error.code === "ENOENT") {
        return NextResponse.json(
          { success: false, error: "Page does not exist" },
          { status: 404 }
        )
      }
      throw error
    }
    
    // Read layout.json to find assigned components
    let layoutItems: Array<{ component: string; componentPath?: string }> = []
    try {
      const layoutContent = await readFile(layoutFilePath, 'utf-8')
      const layout = JSON.parse(layoutContent)
      layoutItems = (layout.items || layout.placeholders || []).filter(
        (item: any) => item.component !== null && item.component !== undefined
      )
    } catch (error: unknown) {
      if (isErrnoException(error) && error.code === "ENOENT") {
        // Layout file doesn't exist, that's okay - we'll just scan existing components
      } else {
        console.error('Error reading layout file:', getErrorMessage(error))
      }
    }
    
    // Step 2: Copy components from builder/complete to page directory
    const copiedComponents: Array<{ fileName: string; exportName: string }> = []
    
    for (const item of layoutItems) {
      if (!item.componentPath) continue
      
      // Extract source path from componentPath (e.g., "@/components/complete/cta-vendor-recommendation")
      const sourcePath = item.componentPath
        .replace('@/', 'src/')
        .replace(/\.tsx?$/, '') + '.tsx'
      
      const fullSourcePath = join(process.cwd(), sourcePath)
      
      // Check if source file exists
      if (!existsSync(fullSourcePath)) {
        console.warn(`Source component not found: ${fullSourcePath}`)
        continue
      }
      
      // Check if already copied
      const newFileName = `${generatePageComponentName(pageRoute, item.component)}.tsx`
      const targetPath = join(componentsDir, newFileName)
      
      if (existsSync(targetPath)) {
        // Already exists, skip copying
        const content = await readFile(targetPath, 'utf-8')
        const exportName = extractComponentExportName(content)
        if (exportName) {
          copiedComponents.push({ fileName: newFileName, exportName })
        }
        continue
      }
      
      // Copy component
      try {
        const result = await copyComponentToPage(
          fullSourcePath,
          componentsDir,
          pageRoute,
          item.component
        )
        copiedComponents.push(result)
      } catch (error) {
        console.error(`Error copying component ${item.component}:`, getErrorMessage(error))
      }
    }
    
    // Step 3: Scan page components directory for all components
    const allComponents = await scanPageComponents(componentsDir)
    
    // Add original component names to scanned components for mapping
    const componentsWithOriginalNames = allComponents.map(comp => {
      // Find matching layout item
      const layoutItem = layoutItems.find(item => {
        const kebabCase = item.component.replace(/([A-Z])/g, '-$1').toLowerCase()
        return comp.fileName.includes(kebabCase)
      })
      return {
        ...comp,
        originalName: layoutItem?.component
      }
    })
    
    // Step 4: Update page.tsx imports and create component mapping
    let fileModified = false
    if (allComponents.length > 0) {
      fileModified = await updatePageImports(pageFilePath, componentsWithOriginalNames, layoutItems)
    }
    
    return NextResponse.json({
      success: true,
      data: {
        copied: copiedComponents.length,
        total: allComponents.length,
        components: allComponents,
        fileModified: fileModified
      }
    })
  } catch (error) {
    console.error('Error syncing page components:', error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to sync components",
        message: getErrorMessage(error)
      },
      { status: 500 }
    )
  }
}
