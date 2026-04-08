import { NextRequest, NextResponse } from "next/server"
import { readFile } from "fs/promises"
import { join } from "path"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

interface VersionAnalysis {
  suggestedVersion: string
  changeType: "major" | "minor" | "patch"
  reasoning: string
  breakingChanges: string[]
  details: {
    breakingCount: number
    featureCount: number
    fixCount: number
    filesAdded: number
    filesModified: number
    filesDeleted: number
  }
}

function analyzeDiffForVersion(diffContent: string): VersionAnalysis {
  const diff = diffContent.toLowerCase()
  const diffOriginal = diffContent // Keep original case for context
  
  // Extract breaking changes with context (MAJOR)
  const breakingChanges: string[] = []
  const breakingPatterns = [
    { pattern: /breaking\s+change/gi, label: "Breaking change" },
    { pattern: /remove\s+(api|function|method|endpoint|route)/gi, label: "Removed" },
    { pattern: /delete\s+(api|function|method|endpoint|route)/gi, label: "Deleted" },
    { pattern: /deprecat/gi, label: "Deprecated" },
    { pattern: /incompatible/gi, label: "Incompatible" },
    { pattern: /api\s+change/gi, label: "API change" },
  ]
  
  let breakingCount = 0
  const seenMatches = new Set<string>()
  
  breakingPatterns.forEach(({ pattern, label }) => {
    const matches = diffOriginal.matchAll(pattern)
    for (const match of matches) {
      if (match.index !== undefined) {
        const matchKey = `${label}-${match.index}`
        if (seenMatches.has(matchKey)) continue
        seenMatches.add(matchKey)
        
        breakingCount++
        // Extract context around each match (get surrounding lines)
        const lines = diffOriginal.split('\n')
        const matchLineIndex = diffOriginal.substring(0, match.index).split('\n').length - 1
        
        // Get 2 lines before and 2 lines after
        const startLine = Math.max(0, matchLineIndex - 2)
        const endLine = Math.min(lines.length, matchLineIndex + 3)
        const context = lines.slice(startLine, endLine).join('\n')
        
        // Try to extract file path if available
        let fileContext = ""
        for (let i = matchLineIndex; i >= Math.max(0, matchLineIndex - 10); i--) {
          if (lines[i].includes('---') || lines[i].includes('+++') || lines[i].includes('new file') || lines[i].includes('deleted file')) {
            fileContext = lines[i].replace(/^[+-]{3}\s*/, '').replace(/\s*\(.*\)$/, '').trim()
            break
          }
        }
        
        const displayText = fileContext 
          ? `${label} in ${fileContext}: ${context.substring(0, 200).replace(/\n/g, ' ').trim()}...`
          : `${label}: ${context.substring(0, 200).replace(/\n/g, ' ').trim()}...`
        
        breakingChanges.push(displayText)
      }
    }
  })
  
  // Also check for deleted files (major indicator)
  const deletedFileMatches = diffOriginal.matchAll(/deleted file\s+([^\n]+)/gi)
  for (const match of deletedFileMatches) {
    if (match[1]) {
      const filePath = match[1].trim()
      breakingChanges.push(`Deleted file: ${filePath}`)
      breakingCount++
    }
  }
  
  // Check for files marked as deleted in diff
  const deletedInDiff = diffOriginal.matchAll(/---\s+([^\n]+)\s+\(deleted\)/gi)
  for (const match of deletedInDiff) {
    if (match[1]) {
      const filePath = match[1].trim()
      if (!breakingChanges.some(bc => bc.includes(filePath))) {
        breakingChanges.push(`Deleted file: ${filePath}`)
        breakingCount++
      }
    }
  }
  
  // Count new features (MINOR)
  const featurePatterns = [
    /add\s+(new\s+)?(feature|component|functionality|api|endpoint|route)/gi,
    /new\s+(feature|component|functionality|api|endpoint|route)/gi,
    /implement\s+(new\s+)?(feature|component|functionality|api|endpoint)/gi,
    /create\s+(new\s+)?(feature|component|functionality|api|endpoint)/gi,
    /introduce\s+(new\s+)?(feature|component|functionality|api|endpoint)/gi,
  ]
  
  let featureCount = 0
  featurePatterns.forEach(pattern => {
    const matches = diff.match(pattern)
    if (matches) featureCount += matches.length
  })
  
  // Count fixes (PATCH)
  const fixPatterns = [
    /fix(es|ed)?\s+(bug|error|issue)/gi,
    /bug\s+fix/gi,
    /error\s+fix/gi,
    /correct(ed)?/gi,
    /resolve(d)?/gi,
    /patch(ed)?/gi,
  ]
  
  let fixCount = 0
  fixPatterns.forEach(pattern => {
    const matches = diff.match(pattern)
    if (matches) fixCount += matches.length
  })
  
  // Count file changes from diff summary (look for "Summary:" section)
  const summaryMatch = diff.match(/summary:[\s\S]*?added:\s*(\d+)[\s\S]*?modified:\s*(\d+)[\s\S]*?deleted:\s*(\d+)/i)
  
  let filesAdded = 0
  let filesModified = 0
  let filesDeleted = 0
  
  if (summaryMatch) {
    filesAdded = parseInt(summaryMatch[1]) || 0
    filesModified = parseInt(summaryMatch[2]) || 0
    filesDeleted = parseInt(summaryMatch[3]) || 0
  } else {
    // Fallback: count from diff markers
    filesAdded = (diff.match(/\(new file\)/gi) || []).length
    filesDeleted = (diff.match(/\(deleted\)/gi) || []).length
    filesModified = (diff.match(/\(current\)/gi) || []).length
  }
  
  // Determine version bump
  let changeType: "major" | "minor" | "patch" = "patch"
  const parts: string[] = []
  
  if (breakingCount > 0 || filesDeleted > 0) {
    changeType = "major"
    if (breakingCount > 0) parts.push(`${breakingCount} breaking change${breakingCount > 1 ? "s" : ""}`)
    if (filesDeleted > 0) parts.push(`${filesDeleted} file${filesDeleted > 1 ? "s" : ""} deleted`)
  } else if (featureCount > 0 || filesAdded > 0) {
    changeType = "minor"
    if (featureCount > 0) parts.push(`${featureCount} new feature${featureCount > 1 ? "s" : ""}`)
    if (filesAdded > 0) parts.push(`${filesAdded} file${filesAdded > 1 ? "s" : ""} added`)
  } else if (fixCount > 0 || filesModified > 0) {
    changeType = "patch"
    if (fixCount > 0) parts.push(`${fixCount} bug fix${fixCount > 1 ? "es" : ""}`)
    if (filesModified > 0) parts.push(`${filesModified} file${filesModified > 1 ? "s" : ""} modified`)
  } else {
    changeType = "patch"
    parts.push("minor changes")
  }
  
  const reasoning = parts.join(", ")
  
  return {
    suggestedVersion: "", // Will be calculated based on current version
    changeType,
    reasoning,
    breakingChanges: breakingChanges.slice(0, 20), // Limit to 20 most relevant
    details: {
      breakingCount,
      featureCount,
      fixCount,
      filesAdded,
      filesModified,
      filesDeleted,
    },
  }
}

function calculateNextVersion(currentVersion: string | null, changeType: "major" | "minor" | "patch"): string {
  if (!currentVersion) {
    // No existing version, start at 1.0.0
    return "1.0.0"
  }
  
  // Parse current version (handle formats like "1.0.0" or "[1.0.0]")
  const versionMatch = currentVersion.match(/(\d+)\.(\d+)\.(\d+)/)
  if (!versionMatch) {
    // Invalid version format, start fresh
    return "1.0.0"
  }
  
  let [major, minor, patch] = versionMatch.slice(1).map(Number)
  
  // Increment based on change type
  switch (changeType) {
    case "major":
      major++
      minor = 0
      patch = 0
      break
    case "minor":
      minor++
      patch = 0
      break
    case "patch":
      patch++
      break
  }
  
  return `${major}.${minor}.${patch}`
}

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
    
    // Read existing changelog to get current version
    const projectRoot = process.cwd()
    const changelogPath = join(projectRoot, "CHANGELOG.md")
    
    let currentVersion: string | null = null
    
    try {
      const changelogContent = await readFile(changelogPath, "utf-8")
      const versionMatch = changelogContent.match(/^##\s+\[?([\d.]+)\]?\s*-/m)
      currentVersion = versionMatch ? versionMatch[1] : null
    } catch (error: unknown) {
      // Changelog doesn't exist, that's okay
      if (!isErrnoException(error) || error.code !== "ENOENT") {
        throw error
      }
    }
    
    // Analyze diff to determine change type
    const analysis = analyzeDiffForVersion(diffContent)
    
    // Calculate next version
    const suggestedVersion = calculateNextVersion(currentVersion, analysis.changeType)
    
    return NextResponse.json({
      success: true,
      currentVersion: currentVersion || "0.0.0",
      suggestedVersion,
      changeType: analysis.changeType,
      reasoning: analysis.reasoning,
      breakingChanges: analysis.breakingChanges,
      details: analysis.details,
    })
  } catch (error: unknown) {
    console.error("Error calculating version:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

