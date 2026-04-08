import { NextResponse } from "next/server"
import { readFile } from "fs/promises"
import { join } from "path"
import { DEFAULT_SPACING_CONFIG } from "@/config/layout-spacing"

const CONFIG_PATH = join(process.cwd(), "src", "config", "layout-spacing.json")

export async function GET() {
  try {
    // Try to read the config file
    try {
      const fileContent = await readFile(CONFIG_PATH, "utf-8")
      const configData = JSON.parse(fileContent)
      return NextResponse.json({ success: true, config: configData })
    } catch {
      // If config doesn't exist, return defaults
      return NextResponse.json({ success: true, config: DEFAULT_SPACING_CONFIG })
    }
  } catch (error) {
    console.error("Error reading spacing config:", error)
    return NextResponse.json(
      { success: false, error: "Failed to read spacing config" },
      { status: 500 }
    )
  }
}


