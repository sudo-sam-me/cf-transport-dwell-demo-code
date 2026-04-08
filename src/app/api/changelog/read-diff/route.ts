import { NextRequest, NextResponse } from "next/server"
import { readFile, stat } from "fs/promises"
import { join, resolve } from "path"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const snapshotPath = searchParams.get("snapshotPath")
    
    // Get snapshot path from query or use default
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
    
    const changesFilePath = join(resolvedSnapshotPath, "changes.txt")
    
    try {
      // Check if file exists
      await stat(changesFilePath)
      
      // Read diff file
      const diffContent = await readFile(changesFilePath, "utf-8")
      
      return NextResponse.json({
        success: true,
        diffContent,
        diffFilePath: changesFilePath,
      })
    } catch (error: unknown) {
      if (isErrnoException(error) && error.code === "ENOENT") {
        return NextResponse.json(
          { success: false, error: "Diff file not found. Please generate diff file first." },
          { status: 404 }
        )
      }
      throw error
    }
  } catch (error: unknown) {
    console.error("Error reading diff file:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

