import { NextResponse } from "next/server"
import { readdir } from "fs/promises"
import { join } from "path"
import { getErrorMessage } from "@/lib/error-utils"

async function findPages(dir: string, basePath: string = ""): Promise<string[]> {
  const pages: string[] = []
  
  try {
    const entries = await readdir(dir, { withFileTypes: true })
    
    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      const relativePath = basePath ? `${basePath}/${entry.name}` : entry.name
      
      if (entry.isDirectory()) {
        // Skip node_modules, .next, and other non-page directories
        if (entry.name.startsWith(".") || entry.name === "node_modules" || entry.name === "api") {
          continue
        }
        
        // Recursively search subdirectories
        const subPages = await findPages(fullPath, relativePath)
        pages.push(...subPages)
      } else if (entry.name === "page.tsx" || entry.name === "page.js") {
        // Found a page file
        const route = basePath ? `/${basePath}` : "/"
        pages.push(route)
      }
    }
  } catch (error: unknown) {
    // Directory doesn't exist or can't be read
    console.error(`Error reading directory ${dir}:`, getErrorMessage(error))
  }
  
  return pages
}

export async function GET() {
  try {
    const appDir = join(process.cwd(), "src", "app")
    const pages = await findPages(appDir)
    
    // Add common routes
    const allPages = [
      "/",
      ...pages.filter(p => p !== "/" && !p.startsWith("/api") && !p.startsWith("/_"))
    ].sort()
    
    return NextResponse.json({ success: true, pages: allPages })
  } catch (error: unknown) {
    console.error("Error finding pages:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error), pages: ["/", "/settings/menu", "/settings/export"] },
      { status: 500 }
    )
  }
}

