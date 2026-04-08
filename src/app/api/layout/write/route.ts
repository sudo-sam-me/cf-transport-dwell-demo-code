/**
 * API Route: Write Layout
 * POST /api/layout/write
 * Saves a .layout.json file for a page
 */

import { NextRequest, NextResponse } from "next/server"
import { writeFile, mkdir } from "fs/promises"
import { join, dirname } from "path"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { route, layout } = body
    
    if (!route) {
      return NextResponse.json(
        { error: 'Missing route parameter' },
        { status: 400 }
      )
    }
    
    if (!layout) {
      return NextResponse.json(
        { error: 'Missing layout data' },
        { status: 400 }
      )
    }
    
    // Convert route to file path
    const routePath = route === '/' ? '' : route
    const layoutPath = join(
      process.cwd(),
      'src',
      'app',
      routePath,
      '.layout.json'
    )
    
    // Ensure directory exists
    const dirPath = dirname(layoutPath)
    await mkdir(dirPath, { recursive: true })
    
    // Write the file with pretty formatting
    const jsonContent = JSON.stringify(layout, null, 2)
    await writeFile(layoutPath, jsonContent, 'utf-8')
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error writing layout:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}