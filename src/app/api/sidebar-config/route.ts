import { NextRequest, NextResponse } from "next/server"
import { readFile, writeFile } from "fs/promises"
import { join } from "path"

const CONFIG_PATH = join(process.cwd(), "src", "config", "sidebar-menu.json")
const DEFAULT_CONFIG_PATH = join(process.cwd(), "src", "config", "sidebar-menu.default.json")

export async function GET() {
  try {
    // Try to read the custom config file first
    let configData
    try {
      const fileContent = await readFile(CONFIG_PATH, "utf-8")
      configData = JSON.parse(fileContent)
      return NextResponse.json({ success: true, config: configData })
    } catch {
      // If custom config doesn't exist or is invalid, fall back to default
      console.log("Custom config not found, using default")
      try {
        const defaultContent = await readFile(DEFAULT_CONFIG_PATH, "utf-8")
        configData = JSON.parse(defaultContent)
        return NextResponse.json({ success: true, config: configData })
      } catch (defaultError) {
        console.error("Error reading default config:", defaultError)
        return NextResponse.json(
          { success: false, error: "Failed to read config files" },
          { status: 500 }
        )
      }
    }
  } catch (error) {
    console.error("Error reading config:", error)
    return NextResponse.json(
      { success: false, error: "Failed to read config file" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { config } = await request.json()
    
    if (!config || typeof config !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid config data" },
        { status: 400 }
      )
    }

    console.log(`Writing config file to: ${CONFIG_PATH}`)

    // Validate the config structure
    if (!config.appName || !Array.isArray(config.mainMenuItems) || !Array.isArray(config.sidebarSections)) {
      return NextResponse.json(
        { success: false, error: "Invalid config structure" },
        { status: 400 }
      )
    }

    // Write the file as JSON with pretty formatting
    const jsonContent = JSON.stringify(config, null, 2)
    await writeFile(CONFIG_PATH, jsonContent, "utf-8")
    console.log("Config file written successfully")
    
    // Verify the file was written correctly by reading it back
    const writtenContent = await readFile(CONFIG_PATH, "utf-8")
    const writtenConfig = JSON.parse(writtenContent)
    
    // Compare the configs (not the JSON strings, as formatting might differ)
    if (JSON.stringify(writtenConfig) !== JSON.stringify(config)) {
      console.error("File content mismatch after write")
      return NextResponse.json(
        { success: false, error: "File was written but content verification failed" },
        { status: 500 }
      )
    }
    
    console.log("Config file saved and verified successfully")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error writing config:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error"
    const errorStack = error instanceof Error ? error.stack : undefined
    console.error("Error stack:", errorStack)
    return NextResponse.json(
      { success: false, error: `Failed to write config file: ${errorMessage}` },
      { status: 500 }
    )
  }
}

