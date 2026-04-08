import { NextRequest, NextResponse } from "next/server"
import { readFile, writeFile } from "fs/promises"
import { join } from "path"
import { getErrorMessage } from "@/lib/error-utils"

interface GenerateChangelogRequest {
  diffContent: string
  prompt: string
  version: string
  date: string
  openaiKey?: string
  openaiModel?: string
}

async function updatePackageVersion(newVersion: string) {
  const packagePath = join(process.cwd(), "package.json")
  const pkgContent = await readFile(packagePath, "utf-8")
  const pkg = JSON.parse(pkgContent)
  pkg.version = newVersion
  await writeFile(packagePath, JSON.stringify(pkg, null, 2) + "\n", "utf-8")
}

async function callOpenAI(
  openaiKey: string,
  systemPrompt: string,
  userPrompt: string,
  model: string = "gpt-4o-mini",
  maxTokens: number = 2000
): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      temperature: 0.7,
      max_tokens: maxTokens,
    }),
  })
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error?.message || `OpenAI API error: ${response.statusText}`)
  }
  
  const data = await response.json()
  const content = data.choices[0]?.message?.content || ""
  
  if (!content) {
    throw new Error("No content generated from OpenAI")
  }
  
  return content
}

export async function POST(req: NextRequest) {
  try {
    const body: GenerateChangelogRequest = await req.json()
    const { diffContent, prompt, version, date, openaiKey, openaiModel = "gpt-4o-mini" } = body
    
    if (!diffContent || !prompt || !version || !date) {
      return NextResponse.json(
        { success: false, error: "Missing required fields: diffContent, prompt, version, date" },
        { status: 400 }
      )
    }
    
    if (!openaiKey) {
      return NextResponse.json(
        { success: false, error: "OpenAI API key is required" },
        { status: 400 }
      )
    }
    
    // Step 1: Split diff into 3 sections
    // Call split-diff endpoint
    const splitUrl = new URL("/api/changelog/split-diff", req.nextUrl.origin)
    const splitResponse = await fetch(splitUrl.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ diffContent }),
    })
    
    if (!splitResponse.ok) {
      throw new Error("Failed to split diff into sections")
    }
    
    const splitData = await splitResponse.json()
    if (!splitData.success) {
      throw new Error(splitData.error || "Failed to split diff")
    }
    
    const { sections, stats } = splitData
    
    // Step 2: Generate changelog for each section
    const systemPrompt = "You are a technical writer specializing in software changelogs. Create clear, detailed, and professional changelog entries following the Keep a Changelog format."
    
    const changelogSections: string[] = []
    
    // Process Added section
    if (stats.added > 0) {
      const addedPrompt = prompt
        .replace(/{version}/g, version)
        .replace(/{date}/g, date)
        .replace(/{diff}/g, sections.added)
      
      try {
        const addedChangelog = await callOpenAI(openaiKey, systemPrompt, addedPrompt, openaiModel)
        changelogSections.push(`## Added\n\n${addedChangelog}`)
      } catch (error: unknown) {
        const message = getErrorMessage(error)
        console.error("Error generating added changelog:", error)
        changelogSections.push(`## Added\n\nError: ${message}`)
      }
    }
    
    // Process Modified section
    if (stats.modified > 0) {
      const modifiedPrompt = prompt
        .replace(/{version}/g, version)
        .replace(/{date}/g, date)
        .replace(/{diff}/g, sections.modified)
      
      try {
        const modifiedChangelog = await callOpenAI(openaiKey, systemPrompt, modifiedPrompt, openaiModel)
        changelogSections.push(`## Changed\n\n${modifiedChangelog}`)
      } catch (error: unknown) {
        const message = getErrorMessage(error)
        console.error("Error generating modified changelog:", error)
        changelogSections.push(`## Changed\n\nError: ${message}`)
      }
    }
    
    // Process Deleted section
    if (stats.deleted > 0) {
      const deletedPrompt = prompt
        .replace(/{version}/g, version)
        .replace(/{date}/g, date)
        .replace(/{diff}/g, sections.deleted)
      
      try {
        const deletedChangelog = await callOpenAI(openaiKey, systemPrompt, deletedPrompt, openaiModel)
        changelogSections.push(`## Removed\n\n${deletedChangelog}`)
      } catch (error: unknown) {
        const message = getErrorMessage(error)
        console.error("Error generating deleted changelog:", error)
        changelogSections.push(`## Removed\n\nError: ${message}`)
      }
    }
    
    // Step 3: Combine sections using AI
    if (changelogSections.length === 0) {
      try {
        await updatePackageVersion(version)
      } catch (updateError: unknown) {
        console.error("Error updating package version:", updateError)
        return NextResponse.json(
          { success: false, error: `Failed to update package version: ${getErrorMessage(updateError)}` },
          { status: 500 }
        )
      }
      return NextResponse.json({
        success: true,
        changelog: `## [${version}] - ${date}\n\nNo changes detected.`,
        source: "no-changes",
      })
    }
    
    const combinedSections = changelogSections.join("\n\n")
    const combinePrompt = `Combine the following changelog sections into a single, well-organized changelog entry for version ${version} dated ${date}. Organize it into standard sections: Added, Changed, Deprecated, Removed, Fixed, and Security. Remove duplicate entries and ensure consistency.\n\n${combinedSections}`
    
    try {
      const finalChangelog = await callOpenAI(openaiKey, systemPrompt, combinePrompt, openaiModel, 3000)
      await updatePackageVersion(version)
      return NextResponse.json({
        success: true,
        changelog: finalChangelog,
        stats: {
          added: stats.added,
          modified: stats.modified,
          deleted: stats.deleted,
        },
        source: "ai-generated",
      })
    } catch (error: unknown) {
      console.error("Error combining changelog:", error)
      try {
        await updatePackageVersion(version)
      } catch (updateError: unknown) {
        const message = getErrorMessage(updateError)
        return NextResponse.json(
          { success: false, error: `Changelog generated but failed to update package version: ${message}` },
          { status: 500 }
        )
      }
      return NextResponse.json({
        success: true,
        changelog: `## [${version}] - ${date}\n\n${combinedSections}`,
        stats: {
          added: stats.added,
          modified: stats.modified,
          deleted: stats.deleted,
        },
        source: "ai-fallback",
      })
    }
  } catch (error: unknown) {
    console.error("Error generating changelog:", error)
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

