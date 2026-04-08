import { NextRequest, NextResponse } from "next/server"
import { writeFile, unlink, mkdir } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"
import { getErrorMessage } from "@/lib/error-utils"

const LOGO_DIR = join(process.cwd(), "public", "assets", "logo")
const LOGO_FILENAME = "app-logo.png" // Standardize filename
const LOGO_PATH = join(LOGO_DIR, LOGO_FILENAME)

// Ensure logo directory exists
async function ensureLogoDir() {
  if (!existsSync(LOGO_DIR)) {
    await mkdir(LOGO_DIR, { recursive: true })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { imageData } = await request.json()
    
    if (!imageData || typeof imageData !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid image data" },
        { status: 400 }
      )
    }

    // Validate it's a data URL
    if (!imageData.startsWith("data:image/")) {
      return NextResponse.json(
        { success: false, error: "Invalid image format" },
        { status: 400 }
      )
    }

    // Extract base64 data and mime type
    const matches = imageData.match(/^data:image\/(\w+);base64,(.+)$/)
    if (!matches) {
      return NextResponse.json(
        { success: false, error: "Invalid data URL format" },
        { status: 400 }
      )
    }

    const [, mimeType, base64Data] = matches
    
    // Convert mime type to file extension
    const extMap: Record<string, string> = {
      png: "png",
      jpeg: "jpg",
      jpg: "jpg",
      svg: "svg",
      gif: "gif",
      webp: "webp",
    }
    
    const ext = extMap[mimeType.toLowerCase()] || "png"
    const filename = `app-logo.${ext}`
    const filePath = join(LOGO_DIR, filename)

    // Ensure directory exists
    await ensureLogoDir()

    // Convert base64 to buffer and write file
    const buffer = Buffer.from(base64Data, "base64")
    await writeFile(filePath, buffer)

    // If different extension, remove old file
    if (filename !== LOGO_FILENAME && existsSync(LOGO_PATH)) {
      await unlink(LOGO_PATH).catch(() => {
        // Ignore errors if file doesn't exist
      })
    }

    return NextResponse.json({ 
      success: true, 
      filename: filename,
      path: `/assets/logo/${filename}`
    })
  } catch (error: unknown) {
    console.error("Error uploading logo:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  try {
    // Delete logo file if it exists
    if (existsSync(LOGO_PATH)) {
      await unlink(LOGO_PATH)
    }
    
    // Also check for other extensions
    const extensions = ["png", "jpg", "jpeg", "svg", "gif", "webp"]
    for (const ext of extensions) {
      const filePath = join(LOGO_DIR, `app-logo.${ext}`)
      if (existsSync(filePath)) {
        await unlink(filePath).catch(() => {})
      }
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error("Error deleting logo:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

