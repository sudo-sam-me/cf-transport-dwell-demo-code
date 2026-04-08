import { NextRequest, NextResponse } from "next/server"
import { writeFile, unlink, mkdir } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"
import { getErrorMessage } from "@/lib/error-utils"

const FAVICON_DIR = join(process.cwd(), "public")
const FAVICON_FILENAME = "favicon.ico" // Standard favicon filename
const FAVICON_PATH = join(FAVICON_DIR, FAVICON_FILENAME)

// Ensure public directory exists
async function ensurePublicDir() {
  if (!existsSync(FAVICON_DIR)) {
    await mkdir(FAVICON_DIR, { recursive: true })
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
    // Favicons can be .ico, .png, .svg, etc.
    const extMap: Record<string, string> = {
      ico: "ico",
      png: "png",
      jpeg: "jpg",
      jpg: "jpg",
      svg: "svg",
      gif: "gif",
      webp: "webp",
    }
    
    const ext = extMap[mimeType.toLowerCase()] || "ico"
    const filename = `favicon.${ext}`
    const filePath = join(FAVICON_DIR, filename)

    // Ensure directory exists
    await ensurePublicDir()

    // Convert base64 to buffer and write file
    const buffer = Buffer.from(base64Data, "base64")
    await writeFile(filePath, buffer)

    // If different extension, remove old favicon files
    if (filename !== FAVICON_FILENAME) {
      if (existsSync(FAVICON_PATH)) {
        await unlink(FAVICON_PATH).catch(() => {
          // Ignore errors if file doesn't exist
        })
      }
    }

    // Also remove other favicon extensions to keep only one
    const extensions = ["ico", "png", "jpg", "jpeg", "svg", "gif", "webp"]
    for (const oldExt of extensions) {
      if (oldExt !== ext) {
        const oldFilePath = join(FAVICON_DIR, `favicon.${oldExt}`)
        if (existsSync(oldFilePath)) {
          await unlink(oldFilePath).catch(() => {})
        }
      }
    }

    return NextResponse.json({ 
      success: true, 
      filename: filename,
      path: `/${filename}`
    })
  } catch (error: unknown) {
    const message = getErrorMessage(error)
    console.error("Error uploading favicon:", error)
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  try {
    // Delete favicon files with all possible extensions
    const extensions = ["ico", "png", "jpg", "jpeg", "svg", "gif", "webp"]
    for (const ext of extensions) {
      const filePath = join(FAVICON_DIR, `favicon.${ext}`)
      if (existsSync(filePath)) {
        await unlink(filePath).catch(() => {})
      }
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    const message = getErrorMessage(error)
    console.error("Error deleting favicon:", error)
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    )
  }
}

