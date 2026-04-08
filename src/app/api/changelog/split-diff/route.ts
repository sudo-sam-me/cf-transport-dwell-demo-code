import { NextRequest, NextResponse } from "next/server"
import { getErrorMessage } from "@/lib/error-utils"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { diffContent } = body
    
    if (!diffContent) {
      return NextResponse.json(
        { success: false, error: "Diff content is required" },
        { status: 400 }
      )
    }
    
    const addedFiles: string[] = []
    const modifiedFiles: Map<string, string> = new Map() // path -> key changes
    const deletedFiles: string[] = []
    
    const lines = diffContent.split("\n")
    let currentFile: string | null = null
    let currentSection: "added" | "modified" | "deleted" | null = null
    let inFileDiff = false
    let fileLines: string[] = []
    let snapshotFile: string | null = null
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      
      // Skip summary section
      if (line.includes("Summary:") || line.includes("Added:") || line.includes("Modified:") || line.includes("Deleted:") || line.startsWith("---")) {
        if (line.startsWith("---") && !line.includes("---")) {
          continue
        }
      }
      
      // Check for file markers
      if (line.startsWith("--- ") && line.includes("(deleted)")) {
        currentFile = line.replace("--- ", "").replace(" (deleted)", "").trim()
        currentSection = "deleted"
        inFileDiff = true
        fileLines = []
        snapshotFile = null
      } else if (line.startsWith("--- ") && line.includes("(snapshot)")) {
        snapshotFile = line.replace("--- ", "").replace(" (snapshot)", "").trim()
        currentFile = snapshotFile
        currentSection = "modified"
        inFileDiff = true
        fileLines = []
      } else if (line.startsWith("+++ ") && line.includes("(new file)")) {
        currentFile = line.replace("+++ ", "").replace(" (new file)", "").trim()
        currentSection = "added"
        inFileDiff = true
        fileLines = []
        snapshotFile = null
      } else if (line.startsWith("+++ ") && line.includes("(current)")) {
        if (snapshotFile) {
          currentFile = snapshotFile
        } else {
          currentFile = line.replace("+++ ", "").replace(" (current)", "").trim()
        }
        if (!currentSection) {
          currentSection = "modified"
        }
        inFileDiff = true
      } else if (line.startsWith("new file ")) {
        currentFile = line.replace("new file ", "").trim()
        currentSection = "added"
        inFileDiff = true
        fileLines = []
        snapshotFile = null
      } else if (line.startsWith("deleted file ")) {
        currentFile = line.replace("deleted file ", "").trim()
        currentSection = "deleted"
        inFileDiff = true
        fileLines = []
        snapshotFile = null
      } else if (inFileDiff && currentFile && (line.startsWith("+") || line.startsWith("-") || line.startsWith(" "))) {
        // Collect diff lines for modified files (key changes only)
        if (line.startsWith("+") || line.startsWith("-")) {
          fileLines.push(line)
        }
      } else if (line.trim() === "" && inFileDiff && currentFile) {
        // End of file diff
        if (currentSection === "added") {
          addedFiles.push(currentFile)
        } else if (currentSection === "deleted") {
          deletedFiles.push(currentFile)
        } else if (currentSection === "modified" && fileLines.length > 0) {
          // Extract key changes (limit to first 100 lines to avoid token limits)
          const keyChanges = fileLines.slice(0, 100).join("\n")
          modifiedFiles.set(currentFile, keyChanges)
        }
        inFileDiff = false
        currentFile = null
        currentSection = null
        fileLines = []
        snapshotFile = null
      }
    }
    
    // Handle last file if diff doesn't end with empty line
    if (inFileDiff && currentFile) {
      if (currentSection === "added") {
        addedFiles.push(currentFile)
      } else if (currentSection === "deleted") {
        deletedFiles.push(currentFile)
      } else if (currentSection === "modified" && fileLines.length > 0) {
        const keyChanges = fileLines.slice(0, 100).join("\n")
        modifiedFiles.set(currentFile, keyChanges)
      }
    }
    
    // Build section summaries
    const addedSection = addedFiles.length > 0
      ? `## Added Files (${addedFiles.length})\n\n${addedFiles.map(f => `- ${f}`).join("\n")}`
      : "## Added Files\n\nNo files were added."
    
    const modifiedSection = modifiedFiles.size > 0
      ? `## Modified Files (${modifiedFiles.size})\n\n${Array.from(modifiedFiles.entries())
          .slice(0, 50) // Limit to 50 files to avoid token limits
          .map(([path, changes]) => `### ${path}\n\n\`\`\`diff\n${changes.substring(0, 2000)}\n\`\`\``)
          .join("\n\n")}`
      : "## Modified Files\n\nNo files were modified."
    
    const deletedSection = deletedFiles.length > 0
      ? `## Deleted Files (${deletedFiles.length})\n\n${deletedFiles.map(f => `- ${f}`).join("\n")}`
      : "## Deleted Files\n\nNo files were deleted."
    
    return NextResponse.json({
      success: true,
      sections: {
        added: addedSection,
        modified: modifiedSection,
        deleted: deletedSection,
      },
      stats: {
        added: addedFiles.length,
        modified: modifiedFiles.size,
        deleted: deletedFiles.length,
      },
    })
  } catch (error: unknown) {
    console.error("Error splitting diff:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

