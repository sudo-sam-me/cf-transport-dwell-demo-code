/**
 * API Route: List All Components
 * GET /api/components/list
 * Returns all available components from the registry
 */

import { NextResponse } from "next/server"
import { buildComponentRegistry, filterComponents } from "@/lib/component-registry"
import type { ComponentMetadata } from "@/types/component"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const searchQuery = searchParams.get('search') || ''
    const category = searchParams.get('category') as 'builder' | 'complete' | 'shared' | 'custom' | 'page-specific' | 'all' || 'all'
    const subcategory = searchParams.get('subcategory') as 'ui' | 'studio' | 'prosera' | 'all' || 'all'
    const pickerType = searchParams.get('pickerType') as 'page' | 'builder' | 'all' || 'all'
    
    // Build registry
    const registry = await buildComponentRegistry()
    
    // Filter by picker type first (page picker only shows complete, builder picker only shows builder)
    let componentsToFilter = registry.components
    if (pickerType === 'page') {
      // Page picker: only show complete components
      componentsToFilter = registry.components.filter(c => c.category === 'complete')
    } else if (pickerType === 'builder') {
      // Builder picker: only show builder components
      componentsToFilter = registry.components.filter(c => c.category === 'builder')
    }
    
    // Filter components
    const filtered = filterComponents(
      componentsToFilter,
      searchQuery,
      category,
      subcategory
    )
    
    return NextResponse.json({
      success: true,
      data: {
        components: filtered,
        total: filtered.length,
        registry: {
          total: registry.components.length,
          categories: registry.categories,
          subcategories: registry.subcategories,
        }
      }
    })
  } catch (error) {
    console.error('Error listing components:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to list components',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

