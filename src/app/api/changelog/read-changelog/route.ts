import { NextResponse } from "next/server"
import { readFile, stat } from "fs/promises"
import { join } from "path"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

export async function GET() {
  try {
    const projectRoot = process.cwd()
    const changelogPath = join(projectRoot, "CHANGELOG.md")
    
    try {
      // Check if file exists
      await stat(changelogPath)
      
      // Read changelog file
      const changelogContent = await readFile(changelogPath, "utf-8")
      
      // Parse version number from changelog
      // Look for pattern: ## [Version] - Date or ## Version - Date
      const versionMatch = changelogContent.match(/^##\s+\[?([\d.]+)\]?\s*-/m)
      const currentVersion = versionMatch ? versionMatch[1] : null
      
      // Parse last changelog entry date
      // Look for pattern: ## [Version] - YYYY-MM-DD or ## Version - YYYY-MM-DD
      // Try to find the first (most recent) entry at the start of a line
      // Match formats like:
      // ## [1.0.0] - 2024-12-25
      // ## 1.0.0 - 2024-12-25
      const dateMatch = changelogContent.match(/^##\s+\[?[\d.]+\]?\s*-\s*(\d{4}-\d{2}-\d{2})/m)
      let lastChangelogDate: string | null = null
      if (dateMatch && dateMatch[1]) {
        // Validate the date format
        const dateStr = dateMatch[1]
        const dateObj = new Date(dateStr)
        if (!isNaN(dateObj.getTime())) {
          lastChangelogDate = dateStr
        }
      }
      
      return NextResponse.json({
        success: true,
        changelogContent,
        currentVersion,
        lastChangelogDate,
        changelogPath,
      })
    } catch (error: unknown) {
      if (isErrnoException(error) && error.code === "ENOENT") {
        // File doesn't exist, return empty
        return NextResponse.json({
          success: true,
          changelogContent: "",
          currentVersion: null,
          lastChangelogDate: null,
          changelogPath,
        })
      }
      throw error
    }
  } catch (error: unknown) {
    console.error("Error reading changelog:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

