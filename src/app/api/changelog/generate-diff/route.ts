import { NextRequest, NextResponse } from "next/server"
import { readdir, stat, readFile, writeFile } from "fs/promises"
import { join, resolve, relative } from "path"
import { getErrorMessage } from "@/lib/error-utils"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { snapshotPath } = body
    
    // Get snapshot path from localStorage or use default
    const projectRoot = process.cwd()
    let resolvedSnapshotPath: string
    
    if (!snapshotPath) {
      // Try to get from default location
      resolvedSnapshotPath = resolve(projectRoot, "snapshots")
    } else if (snapshotPath.startsWith("/") || snapshotPath.match(/^[A-Za-z]:/)) {
      // Absolute path
      resolvedSnapshotPath = resolve(snapshotPath)
    } else {
      // Relative path
      resolvedSnapshotPath = resolve(projectRoot, snapshotPath)
    }
    
    // Find latest snapshot
    let latestSnapshot: string | null = null
    let latestDate: Date | null = null
    
    try {
      const entries = await readdir(resolvedSnapshotPath, { withFileTypes: true })
      
      for (const entry of entries) {
        if (entry.isDirectory() && entry.name.startsWith("src-snapshot-")) {
          // Extract date from name (format: src-snapshot-MM-DD-YYYY)
          const dateMatch = entry.name.match(/src-snapshot-(\d{2})-(\d{2})-(\d{4})/)
          if (dateMatch) {
            const [, month, day, year] = dateMatch
            const snapshotDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
            
            if (!latestDate || snapshotDate > latestDate) {
              latestDate = snapshotDate
              latestSnapshot = entry.name
            }
          }
        }
      }
    } catch (error: unknown) {
      console.error("Error scanning snapshots:", error)
      return NextResponse.json(
        { success: false, error: "Snapshot directory not found or empty" },
        { status: 404 }
      )
    }
    
    if (!latestSnapshot) {
      return NextResponse.json(
        { success: false, error: "No snapshots found" },
        { status: 404 }
      )
    }
    
    const snapshotDir = join(resolvedSnapshotPath, latestSnapshot)
    const changesFilePath = join(resolvedSnapshotPath, "changes.txt")
    
    // Generate diff using Node.js (cross-platform)
    try {
      const diffLines: string[] = []
      const changes: Array<{ type: "added" | "modified" | "deleted"; path: string }> = []
      
      // Get all files from snapshot recursively
      async function getAllFiles(dir: string, baseDir: string = dir): Promise<string[]> {
        const files: string[] = []
        try {
          const entries = await readdir(dir, { withFileTypes: true })
          for (const entry of entries) {
            const fullPath = join(dir, entry.name)
            const relativePath = relative(baseDir, fullPath).replace(/\\/g, "/")
            
            if (entry.isDirectory()) {
              // Skip common directories
              const skipDirs = ["node_modules", ".git", ".next", ".cursor", "temp-export", "snapshots"]
              if (!skipDirs.includes(entry.name)) {
                const subFiles = await getAllFiles(fullPath, baseDir)
                files.push(...subFiles)
              }
            } else if (entry.isFile()) {
              files.push(relativePath)
            }
          }
        } catch {
          // Skip if can't read
        }
        return files
      }
      
      // Get all files from snapshot
      const snapshotFiles = await getAllFiles(snapshotDir, snapshotDir)
      
      // Compare each file
      for (const filePath of snapshotFiles) {
        const snapshotFilePath = join(snapshotDir, filePath)
        const currentFilePath = join(projectRoot, filePath)
        
        try {
          // Check if file exists in current
          const currentStat = await stat(currentFilePath).catch(() => null)
          
          if (!currentStat) {
            // File was deleted
            changes.push({ type: "deleted", path: filePath })
            diffLines.push(`--- ${filePath} (deleted)`)
            diffLines.push(`+++ /dev/null`)
            try {
              const content = await readFile(snapshotFilePath, "utf-8")
              const lines = content.split(/\r?\n/)
              lines.forEach(line => {
                diffLines.push(`-${line}`)
              })
            } catch {
              // Can't read, skip content
            }
            diffLines.push("")
          } else {
            // File exists in both - compare content
            try {
              const snapshotContent = await readFile(snapshotFilePath, "utf-8")
              const currentContent = await readFile(currentFilePath, "utf-8")
              
              if (snapshotContent !== currentContent) {
                // File was modified
                changes.push({ type: "modified", path: filePath })
                diffLines.push(`--- ${filePath} (snapshot)`)
                diffLines.push(`+++ ${filePath} (current)`)
                
                const snapshotLines = snapshotContent.split(/\r?\n/)
                const currentLines = currentContent.split(/\r?\n/)
                
                // Generate unified diff format (simplified - show context around changes)
                // For large files, just show that it changed rather than full diff
                if (snapshotLines.length > 1000 || currentLines.length > 1000) {
                  diffLines.push(`(File too large to show full diff - ${snapshotLines.length} lines in snapshot, ${currentLines.length} lines in current)`)
                } else {
                  // Simple line-by-line diff
                  let i = 0
                  let j = 0
                  let contextStart = -1
                  let contextEnd = -1
                  
                  while (i < snapshotLines.length || j < currentLines.length) {
                    const snapshotLine = snapshotLines[i]
                    const currentLine = currentLines[j]
                    
                    if (i >= snapshotLines.length) {
                      // Only in current (added)
                      if (contextStart === -1) contextStart = Math.max(0, i - 3)
                      diffLines.push(`+${currentLine}`)
                      j++
                    } else if (j >= currentLines.length) {
                      // Only in snapshot (removed)
                      if (contextStart === -1) contextStart = Math.max(0, i - 3)
                      diffLines.push(`-${snapshotLine}`)
                      i++
                    } else if (snapshotLine === currentLine) {
                      // Same line - show context
                      if (contextStart !== -1 && contextEnd === -1) {
                        // End of change block
                        contextEnd = i
                      }
                      if (contextStart === -1 || (i - contextEnd) < 3) {
                        diffLines.push(` ${snapshotLine}`)
                      }
                      i++
                      j++
                    } else {
                      // Different lines
                      if (contextStart === -1) contextStart = Math.max(0, i - 3)
                      diffLines.push(`-${snapshotLine}`)
                      diffLines.push(`+${currentLine}`)
                      i++
                      j++
                    }
                  }
                }
                diffLines.push("")
              }
            } catch {
              // Can't read one of the files, skip
            }
          }
        } catch {
          // Skip if can't process
        }
      }
      
      // Check for new files (exist in current but not in snapshot)
      async function findNewFiles(dir: string, baseDir: string = dir, snapshotBase: string = snapshotDir): Promise<void> {
        try {
          const entries = await readdir(dir, { withFileTypes: true })
          for (const entry of entries) {
            const fullPath = join(dir, entry.name)
            const relativePath = relative(baseDir, fullPath).replace(/\\/g, "/")
            const snapshotPath = join(snapshotBase, relativePath)
            
            if (entry.isDirectory()) {
              const skipDirs = ["node_modules", ".git", ".next", ".cursor", "temp-export", "snapshots"]
              if (!skipDirs.includes(entry.name)) {
                await findNewFiles(fullPath, baseDir, snapshotBase)
              }
            } else if (entry.isFile()) {
              try {
                await stat(snapshotPath)
                // Exists in snapshot, already compared
              } catch {
                // New file
                changes.push({ type: "added", path: relativePath })
                diffLines.push(`--- /dev/null`)
                diffLines.push(`+++ ${relativePath} (new file)`)
                try {
                  const content = await readFile(fullPath, "utf-8")
                  const lines = content.split(/\r?\n/)
                  lines.forEach(line => {
                    diffLines.push(`+${line}`)
                  })
                } catch {
                  // Can't read, skip content
                }
                diffLines.push("")
              }
            }
          }
        } catch {
          // Skip if can't read
        }
      }
      
      await findNewFiles(projectRoot, projectRoot, snapshotDir)
      
      // Write diff to file
      const header = `Diff between snapshot (${latestSnapshot}) and current project\nGenerated: ${new Date().toISOString()}\n\nSummary:\n- Added: ${changes.filter(c => c.type === "added").length}\n- Modified: ${changes.filter(c => c.type === "modified").length}\n- Deleted: ${changes.filter(c => c.type === "deleted").length}\n\n---\n\n`
      const diffContent = header + diffLines.join("\n")
      await writeFile(changesFilePath, diffContent, "utf-8")
      
      return NextResponse.json({
        success: true,
        message: `Diff file generated successfully`,
        snapshotName: latestSnapshot,
        diffFilePath: changesFilePath,
        diffLength: diffContent.length,
        stats: {
          added: changes.filter(c => c.type === "added").length,
          modified: changes.filter(c => c.type === "modified").length,
          deleted: changes.filter(c => c.type === "deleted").length,
        },
      })
    } catch (error: unknown) {
      return NextResponse.json(
        { success: false, error: `Failed to generate diff: ${getErrorMessage(error)}` },
        { status: 500 }
      )
    }
  } catch (error: unknown) {
    console.error("Error generating diff:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) || "Failed to generate diff file" },
      { status: 500 }
    )
  }
}

