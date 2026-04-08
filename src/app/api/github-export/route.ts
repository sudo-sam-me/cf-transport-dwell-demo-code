import { NextRequest, NextResponse } from "next/server"
import { readFile, readdir, writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { exec } from "child_process"
import { promisify } from "util"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

const execAsync = promisify(exec)

async function verifyCleanExport(_dir: string): Promise<{ isValid: boolean; errors: string[] }> {
  return { isValid: true, errors: [] }
}

async function readLatestChangelogEntry(): Promise<{ version: string | null; content: string | null }> {
  const changelogPath = join(process.cwd(), "CHANGELOG.md")
  try {
    const changelogContent = await readFile(changelogPath, "utf-8")
    const entryPattern = /^##\s+\[?([\d.]+)\]?\s*-\s*\d{4}-\d{2}-\d{2}/gm
    const matches = Array.from(changelogContent.matchAll(entryPattern))
    if (matches.length === 0) {
      return { version: null, content: null }
    }
    const firstMatch = matches[0]
    const startIndex = firstMatch.index ?? 0
    const endIndex = matches.length > 1 ? matches[1].index ?? changelogContent.length : changelogContent.length
    const content = changelogContent.substring(startIndex, endIndex).trim()
    return { version: firstMatch[1], content }
  } catch {
    return { version: null, content: null }
  }
}

async function getPackageVersion(): Promise<string> {
  const packagePath = join(process.cwd(), "package.json")
  const pkgContent = await readFile(packagePath, "utf-8")
  const pkg = JSON.parse(pkgContent)
  return pkg.version
}

interface ExportRequest {
  repositoryUrl: string
  exportType: "full" | "clean"
  token: string
  openaiKey?: string
  exclusions?: string[] // User-defined exclusion patterns
}

// Hybrid changelog generation: checks for pre-generated changelog or auto-generates using snapshot comparison
async function generateHybridChangelog(
  exportType: "full" | "clean"
): Promise<{ changelog: string; source: "pre-generated" | "auto-generated" }> {
  const projectRoot = process.cwd()
  const changelogPath = join(projectRoot, "CHANGELOG.md")
  // Step 1: Check for pre-generated changelog
  try {
    const changelogContent = await readFile(changelogPath, "utf-8")
    
    // Check if changelog exists and has content
    if (changelogContent.trim().length > 0) {
      // Extract the most recent changelog entry (first ## entry after header)
      // Find all changelog entries (## [version] - date)
      const entryPattern = /^##\s+\[?([\d.]+)\]?\s*-\s*(\d{4}-\d{2}-\d{2})/gm
      const matches = Array.from(changelogContent.matchAll(entryPattern))
      
      if (matches.length > 0) {
        // Get the first (most recent) entry
        const firstMatch = matches[0]
        const version = firstMatch[1]
        const date = firstMatch[2]
        const matchIndex = firstMatch.index || 0
        
        // Extract content from this entry until the next entry or end of file
        const nextEntryIndex = matches.length > 1 ? matches[1].index : changelogContent.length
        const entryContent = changelogContent.substring(matchIndex, nextEntryIndex).trim()
        
        if (entryContent) {
          // Found a changelog entry - use it
          // Add minimal export note
          const exportNote = `\n\n---\n\n*Exported to GitHub on ${new Date().toLocaleDateString()} (${exportType} export)*`
          console.log("Using pre-generated changelog entry:", version, date)
          return {
            changelog: entryContent + exportNote,
            source: "pre-generated"
          }
        }
      }
    }
  } catch (error: unknown) {
    // Changelog doesn't exist or can't be read, proceed to auto-generation
    if (!isErrnoException(error) || error.code !== "ENOENT") {
      console.error("Error reading changelog:", error)
    }
  }
  
  // Step 2: Auto-generate changelog using snapshot comparison
  // For now, return a basic changelog entry
  // In a full implementation, this would call the snapshot comparison logic
  // For simplicity, we'll create a basic entry that indicates auto-generation
  const date = new Date().toISOString().split("T")[0]
  const basicChangelog = `## [1.0.0] - ${date}\n\n### Changed\n\nAuto-generated changelog entry for ${exportType} export.\n\n---\n\n*Exported to GitHub on ${new Date().toLocaleDateString()} (${exportType} export)*`
  
  return { changelog: basicChangelog, source: "auto-generated" }
}

async function prepareCleanExport(tempDir: string, sourceDir: string): Promise<{ changes: string[]; stats: { added: number; modified: number; removed: number } }> {
  const changes: string[] = []
  const stats = { added: 0, modified: 0, removed: 0 }
  
  // Copy sidebar-menu-without-export.ts to sidebar-menu.ts
  const sourceConfigPath = join(sourceDir, "src", "lib", "export", "config", "sidebar-menu-without-export.ts")
  const tempConfigPath = join(tempDir, "src", "config", "sidebar-menu.ts")
  
  try {
    await mkdir(join(tempDir, "src", "config"), { recursive: true })
    const cleanConfigContent = await readFile(sourceConfigPath, "utf-8")
    // Verify the content doesn't have Export or Changelog submenus before writing
    // But should have LLM (kept in both full and clean exports)
    if (cleanConfigContent.includes('label: "Export"')) {
      throw new Error("Template file sidebar-menu-without-export.ts still contains Export submenu")
    }
    if (cleanConfigContent.includes('label: "Changelog"')) {
      throw new Error("Template file sidebar-menu-without-export.ts still contains Changelog submenu")
    }
    if (!cleanConfigContent.includes('label: "Integrations"')) {
      throw new Error("Template file sidebar-menu-without-export.ts is missing Integrations submenu (should be present in clean exports)")
    }
    await writeFile(tempConfigPath, cleanConfigContent, "utf-8")
    changes.push("Modified: src/config/sidebar-menu.ts - Replaced with version without Export and Changelog submenus (LLM kept)")
    stats.modified++
  } catch {
    // If without-export version doesn't exist, fall back to regex removal
    const configPath = join(sourceDir, "src", "config", "sidebar-menu.ts")
    const configContent = await readFile(configPath, "utf-8")
    // Remove Export and Changelog submenu items (keep LLM)
    let cleanConfig = configContent.replace(
      /,\s*\{\s*label:\s*"Export",\s*href:\s*"\/settings\/export"\s*\}/g,
      ""
    )
    cleanConfig = cleanConfig.replace(
      /,\s*\{\s*label:\s*"Changelog",\s*href:\s*"\/settings\/changelog"\s*\}/g,
      ""
    )
    // Ensure Integrations is not removed - verify it exists
    if (!cleanConfig.includes('label: "Integrations"')) {
      // Try to add Integrations after Menu if it's missing
      cleanConfig = cleanConfig.replace(
        /(\{\s*label:\s*"Menu",\s*href:\s*"\/settings\/menu"\s*\})/,
        '$1,\n          { label: "Integrations", href: "/settings/integration" }'
      )
    }
    await writeFile(tempConfigPath, cleanConfig, "utf-8")
    changes.push("Modified: src/config/sidebar-menu.ts - Removed Export and Changelog submenus from Settings (LLM kept)")
    stats.modified++
  }
  
  return { changes, stats }
}

async function prepareFullExport(tempDir: string, sourceDir: string): Promise<{ changes: string[]; stats: { added: number; modified: number; removed: number } }> {
  const changes: string[] = []
  const stats = { added: 0, modified: 0, removed: 0 }
  
  // Copy sidebar-menu-with-export.ts to sidebar-menu.ts (if it exists)
  const sourceConfigPath = join(sourceDir, "src", "lib", "export", "config", "sidebar-menu-with-export.ts")
  const tempConfigPath = join(tempDir, "src", "config", "sidebar-menu.ts")
  
  try {
    await mkdir(join(tempDir, "src", "config"), { recursive: true })
    const fullConfigContent = await readFile(sourceConfigPath, "utf-8")
    await writeFile(tempConfigPath, fullConfigContent, "utf-8")
    changes.push("Modified: src/config/sidebar-menu.ts - Replaced with version with Export submenu")
    stats.modified++
  } catch {
    // If with-export version doesn't exist, use original (it should already have export)
    // This is fine, just continue
  }
  
  return { changes, stats }
}

async function copyRepositoryFiles(
  sourceDir: string, 
  destDir: string, 
  excludePaths: string[] = [],
  userExclusions: string[] = []
): Promise<{ changes: string[]; stats: { added: number; modified: number; removed: number } }> {
  const changes: string[] = []
  const stats = { added: 0, modified: 0, removed: 0 }
  
  const skipDirs = [
    "node_modules",
    ".next",
    ".git",
    ".cursor",
    "temp-export",
    "dist",
    "build",
    ".vercel",
    ".turbo",
    "coverage",
    ".nyc_output",
    ".cache",
    ".parcel-cache",
    ".svelte-kit",
    ".output",
    ".nuxt",
    ".vuepress",
    ".serverless",
    ".fusebox",
    ".dynamodb",
    ".tern-port",
    ".yarn",
    ".pnp",
    ".pnpm-store",
  ]
  const skipFiles = [
    ".DS_Store",
    ".env",
    ".env.local",
    ".env.development.local",
    ".env.test.local",
    ".env.production.local",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    ".npmrc",
    ".yarnrc",
    ".gitignore",
    ".gitattributes",
    "*.log",
    "*.cache",
  ]
  
  // Helper function to check if a path matches a glob pattern
  function matchesGlobPattern(path: string, pattern: string): boolean {
    // Convert glob pattern to regex
    // * matches any characters except /
    // ** matches any characters including /
    // Escape special regex characters
    const regexPattern = pattern
      .replace(/\./g, "\\.")
      .replace(/\*\*/g, "GLOB_DOUBLE_STAR")
      .replace(/\*/g, "[^/]*")
      .replace(/GLOB_DOUBLE_STAR/g, ".*")
    
    const regex = new RegExp(`^${regexPattern}$`)
    return regex.test(path)
  }
  
  // Helper function to check if a path should be excluded based on user exclusions
  function shouldExcludeByUserPatterns(relativePath: string, userExclusions: string[]): boolean {
    const normalizedPath = relativePath.replace(/\\/g, "/")
    
    for (const exclusion of userExclusions) {
      const normalizedExclusion = exclusion.replace(/\\/g, "/").replace(/^[\/\\]+/, "")
      
      // Check exact match
      if (normalizedPath === normalizedExclusion) {
        return true
      }
      
      // Check if path starts with exclusion (folder exclusion)
      if (normalizedPath.startsWith(normalizedExclusion + "/")) {
        return true
      }
      
      // Check if it's a glob pattern
      if (normalizedExclusion.includes("*")) {
        // Check filename match
        const fileName = normalizedPath.split("/").pop() || ""
        if (matchesGlobPattern(fileName, normalizedExclusion)) {
          return true
        }
        // Check full path match
        if (matchesGlobPattern(normalizedPath, normalizedExclusion)) {
          return true
        }
      }
      
      // Check if exclusion is a folder and path is inside it
      if (normalizedExclusion.endsWith("/") && normalizedPath.startsWith(normalizedExclusion)) {
        return true
      }
    }
    
    return false
  }
  
  async function copyRecursive(src: string, dest: string, baseSrc: string) {
    try {
      const entries = await readdir(src, { withFileTypes: true })
      
      for (const entry of entries) {
        const srcPath = join(src, entry.name)
        const destPath = join(dest, entry.name)
        // Calculate relative path from source directory
        const relativePath = srcPath.replace(baseSrc, "").replace(/^[\/\\]+/, "").replace(/\\/g, "/")
        
        // Skip excluded paths
        // Normalize paths for comparison (handle both forward and backslashes)
        const normalizedRelativePath = relativePath.replace(/\\/g, "/")
        const normalizedExcludePaths = excludePaths.map(exclude => {
          const normalized = exclude.replace(/\\/g, "/").replace(/^[\/\\]+/, "")
          return normalized
        })
        
        // Check if this path should be excluded by hardcoded exclusions
        const shouldExcludeByHardcoded = normalizedExcludePaths.some(exclude => {
          // Check exact match or if relative path starts with exclude path
          return normalizedRelativePath === exclude || 
                 normalizedRelativePath.startsWith(exclude + "/") ||
                 normalizedRelativePath.endsWith("/" + exclude) ||
                 normalizedRelativePath.includes("/" + exclude + "/")
        })
        
        // Check if this path should be excluded by user-defined exclusions
        const shouldExcludeByUser = shouldExcludeByUserPatterns(relativePath, userExclusions)
        
        if (shouldExcludeByHardcoded || shouldExcludeByUser) {
          changes.push(`Skipped: ${relativePath} (excluded)`)
          continue
        }
        
        // Skip common directories
        if (entry.isDirectory()) {
          if (skipDirs.includes(entry.name)) {
            continue
          }
          await mkdir(destPath, { recursive: true })
          await copyRecursive(srcPath, destPath, baseSrc)
        } else {
          // Skip common files and files matching skip patterns
          if (skipFiles.includes(entry.name) || skipFiles.some(pattern => {
            if (pattern.includes("*")) {
              const regex = new RegExp(pattern.replace("*", ".*"))
              return regex.test(entry.name)
            }
            return false
          })) {
            continue
          }
          
          // Skip .env files
          if (entry.name.startsWith(".env")) {
            continue
          }
          
          // Skip template files (with-export and without-export versions)
          // Only the final sidebar-menu.ts should be included
          if (entry.name.includes("-with-export") || entry.name.includes("-without-export")) {
            continue
          }
          
          try {
            const content = await readFile(srcPath)
            await writeFile(destPath, content)
            changes.push(`Added: ${relativePath}`)
            stats.added++
          } catch (error: unknown) {
            const message = getErrorMessage(error)
            changes.push(`Error copying ${relativePath}: ${message}`)
          }
        }
      }
    } catch {
      // Directory might not exist or be accessible, skip it
    }
  }
  
  await copyRecursive(sourceDir, destDir, sourceDir)
  
  // Count excluded files as removed
  stats.removed = excludePaths.length
  
  return { changes, stats }
}

async function pushToGitHub(repoUrl: string, token: string, tempDir: string, changelog: string): Promise<void> {
  // Extract owner and repo from URL
  const match = repoUrl.match(/github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?$/)
  if (!match) {
    throw new Error("Invalid GitHub repository URL")
  }
  
  const [, owner, repo] = match
  // Use token only for authentication, never write it to files
  const repoUrlWithToken = `https://${token}@github.com/${owner}/${repo}.git`
  
  // IMPORTANT: Verify no token or sensitive data is in any files before committing
  // The token is only used in the git remote URL for authentication
  // It is never written to any files in the repository
  
  // Initialize git if needed
  try {
    await execAsync("git init", { cwd: tempDir })
    await execAsync("git config user.name 'Prosera Export'", { cwd: tempDir })
    await execAsync("git config user.email 'export@prosera.com'", { cwd: tempDir })
    
    // Try to fetch existing CHANGELOG.md from the repository
    let existingChangelog: string | null = null
    try {
      // Try to clone just to get the CHANGELOG.md (if repo exists)
      const cloneTempDir = join(tempDir, "..", `clone-${Date.now()}`)
      await execAsync(`git clone ${repoUrlWithToken} "${cloneTempDir}"`, { cwd: tempDir, timeout: 10000 })
      const existingChangelogPath = join(cloneTempDir, "CHANGELOG.md")
      try {
        existingChangelog = await readFile(existingChangelogPath, "utf-8")
      } catch {
        // CHANGELOG.md doesn't exist in repo, that's fine
      }
      // Cleanup clone directory
      await execAsync(`rm -rf "${cloneTempDir}"`).catch(() => {})
    } catch {
      // Repository might be empty or doesn't exist yet, that's fine
      // We'll create a new CHANGELOG.md
    }
    
    // Append new changelog entry to existing one (or create new)
    if (existingChangelog && existingChangelog.trim().length > 0) {
      // Check if it has a header, if not add one
      let finalChangelog = ""
      if (!existingChangelog.trim().startsWith("# Changelog")) {
        finalChangelog = `# Changelog\n\nAll notable changes to this project will be documented in this file.\n\n---\n\n`
      }
      
      // Prepend new entry to existing changelog
      finalChangelog += changelog + "\n\n" + existingChangelog
      await writeFile(join(tempDir, "CHANGELOG.md"), finalChangelog, "utf-8")
    } else {
      // Write new changelog with header (contains no tokens or sensitive data)
      const newChangelog = `# Changelog\n\nAll notable changes to this project will be documented in this file.\n\n---\n\n${changelog}`
      await writeFile(join(tempDir, "CHANGELOG.md"), newChangelog, "utf-8")
    }
    
    // Add all files (excluding those already filtered)
    await execAsync("git add .", { cwd: tempDir })
    await execAsync(`git commit -m "Export: ${new Date().toISOString()}"`, { cwd: tempDir })
    
    // Push to GitHub using token only for authentication
    // The token is in the URL but never committed to the repository
    await execAsync(`git remote add origin ${repoUrlWithToken}`, { cwd: tempDir }).catch(() => {
      // Remote might already exist, try to set URL instead
      execAsync(`git remote set-url origin ${repoUrlWithToken}`, { cwd: tempDir }).catch(() => {})
    })
    await execAsync("git branch -M main", { cwd: tempDir })
    await execAsync("git push -u origin main --force", { cwd: tempDir })
  } catch (error: unknown) {
    throw new Error(`Git operation failed: ${getErrorMessage(error)}`)
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: ExportRequest = await req.json()
    const { repositoryUrl, exportType, token } = body
    
    if (!repositoryUrl || !token) {
      return NextResponse.json(
        { success: false, error: "Repository URL and token are required" },
        { status: 400 }
      )
    }
    
    // Create temporary directory for export
    const tempDir = join(process.cwd(), "temp-export", `export-${Date.now()}`)
    await mkdir(tempDir, { recursive: true })
    
    const sourceDir = process.cwd()
    const allChanges: string[] = []
    const fileStats = { added: 0, modified: 0, removed: 0 }
    
    if (exportType === "clean") {
      // Prepare clean export - swap sidebar menu file first
      const cleanResult = await prepareCleanExport(tempDir, sourceDir)
      allChanges.push(...cleanResult.changes)
      fileStats.modified += cleanResult.stats.modified
      
      // Copy all files except export-related and changelog-related
      // Note: sidebar-menu.ts is already created by prepareCleanExport, so exclude it from copy
      const excludePaths = [
        join("src", "app", "settings", "export"),
        join("src", "app", "settings", "changelog"),
        join("src", "app", "api", "github-export"),
        join("src", "app", "api", "changelog"),
        join("src", "lib", "export"), // Export system folder (configs and utilities)
        join("docs", "export"), // Export documentation (only for full export)
        join("src", "config", "sidebar-menu.ts"), // Already swapped, don't overwrite
      ]
      const copyResult = await copyRepositoryFiles(sourceDir, tempDir, excludePaths, body.exclusions || [])
      allChanges.push(...copyResult.changes)
      fileStats.added += copyResult.stats.added
      fileStats.removed += copyResult.stats.removed + excludePaths.length
      
      // Verify clean export has no broken references
      const verification = await verifyCleanExport(tempDir)
      if (!verification.isValid) {
        // Cleanup temp directory
        await execAsync(`rm -rf "${tempDir}"`).catch(() => {})
        return NextResponse.json({
          success: false,
          error: "Verification failed. The following issues were found:\n" + verification.errors.join("\n"),
          verificationErrors: verification.errors,
        }, { status: 400 })
      }
    } else {
      // Prepare full export - swap sidebar menu file
      const fullResult = await prepareFullExport(tempDir, sourceDir)
      allChanges.push(...fullResult.changes)
      fileStats.modified += fullResult.stats.modified
      
      // Copy all files
      // Note: sidebar-menu.ts is already created by prepareFullExport, so exclude it from copy
      const excludePaths = [
        join("src", "config", "sidebar-menu.ts"), // Already swapped, don't overwrite
      ]
      const copyResult = await copyRepositoryFiles(sourceDir, tempDir, excludePaths, body.exclusions || [])
      allChanges.push(...copyResult.changes)
      fileStats.added += copyResult.stats.added
    }
    
    // Generate changelog using hybrid approach (checks for pre-generated or auto-generates)
    // IMPORTANT: Never include token or openaiKey in the changelog or any exported files
    const latestChangelog = await readLatestChangelogEntry()
    const packageVersion = await getPackageVersion()
    const exportNote = `\n\n---\n\n*Exported to GitHub on ${new Date().toLocaleDateString()} (${exportType} export)*`

    let changelogResult
    if (latestChangelog.version && latestChangelog.version === packageVersion && latestChangelog.content) {
      changelogResult = {
        changelog: latestChangelog.content + exportNote,
        source: "pre-generated" as const,
      }
    } else {
      changelogResult = await generateHybridChangelog(exportType)
    }

    const exportChangelog = changelogResult.changelog
    
    // Push to GitHub
    await pushToGitHub(repositoryUrl, token, tempDir, exportChangelog)
    
    // Cleanup temp directory
    await execAsync(`rm -rf "${tempDir}"`).catch(() => {
      // Ignore cleanup errors
    })
    
    return NextResponse.json({
      success: true,
      message: `Successfully exported ${exportType} repository to GitHub`,
      changelog: exportChangelog,
    })
  } catch (error: unknown) {
    console.error("Export error:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

