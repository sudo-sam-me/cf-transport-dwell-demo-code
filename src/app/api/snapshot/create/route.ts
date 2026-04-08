import { NextRequest, NextResponse } from "next/server"
import { readFile, readdir, stat, writeFile, mkdir, rm } from "fs/promises"
import { join, resolve } from "path"
import { getErrorMessage } from "@/lib/error-utils"

interface SnapshotRequest {
  snapshotPath: string
  selectedPaths: string[]
}

async function copySelectedItems(
  sourceDir: string,
  destDir: string,
  selectedPaths: string[],
  baseDir: string
): Promise<{ success: boolean; message: string; filesCopied: number }> {
  let filesCopied = 0
  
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

  async function copyRecursive(src: string, dest: string, relativePath: string) {
    try {
      const entries = await readdir(src, { withFileTypes: true })
      
      for (const entry of entries) {
        const srcPath = join(src, entry.name)
        const destPath = join(dest, entry.name)
        const newRelativePath = relativePath ? `${relativePath}/${entry.name}` : entry.name
        
        // Check if this path is selected
        const isSelected = selectedPaths.some(selected => {
          const normalizedSelected = selected.replace(/^[\/\\]+/, "").replace(/\\/g, "/")
          const normalizedCurrent = newRelativePath.replace(/\\/g, "/")
          return normalizedCurrent === normalizedSelected || 
                 normalizedCurrent.startsWith(normalizedSelected + "/")
        })
        
        if (!isSelected) {
          continue
        }
        
        if (entry.isDirectory()) {
          // Skip common directories
          if (skipDirs.includes(entry.name)) {
            continue
          }
          
          await mkdir(destPath, { recursive: true })
          await copyRecursive(srcPath, destPath, newRelativePath)
        } else {
          // Skip common files
          if (skipFiles.includes(entry.name) || 
              entry.name.startsWith(".env") ||
              skipFiles.some(pattern => {
                if (pattern.includes("*")) {
                  const regex = new RegExp(pattern.replace("*", ".*"))
                  return regex.test(entry.name)
                }
                return false
              })) {
            continue
          }
          
          try {
            const content = await readFile(srcPath)
            await writeFile(destPath, content)
            filesCopied++
          } catch (error: unknown) {
            console.error(`Error copying ${srcPath}:`, getErrorMessage(error))
          }
        }
      }
    } catch (error: unknown) {
      console.error(`Error reading directory ${src}:`, getErrorMessage(error))
    }
  }

  // Copy each selected path
  for (const selectedPath of selectedPaths) {
    const normalizedPath = selectedPath.replace(/^[\/\\]+/, "").replace(/\\/g, "/")
    const srcPath = join(baseDir, normalizedPath)
    const destPath = join(destDir, normalizedPath)
    
    try {
      const pathStat = await stat(srcPath)
      
      if (pathStat.isDirectory()) {
        await mkdir(destPath, { recursive: true })
        await copyRecursive(srcPath, destPath, normalizedPath)
      } else if (pathStat.isFile()) {
        // Ensure parent directory exists
        const parentDir = join(destDir, normalizedPath.split("/").slice(0, -1).join("/"))
        await mkdir(parentDir, { recursive: true })
        
        const content = await readFile(srcPath)
        await writeFile(destPath, content)
        filesCopied++
      }
    } catch (error: unknown) {
      console.error(`Error processing ${selectedPath}:`, getErrorMessage(error))
    }
  }

  return { success: true, message: `Copied ${filesCopied} files`, filesCopied }
}

export async function POST(req: NextRequest) {
  try {
    const body: SnapshotRequest = await req.json()
    const { snapshotPath, selectedPaths } = body
    
    if (!snapshotPath || !selectedPaths || selectedPaths.length === 0) {
      return NextResponse.json(
        { success: false, error: "Snapshot path and selected paths are required" },
        { status: 400 }
      )
    }
    
    // Generate date-based snapshot name
    const now = new Date()
    const dateStr = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}-${now.getFullYear()}`
    const snapshotName = `src-snapshot-${dateStr}`
    
    // Resolve snapshot directory path
    const projectRoot = process.cwd()
    let resolvedSnapshotPath: string
    
    if (snapshotPath.startsWith("/") || snapshotPath.match(/^[A-Za-z]:/)) {
      // Absolute path
      resolvedSnapshotPath = resolve(snapshotPath)
    } else {
      // Relative path
      resolvedSnapshotPath = resolve(projectRoot, snapshotPath)
    }
    
    const snapshotDir = join(resolvedSnapshotPath, snapshotName)
    
    // Delete existing content in snapshot directory if it exists
    try {
      await rm(snapshotDir, { recursive: true, force: true })
  } catch {
      // Directory might not exist, that's okay
    }
    
    // Create snapshot directory
    await mkdir(snapshotDir, { recursive: true })
    
    // Copy selected files and folders
    const result = await copySelectedItems(projectRoot, snapshotDir, selectedPaths, projectRoot)
    
    return NextResponse.json({
      success: true,
      message: `Snapshot created successfully: ${snapshotName}`,
      snapshotName,
      snapshotPath: snapshotDir,
      filesCopied: result.filesCopied,
    })
  } catch (error: unknown) {
    console.error("Error creating snapshot:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

