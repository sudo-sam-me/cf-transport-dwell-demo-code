import { NextRequest, NextResponse } from "next/server"
import { readdir, stat } from "fs/promises"
import { join, resolve } from "path"
import { getErrorMessage } from "@/lib/error-utils"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const snapshotPath = searchParams.get("path") || "snapshots"
    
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
    
    // Check if directory exists
    try {
      const dirStat = await stat(resolvedSnapshotPath)
      if (!dirStat.isDirectory()) {
        return NextResponse.json({
          success: false,
          error: "Snapshot path is not a directory",
        })
      }
    } catch {
      // Directory doesn't exist
      return NextResponse.json({
        success: true,
        latestSnapshot: null,
      })
    }
    
    // Read directory contents
    const entries = await readdir(resolvedSnapshotPath, { withFileTypes: true })
    
    // Filter for snapshot directories (matching pattern: src-snapshot-MM-DD-YYYY)
    const snapshotDirs = entries
      .filter(entry => entry.isDirectory() && entry.name.match(/^src-snapshot-\d{2}-\d{2}-\d{4}$/))
      .map(entry => entry.name)
    
    if (snapshotDirs.length === 0) {
      return NextResponse.json({
        success: true,
        latestSnapshot: null,
      })
    }
    
    // Get stats for each snapshot directory to find the latest
    const snapshotStats = await Promise.all(
      snapshotDirs.map(async (name) => {
        const dirPath = join(resolvedSnapshotPath, name)
        const stats = await stat(dirPath)
        return {
          name,
          created: stats.birthtime || stats.mtime,
          modified: stats.mtime,
        }
      })
    )
    
    // Sort by creation date (most recent first)
    snapshotStats.sort((a, b) => b.created.getTime() - a.created.getTime())
    
    const latest = snapshotStats[0]
    
    // Parse date from snapshot name (src-snapshot-MM-DD-YYYY)
    const dateMatch = latest.name.match(/src-snapshot-(\d{2})-(\d{2})-(\d{4})/)
    let parsedDate: Date | null = null
    if (dateMatch) {
      const [, month, day, year] = dateMatch
      parsedDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
    }
    
    return NextResponse.json({
      success: true,
      latestSnapshot: {
        name: latest.name,
        created: latest.created.toISOString(),
        modified: latest.modified.toISOString(),
        parsedDate: parsedDate?.toISOString() || null,
      },
    })
  } catch (error: unknown) {
    console.error("Error getting latest snapshot:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

