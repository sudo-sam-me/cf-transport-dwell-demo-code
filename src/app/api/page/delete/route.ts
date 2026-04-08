/**
 * API Route: Delete Page
 * POST /api/page/delete
 * Deletes a page's page.tsx and .layout.json files, and removes empty directory
 */

import { NextRequest, NextResponse } from "next/server"
import { unlink, rmdir, access } from "fs/promises"
import { join, dirname } from "path"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { pageRoute } = body

    if (!pageRoute) {
      return NextResponse.json(
        { success: false, error: "Missing pageRoute parameter" },
        { status: 400 }
      )
    }

    // Validate route format
    if (!pageRoute.startsWith("/")) {
      return NextResponse.json(
        { success: false, error: "pageRoute must start with /" },
        { status: 400 }
      )
    }

    // Don't allow deleting root page or settings pages
    if (pageRoute === "/" || pageRoute.startsWith("/settings/")) {
      return NextResponse.json(
        { success: false, error: "Cannot delete root page or settings pages" },
        { status: 403 }
      )
    }

    // Convert route to file path
    // e.g., "/dashboard" -> "src/app/dashboard"
    const routePath = pageRoute === "/" ? "" : pageRoute.slice(1) // Remove leading slash
    const pageDir = join(process.cwd(), "src", "app", routePath)
    const pageFilePath = join(pageDir, "page.tsx")
    const layoutFilePath = join(pageDir, ".layout.json")

    const deletedFiles: string[] = []
    const errors: string[] = []
    let filesFound = false
    let directoryExists = false
    let directoryHasOtherFiles = false

    // Check if directory exists first
    try {
      await access(pageDir)
      directoryExists = true
    } catch (error: unknown) {
      if (isErrnoException(error) && error.code === "ENOENT") {
        // Directory doesn't exist - user may have manually deleted it
        // This is fine, just return success with appropriate message
        return NextResponse.json({
          success: true,
          message: "Page directory does not exist (may have been manually deleted)",
          pageRoute,
          deletedFiles: [],
          filesFound: false,
          directoryExists: false,
        })
      } else {
        // Some other error accessing directory
        errors.push(`Failed to access directory: ${getErrorMessage(error)}`)
      }
    }

    // If directory exists, try to delete files
    if (directoryExists) {
      // Delete page.tsx if it exists
      try {
        await access(pageFilePath)
        filesFound = true
        await unlink(pageFilePath)
        deletedFiles.push("page.tsx")
      } catch (error: unknown) {
        if (isErrnoException(error) && error.code === "ENOENT") {
          // File doesn't exist - this is fine (page may have been manually deleted or route changed)
        } else {
          errors.push(`Failed to delete page.tsx: ${getErrorMessage(error)}`)
        }
      }

      // Delete .layout.json if it exists
      try {
        await access(layoutFilePath)
        filesFound = true
        await unlink(layoutFilePath)
        deletedFiles.push(".layout.json")
      } catch (error: unknown) {
        if (isErrnoException(error) && error.code === "ENOENT") {
          // File doesn't exist - this is fine (layout may not exist or was already deleted)
        } else {
          errors.push(`Failed to delete .layout.json: ${getErrorMessage(error)}`)
        }
      }

      // Try to remove the directory if it's empty
      try {
        const dir = dirname(pageFilePath)
        // Only remove if it's not the root app directory
        if (dir !== join(process.cwd(), "src", "app")) {
          await rmdir(dir)
          deletedFiles.push("directory")
        }
      } catch (error: unknown) {
        if (isErrnoException(error)) {
          if (error.code === "ENOTEMPTY") {
            // Directory not empty - has other files
            directoryHasOtherFiles = true
          } else if (error.code === "ENOENT") {
            // Directory doesn't exist - already deleted
          } else {
            // Some other error
            errors.push(`Failed to remove directory: ${getErrorMessage(error)}`)
          }
        } else {
          errors.push(`Failed to remove directory: ${getErrorMessage(error)}`)
        }
      }
    }

    // If there are actual errors (not just missing files), return error
    if (errors.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: errors.join("; "),
          deletedFiles,
        },
        { status: 500 }
      )
    }

    // Return success even if no files were found/deleted
    // This handles cases where:
    // - Page was never created
    // - Page was manually deleted
    // - Directory was manually deleted
    // - Route changed but menu item still points to old route
    let message = ""
    if (filesFound) {
      if (directoryHasOtherFiles) {
        message = "Page files deleted successfully, but directory still contains other files"
      } else {
        message = "Page deleted successfully"
      }
    } else {
      if (directoryExists) {
        message = "No page files found to delete (page may not exist or route changed)"
      } else {
        message = "Page directory does not exist (may have been manually deleted)"
      }
    }

    return NextResponse.json({
      success: true,
      message,
      pageRoute,
      deletedFiles,
      filesFound,
      directoryExists,
      directoryHasOtherFiles,
      warning: directoryHasOtherFiles 
        ? "Menu item removed, but directory still exists with other files. You may want to manually clean up the directory."
        : undefined,
    })
  } catch (error: unknown) {
    console.error("Error deleting page:", getErrorMessage(error))
    return NextResponse.json(
      { success: false, error: getErrorMessage(error) },
      { status: 500 }
    )
  }
}

