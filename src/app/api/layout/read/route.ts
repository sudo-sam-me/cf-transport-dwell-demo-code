/**
 * API Route: Read Layout
 * GET /api/layout/read?route=/dashboard
 * Returns the .layout.json file for a page
 */

import { NextRequest, NextResponse } from "next/server"
import { readFile } from "fs/promises"
import { join } from "path"
import { getErrorMessage, isErrnoException } from "@/lib/error-utils"

export async function GET(request: NextRequest) {
  try {
    // Get the page route from query params
    const searchParams = request.nextUrl.searchParams
    const pageRoute = searchParams.get('route')
    
    if (!pageRoute) {
      return NextResponse.json(
        { error: 'Missing route parameter' },
        { status: 400 }
      )
    }
    
    // Convert route to file path
    // e.g., "/dashboard" -> "src/app/dashboard/.layout.json"
    const routePath = pageRoute === '/' ? '' : pageRoute
    const layoutPath = join(
      process.cwd(),
      'src',
      'app',
      routePath,
      '.layout.json'
    )
    
    // Try to read the file
    try {
      const fileContent = await readFile(layoutPath, 'utf-8')
      const layout = JSON.parse(fileContent)
      
      return NextResponse.json(layout)
    } catch (error: unknown) {
      // File doesn't exist
      if (isErrnoException(error) && error.code === 'ENOENT') {
        return NextResponse.json(
          { error: 'Layout file not found' },
          { status: 404 }
        )
      }
      
      // JSON parse error
      if (error instanceof SyntaxError) {
        return NextResponse.json(
          { error: 'Invalid JSON in layout file' },
          { status: 500 }
        )
      }
      
      throw error
    }
  } catch (error: unknown) {
    console.error('Error reading layout:', getErrorMessage(error))
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}