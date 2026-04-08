/**
 * Hook: usePageComponents
 * Syncs page components on page load - copies from builder/complete to local directory
 * and updates page.tsx imports
 */

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"

interface PageComponent {
  fileName: string
  exportName: string
}

interface UsePageComponentsResult {
  components: PageComponent[]
  loading: boolean
  error: string | null
  synced: boolean
}

export function usePageComponents(): UsePageComponentsResult {
  const pathname = usePathname()
  const [components, setComponents] = useState<PageComponent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [synced, setSynced] = useState(false)

  useEffect(() => {
    // Skip for settings pages
    if (!pathname || pathname.startsWith("/settings/")) {
      setLoading(false)
      return
    }

    // Sync components on page load
    const syncComponents = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch("/api/page/components/sync", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pageRoute: pathname,
          }),
        })

        const data = await response.json()

        if (!response.ok || !data.success) {
          throw new Error(data.error || data.message || "Failed to sync components")
        }

        setComponents(data.data.components || [])
        setSynced(true)
        
        // Reload page to pick up new imports and component map
        if (data.data.copied > 0 || data.data.total > 0) {
          window.location.reload()
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Unknown error"
        setError(errorMessage)
        console.error("Error syncing page components:", err)
      } finally {
        setLoading(false)
      }
    }

    syncComponents()
  }, [pathname])

  return {
    components,
    loading,
    error,
    synced,
  }
}
