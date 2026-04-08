import { NextResponse } from "next/server"
import { readdir } from "fs/promises"
import { join } from "path"
import { getErrorMessage } from "@/lib/error-utils"

interface FolderItem {
  name: string
  path: string
  type: "file" | "directory"
  children?: FolderItem[]
}

async function getFolderStructure(dir: string, baseDir: string, maxDepth: number = 5, currentDepth: number = 0): Promise<FolderItem[]> {
  if (currentDepth >= maxDepth) {
    return []
  }

  try {
    const entries = await readdir(dir, { withFileTypes: true })
    const items: FolderItem[] = []

    for (const entry of entries) {
      const fullPath = join(dir, entry.name)
      const relativePath = fullPath.replace(baseDir, "").replace(/^[\/\\]+/, "").replace(/\\/g, "/")
      
      // Skip common directories and files that shouldn't be snapshotted
      const skipDirs = [
        "node_modules",
        ".next",
        ".git",
        ".cursor",
        "temp-export",
        "dist",
        "build",
        ".vercel",
        ".turbo",
        "coverage",
        ".nyc_output",
        ".cache",
        ".parcel-cache",
        ".svelte-kit",
        ".output",
        ".nuxt",
        ".vuepress",
        ".serverless",
        ".fusebox",
        ".dynamodb",
        ".tern-port",
        ".yarn",
        ".pnp",
        ".pnpm-store",
      ]
      
      const skipFiles = [
        ".DS_Store",
        ".env",
        ".env.local",
        ".env.development.local",
        ".env.test.local",
        ".env.production.local",
        "package-lock.json",
        "yarn.lock",
        "pnpm-lock.yaml",
        ".npmrc",
        ".yarnrc",
        "*.log",
        "*.cache",
      ]

      if (entry.isDirectory()) {
        if (skipDirs.includes(entry.name)) {
          continue
        }
        
        const children = await getFolderStructure(fullPath, baseDir, maxDepth, currentDepth + 1)
        items.push({
          name: entry.name,
          path: relativePath,
          type: "directory",
          children: children.length > 0 ? children : undefined,
        })
      } else {
        // Skip common files
        if (skipFiles.includes(entry.name) || entry.name.startsWith(".env")) {
          continue
        }
        
        items.push({
          name: entry.name,
          path: relativePath,
          type: "file",
        })
      }
    }

    return items.sort((a, b) => {
      // Directories first, then files, both alphabetically
      if (a.type !== b.type) {
        return a.type === "directory" ? -1 : 1
      }
      return a.name.localeCompare(b.name)
    })
  } catch (error: unknown) {
    console.error(`Error reading directory ${dir}:`, getErrorMessage(error))
    return []
  }
}

export async function GET() {
  try {
    const projectRoot = process.cwd()
    const structure = await getFolderStructure(projectRoot, projectRoot)
    
    return NextResponse.json({
      success: true,
      structure,
    })
  } catch (error: unknown) {
    console.error("Error getting folder structure:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

