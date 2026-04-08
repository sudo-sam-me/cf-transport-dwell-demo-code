import { NextRequest, NextResponse } from "next/server"
import { writeFile } from "fs/promises"
import { join } from "path"
import type { SpacingConfig } from "@/config/layout-spacing"

const CONFIG_PATH = join(process.cwd(), "src", "config", "layout-spacing.json")

export async function POST(request: NextRequest) {
  try {
    const { config } = await request.json()
    
    if (!config || typeof config !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid config data" },
        { status: 400 }
      )
    }

    // Validate config structure
    const requiredFields: (keyof SpacingConfig)[] = [
      'componentToTitle',
      'componentToFooter',
      'betweenComponents',
      'betweenColumns'
    ]
    
    for (const field of requiredFields) {
      if (!config[field] || typeof config[field] !== 'string') {
        return NextResponse.json(
          { success: false, error: `Missing or invalid field: ${field}` },
          { status: 400 }
        )
      }
    }

    // Write the file as JSON with pretty formatting
    const jsonContent = JSON.stringify(config, null, 2)
    await writeFile(CONFIG_PATH, jsonContent, "utf-8")
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error writing spacing config:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json(
      { success: false, error: `Failed to write spacing config: ${errorMessage}` },
      { status: 500 }
    )
  }
}


