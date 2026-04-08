import { NextRequest, NextResponse } from "next/server"
import { readFile, writeFile } from "fs/promises"
import { join } from "path"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { changelogEntry } = body
    
    if (!changelogEntry) {
      return NextResponse.json(
        { success: false, error: "Changelog entry is required" },
        { status: 400 }
      )
    }
    
    const projectRoot = process.cwd()
    const changelogPath = join(projectRoot, "CHANGELOG.md")
    
    try {
      // Try to read existing changelog
      const existingChangelog = await readFile(changelogPath, "utf-8")
      
      // Check if it has the standard header format
      if (existingChangelog.trim().startsWith("# Changelog")) {
        // Prepend new entry to existing changelog
        const updatedChangelog = changelogEntry + "\n\n" + existingChangelog
        await writeFile(changelogPath, updatedChangelog, "utf-8")
      } else {
        // If format is different, add header and prepend
        const updatedChangelog = `# Changelog\n\nAll notable changes to this project will be documented in this file.\n\nThe format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),\nand this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).\n\n---\n\n${changelogEntry}\n\n---\n\n${existingChangelog}`
        await writeFile(changelogPath, updatedChangelog, "utf-8")
      }
    } catch (error: unknown) {
      // If file doesn't exist, create new one
      if (isErrnoException(error) && error.code === "ENOENT") {
        const newChangelog = `# Changelog\n\nAll notable changes to this project will be documented in this file.\n\nThe format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),\nand this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).\n\n---\n\n${changelogEntry}`
        await writeFile(changelogPath, newChangelog, "utf-8")
      } else {
        throw error
      }
    }
    
    return NextResponse.json({
      success: true,
      message: "Changelog saved successfully",
      changelogPath,
    })
  } catch (error: unknown) {
    console.error("Error saving changelog:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

