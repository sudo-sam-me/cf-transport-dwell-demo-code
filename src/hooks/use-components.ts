/**
 * Hook: useComponents
 * Fetches and caches component list from API
 */

import { useState, useEffect, useCallback } from "react"
import type { ComponentMetadata, ComponentPickerFilter } from "@/types/component"

interface UseComponentsResult {
  components: ComponentMetadata[]
  allComponents: ComponentMetadata[] // All components without filtering
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  filter: ComponentPickerFilter
  setFilter: (filter: ComponentPickerFilter) => void
  filteredComponents: ComponentMetadata[]
  registry: {
    total: number
    categories: {
      builder: number
      complete: number
      shared: number
      custom: number
      'page-specific': number
    }
    subcategories: {
      ui: number
      studio: number
      prosera: number
    }
  } | null
}

export function useComponents(): UseComponentsResult {
  const [allComponents, setAllComponents] = useState<ComponentMetadata[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<ComponentPickerFilter>({
    searchQuery: '',
    category: 'all',
    subcategory: 'all',
  })
  const [registry, setRegistry] = useState<UseComponentsResult['registry']>(null)

  // Fetch all components once on mount
  const fetchComponents = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      // Fetch all components (no pickerType filter for reference list)
      const response = await fetch('/api/components/list?pickerType=all')
      
      if (!response.ok) {
        throw new Error(`Failed to fetch components: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (!data.success) {
        throw new Error(data.message || 'Failed to fetch components')
      }

      setAllComponents(data.data.components)
      setRegistry(data.data.registry)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      console.error('Error fetching components:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchComponents()
  }, [fetchComponents])

  // Client-side filtering (no flashing)
  const filteredComponents = allComponents.filter((component) => {
    // Filter by category
    if (filter.category !== 'all' && component.category !== filter.category) {
      return false
    }

    // Filter by subcategory (not used in current UI, but kept for compatibility)
    if (filter.subcategory !== 'all' && component.subcategory !== filter.subcategory) {
      return false
    }

    // Filter by search query
    if (filter.searchQuery.trim()) {
      const query = filter.searchQuery.toLowerCase().trim()
      const searchableText = [
        component.name.toLowerCase(),
        component.displayName.toLowerCase(),
        ...component.tags.map(t => t.toLowerCase()),
        component.path.toLowerCase(),
      ].join(' ')
      
      if (!searchableText.includes(query)) {
        return false
      }
    }

    return true
  })

  return {
    components: filteredComponents,
    allComponents, // Expose all components for reference list
    loading,
    error,
    refetch: fetchComponents,
    filter,
    setFilter,
    filteredComponents,
    registry,
  }
}

